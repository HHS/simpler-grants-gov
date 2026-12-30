import {
  createTypeSpecLibrary,
  paramMessage,
  type JSONSchemaType,
} from "@typespec/compiler";

export interface SggEmitterOptions {
  /** Must match the `simpler-forms` emitter's, so rule schema keys name the schema's properties. */
  "property-casing"?: "preserve" | "snake";
}

/**
 * A TypeSpec library of its own, rather than a plugin registered with `simpler-forms`.
 *
 * The compiler already supports listing several libraries in `tspconfig.yaml`, each with
 * its own decorators, diagnostics, state and emitter, so a plugin interface in the core
 * would duplicate a mechanism that exists. It also keeps the dependency one-directional:
 * this package reads the core's public API and the core knows nothing about it.
 */
export const $lib = createTypeSpecLibrary({
  name: "simpler-forms-sgg",
  // Pins the diagnostic short name independent of the package name, so moving this
  // into an npm scope later leaves every `#suppress "sgg/<rule>"` working.
  alias: "sgg",
  diagnostics: {
    "invalid-population-target": {
      severity: "error",
      messages: {
        default: paramMessage`The ${"rule"} provider cannot populate ${"name"}'s type. Use a text answer, or a date answer for current_date or competition_closing_date.`,
      },
    },
    "conflicting-population": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} has both @Sgg.prePopulate and @Sgg.postPopulate. Use one or the other.`,
      },
    },
    "duplicate-population": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} has more than one @Sgg.${"phase"}Populate. Keep one rule for this answer.`,
      },
    },
    "sgg-not-a-form": {
      severity: "error",
      messages: {
        default: paramMessage`@Sgg.${"decorator"} applies to a form, and ${"name"} has no @Meta.form.`,
      },
    },
    "invalid-instructions": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} has @Sgg.sync instructions "${"value"}", which is not a UUID: it names the form instruction record the API serves.`,
      },
    },
    "sync-without-identity": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} has @Sgg.sync but no @GrantsGov.form, so it cannot be installed: the API registers a form under its Grants.gov short form name and version.`,
      },
    },
    "sync-xml-transform-removed": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} installs its XML as transform rules, which form-library-xml doesn't write. Use @Sgg.sync(#{ xml: "mapping" }).`,
      },
    },
    "unsupported-formula": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} isn't calculated by the API: ${"reason"}.`,
      },
    },
    "priority-form-not-synced": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"}'s @Sgg.priority lists ${"form"}, which has no @Sgg.sync, so the API has no such form to copy from.`,
      },
    },
    "priority-form-without-common-model": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"}'s @Sgg.priority lists ${"form"}, which has no @Mapping.for model for the common model, so it has no answers to copy.`,
      },
    },
    "common-model-mismatch": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} ${"reason"} in the common model's ${"model"}. Shape each model that a form maps into the common model like the part of the common model that it fills.`,
      },
    },
    "common-model-empty-object": {
      severity: "error",
      messages: {
        default: paramMessage`${"path"} doesn't copy any fields into the common model. Add a @Mapping.from to each field of its model, like Common.Name.`,
      },
    },
    "common-model-source-name": {
      severity: "error",
      messages: {
        default: paramMessage`The common model source is named ${"name"}, but the API reads it as common. Name the property common.`,
      },
    },
    "prefill-without-priority": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} copies an answer from Sources.common, but its form has no @Sgg.priority, so the API has no forms to copy from.`,
      },
    },
    "conflicting-formula": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} has both @Populate.value and @Sgg.${"phase"}Populate. Use one or the other.`,
      },
    },
    "attachment-condition-unsupported": {
      severity: "warning",
      messages: {
        default: paramMessage`${"name"}'s attachment rule has no condition, so the submission ZIP includes the file whenever it's uploaded, even when the XML leaves it out: ${"reason"}.`,
      },
    },
  },
  state: {
    sync: {},
    attachment: {},
    prePopulation: {},
    postPopulation: {},
    priority: {},
    commonModel: {},
  },
  emitter: {
    options: {
      type: "object",
      additionalProperties: false,
      properties: {
        "property-casing": {
          type: "string",
          enum: ["preserve", "snake"],
          nullable: true,
          default: "preserve",
        },
      },
      required: [],
    } as JSONSchemaType<SggEmitterOptions>,
  },
} as const);

export const { reportDiagnostic, createDiagnostic, stateKeys } = $lib;
