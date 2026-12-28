import {
  generateXml,
  type Condition,
  type XmlMapping,
} from "form-library-xml/runtime";
import { describe, expect, it } from "vitest";

import { xmlMappingCodes, xmlMappingFields } from "./xmlMapping.ts";
import { xmlTransformFields } from "./xmlTransform.ts";

describe("xmlMappingFields", () => {
  const mapping = {
    format: "xml-mapping",
    namespaces: { default: "urn:f", f: "urn:f", lib: "urn:lib" },
    root: {
      Form: {
        "@f:FormVersion": { $const: "1.0" },
        Title: { $field: "title" },
        Person: {
          $each: {
            items: { $field: "people" },
            map: {
              Profile: {
                PersonName: { "lib:FirstName": { $field: "name.first_name" } },
                Agrees: {
                  $transform: {
                    name: "boolean_to_yes_no",
                    value: { $field: "agrees" },
                  },
                },
                Sketch: { File: { $attachment: "sketch" } },
              },
            },
          },
        },
      },
    },
  };

  it("pairs each value's JSON path with its element path", () => {
    expect([...xmlMappingFields(mapping).byLink.keys()]).toEqual([
      "title -> Title",
      "people[].name.first_name -> Person/Profile/PersonName/FirstName",
      "people[].agrees -> Person/Profile/Agrees",
      "people[].sketch -> Person/Profile/Sketch/File",
    ]);
  });

  it("compares scalar attachment and value lists at their repeated leaves", () => {
    const lists = {
      root: {
        Form: {
          Attachments: {
            "att:AttachedFile": {
              $each: {
                items: { $field: "attachments" },
                map: { $attachment: "." },
              },
            },
          },
          Code: {
            $each: { items: { $field: "codes" }, map: { $field: "." } },
          },
        },
      },
    };
    expect([...xmlMappingFields(lists).byLink.keys()]).toEqual([
      "attachments[] -> Attachments/AttachedFile",
      "codes[] -> Code",
    ]);
  });

  it("links each selected option to the element the writer emits for it", () => {
    const role = (value: string): Condition => ({
      field: "roles",
      operator: "contains",
      value,
    });
    const active: Condition = {
      field: "active",
      operator: "equals",
      value: true,
    };
    const then = { $const: "Y: Yes" };
    const options: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Form: {
          Person: {
            $each: {
              items: { $field: "people" },
              map: {
                Lead: { $when: { condition: role("A"), then } },
                Partner: {
                  $when: { condition: { all: [active, role("B")] }, then },
                },
              },
            },
          },
        },
      },
    };
    const write = (roles: string[], active: boolean) =>
      generateXml(options, { people: [{ active, roles }] });
    expect(write(["A"], true)).toContain("<f:Lead>Y: Yes</f:Lead>");
    expect(write(["B"], true)).toContain("<f:Partner>Y: Yes</f:Partner>");
    expect(write(["B"], true)).not.toContain("<f:Lead>");
    expect(write(["B"], false)).not.toContain("<f:Partner>");
    expect([...xmlMappingFields(options).byLink.keys()]).toEqual([
      "people[].roles[] -> Person/Lead",
      "people[].roles[] -> Person/Partner",
    ]);
  });

  it("does not count a guard as a mapped answer", () => {
    const role = { field: "roles", operator: "contains", value: "A" };
    const other = { field: "types", operator: "contains", value: "B" };
    const then = { $const: "Y: Yes" };
    const guarded = {
      root: {
        Form: {
          Name: { $when: { condition: role, then: { $field: "name" } } },
          Either: { $when: { condition: { any: [role, other] }, then } },
          Both: { $when: { condition: { all: [role, other] }, then } },
          Excluded: { $when: { condition: { not: role }, then } },
          Fallback: {
            $when: { condition: role, then, else: { $field: "fallback" } },
          },
        },
      },
    };
    expect([...xmlMappingFields(guarded).byLink.keys()]).toEqual([
      "name -> Name",
      "fallback -> Fallback",
    ]);
  });

  it("reads a list's entry or range of entries as its repeated item", () => {
    const entries = {
      root: {
        Form: {
          Code1: { $field: "codes[0]" },
          Code2: { $field: "codes[-1]" },
          PrimarySite: { Name: { $field: "sites[0].name" } },
          OtherSite: {
            $each: {
              items: { $field: "sites[1:]" },
              map: { Name: { $field: "name" } },
            },
          },
        },
      },
    };
    expect([...xmlMappingFields(entries).byLink.keys()]).toEqual([
      "codes[] -> Code1",
      "codes[] -> Code2",
      "sites[].name -> PrimarySite/Name",
      "sites[].name -> OtherSite/Name",
    ]);
  });

  it("reads a required element's field at the element", () => {
    const required = {
      root: {
        Form: { DateReceived: { $required: { $field: "date_received" } } },
      },
    };
    expect([...xmlMappingFields(required).byLink.keys()]).toEqual([
      "date_received -> DateReceived",
    ]);
  });

  it("keeps the parent list path when an inner list reads the current item", () => {
    const lists = {
      root: {
        Form: {
          Row: {
            $each: {
              items: { $field: "rows" },
              map: {
                Code: {
                  $each: { items: { $field: "." }, map: { $field: "." } },
                },
              },
            },
          },
        },
      },
    };
    expect([...xmlMappingFields(lists).byLink.keys()]).toEqual([
      "rows[][] -> Row/Code",
    ]);
  });

  it("flattens the same fields an XML transform with the same elements does", () => {
    const rules = {
      title: { xml_transform: { target: "Title" } },
      people: {
        xml_transform: { target: "Person", type: "array" },
        items: {
          name: {
            xml_transform: { target: "PersonName", type: "nested_object" },
            first_name: { xml_transform: { target: "FirstName" } },
          },
        },
      },
    };
    const flat = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Form: {
          Title: { $field: "title" },
          Person: {
            $each: {
              items: { $field: "people" },
              map: { PersonName: { FirstName: { $field: "name.first_name" } } },
            },
          },
        },
      },
    };
    expect([...xmlMappingFields(flat).byLink.keys()]).toEqual([
      ...xmlTransformFields(rules).byLink.keys(),
    ]);
  });
});

describe("xmlMappingCodes", () => {
  const mapping = {
    format: "xml-mapping",
    namespaces: { default: "urn:f", f: "urn:f" },
    root: {
      Form: {
        Review: {
          $match: {
            value: { $field: "review" },
            case: { "a. Available": "Available" },
          },
        },
        Kind: {
          $match: {
            value: { $field: "kind" },
            case: { "Funding Request": "FundingRequest" },
            default: { $field: "kind" },
          },
        },
        Site: {
          $each: {
            items: { $field: "sites" },
            map: {
              Size: {
                $match: {
                  value: { $field: "size" },
                  case: { Large: "L" },
                  default: "M",
                },
              },
            },
          },
        },
      },
    },
  };
  const codes = xmlMappingCodes(mapping);

  it.each([
    ["review", "a. Available", "Available"],
    ["review", "b. Other", undefined],
    ["kind", "Funding Request", "FundingRequest"],
    ["kind", "Plan", "Plan"],
    ["sites[].size", "Large", "L"],
    ["sites[].size", "Small", "M"],
  ])("writes %s answer %j as %j", (path, answer, code) => {
    expect(codes.get(path)?.(answer)).toBe(code);
  });
});
