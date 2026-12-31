import {
  NOT_APPLICABLE,
  type ControlElement,
  type JsonSchema,
} from "@jsonforms/core";

import { defaultRenderers } from "src/components/apply-form/jsonforms";
import UswdsUnknownRenderer from "./additional/UswdsUnknownRenderer";
import UswdsObjectRenderer from "./complex/UswdsObjectRenderer";
import UswdsCheckboxControl from "./controls/UswdsCheckboxControl";
import UswdsCheckboxGroupControl from "./controls/UswdsCheckboxGroupControl";
import UswdsSelectControl from "./controls/UswdsSelectControl";
import UswdsTextAreaControl from "./controls/UswdsTextAreaControl";
import UswdsTextControl from "./controls/UswdsTextControl";
import UswdsArrayLayout from "./layouts/UswdsArrayLayout";
import UswdsGroupLayout from "./layouts/UswdsGroupLayout";
import UswdsHorizontalLayout from "./layouts/UswdsHorizontalLayout";
import UswdsVerticalLayout from "./layouts/UswdsVerticalLayout";
import { chooseSggWidgetType } from "./sgg/chooseSggWidgetType";
import SggWidgetControl from "./sgg/SggWidgetControl";

/*
  The removal tracker: which renderer draws each kind of control. A row that resolves to
  SggWidgetControl still depends on renderers/sgg/; delete that folder once none do.
*/

const NAMES = new Map<unknown, string>([
  [UswdsVerticalLayout, "UswdsVerticalLayout"],
  [UswdsHorizontalLayout, "UswdsHorizontalLayout"],
  [UswdsGroupLayout, "UswdsGroupLayout"],
  [UswdsArrayLayout, "UswdsArrayLayout"],
  [UswdsObjectRenderer, "UswdsObjectRenderer"],
  [UswdsCheckboxControl, "UswdsCheckboxControl"],
  [UswdsCheckboxGroupControl, "UswdsCheckboxGroupControl"],
  [UswdsTextControl, "UswdsTextControl"],
  [UswdsTextAreaControl, "UswdsTextAreaControl"],
  [UswdsSelectControl, "UswdsSelectControl"],
  [UswdsUnknownRenderer, "UswdsUnknownRenderer"],
  [SggWidgetControl, "SggWidgetControl"],
]);

/** The `Widget` enum in forms/specs/ui/widgets.tsp. */
const WIDGET_NAMES = [
  "Attachment",
  "AttachmentArray",
  "Checkbox",
  "Text",
  "TextArea",
  "Radio",
  "Select",
  "MultiSelect",
  "CheckboxGroup",
  "Print",
  "PrintAttachment",
  "Budget424aSectionA",
  "Budget424aSectionB",
  "Budget424aSectionC",
  "Budget424aSectionD",
  "Budget424aSectionE",
  "Budget424aSectionF",
  "FieldList",
  "Table",
  "CollapsibleFieldList",
];

const SCHEMAS: Record<string, JsonSchema> = {
  string: { type: "string" },
  "long string": { type: "string", maxLength: 1000 },
  enum: { type: "string", enum: ["a", "b"] },
  attachment: { type: "string", format: "uuid" },
  number: { type: "number" },
  integer: { type: "integer" },
  boolean: { type: "boolean" },
  "list of enum values": {
    type: "array",
    items: { type: "string", enum: ["a", "b"] },
  },
  "list of attachments": {
    type: "array",
    items: { type: "string", format: "uuid" },
  },
  "list of strings": { type: "array", items: { type: "string" } },
  "list of objects": {
    type: "array",
    items: { type: "object", properties: { a: { type: "string" } } },
  },
  object: { type: "object", properties: { a: { type: "string" } } },
};

/** Return the renderer that wins for a control on `field`, and the SGG widget it picks. */
const winner = (fieldSchema: JsonSchema, widget?: string): string => {
  const rootSchema = {
    type: "object",
    properties: { field: fieldSchema },
  } as JsonSchema;
  const uischema: ControlElement = {
    type: "Control",
    scope: "#/properties/field",
    ...(widget ? { options: { widget } } : {}),
  };
  const ranked = defaultRenderers
    .map((entry) => ({
      entry,
      rank: entry.tester(uischema, rootSchema, { rootSchema, config: {} }),
    }))
    .filter(({ rank }) => rank !== NOT_APPLICABLE)
    .sort((a, b) => b.rank - a.rank);
  const name = NAMES.get(ranked[0]?.entry.renderer) ?? "none";
  const sggType =
    name === "SggWidgetControl"
      ? ` (${chooseSggWidgetType({ uischema, fieldSchema }) ?? "?"})`
      : "";
  return `${name}${sggType}`;
};

describe("defaultRenderers", () => {
  it("draws each type of control with the renderer in the tracker", () => {
    expect(
      Object.fromEntries(
        Object.entries(SCHEMAS).map(([type, schema]) => [type, winner(schema)]),
      ),
    ).toMatchSnapshot();
  });

  it("draws a string control that names each widget with the renderer in the tracker", () => {
    expect(
      Object.fromEntries(
        WIDGET_NAMES.map((name) => [name, winner({ type: "string" }, name)]),
      ),
    ).toMatchSnapshot();
  });

  it("pins a control to its SGG widget with a Legacy name", () => {
    expect(winner({ type: "string" }, "LegacyCheckbox")).toEqual(
      "SggWidgetControl (Checkbox)",
    );
  });
});
