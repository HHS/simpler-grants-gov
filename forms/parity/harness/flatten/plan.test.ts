import { describe, expect, it } from "vitest";

import {
  planFields,
  readConstraints,
  readRequired,
  type Plan,
} from "./plan.ts";

const kinds = (found: { kind: string; path: string }[]) =>
  found.map((d) => `${d.kind}: ${d.path}`);

describe("readRequired", () => {
  it.each([
    [true, "yes"],
    [false, "no"],
    ["No (per XSD; required when section is started)", "no"],
    ["Conditional (when Country = 'USA')", "conditional"],
    ["Sometimes", undefined],
  ] as const)("reads %j as %s", (text, expected) => {
    expect(readRequired(text)).toBe(expected);
  });
});

describe("readConstraints", () => {
  it("reads numeric bounds", () => {
    expect(readConstraints("minLength 1, maxLength 10")).toEqual({
      minLength: 1,
      maxLength: 10,
    });
  });

  it("reads enumeration type names", () => {
    expect(readConstraints("StateCodeDataType enumeration")).toEqual({
      enumType: "StateCodeDataType",
    });
  });

  it("reads explicit JSON choices without splitting commas inside a value", () => {
    expect(readConstraints('enum ["Application", "Other, specify"]')).toEqual({
      enum: ["Application", "Other, specify"],
    });
  });

  it.each(["enum [Application]", 'enum ["Application", 2]', "enum []"])(
    "refuses ambiguous choices: %s",
    (text) => {
      expect(readConstraints(text)).toBeUndefined();
    },
  );

  it("refuses unreadable text", () => {
    expect(readConstraints("max 10 chars")).toBeUndefined();
  });
});

