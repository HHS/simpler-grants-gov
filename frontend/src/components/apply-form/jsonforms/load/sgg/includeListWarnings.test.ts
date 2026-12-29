import { buildWarningTree } from "src/utils/applyForm/applyFormUtils";
import { rebaseFieldListWarningsAfterDelete } from "src/utils/applyForm/rebaseFieldListWarningsAfterDelete";

import {
  convertJsonFormsUiSchema,
  includeListWarnings,
} from "src/components/apply-form/jsonforms/load";

const field = { type: "string" as const, title: "Phone" };
const phones = {
  type: "array" as const,
  items: { type: "object" as const, properties: { number: field } },
};
const schema = {
  properties: {
    people: {
      type: "array" as const,
      items: { type: "object" as const, properties: { name: field, phones } },
    },
    budget: { properties: { phones } },
    tags: { type: "array" as const, items: field },
  },
};
const ui = {
  type: "VerticalLayout",
  elements: ["people", "budget/properties/phones", "tags"].map((name) => ({
    type: "Control",
    scope: "#/properties/" + name,
  })),
};
const warning = (field: string) => ({
  field,
  type: "pattern",
  message: "bad pattern",
  value: "abc",
});

it.each([
  ["$.people[1].phones[2].number", "people[1]--phones[2]--number"],
  ["$.budget.phones[0].number", "budget--phones[0]--number"],
  ["$.tags[2]", "tags[2]"],
])("links the warning for %s to the indexed input", (path, htmlField) => {
  const raw = warning(path);
  const result = includeListWarnings([], [raw], schema, ui);
  expect(result[0].htmlField).toBe(htmlField);
  expect(result[0].formatted).toContain("Phone");
  expect(includeListWarnings(result, [raw], schema, ui)).toEqual(result);
});

it("ignores unknown fields", () => {
  expect(
    includeListWarnings([], [warning("$.unknown[0]")], schema, ui),
  ).toEqual([]);
});

it.each([
  [
    "$.people[1].phones",
    "$.people[1].phones[2].number",
    "$.people[1].phones[1].number",
    "people[1]--phones[1]--number",
  ],
  ["$.tags", "$.tags[2]", "$.tags[1]", "tags[1]"],
])("only shifts rows in %s", (fieldListPath, path, field, htmlField) => {
  const other = warning("$.people[0].phones[1].number");
  const rawErrors = includeListWarnings(
    [],
    [other, warning(field), warning(path)],
    schema,
    ui,
  );
  expect(
    rebaseFieldListWarningsAfterDelete({
      rawErrors,
      fieldListPath,
      deletedEntryIndex: 1,
    }),
  ).toEqual([rawErrors[0], expect.objectContaining({ field, htmlField })]);
});

it("uses the list title for plain values and hides the pattern", () => {
  const tags = {
    title: "Tag",
    type: "array" as const,
    items: { type: "string" as const },
  };
  const [result] = includeListWarnings(
    [],
    [warning("$.tags[1]")],
    { properties: { tags } },
    ui,
  );
  expect(result.formatted).toBe("Tag is in the wrong format.");
});
it.each([{ enum: ["x"] }, { format: "uuid" }])(
  "leaves aggregate controls alone (%o)",
  (item) => {
    const tags = {
      type: "array" as const,
      items: { type: "string" as const, ...item },
    };
    expect(
      includeListWarnings(
        [],
        [warning("$.tags[0]")],
        { properties: { tags } },
        ui,
      ),
    ).toEqual([]);
  },
);
it("skips rows and fields omitted from the layout", () => {
  const detail = { type: "Control", scope: "#/properties/name" };
  const people = {
    type: "Control",
    scope: "#/properties/people",
    options: { detail },
  };
  expect(
    includeListWarnings(
      [],
      [warning("$.tags[1]"), warning("$.people[1].phones[0].number")],
      schema,
      people,
    ),
  ).toEqual([]);
});

it("keeps the top-level warning and recovers the three missing paths", () => {
  const warnings = [
    "$.people[1].name",
    "$.people[1].phones[0].number",
    "$.budget.phones[0].number",
    "$.tags[1]",
  ].map(warning);
  const { uiSchema } = convertJsonFormsUiSchema(ui, schema);
  const formatted = buildWarningTree(uiSchema, null, warnings, schema);
  const result = includeListWarnings(formatted, warnings, schema, ui);
  expect(result.map((w) => w.htmlField).sort()).toEqual([
    "budget--phones[0]--number",
    "people[1]--name",
    "people[1]--phones[0]--number",
    "tags[1]",
  ]);
  expect(result).toContain(formatted[0]);
});
