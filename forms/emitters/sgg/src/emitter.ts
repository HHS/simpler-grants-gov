import {
  emitFile,
  resolvePath,
  type EmitContext,
  type Model,
  type ModelProperty,
} from "@typespec/compiler";
import { formIdentities } from "form-library-xml";
import { allBlocks, jsonPropertyName, mappingDocument } from "simpler-forms";

import { commonModelTarget } from "./common-model.js";
import type { SggEmitterOptions } from "./lib.js";
import { modelPriority, modelSync, ruleSchema } from "./model.js";

/**
 * Writes what scripts/sync.mjs needs to install each form into the API: whether it is
 * installed and with its XML mapping, the Grants.gov identity it is registered under, and
 * the forms that it copies answers from. One sgg.json per form, a rule-schema.json for a form
 * with any API rules, and a common-mapping.json for a form mapped into the common model,
 * beside the artifacts the `simpler-forms` and `form-library-xml` emitters write, so the
 * sync step reads files rather than the specification.
 */
export async function $onEmit(
  context: EmitContext<SggEmitterOptions>,
): Promise<void> {
  const { program, options } = context;
  const casing = options["property-casing"] ?? "preserve";
  if (program.compilerOptions.noEmit) return;

  const identities = formIdentities(program);
  const forms = allBlocks(program).filter((b) => b.kind === "form");
  const formId = new Map(forms.map((b) => [b.model as Model, b.id]));
  const commonModel = commonModelTarget(program);
  const name = (prop: ModelProperty) => jsonPropertyName(program, prop, casing);
  for (const block of forms) {
    const model = block.model as Model;
    const priority = modelPriority(program, model).map((m) => formId.get(m));
    await emitFile(program, {
      path: resolvePath(context.emitterOutputDir, `forms/${block.id}/sgg.json`),
      content: `${JSON.stringify(
        {
          sync: modelSync(program, model) ?? false,
          grantsGov: identities.get(model) ?? null,
          ...(priority.length ? { priority } : {}),
        },
        null,
        2,
      )}\n`,
    });
    const rules = ruleSchema(program, model, casing);
    if (Object.keys(rules).length)
      await emitFile(program, {
        path: resolvePath(
          context.emitterOutputDir,
          `forms/${block.id}/rule-schema.json`,
        ),
        content: `${JSON.stringify(rules, null, 2)}\n`,
      });
    const common =
      commonModel && mappingDocument(program, model, commonModel, { name });
    if (common?.root && common.document)
      await emitFile(program, {
        path: resolvePath(
          context.emitterOutputDir,
          `forms/${block.id}/common-mapping.json`,
        ),
        content: `${JSON.stringify({ root: common.document }, null, 2)}\n`,
      });
  }
}
