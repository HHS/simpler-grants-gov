import type {
  EnumMember,
  Model,
  ModelProperty,
  Program,
  Type,
} from "@typespec/compiler";
import { getNs, isAttribute } from "@typespec/xml";

import { reportDiagnostic, stateKeys } from "./lib.js";
import {
  XML_MAPPING_FORMAT,
  type Elements,
  type Value,
  type XmlMapping,
} from "./runtime/format.js";
import {
  jsonPropertyName,
  mappingDocument,
  modelProperties,
  type MappingDocument,
  type PropertyCasing,
} from "./simpler-forms.js";
import {
  declaredNamespaces,
  elementKey,
  type MappingContext,
  type ReadScope,
} from "./xml-mapping/context.js";
import { sourceField, type Source } from "./xml-mapping/source.js";
import {
  isAttachment,
  literalValue,
  typeShape,
  type TypeShape,
} from "./xml-mapping/types.js";
import {
  fieldPath,
  OutOfScope,
  rewriteCondition,
  rewriteValue,
  Unwritable,
  word,
} from "./xml-mapping/words.js";

/**
 * `form`'s XML mapping in `mapping`, or undefined if no XSD TypeSpec model names `form` with
 * `@Mapping.for`.
 *
 * simpler-forms' `mappingDocument` reads each element's `@Mapping.from`. This walks the XSD
 * TypeSpec model beside that document, in its declared order, which is the XSD's sequence:
 *
 *   - attributes come first, since they go in the element's start tag;
 *   - a literal-typed `@Xml.attribute` or element is a `$const`, and an element whose own
 *     elements are all fixed is a wrapper of them;
 *   - an optional element with a fixed element inside is written only when its field is
 *     answered;
 *   - an element whose type is a `@GrantsGov.attachment` scalar is an `$attachment`;
 *   - a list of values is an `$each` whose items are the values themselves (`.`);
 *   - each value is rewritten in `xml-mapping.json`'s words (`xml-mapping/words.ts`).
 */
export function xmlMapping(
  program: Program,
  form: Model,
  mapping: EnumMember,
  casing: PropertyCasing,
): XmlMapping | undefined {
  const name = (prop: ModelProperty) => jsonPropertyName(program, prop, casing);
  // simpler-forms' `$onValidate` reports the document's diagnostics.
  const { root, document } = mappingDocument(program, form, mapping, { name });
  if (!root || !document) return undefined;
  const rootNs = getNs(program, root);
  if (!rootNs) {
    reportDiagnostic(program, {
      code: "xml-root-namespace-missing",
      target: root,
      format: { name: root.name, mapping: mapping.name },
    });
    return undefined;
  }
  const xsdUrl = program.stateMap(stateKeys.xsd).get(root) as
    string | undefined;
  const ctx: MappingContext = { program, mapping, form, name, rootNs };

  return {
    format: XML_MAPPING_FORMAT,
    namespaces: {
      default: rootNs.namespace,
      ...declaredNamespaces(program, rootNs),
    },
    ...(xsdUrl ? { xsd_url: xsdUrl } : {}),
    root: {
      [elementKey(ctx, root)]: mapElements(
        ctx,
        root,
        document,
        { from: form, prefix: "" },
        [root],
      ),
    },
  };
}

/**
 * Return the mapping for the elements of the XSD model `into`, from `document`, the part of
 * the mapping document for `into`, whose fields are read in `scope`. `stack` lists the XSD
 * models already being mapped, to stop at a recursive type.
 */
