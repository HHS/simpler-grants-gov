import { mkdtemp, readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, NodeHost } from "@typespec/compiler";
import Ajv from "ajv/dist/2020.js";
import { beforeAll, describe, expect, it } from "vitest";

import {
  generateXml,
  type AttachmentInfo,
  type XmlMapping,
} from "../src/runtime/index.js";
import { steps } from "../src/runtime/paths.js";

const FORMS_ROOT = fileURLToPath(new URL("../../..", import.meta.url));

let outputDir: string;

beforeAll(async () => {
  outputDir = await mkdtemp(path.join(tmpdir(), "form-library-xml-"));
  const program = await compile(
    NodeHost,
    path.join(FORMS_ROOT, "specs/main.tsp"),
    {
      emit: ["form-library-xml"],
      options: {
        "form-library-xml": {
          "emitter-output-dir": outputDir,
          "mapping-targets": ["grantsGovXml"],
          "property-casing": "snake",
        },
      },
    },
  );
  expect(program.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
}, 60_000);

const mappingOf = async (form: string) =>
  JSON.parse(
    await readFile(
      path.join(outputDir, `forms/${form}/xml-mapping.json`),
      "utf8",
    ),
  ) as XmlMapping;

const fixture = (name: string) =>
  readFile(fileURLToPath(new URL(`fixtures/${name}`, import.meta.url)), "utf8");

const schemaValidator = async () =>
  new Ajv().compile(
    JSON.parse(
      await readFile(
        fileURLToPath(
          new URL("../schema/xml-mapping.schema.json", import.meta.url),
        ),
        "utf8",
      ),
    ),
  );

/** Expect `mapping` to match schema/xml-mapping.schema.json. */
const expectValid = async (mapping: XmlMapping) => {
  const validate = await schemaValidator();
  validate(mapping);
  expect(validate.errors ?? []).toEqual([]);
};

const ADDITIONAL_LOCATIONS = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const ADDITIONAL_LOCATIONS_FILE: AttachmentInfo = {
  fileName: "additional_locations.pdf",
  mimeType: "application/pdf",
  fileLocation: "additional_locations.pdf",
  hashValue: "aeB1+6gdFwih51ijIRn3b8QYn24=",
};

/**
 * Each fixture is the API's snapshot for the hand-written form, in
 * `api/tests/src/services/xml_generation/snapshots/`, and each response the data that test
 * generates it from. The emitted mapping writes the same document.
 */
describe("generateXml", () => {
  it("writes the API's Key Contacts snapshot", async () => {
    const xml = generateXml(await mappingOf("key-contacts"), {
      applicant_organization_name: "Acme Corporation",
      key_contacts: [
        {
          project_role: "Principal Investigator",
          name: { prefix: "Dr.", first_name: "Jane", last_name: "Smith" },
          title: "Senior Researcher",
          address: {
            street1: "123 Main Street",
            city: "Washington",
            state: "DC: District of Columbia",
            zip_code: "20001",
            country: "USA: UNITED STATES",
          },
          phone: "2025550100",
          email: "jane.smith@acme.org",
        },
      ],
    });
    expect(xml).toEqual(await fixture("key-contacts.xml"));
  });

  // GlobalLibrary's address puts State and Province in an `xs:choice`.
  it("writes State only for a US address and Province only for any other country", async () => {
    const contact = (address: Record<string, string>) => ({
      project_role: "Principal Investigator",
      name: { first_name: "Jane", last_name: "Smith" },
      address: { street1: "1 Main Street", city: "Springfield", ...address },
      phone: "2025550100",
      email: "jane.smith@example.org",
    });
    const xml = generateXml(await mappingOf("key-contacts"), {
      applicant_organization_name: "Acme Corporation",
      key_contacts: [
        contact({
          country: "CAN: CANADA",
          state: "IL: Illinois",
          province: "Ontario",
        }),
        contact({
          country: "USA: UNITED STATES",
          state: "IL: Illinois",
          province: "Ontario",
          zip_code: "62701",
        }),
      ],
    });
    const [canada, usa] = xml.split("</Key_Contacts_2_0:RoleOnProject>");
    expect(canada).toContain("<globLib:Province>Ontario</globLib:Province>");
    expect(canada).not.toContain("<globLib:State>");
    expect(usa).toContain("<globLib:State>IL: Illinois</globLib:State>");
    expect(usa).not.toContain("<globLib:Province>");
  });

  it("writes the API's Performance Sites snapshot", async () => {
    const usSite = {
      submitting_as_individual: false,
      organization_name: "Example University",
      uei: "ABCDEFGHIJ12",
      address: {
        street1: "123 Research Blvd",
        street2: "Suite 400",
        city: "Science City",
        county: "Grant County",
        state: "CA: California",
        country: "USA: UNITED STATES",
        zip_code: "90210-1234",
      },
      congressional_district: "CA-033",
    };
    const internationalSite = {
      submitting_as_individual: false,
      organization_name: "International Research Institute",
      address: {
        street1: "10 Rue de la Paix",
        city: "Paris",
        country: "FRA: FRANCE",
      },
    };
    const individualSite = {
      submitting_as_individual: true,
      address: {
        street1: "456 Main St",
        city: "Springfield",
        country: "USA: UNITED STATES",
        zip_code: "12345-6789",
        state: "IL: Illinois",
      },
      congressional_district: "IL-013",
    };
    const xml = generateXml(
      await mappingOf("performance-sites"),
      {
        primary_site: usSite,
        additional_sites: [internationalSite, individualSite],
        additional_locations_attachment: ADDITIONAL_LOCATIONS,
      },
      {
        attachment: (id) =>
          id === ADDITIONAL_LOCATIONS ? ADDITIONAL_LOCATIONS_FILE : undefined,
      },
    );
    expect(xml).toEqual(await fixture("performance-sites.xml"));
  });

  // Project Narrative is representative of the three narrative attachment lists.
  // The API's SF-424 Short snapshot only has the box checked, so these XML fixtures come from
  // the API's XMLGenerationService for the generated form, with the box checked and not.
  describe("SF-424 Short item 8, filled from item 7 when the box is checked", () => {
    it("writes ContactPersonGroup as a $when over items 7 and 8", async () => {
      const mapping = await mappingOf("sf424-short");
      const root = mapping.root as Record<string, Record<string, unknown>>;
      expect(root.SF424_Short_3_0.ContactPersonGroup).toEqual(
        JSON.parse(
          await fixture("sf424-short-contact-person.xml-mapping.json"),
        ),
      );
    });

    it.each([
      { box: "unchecked", same: false, xml: "sf424-short.xml" },
      { box: "checked", same: true, xml: "sf424-short-same-as-director.xml" },
    ])("writes the API's XML with the box $box", async ({ same, xml }) => {
      const response = JSON.parse(await fixture("sf424-short.response.json"));
      response.contacts.point_of_contact.same_as_project_director = same;
      // The fixture ends with a newline; the document doesn't.
      expect(generateXml(await mappingOf("sf424-short"), response)).toEqual(
        (await fixture(xml)).trimEnd(),
      );
    });
  });

  describe("Project Narrative attachment list", () => {
    it("writes the API's Project Narrative snapshot", async () => {
      const id = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
      const xml = generateXml(
        await mappingOf("project-narrative"),
        { attachments: [id] },
        {
          attachment: () => ({
            fileName: "project_narrative.pdf",
            mimeType: "application/pdf",
            fileLocation: "project_narrative.pdf",
            hashValue: "aeB1+6gdFwih51ijIRn3b8QYn24=",
          }),
        },
      );
      expect(xml).toEqual(await fixture("project-narrative.xml"));
    });

    it("writes every attachment in answer order", async () => {
      const xml = generateXml(
        await mappingOf("project-narrative"),
        { attachments: ["second", "first"] },
        {
          attachment: (id) => ({
            fileName: `${id}.pdf`,
            mimeType: "application/pdf",
            fileLocation: `${id}.pdf`,
            hashValue: "aeB1+6gdFwih51ijIRn3b8QYn24=",
          }),
        },
      );
      expect(xml.match(/<att:AttachedFile>/g)).toHaveLength(2);
      expect(xml.indexOf("second.pdf")).toBeLessThan(xml.indexOf("first.pdf"));
      expect(xml).not.toContain("<att:AttachedFile>second</att:AttachedFile>");
    });

    it("rejects an attachment absent from metadata", async () => {
      const mapping = await mappingOf("project-narrative");
      expect(() => generateXml(mapping, { attachments: ["missing"] })).toThrow(
        /no attachment with id missing/,
      );
    });

    it("does not invent an uploaded file for an empty answer", async () => {
      const mapping = await mappingOf("project-narrative");
      for (const data of [{}, { attachments: [] }])
        expect(generateXml(mapping, data)).not.toContain("<att:AttachedFile>");
    });
  });

  it("writes each person's attachments inside their profile", async () => {
    const person = (sketch: string) => ({
      name: { first_name: "Ada", last_name: "Lovelace" },
      address: {
        street1: "1 Main St",
        city: "Town",
        country: "USA: UNITED STATES",
      },
      phone: "2025550100",
      email: "ada@example.org",
      project_role: "PD/PI",
      biographical_sketch: sketch,
    });
    const xml = generateXml(
      await mappingOf("rr-key-person"),
      {
        principal_investigator: person("pi"),
        senior_key_persons: [person("kp")],
      },
      {
        attachment: (id) => ({
          fileName: `${id}.pdf`,
          mimeType: "application/pdf",
          fileLocation: `${id}.pdf`,
          hashValue: "hash",
        }),
      },
    );
    expect(xml).toMatch(
      /<RR_KeyPerson_3_0:KeyPerson>\s*<RR_KeyPerson_3_0:Profile>[\s\S]*<RR_KeyPerson_3_0:BioSketchsAttached>\s*<RR_KeyPerson_3_0:BioSketchAttached>\s*<att:FileName>kp\.pdf<\/att:FileName>/,
    );
    expect(xml).toContain("<att:FileName>pi.pdf</att:FileName>");
  });

  it("leaves out elements with nothing to write", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Wrapper: { Inner: { $field: "missing" } },
          Present: { $field: "here" },
        },
      },
    };
    expect(generateXml(mapping, { here: "yes" })).toEqual(
      `<?xml version='1.0' encoding='utf-8'?>\n<f:Root xmlns:f="urn:f">\n  <f:Present>yes</f:Present>\n</f:Root>`,
    );
  });

  it("writes `then` or `else` as `when`'s condition holds", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Kind: {
            $when: {
              condition: { field: "type", operator: "equals", value: "a" },
              then: { $const: "Alpha" },
              else: { $const: "Other" },
            },
          },
        },
      },
    };
    expect(generateXml(mapping, { type: "a" })).toContain(
      "<f:Kind>Alpha</f:Kind>",
    );
    expect(generateXml(mapping, { type: "b" })).toContain(
      "<f:Kind>Other</f:Kind>",
    );
  });

  it("writes the `case` entry a value matches, keyed as JSON writes it", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Individual: {
            $match: {
              value: { $field: "individual" },
              case: { true: "Y: Yes", false: "N: No" },
            },
          },
          Kind: {
            $match: {
              value: { $field: "kind" },
              case: { a: "A" },
              default: "Other",
            },
          },
        },
      },
    };
    const xml = generateXml(mapping, { individual: true, kind: "b" });
    expect(xml).toContain("<f:Individual>Y: Yes</f:Individual>");
    expect(xml).toContain("<f:Kind>Other</f:Kind>");
    expect(() =>
      generateXml(
        {
          ...mapping,
          root: {
            Root: { K: { $match: { value: { $field: "k" }, case: {} } } },
          },
        },
        { k: "x" },
      ),
    ).toThrow(/no case for x/);
  });

  it("keys a list as compact JSON, or joins it whatever its order", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Code: {
            $match: { value: { $field: "codes" }, case: { '["A","C"]': "AC" } },
          },
          RevisionCode: {
            $transform: {
              name: "join_values",
              value: { $field: "revision_codes" },
              params: { sort: true },
            },
          },
        },
      },
    };
    expect(generateXml(mapping, { codes: ["A", "C"] })).toContain(
      "<f:Code>AC</f:Code>",
    );
    for (const codes of [
      ["A", "C"],
      ["C", "A"],
    ])
      expect(generateXml(mapping, { revision_codes: codes })).toContain(
        "<f:RevisionCode>AC</f:RevisionCode>",
      );
  });

  it("nests functions: a case entry can be a $when or a group of elements", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Status: {
            $match: {
              value: { $field: "status" },
              case: {
                open: "Open",
                closed: {
                  $when: {
                    condition: { field: "reason", operator: "exists" },
                    then: { $field: "reason" },
                    else: "Closed",
                  },
                },
              },
            },
          },
          Applicant: {
            $match: {
              value: { $field: "kind" },
              case: { org: { Name: { $field: "organization" } } },
            },
          },
        },
      },
    };
    expect(generateXml(mapping, { status: "open" })).toContain(
      "<f:Status>Open</f:Status>",
    );
    expect(
      generateXml(mapping, { status: "closed", reason: "Withdrawn" }),
    ).toContain("<f:Status>Withdrawn</f:Status>");
    expect(generateXml(mapping, { status: "closed" })).toContain(
      "<f:Status>Closed</f:Status>",
    );
    expect(
      generateXml(mapping, {
        status: "open",
        kind: "org",
        organization: "Acme",
      }),
    ).toMatch(/<f:Applicant>\s*<f:Name>Acme<\/f:Name>/);
  });

  it("reads $each's list from any value", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Site: {
            $each: {
              items: {
                $when: {
                  condition: {
                    field: "has_sites",
                    operator: "equals",
                    value: true,
                  },
                  then: { $field: "sites" },
                },
              },
              map: { Name: { $field: "name" } },
            },
          },
        },
      },
    };
    const sites = [{ name: "A" }, { name: "B" }];
    expect(
      generateXml(mapping, { has_sites: true, sites }).match(/<f:Site>/g),
    ).toHaveLength(2);
    expect(generateXml(mapping, { has_sites: false, sites })).not.toContain(
      "Site",
    );
  });

  it("reads a list's entry by index, for numbered elements", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Type1: { $field: "types.0" },
          Type2: { $field: "types.1" },
          Type3: { $field: "types.2" },
          Count: { $field: "types.length" },
        },
      },
    };
    expect(generateXml(mapping, { types: ["A", "B"] })).toEqual(
      `<?xml version='1.0' encoding='utf-8'?>\n<f:Root xmlns:f="urn:f">\n  <f:Type1>A</f:Type1>\n  <f:Type2>B</f:Type2>\n</f:Root>`,
    );
  });

  describe("Paths with indices or slices (e.g. [0], [:2], [1:3])", () => {
    it("writes the entries an index or slice selects", async () => {
      const mapping: XmlMapping = {
        format: "xml-mapping",
        namespaces: { default: "urn:f", f: "urn:f" },
        root: {
          Root: {
            First: { $field: "sites[0].name" },
            Last: { $field: "codes[-1]" },
            Missing: { $field: "codes[5]" },
            Code: { $field: "codes[1:3]" },
            Other: {
              $each: {
                items: { $field: "sites[1:]" },
                map: { Name: { $field: "name" } },
              },
            },
          },
        },
      };
      await expectValid(mapping);
      const data = {
        sites: [{ name: "HQ" }, { name: "Lab" }, { name: "Field" }],
        codes: ["A", "C", "F", "K"],
      };
      expect(generateXml(mapping, data)).toEqual(
        `<?xml version='1.0' encoding='utf-8'?>\n<f:Root xmlns:f="urn:f">\n  <f:First>HQ</f:First>\n  <f:Last>K</f:Last>\n  <f:Code>C</f:Code>\n  <f:Code>F</f:Code>\n  <f:Other>\n    <f:Name>Lab</f:Name>\n  </f:Other>\n  <f:Other>\n    <f:Name>Field</f:Name>\n  </f:Other>\n</f:Root>`,
      );
    });

    it("throws when a slice isn't the path's last step", () => {
      const mapping: XmlMapping = {
        format: "xml-mapping",
        namespaces: { default: "urn:f", f: "urn:f" },
        root: { Root: { Name: { $field: "sites[1:].name" } } },
      };
      expect(() => generateXml(mapping, { sites: [] })).toThrow(
        "a range must be a path's last step: sites[1:].name",
      );
    });
  });

  it("writes a $required element empty when it has nothing to write", async () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          DateReceived: { $required: { $field: "date_received" } },
          Wrapper: { $required: { Inner: { $field: "inner" } } },
          "@f:Flag": { $required: { $field: "flag" } },
        },
      },
    };
    await expectValid(mapping);
    expect(generateXml(mapping, {})).toEqual(
      `<?xml version='1.0' encoding='utf-8'?>\n<f:Root xmlns:f="urn:f" f:Flag="">\n  <f:DateReceived/>\n  <f:Wrapper/>\n</f:Root>`,
    );
    expect(generateXml(mapping, { date_received: "2025-01-15" })).toContain(
      "<f:DateReceived>2025-01-15</f:DateReceived>",
    );
  });

  it("reads `.` as the item itself, for a list of upload ids", async () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          OtherAttachments: {
            OtherAttachment: {
              $each: {
                items: { $field: "other_attachments" },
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
    await expectValid(mapping);
    const xml = generateXml(
      mapping,
      { other_attachments: ["a", "b"], codes: ["X", "Y"] },
      {
        attachment: (id) => ({
          fileName: `${id}.pdf`,
          mimeType: "application/pdf",
          fileLocation: `${id}.pdf`,
          hashValue: "hash",
        }),
      },
    );
    expect(xml.match(/<f:OtherAttachment>/g)).toHaveLength(2);
    expect(xml.indexOf("a.pdf")).toBeLessThan(xml.indexOf("b.pdf"));
    expect(xml).toContain("<f:Code>X</f:Code>\n  <f:Code>Y</f:Code>");
  });

  it("writes one element per option a list `contains`, or does `not`", async () => {
    const option = (code: string) => ({
      $when: {
        condition: { field: "options", operator: "contains", value: code },
        then: "Y: Yes",
        else: "N: No",
      },
    });
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          OptionA: option("a"),
          OptionB: option("b"),
          NoneChosen: {
            $when: {
              condition: {
                not: { field: "options", operator: "exists" },
              },
              then: "Y: Yes",
            },
          },
          Single: {
            $when: {
              condition: { field: "single", operator: "contains", value: "a" },
              then: "Y: Yes",
            },
          },
        },
      },
    };
    await expectValid(mapping);
    expect(generateXml(mapping, { options: ["a"], single: "a" })).toEqual(
      `<?xml version='1.0' encoding='utf-8'?>\n<f:Root xmlns:f="urn:f">\n  <f:OptionA>Y: Yes</f:OptionA>\n  <f:OptionB>N: No</f:OptionB>\n</f:Root>`,
    );
    expect(generateXml(mapping, {})).toContain(
      "<f:NoneChosen>Y: Yes</f:NoneChosen>",
    );
  });

  it("compares answers as the API's runtime does", () => {
    const when = (
      field: string,
      operator: "equals" | "contains" | "in",
      value: unknown,
    ) =>
      ({
        $when: { condition: { field, operator, value }, then: "1" },
      }) as XmlMapping["root"][string][string];
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: {
          Equals: when("flag", "equals", 1),
          Contains: when("flags", "contains", 1),
          Count: when("count", "in", [1]),
        },
      },
    };
    const xml = generateXml(mapping, { flag: true, flags: [true], count: 1.0 });
    expect(xml).not.toContain("Equals");
    expect(xml).not.toContain("Contains");
    expect(xml).toContain("<f:Count>1</f:Count>");
  });

  it("refuses a $ key that isn't a function", () => {
    const mapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: { Root: { A: { $feild: "a" } } },
    } as unknown as XmlMapping;
    expect(() => generateXml(mapping, { a: "x" })).toThrow(
      /not a mapping function: \$feild/,
    );
  });

  it("refuses a transformation it doesn't implement", () => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: { A: { $transform: { name: "shout", value: { $field: "a" } } } },
      },
    };
    expect(() => generateXml(mapping, { a: "x" })).toThrow(
      /unknown transform shout/,
    );
  });
});

