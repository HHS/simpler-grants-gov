import {
  resolveEncodedName,
  type Enum,
  type EnumMember,
  type Model,
  type ModelProperty,
  type Program,
  type Type,
} from "@typespec/compiler";
import { getNs, isAttribute, $lib as xmlLib } from "@typespec/xml";

import { reportDiagnostic, stateKeys } from "./lib.js";
import {
  jsonPropertyName,
  mappingTargets,
  modelProperties,
  propTransform,
  resolveMapping,
  resolveMappingFrom,
  type MappingNode,
  type PropertyCasing,
} from "./simpler-forms.js";
import { typeShape } from "./xml-mapping/types.js";

/** One form's rules, in the shape `FORM_XML_TRANSFORM_RULES` takes. */
export type XmlTransformRules = Record<string, unknown>;

/**
 * `form`'s XML transform rules in `mapping`, or undefined if `form` is not linked in it.
 *
 * The rules are read off the XSD TypeSpec models and the links between them and the form --
 * `@Mapping.from` on the XSD models, or with `direction` "to", `@Mapping.to` on the form:
 *
 *   - an element's name is its `@Xml.name`, or its property name;
 *   - an element's namespace is its own `@Xml.ns`, or else its model's, which is how an XSD
 *     with `elementFormDefault="qualified"` places a locally declared element: in the
 *     namespace of the schema that declares it. `namespace` is written only where it differs
 *     from the root's, as the API expects;
 *   - the root's `@Xml.ns` names a member of an `@Xml.nsDeclarations` enum, and every member
 *     of that enum is declared on the document;
 *   - a literal-typed `@Xml.attribute` on the root is a fixed root attribute;
 *   - `@Mapping.transform` on an element is its `value_transform`, with its `params`;
 *   - an element of the root whose type is a `@GrantsGov.attachment` scalar is an attachment
 *     field, not a rule: the API writes an attachment from the upload, not the answer, and
 *     only reads attachment fields at the root.
 *
 * Rule order is load-bearing -- the API writes elements in the order of the rules -- so rules
 * follow the order the XSD TypeSpec model declares its properties in, which is the XSD's sequence, not
 * the order the form asks its questions in.
 */
export function xmlTransform(
  program: Program,
  form: Model,
  mapping: EnumMember,
  casing: PropertyCasing,
  direction: "to" | "from" = "from",
): XmlTransformRules | undefined {
  let resolved;
  if (direction === "from") {
    // These rules are keyed by the form's properties, so a wrapper element with no property
    // of its own is left out. The XML mapping format writes it; every installed form uses that.
    resolved = resolveMappingFrom(program, form, mapping)?.resolved;
  } else resolved = resolveMapping(program, form, mapping);
  if (!resolved) return undefined;
  const root = resolved.target;
  const rootNs = getNs(program, root);
  if (!rootNs) {
    reportDiagnostic(program, {
      code: "xml-root-namespace-missing",
      target: root,
      format: { name: root.name, mapping: mapping.name },
    });
    return undefined;
  }

  const rootElement = xmlName(program, root);
  const xsdUrl = program.stateMap(stateKeys.xsd).get(root) as
    string | undefined;
  const attributes = Object.fromEntries(
    modelProperties(root)
      .filter((prop) => isAttribute(program, prop))
      .flatMap((prop) => {
        const value = literalValue(prop.type);
        return value === undefined ? [] : [[xmlName(program, prop), value]];
      }),
  );

  const rules = new Rules(program, casing, rootNs.namespace);
  const attachments = resolved.children.filter((node) =>
    isAttachment(program, node),
  );
  const attachmentFields = Object.fromEntries(
    attachments.map((node) => [
      jsonPropertyName(program, node.source, casing),
      {
        xml_element: xmlName(program, node.target!),
        type: "single_with_wrapper",
        file_element: "",
      },
    ]),
  );
  return {
    _xml_config: {
      form_name: rootNs.prefix,
      namespaces: {
        default: rootNs.namespace,
        ...declaredNamespaces(program, rootNs),
      },
      ...(xsdUrl ? { xsd_url: xsdUrl } : {}),
      xml_structure: {
        root_element: rootElement,
        root_namespace_prefix: rootNs.prefix,
        ...(Object.keys(attributes).length
          ? { root_attributes: attributes }
          : {}),
      },
      ...(attachments.length ? { attachment_fields: attachmentFields } : {}),
    },
    ...rules.of(
      resolved.children.filter((node) => !attachments.includes(node)),
      root,
    ),
  };
}

