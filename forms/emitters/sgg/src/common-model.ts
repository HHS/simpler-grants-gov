import type {
  EnumMember,
  Model,
  ModelProperty,
  Program,
  Type,
} from "@typespec/compiler";
import { allBlocks, mappingDocument, modelProperties } from "simpler-forms";

import { reportDiagnostic, stateKeys } from "./lib.js";
import { modelSync } from "./model.js";

/** The common model source, from `@Sgg.commonModel`: the property and its mapping target. */
export function commonModelSource(
  p: Program,
): { source: ModelProperty; mapping: EnumMember } | undefined {
  const [entry] = p.stateMap(stateKeys.commonModel).entries();
  return (
    entry && {
      source: entry[0] as ModelProperty,
      mapping: entry[1] as EnumMember,
    }
  );
}

/** The model that each form maps into the common model, and its mapping, keyed by the form. */
export function commonModelRoots(
  p: Program,
  mapping: EnumMember,
): Map<Model, { root: Model; document: Record<string, unknown> }> {
  const roots = new Map<
    Model,
    { root: Model; document: Record<string, unknown> }
  >();
  for (const block of allBlocks(p)) {
    if (block.kind !== "form") continue;
    const form = block.model as Model;
    const { root, document } = mappingDocument(p, form, mapping, {
      name: (prop) => prop.name,
    });
    if (root) roots.set(form, { root, document: document ?? {} });
  }
  return roots;
}

/**
 * Check the common model source, each form's mapping into it, and each `@Sgg.priority`: a
 * listed form is installed and maps into the common model.
 */
export function checkCommonModel(p: Program): void {
  const common = commonModelSource(p);
  const roots = common ? commonModelRoots(p, common.mapping) : new Map();
  if (common) {
    if (common.source.name !== "common")
      reportDiagnostic(p, {
        code: "common-model-source-name",
        target: common.source,
        format: { name: common.source.name },
      });
    const shape = common.source.type;
    for (const { root, document } of roots.values()) {
      if (shape.kind === "Model") checkShape(p, root, shape);
      for (const path of emptyObjects(document))
        reportDiagnostic(p, {
          code: "common-model-empty-object",
          target: root,
          format: { path: `${root.name}.${path}` },
        });
    }
  }
  for (const [target, forms] of p.stateMap(stateKeys.priority)) {
    const form = target as Model;
    for (const listed of forms as Model[]) {
      const format = { name: form.name, form: listed.name };
      if (!modelSync(p, listed))
        reportDiagnostic(p, {
          code: "priority-form-not-synced",
          target: form,
          format,
        });
      else if (!roots.has(listed))
        reportDiagnostic(p, {
          code: "priority-form-without-common-model",
          target: form,
          format,
        });
    }
  }
}

/**
 * Report each property of `mapped`, a model that a form maps into the common model, that
 * `common` doesn't have with the same shape: a field or an object, or a list of either.
 * `mapped` fills part of the common model, so `common` can have more properties.
 */
function checkShape(
  p: Program,
  mapped: Model,
  common: Model,
  seen = new Set<Model>(),
) {
  if (seen.has(mapped)) return;
  seen.add(mapped);
  const expected = new Map(modelProperties(common).map((c) => [c.name, c]));
  for (const prop of modelProperties(mapped)) {
    const match = expected.get(prop.name);
    const mine = shape(prop.type);
    const theirs = match && shape(match.type);
    if (!theirs || mine.kind !== theirs.kind || mine.list !== theirs.list) {
      reportDiagnostic(p, {
        code: "common-model-mismatch",
        target: prop,
        format: {
          name: prop.name,
          model: common.name,
          reason: match
            ? "isn't the same kind of answer as its property"
            : "has no property",
        },
      });
      continue;
    }
    if (mine.kind === "object" && theirs.kind === "object")
      checkShape(p, mine.model, theirs.model, seen);
  }
}

/**
 * The paths in a common mapping document whose value is an empty object. `mappingDocument`
 * writes `{}` for an object property when none of its type's fields has a `@Mapping.from`.
 */
function emptyObjects(
  document: Record<string, unknown>,
  prefix = "",
): string[] {
  return Object.entries(document).flatMap(([key, value]) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    const path = prefix ? `${prefix}.${key}` : key;
    const fields = value as Record<string, unknown>;
    if (!Object.keys(fields).length) return [path];
    return Object.keys(fields).some((k) => k.startsWith("$"))
      ? []
      : emptyObjects(fields, path);
  });
}

type Shape =
  | { kind: "object"; model: Model; list: boolean }
  | { kind: "field"; list: boolean };

/** Whether a property's type is an object or a field, and whether it's a list of them. */
function shape(type: Type, list = false): Shape {
  if (type.kind === "Model" && type.indexer?.key.name === "integer")
    return shape(type.indexer.value, true);
  return type.kind === "Model" && !type.indexer
    ? { kind: "object", model: type, list }
    : { kind: "field", list };
}

/** The common model's mapping target, for the emitter. */
export const commonModelTarget = (p: Program) => commonModelSource(p)?.mapping;