/**
 * Each transform behaves as the API's `value_transformers` does, mirrored in
 * `api/tests/src/services/xml_generation/test_xml_mapping_generator.py`. `Error` is an error.
 */
describe("$transform", () => {
  const cases: [string, unknown, Record<string, unknown>, unknown][] = [
    ["boolean_to_yes_no", true, {}, "Y: Yes"],
    ["boolean_to_yes_no", "no", {}, "N: No"],
    ["boolean_to_yes_no", "maybe", {}, Error],
    ["boolean_to_yes_no", true, { strict: true }, Error],
    ["currency_format", "1", {}, "1.00"],
    ["currency_format", "-.50", {}, "-0.50"],
    ["currency_format", "007", {}, "7.00"],
    ["currency_format", "1.5", {}, Error],
    ["currency_format", "-", {}, Error],
    ["currency_format", 12, {}, Error],
    [
      "string_case",
      "o'neil mcDONALD 3rd",
      { case_type: "title" },
      "O'Neil Mcdonald 3Rd",
    ],
    ["string_case", "abc", { case_type: "upper" }, "ABC"],
    ["string_case", "abc", { case_type: "camel" }, Error],
    ["string_case", "abc", {}, Error],
    ["truncate_string", "abcdef", { max_length: 3 }, "abc"],
    ["truncate_string", "a😀bc", { max_length: 2 }, "a😀"],
    ["truncate_string", "ab", { max_length: -1 }, Error],
    ["map_values", true, { mappings: { True: "T" } }, "T"],
    ["map_values", 2, { mappings: { "2": "two" } }, "two"],
    ["map_values", "z", { mappings: {}, default: "D" }, "D"],
    ["map_values", "z", { mappings: {}, passthrough_unknown: true }, "z"],
    ["map_values", "z", { mappings: {} }, Error],
    ["month_year_to_iso", "06/2029", {}, "2029-06"],
    ["month_year_to_iso", "12/2029", {}, "2029-12"],
    ["month_year_to_iso", "00/2029", {}, Error],
    ["month_year_to_iso", "13/2029", {}, Error],
    ["month_year_to_iso", "2029-06", {}, Error],
    ["month_year_to_iso", 2029, {}, Error],
    ["join_values", ["C", "A"], {}, "CA"],
    ["join_values", ["C", "A"], { sort: true, separator: "," }, "A,C"],
    ["join_values", ["A", 1], {}, Error],
  ];
  it.each(cases)("%s(%j, %j) is %s", async (name, value, params, expected) => {
    const mapping: XmlMapping = {
      format: "xml-mapping",
      namespaces: { default: "urn:f", f: "urn:f" },
      root: {
        Root: { V: { $transform: { name, value: { $field: "v" }, params } } },
      },
    };
    await expectValid(mapping);
    const generate = () => generateXml(mapping, { v: value });
    if (expected === Error) expect(generate).toThrow();
    else expect(generate()).toContain(`<f:V>${expected}</f:V>`);
  });
});