/** An element `form`'s XML transform rules leave out, and why. */
export interface XmlTransformGap {
  element: string;
  reason: string;
}

/**
 * The elements `form`'s XML transform rules leave out, read from the `@Mapping.from` links of
 * every mapping it is linked in: a wrapper with no property of its own, and everything inside
 * it, or an attachment the API would write as its upload id. The XML mapping format writes
 * them all, so an installer can refuse the rules for a form they don't fully describe.
 */
export function xmlTransformGaps(
  program: Program,
  form: Model,
): XmlTransformGap[] {
  return mappingTargets(program).flatMap((mapping) => {
    const from = resolveMappingFrom(program, form, mapping);
    if (!from) return [];
    const wrappers = from.problems
      .filter((p) => p.code === "simpler-forms/mapping-from-wrapper")
      .map((p) => {
        const t = p.target as ModelProperty;
        return {
          element: t.model ? `${t.model.name}.${t.name}` : t.name,
          reason: "a wrapper with no field of its own",
        };
      });
    const attachments = (
      nodes: MappingNode[],
      root: boolean,
    ): XmlTransformGap[] =>
      nodes.flatMap((node) => {
        if (node.kind === "group") return attachments(node.children, false);
        const shape = node.target && attachmentShape(program, node.target);
        const gap = (reason: string) => [
          { element: xmlName(program, node.target!), reason },
        ];
        if (shape === "list") return gap("a list of attachments");
        // Only a single attachment at the root is written from its upload.
        if (shape === "single" && !(root && node.kind === "leaf"))
          return gap("an attachment below the root");
        return attachments(node.children, false);
      });
    return [
      ...new Map(wrappers.map((w) => [w.element, w])).values(),
      ...attachments(from.resolved.children, true),
    ];
  });
}

class Rules {
  constructor(
    private readonly program: Program,
    private readonly casing: PropertyCasing,
    private readonly defaultNamespace: string,
  ) {}

  /**
   * Rules for one level, in the target's order: one per node, and one per fixed element of
   * `model`, the level's target model, which no field fills.
   */
  of(nodes: MappingNode[], model?: Model): XmlTransformRules {
    const entries: [number, string, XmlTransformRules][] = nodes.flatMap(
      (node) => {
        const rule = this.rule(node);
        return rule
          ? [
              [
                position(node),
                jsonPropertyName(this.program, node.source, this.casing),
                rule,
              ],
            ]
          : [];
      },
    );
    const props = model ? modelProperties(model) : [];
    for (const [index, prop] of props.entries()) {
      const rule = this.fixed(prop);
      if (!rule) continue;
      // Key the rule by the element, unless a field already has that key.
      let key = jsonPropertyName(this.program, prop, this.casing);
      while (entries.some(([, used]) => used === key)) key = `_${key}`;
      entries.push([index, key, rule]);
    }
    return Object.fromEntries(
      entries.sort(([a], [b]) => a - b).map(([, key, rule]) => [key, rule]),
    );
  }

  /**
   * The rule for an element no field fills: a literal-typed element writes its value, and an
   * element whose own elements all do is a wrapper of them. Anything else has no rule.
   */
  private fixed(prop: ModelProperty): XmlTransformRules | undefined {
    if (isAttribute(this.program, prop)) return undefined;
    const value = literalValue(prop.type);
    const namespace = elementNamespace(this.program, prop);
    const transform = {
      target: xmlName(this.program, prop),
      ...(namespace && namespace.namespace !== this.defaultNamespace
        ? { namespace: namespace.prefix }
        : {}),
    };
    if (value !== undefined)
      return { xml_transform: { ...transform, static_value: String(value) } };
    const type = prop.type;
    if (type.kind !== "Model" || type.indexer) return undefined;
    const elements = modelProperties(type).filter(
      (p) => !isAttribute(this.program, p),
    );
    if (!elements.length) return undefined;
    const children = elements.map((p) => this.fixed(p));
    if (children.some((child) => !child)) return undefined;
    return {
      xml_transform: { ...transform, type: "nested_object" },
      ...this.of([], type),
    };
  }

