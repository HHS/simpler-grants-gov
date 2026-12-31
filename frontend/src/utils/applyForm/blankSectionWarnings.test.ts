import type { RJSFSchema } from "@rjsf/utils";
import {
  findValidationErrors,
  processFormSchema,
} from "src/utils/applyForm/applyFormUtils";

const whenChanged = (then: RJSFSchema): RJSFSchema => ({
  if: { properties: { changed: { const: true } }, required: ["changed"] },
  then,
});

const schema: RJSFSchema = {
  type: "object",
  // A form can have one rule outside allOf.
  ...whenChanged({
    required: ["details"],
    properties: { details: { required: ["date"] } },
  }),
  properties: {
    changed: { type: "boolean" },
    details: {
      type: "object",
      properties: {
        reason: { type: "string", title: "Reason" },
        date: { type: "string", title: "Date" },
        same_email: { type: "boolean" },
        email: { type: "string", title: "Email" },
        phone: { type: "string", title: "Phone" },
        notes: { type: "string", title: "Notes" },
        former: {
          type: "object",
          properties: { last_name: { type: "string", title: "Last Name" } },
        },
      },
      allOf: [
        {
          if: {
            properties: { same_email: { const: true } },
            required: ["same_email"],
          },
          then: { required: ["phone"] },
          else: { required: ["email"] },
        },
      ],
    },
  },
  allOf: [
    whenChanged({
      required: ["details"],
      properties: { details: { required: ["reason"] } },
    }),
    whenChanged({
      properties: {
        details: {
          required: ["former"],
          properties: { former: { required: ["last_name"] } },
        },
      },
    }),
  ],
};

const reason = "/properties/details/properties/reason";
const date = "/properties/details/properties/date";
const email = "/properties/details/properties/email";
const phone = "/properties/details/properties/phone";
const notes = "/properties/details/properties/notes";
const lastName = "/properties/details/properties/former/properties/last_name";

const findMessages = (
  definition: string,
  missing: string,
  formData: object,
) => {
  const { formSchema, conditionalValidationRules } = processFormSchema(schema);
  return findValidationErrors(
    [
      {
        field: `$.${missing}`,
        message: `'${missing.split(".").at(-1) ?? ""}' is a required property`,
        type: "required",
        value: null,
      },
    ],
    definition,
    undefined,
    formSchema,
    [],
    { conditionalValidationRules, formData },
  ).map(({ formatted }) => formatted);
};

describe("required section is blank", () => {
  it.each([
    [
      "question in the section",
      reason,
      "details",
      { changed: true },
      ["Reason is required"],
    ],
    [
      "question in a nested section",
      lastName,
      "details.former",
      { changed: true, details: { reason: "Moved" } },
      ["Last Name is required"],
    ],
    [
      "form's rule outside allOf",
      date,
      "details",
      { changed: true },
      ["Date is required"],
    ],
    [
      "else in the section's own rule",
      email,
      "details",
      { changed: true },
      ["Email is required"],
    ],
    ["then in the section's own rule", phone, "details", { changed: true }, []],
    ["optional question", notes, "details", { changed: true }, []],
    ["condition doesn't match", reason, "details", { changed: false }, []],
  ])(
    "shows the warning only on required questions (%s)",
    (_case, definition, missing, formData, expected) => {
      expect(findMessages(definition, missing, formData)).toEqual(expected);
    },
  );
});