describe("xml-mapping.schema.json path pattern", () => {
  const pattern = async () =>
    new RegExp(
      (
        JSON.parse(
          await readFile(
            fileURLToPath(
              new URL("../schema/xml-mapping.schema.json", import.meta.url),
            ),
            "utf8",
          ),
        ) as { $defs: { path: { pattern: string } } }
      ).$defs.path.pattern,
    );

  // Check the pattern against the runtime's parser, so the two can't drift apart.
  it.each([
    ".",
    "name",
    "contact.email",
    "types.0",
    "types[0]",
    "types[-1]",
    "sites[0].name",
    "grid[0][1]",
    "sites[1:]",
    "codes[:2]",
    "codes[1:3]",
    "codes[-2:]",
  ])("accepts a path the runtime can parse (%s)", async (value) => {
    expect((await pattern()).test(value)).toBe(true);
    expect(() => steps(value)).not.toThrow();
  });

  it.each([
    "",
    "sites..name",
    "sites.",
    "sites[a]",
    "sites[1:].name",
    "sites[1:2:3]",
    "sites[0",
  ])("rejects a path the runtime can't parse (%s)", async (value) => {
    expect((await pattern()).test(value)).toBe(false);
    expect(() => steps(value)).toThrow();
  });
});

describe("xml-mapping.json", () => {
  it("matches schema/xml-mapping.schema.json for every form", async () => {
    const validate = await schemaValidator();
    const forms = await readdir(path.join(outputDir, "forms"));
    expect(forms.length).toBeGreaterThan(0);
    for (const form of forms) {
      validate(await mappingOf(form));
      expect(validate.errors ?? [], form).toEqual([]);
    }
  });
});