function mapElements(
  ctx: MappingContext,
  into: Model,
  document: MappingDocument,
  scope: ReadScope,
  stack: Model[],
): Elements {
  const elements: Elements = {};
  const props = modelProperties(into);
  const attributes = props.filter((p) => isAttribute(ctx.program, p));
  const children = props.filter((p) => !attributes.includes(p));

  for (const prop of [...attributes, ...children]) {
    const attribute = attributes.includes(prop);
    const key = elementKey(ctx, prop, attribute);
    const value = document[ctx.name(prop)];
    const fixed = literalValue(prop.type);
    if (fixed !== undefined && (attribute || value === undefined)) {
      elements[key] = { $const: fixed };
      continue;
    }
    if (value === undefined) {
      const to = typeShape(prop.type);
      if (attribute || declaresSource(prop) || !to.object || to.array) continue;
      if (stack.includes(to.object)) continue;
      // Write a wrapper whose elements read no field, for its fixed elements.
      const inner = mapElements(ctx, to.object, {}, scope, [
        ...stack,
        to.object,
      ]);
      if (Object.keys(inner).length) elements[key] = inner;
      continue;
    }
    try {
      const written = elementValue(ctx, prop, value, scope, stack);
      if (written !== undefined) elements[key] = written;
    } catch (error) {
      if (error instanceof OutOfScope) {
        reportDiagnostic(ctx.program, {
          code: "xml-mapping-field-out-of-scope",
          target: prop,
          format: {
            element: key,
            field: propertyName(ctx, error.path),
            scope: scope.from.name,
          },
        });
        continue;
      }
      if (!(error instanceof Unwritable)) throw error;
      reportDiagnostic(ctx.program, {
        code: "xml-mapping-unsupported",
        target: prop,
        format: { element: key, reason: error.message },
      });
    }
  }
  return elements;
}

/** Return what `prop` writes from `value`, its part of the mapping document. */
function elementValue(
  ctx: MappingContext,
  prop: ModelProperty,
  value: unknown,
  scope: ReadScope,
  stack: Model[],
): Value | undefined {
  const to = typeShape(prop.type);
  const source = sourceField(ctx, prop, scope);
  if (to.object) {
    if (source) checkElse(ctx, prop, value, source);
    const written = objectValue(ctx, to.object, value, source?.scope, stack);
    // Write it only while its field is answered. Its fixed elements would write it otherwise.
    return prop.optional &&
      source &&
      !to.array &&
      !word(value) &&
      written &&
      /"\$const"/.test(JSON.stringify(written))
      ? {
          $when: {
            condition: { field: source.path, operator: "exists" },
            then: written,
          },
        }
      : written;
  }
  if (to.array) return listValue(ctx, to, value);
  return singleValue(ctx.program, prop.type, value);
}

/**
 * Return the elements of an object, or each item of a list of objects: a document of its
 * own elements, an `$each` over a list with a document for each item, or an `$if` of those.
 * `scope` is where the object's own fields are read.
 */
function objectValue(
  ctx: MappingContext,
  object: Model,
  value: unknown,
  scope: ReadScope | undefined,
  stack: Model[],
): Value | undefined {
  const next = [...stack, object];
  const [name, argument] = word(value) ?? [];
  const arg = argument as Record<string, unknown>;
  const inScope = scope ?? { from: object, prefix: "" };
  switch (name) {
    case undefined: {
      const inner = mapElements(
        ctx,
        object,
        value as MappingDocument,
        inScope,
        next,
      );
      return Object.keys(inner).length ? inner : undefined;
    }
    case "$each": {
      // Inside `$each`, paths are relative to the item.
      const map = mapElements(
        ctx,
        object,
        arg.return as MappingDocument,
        inScope,
        next,
      );
      return { $each: { items: rewriteValue(arg.items), map } };
    }
    case "$if": {
      const then = objectValue(ctx, object, arg.then, scope?.then, stack);
      if (then === undefined) return undefined;
      const otherwise =
        arg.else === undefined
          ? undefined
          : objectValue(ctx, object, arg.else, scope?.else, stack);
      return {
        $when: {
          condition: rewriteCondition(arg.condition),
          then,
          ...(otherwise === undefined ? {} : { else: otherwise }),
        },
      };
    }
  }
  throw new Unwritable(`an object written from ${name}`);
}

