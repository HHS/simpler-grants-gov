import type { Model, Program, Type } from "@typespec/compiler";
import { jsonPropertyName, modelProperties } from "simpler-forms";

import { AttachmentConditions } from "./attachments.js";
import type { SyncOptions } from "./decorators.js";
import { Formulas, type Scope } from "./formulas/index.js";
import { stateKeys } from "./lib.js";

/** `@Sgg.sync`'s options, or undefined when sync does not install this form. */
export const modelSync = (p: Program, model: Model) =>
  p.stateMap(stateKeys.sync).get(model) as SyncOptions | undefined;

/** The forms that `model` copies answers from, highest priority first, from `@Sgg.priority`. */
export const modelPriority = (p: Program, model: Model) =>
  (p.stateMap(stateKeys.priority).get(model) as Model[] | undefined) ?? [];

/** Whether `type` is an `@Sgg.attachment` question, or a scalar that extends one. */
function isAttachment(p: Program, type: Type): boolean {
  for (
    let scalar = type.kind === "Scalar" ? type : undefined;
    scalar;
    scalar = scalar.baseScalar
  )
    if (p.stateSet(stateKeys.attachment).has(scalar)) return true;
  return false;
}

/**
 * Rules follow the emitted answer paths and property names, including snake casing.
 * The schema records attachment ownership, pre- or post-population rules, and
 * calculations. A list of objects uses `gg_type: "array"` so the API applies its rules
 * per item. An attachment rule's `when` is the XML mapping's condition on its field
 * (`AttachmentConditions`).
 */
export function ruleSchema(
  p: Program,
  model: Model,
  casing: "preserve" | "snake",
): Record<string, unknown> {
  const formulas = new Formulas(p, model, casing);
  const attachments = new AttachmentConditions(p, model, (prop) =>
    jsonPropertyName(p, prop, casing),
  );
  return modelRules(p, model, casing, formulas, attachments, [
    { model, place: { at: [], inList: false } },
  ]);
}

function modelRules(
  p: Program,
  model: Model,
  casing: "preserve" | "snake",
  formulas: Formulas,
  attachments: AttachmentConditions,
  scopes: Scope[],
): Record<string, unknown> {
  const { place } = scopes.at(-1)!;
  const rules: Record<string, unknown> = {};
  for (const prop of modelProperties(model)) {
    const name = jsonPropertyName(p, prop, casing);
    const here = {
      at: [...place.at, name],
      inList: place.inList,
      list: place.list,
    };
    const type = prop.type;
    const array = type.kind === "Model" && type.indexer?.key.name === "integer";
    const item = array ? type.indexer!.value : type;
    const fieldRules: Record<string, unknown> = {};
    const pre = p.stateMap(stateKeys.prePopulation).get(prop);
    const post = p.stateMap(stateKeys.postPopulation).get(prop);
    if (pre) fieldRules.gg_pre_population = { rule: pre };
    if (post) fieldRules.gg_post_population = { rule: post };
    if (isAttachment(p, item)) {
      formulas.rejectAttachment(prop, here);
      rules[name] = {
        ...fieldRules,
        gg_validation: { rule: "attachment", ...attachments.when(prop, here) },
      };
      continue;
    }
    Object.assign(fieldRules, formulas.rules(prop, here));
    if (item.kind === "Model" && !scopes.some((s) => s.model === item)) {
      const inner = modelRules(p, item, casing, formulas, attachments, [
        ...scopes,
        {
          model: item,
          place: {
            at: here.at,
            inList: here.inList || array,
            list: array ? here.at : here.list,
          },
        },
      ]);
      if (Object.keys(inner).length)
        Object.assign(
          fieldRules,
          array ? { gg_type: "array", ...inner } : inner,
        );
    }
    if (Object.keys(fieldRules).length) rules[name] = fieldRules;
  }
  return rules;
}
