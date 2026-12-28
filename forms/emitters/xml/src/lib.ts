import {
  createTypeSpecLibrary,
  paramMessage,
  type JSONSchemaType,
} from "@typespec/compiler";

export interface XmlEmitterOptions {
  /** The `@Mapping.targets` members to emit, by name. */
  "mapping-targets": string[];
  /** Must match the `simpler-forms` emitter's, so rule keys name the schema's properties. */
  "property-casing"?: "preserve" | "snake";
}

const EmitterOptionsSchema: JSONSchemaType<XmlEmitterOptions> = {
  type: "object",
  additionalProperties: false,
  properties: {
    "mapping-targets": { type: "array", items: { type: "string" } },
    "property-casing": {
      type: "string",
      enum: ["preserve", "snake"],
      nullable: true,
      default: "preserve",
    },
  },
  required: ["mapping-targets"],
};

export const $lib = createTypeSpecLibrary({
  name: "form-library-xml",
  diagnostics: {
    "mapping-target-unknown": {
      severity: "error",
      messages: {
        default: paramMessage`mapping-targets names "${"name"}", which is not a member of any enum declared with @Mapping.targets (members: ${"members"}).`,
      },
    },
    "xml-mapping-collision": {
      severity: "error",
      messages: {
        default: paramMessage`Form ${"form"} is linked in both ${"first"} and ${"second"}, but writes one xml-mapping.json. Configure mapping-targets with only one of them.`,
      },
    },
    "xml-root-namespace-missing": {
      severity: "error",
      messages: {
        default: paramMessage`${"name"} is the root element of mapping ${"mapping"}, so it needs an @Xml.ns naming a member of an @Xml.nsDeclarations enum: that enum lists the namespaces the document declares.`,
      },
    },
    "xml-mapping-otherwise-missing-field": {
      severity: "error",
      messages: {
        default: paramMessage`The Else of ${"element"}'s @Mapping.from names ${"field"}, which has no field for ${"child"}, so the element would be left out while the condition is false. Name a field whose model has every field ${"element"}'s elements are filled from.`,
      },
    },
    "xml-mapping-field-out-of-scope": {
      severity: "error",
      messages: {
        default: paramMessage`The @Mapping.from on ${"element"} reads ${"field"}, which isn't in ${"scope"}: the model that ${"element"} reads its fields from. Name a field of ${"scope"}, or of an object property of it. Inside a list, that's the list item.`,
      },
    },
    "xml-mapping-unsupported": {
      severity: "error",
      messages: {
        default: paramMessage`The XML mapping can't write ${"element"} yet: it ${"reason"}.`,
      },
    },
  },
  emitter: { options: EmitterOptionsSchema },
  state: {
    xsd: {},
    form: {},
    attachment: {},
  },
} as const);

export const { reportDiagnostic, stateKeys } = $lib;