/**
 * Report an `If` whose `else` field has no field for one of the elements its `then` fills,
 * which would leave that element out while the condition is false.
 */
function checkElse(
  ctx: MappingContext,
  prop: ModelProperty,
  value: unknown,
  source: Source,
): void {
  const [name, argument] = word(value) ?? [];
  if (name !== "$if") return;
  const { then, else: otherwise } = argument as Record<string, unknown>;
  if (otherwise === undefined || word(then) || word(otherwise)) return;
  const elseDocument = otherwise as MappingDocument;
  const child = Object.keys(then as MappingDocument).find(
    (key) => !(key in elseDocument),
  );
  const elsePath = source.scope.else?.prefix;
  if (child === undefined || elsePath === undefined) return;
  reportDiagnostic(ctx.program, {
    code: "xml-mapping-otherwise-missing-field",
    target: prop,
    format: { element: elementKey(ctx, prop), field: elsePath, child },
  });
}

/**
 * Return a list of values: the element once per value, each item the value itself (`.`),
 * with any `$transform` or `$lookup` applied to each item.
 */
function listValue(ctx: MappingContext, to: TypeShape, value: unknown): Value {
  const [name, argument] = word(value) ?? [];
  if (name === "$if") {
    const arg = argument as Record<string, unknown>;
    return {
      $when: {
        condition: rewriteCondition(arg.condition),
        then: listValue(ctx, to, arg.then),
        ...(arg.else === undefined
          ? {}
          : { else: listValue(ctx, to, arg.else) }),
      },
    };
  }
  const { path, item } = eachItem(value);
  return {
    $each: {
      items: { $field: path },
      map: singleValue(ctx.program, to.item!, item),
    },
  };
}

/**
 * Return the list field `value` reads, and `value` with that field read as the item (`.`).
 * `value` is the field, or a `$transform` or `$lookup` of it.
 */
function eachItem(value: unknown): { path: string; item: unknown } {
  const path = fieldPath(value);
  if (path !== undefined) return { path, item: { $get: "." } };
  const [name, argument] = word(value) ?? [];
  if (name === "$transform" || name === "$lookup") {
    const arg = argument as Record<string, unknown>;
    const inner = eachItem(arg.value);
    return {
      path: inner.path,
      item: { [name]: { ...arg, value: inner.item } },
    };
  }
  throw new Unwritable(`a list of values written from ${name}`);
}

/** Return a single value: an `$attachment` for an upload id, or the rewritten expression. */
function singleValue(program: Program, type: Type, value: unknown): Value {
  if (!isAttachment(program, type)) return rewriteValue(value);
  const path = fieldPath(value);
  if (path !== undefined) return { $attachment: path };
  const [name, argument] = word(value) ?? [];
  if (name === "$if") {
    const arg = argument as Record<string, unknown>;
    return {
      $when: {
        condition: rewriteCondition(arg.condition),
        then: singleValue(program, type, arg.then),
        ...(arg.else === undefined
          ? {}
          : { else: singleValue(program, type, arg.else) }),
      },
    };
  }
  throw new Unwritable(`an attachment written from ${name}`);
}

/**
 * Return the TypeSpec name of the form field at `path`, a JSON path such as `has_sites` or
 * `applicant.name`, or the path itself when no field matches.
 */
function propertyName(ctx: MappingContext, path: string): string {
  let model: Type | undefined = ctx.form;
  let name = path;
  for (const step of path.split(".")) {
    if (model?.kind !== "Model") return path;
    const prop: ModelProperty | undefined = modelProperties(model).find(
      (p) => ctx.name(p) === step,
    );
    if (!prop) return path;
    name = prop.name;
    model = prop.type;
  }
  return name;
}

/** Whether `prop` has a `@Mapping.from`, whether or not it reads a field of this form. */
function declaresSource(prop: ModelProperty): boolean {
  return prop.decorators.some(
    (d) =>
      d.definition?.name === "@from" &&
      d.definition.namespace.name === "Mapping",
  );
}