  private rule(node: MappingNode): XmlTransformRules | undefined {
    // A group has no element of its own: its children land in the parent's.
    if (node.kind === "group") return this.of(node.children);
    const target = node.target!;
    // The API writes an attachment from the upload only for a root attachment field; as a
    // rule, it would write the upload's id.
    const attachment = attachmentShape(this.program, target);
    if (attachment) {
      reportDiagnostic(this.program, {
        code: "xml-transform-unsupported",
        target,
        format: {
          element: xmlName(this.program, target),
          reason:
            attachment === "list"
              ? "a list of attachments"
              : "an attachment below the root",
        },
      });
      return undefined;
    }
    const namespace = elementNamespace(this.program, target);
    const { name: valueTransform, params } =
      propTransform(this.program, target) ?? {};
    const transform = {
      target: xmlName(this.program, target),
      ...(node.kind === "object" ? { type: "nested_object" } : {}),
      ...(node.kind === "array" ? { type: "array" } : {}),
      ...(namespace && namespace.namespace !== this.defaultNamespace
        ? { namespace: namespace.prefix }
        : {}),
      ...(valueTransform
        ? {
            value_transform: {
              type: valueTransform,
              ...(params ? { params } : {}),
            },
          }
        : {}),
    };
    const model = typeShape(target.type).object;
    if (node.kind === "object")
      return { xml_transform: transform, ...this.of(node.children, model) };
    if (node.kind === "array" && node.children.length)
      return { xml_transform: transform, items: this.of(node.children, model) };
    return { xml_transform: transform };
  }
}

/** Whether `node` is a single element whose type is a `@GrantsGov.attachment` scalar. */
function isAttachment(program: Program, node: MappingNode): boolean {
  return (
    node.kind === "leaf" &&
    !!node.target &&
    attachmentShape(program, node.target) === "single"
  );
}

/** Whether `prop` holds an attachment, or a list of them. */
function attachmentShape(
  program: Program,
  prop: ModelProperty,
): "single" | "list" | undefined {
  const attachments = program.stateSet(stateKeys.attachment);
  const type = prop.type;
  if (type.kind === "Scalar" && attachments.has(type)) return "single";
  const item =
    type.kind === "Model" && type.indexer?.key.name === "integer"
      ? type.indexer.value
      : undefined;
  return item?.kind === "Scalar" && attachments.has(item) ? "list" : undefined;
}

/** Where a node sits in its target's sequence. A group sits where its first child does. */
function position(node: MappingNode): number {
  if (!node.target)
    return Math.min(...node.children.map(position), Number.MAX_SAFE_INTEGER);
  const model = node.target.model;
  return model ? modelProperties(model).indexOf(node.target) : 0;
}

const xmlName = (program: Program, type: Model | ModelProperty) =>
  resolveEncodedName(program, type, "application/xml");

const elementNamespace = (program: Program, prop: ModelProperty) =>
  getNs(program, prop) ?? (prop.model ? getNs(program, prop.model) : undefined);

/** Every namespace the enum that declares the root's namespace declares, by prefix. */
export function declaredNamespaces(
  program: Program,
  rootNs: { namespace: string; prefix: string },
): Record<string, string> {
  const enums = program.stateSet(xmlLib.stateKeys.nsDeclaration) as Set<Enum>;
  for (const declarations of enums) {
    const members = [...declarations.members.values()];
    if (
      !members.some(
        (m) => m.name === rootNs.prefix && m.value === rootNs.namespace,
      )
    )
      continue;
    return Object.fromEntries(members.map((m) => [m.name, String(m.value)]));
  }
  return { [rootNs.prefix]: rootNs.namespace };
}

function literalValue(type: Type): string | number | boolean | undefined {
  if (
    type.kind === "String" ||
    type.kind === "Number" ||
    type.kind === "Boolean"
  )
    return type.value;
  return undefined;
}