describe("planFields", () => {
  const plan: Plan = {
    slug: "test",
    children: [
      {
        kind: "section",
        label: "Section",
        children: [
          {
            kind: "field",
            label: "First Name",
            dat_field: "7-04",
            required: true,
            constraints: "maxLength 35",
            json_path: "name.first_name",
            xml_path: "Form:ContactName/globLib:FirstName",
          },
          {
            kind: "field",
            label: "Odd",
            required: "Maybe",
            json_path: "odd",
            constraints: "short",
          },
        ],
      },
    ],
  };

  it("keys fields by chosen plan attribute", () => {
    expect([...planFields(plan, "xml_path").keys()]).toEqual([
      "ContactName/FirstName",
    ]);
  });

  it("marks post-populated fields", () => {
    const fields = planFields(
      {
        slug: "test",
        children: [
          {
            kind: "field",
            label: "Date Signed",
            required: false,
            json_path: "date_signed",
            post_populated: "SGG supplies the current date on submission.",
          },
          {
            kind: "field",
            label: "Title",
            required: false,
            json_path: "title",
          },
        ],
      },
      "json_path",
    );
    expect(fields.get("date_signed")?.postPopulated).toBe(true);
    expect(fields.get("title")?.postPopulated).toBeUndefined();
  });

  it("flags unreadable requiredness and constraints", () => {
    const problems: { kind: string; path: string }[] = [];
    planFields(plan, "json_path", problems);
    expect(kinds(problems)).toEqual([
      "required unreadable: odd",
      "constraints unreadable: odd",
    ]);
  });

  describe("source_bindings", () => {
    const list: Plan = {
      slug: "test",
      children: [
        {
          kind: "field",
          label: "Type of Applicant",
          required: true,
          json_path: "types[]",
          min_items: 1,
          max_items: 2,
          constraints: "ApplicantTypeCodeDataType enumeration",
          source_bindings: {
            dat: [
              { kind: "slot", path: "9-0", index: 0 },
              { kind: "slot", path: "9-1", index: 1 },
            ],
            xml: [
              { kind: "slot", path: "Form:Type1", index: 0 },
              { kind: "slot", path: "Form:Type2", index: 1 },
            ],
          },
        },
      ],
    };

    it("lists each bound row or element once, requiring the first min_items", () => {
      const fields = planFields(list, "xml_path");
      expect([...fields.keys()]).toEqual(["Type1", "Type2"]);
      expect(fields.get("Type1")).toMatchObject({
        required: "yes",
        rules: { enumType: "ApplicantTypeCodeDataType", maxOccurs: 1 },
      });
      expect(fields.get("Type2")?.required).toBe("no");
    });

    it("keys bound DAT rows by Field #", () => {
      expect([...planFields(list, "dat_field").keys()]).toEqual(["9-0", "9-1"]);
    });

    it("keeps the list whole by JSON path", () => {
      expect(
        planFields(list, "json_path").get("types[]")?.rules.maxOccurs,
      ).toBe(2);
    });
  });

  describe("also_writes", () => {
    const named: Plan = {
      slug: "test",
      children: [
        {
          kind: "field",
          label: "Assistance Listing Number",
          required: true,
          json_path: "assistanceListing",
          xml_path: "Form:CFDANumber",
          also_writes: ["Form:ProgramTitle"],
        },
      ],
    };

    it("lists each element the answer also fills as present only", () => {
      const fields = planFields(named, "xml_path");
      expect([...fields.keys()]).toEqual(["ProgramTitle", "CFDANumber"]);
      expect(fields.get("ProgramTitle")).toEqual({
        presenceOnly: true,
        rules: {},
      });
    });

    it("keys the field once by JSON path", () => {
      expect([...planFields(named, "json_path").keys()]).toEqual([
        "assistanceListing",
      ]);
    });
  });

  describe("max_items", () => {
    const repeating: Plan = {
      slug: "test",
      children: [
        { kind: "field", label: "Name", required: true, json_path: "name" },
        {
          kind: "section",
          label: "Contacts",
          max_items: 4,
          children: [
            {
              kind: "field",
              label: "Role",
              required: true,
              json_path: "contacts[].role",
            },
            {
              kind: "section",
              label: "Address",
              children: [
                {
                  kind: "field",
                  label: "City",
                  required: true,
                  json_path: "contacts[].address.city",
                },
              ],
            },
            {
              kind: "field",
              label: "Attachment",
              required: false,
              json_path: "contacts[].files[]",
              max_items: "unbounded",
            },
          ],
        },
      ],
    };
    const occurs = (path: string) =>
      planFields(repeating, "json_path").get(path)?.rules.maxOccurs;

    it("defaults to 1", () => {
      expect(occurs("name")).toBe(1);
    });

    it("inherits from the repeating section", () => {
      expect(occurs("contacts[].role")).toBe(4);
    });

    it("inherits through a section nested in the repeating one", () => {
      expect(occurs("contacts[].address.city")).toBe(4);
    });

    it("counts four indirect costs in each of five periods", () => {
      const plan: Plan = {
        slug: "budget",
        children: [
          {
            kind: "section",
            label: "Period",
            max_items: 5,
            children: [
              {
                kind: "section",
                label: "Indirect costs",
                max_items: 4,
                children: [
                  {
                    kind: "field",
                    label: "Type",
                    required: true,
                    json_path: "type",
                  },
                  {
                    kind: "field",
                    label: "Files",
                    required: false,
                    json_path: "files[]",
                    max_items: 2,
                  },
                ],
              },
            ],
          },
        ],
      };
      const fields = planFields(plan, "json_path");
      expect(fields.get("type")?.rules.maxOccurs).toBe(20);
      expect(fields.get("files[]")?.rules.maxOccurs).toBe(40);
    });

    it("allows an unbounded list in a bounded section", () => {
      expect(occurs("contacts[].files[]")).toBe("unbounded");
    });

    it("keeps fields in plan order across nested sections", () => {
      expect([...planFields(repeating, "json_path").keys()]).toEqual([
        "name",
        "contacts[].role",
        "contacts[].address.city",
        "contacts[].files[]",
      ]);
    });
  });
});
