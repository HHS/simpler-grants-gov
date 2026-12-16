import type { UISchemaElement } from "@jsonforms/core";

import {
  formOutline,
  sectionId,
  sectionName,
} from "src/components/apply-form/jsonforms/load";

describe("sectionName", () => {
  it("slugs a label into a stable section name", () => {
    expect(sectionName("Section A: Budget Summary")).toEqual(
      "section-a-budget-summary",
    );
  });
});

describe("sectionId", () => {
  it("returns the id the form's navigation links to", () => {
    expect(sectionId("Where & Who")).toEqual("form-section-where-who");
  });
});

describe("formOutline", () => {
  it("lists the labeled groups in order, without the root or unlabeled layouts", () => {
    const uischema = {
      type: "Group",
      label: "The Form Itself",
      elements: [
        { type: "Control", scope: "#/properties/title" },
        {
          type: "Group",
          label: "Applicant",
          elements: [{ type: "Group", label: "Address", elements: [] }],
        },
        {
          type: "VerticalLayout",
          elements: [{ type: "Group", label: "Budget", elements: [] }],
        },
        { type: "Group", elements: [] },
      ],
    } as UISchemaElement;

    expect(formOutline(uischema)).toEqual([
      { id: "form-section-applicant", label: "Applicant" },
      { id: "form-section-address", label: "Address" },
      { id: "form-section-budget", label: "Budget" },
    ]);
  });
});
