import { fileURLToPath } from "node:url";
import type { EnumMember, Model, Program } from "@typespec/compiler";
import { createTester, expectDiagnostics } from "@typespec/compiler/testing";
import { describe, expect, it } from "vitest";

import { generateXml } from "../src/runtime/index.js";
import { xmlMapping } from "../src/xml-mapping.js";

const FORMS_ROOT = fileURLToPath(new URL("../../..", import.meta.url));

const Tester = createTester(FORMS_ROOT, {
  libraries: ["simpler-forms", "@typespec/xml", "form-library-xml"],
});

/**
 * A form, and an XSD TypeSpec model whose root reads it with `@Mapping.from`. `form` is the
 * form's properties; `root` the root's elements, and `models` any models they use.
 */
const spec = (form: string, root: string, models = "") => `
  import "simpler-forms";
  import "@typespec/xml";
  import "form-library-xml";
  using SimplerForms;
  using TypeSpec.Xml;

  @Mapping.targets(Target)
  namespace Mappings { enum Target { xml } }

  @Mapping.transforms(Transformation)
  namespace Transforms {
    enum Transformation {
      yesNo: "boolean_to_yes_no",
      truncate: "truncate_string",
    }
  }

  namespace Forms {
    @Meta.form(#{ id: "example", formName: "Example" })
    model Example { ${form} }
    model Race { name: string; }
  }

  namespace Wire {
    alias xml = Mappings.Target.xml;

    @nsDeclarations
    enum Ns { Form: "http://example.gov/form" }

    @GrantsGov.attachment
    scalar AttachedFile extends string;

    ${models}

    @name("FormRoot")
    @ns(Ns.Form)
    @Mapping.for(xml, Forms.Example)
    model Root { ${root} }
  }
`;

const mappingOf = async (form: string, root: string, models?: string) => {
  const [{ program }] = await Tester.compileAndDiagnose(
    spec(form, root, models),
  );
  const mapping = xmlMapping(
    program,
    lookup<Model>(program, "Forms.Example"),
    lookup<EnumMember>(program, "Mappings.Target.xml"),
    "snake",
  );
  // The program's diagnostics include those `xmlMapping` reports.
  return { mapping, diagnostics: program.diagnostics };
};

function lookup<T>(program: Program, reference: string): T {
  const [type] = program.resolveTypeReference(reference);
  if (!type) throw new Error(`no ${reference}`);
  return type as T;
}

describe("xmlMapping", () => {
  it("writes a list of upload ids as one attachment per id", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "otherAttachments?: string[];",
      `@name("OtherAttachments") others?: Others;`,
      `@ns(Ns.Form)
       model Others {
         @Mapping.from(Forms.Example.otherAttachments)
         @name("OtherAttachment")
         other?: AttachedFile[];
       }`,
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      OtherAttachments: {
        OtherAttachment: {
          $each: {
            items: { $field: "other_attachments" },
            map: { $attachment: "." },
          },
        },
      },
    });
  });

  it("writes a list of values as one element per value", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "races?: string[]; disabled?: boolean[];",
      `@Mapping.from(Forms.Example.races)
       @name("Race")
       race?: string[];

       @Mapping.from(Transform<Transforms.Transformation.yesNo, Forms.Example.disabled>)
       @name("Disabled")
       disabled?: string[];`,
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      Race: { $each: { items: { $field: "races" }, map: { $field: "." } } },
      Disabled: {
        $each: {
          items: { $field: "disabled" },
          map: {
            $transform: { name: "boolean_to_yes_no", value: { $field: "." } },
          },
        },
      },
    });
  });

  it("rejects a list of values filled from a list of objects", async () => {
    const { diagnostics } = await mappingOf(
      "races?: Race[];",
      `@Mapping.from(Forms.Example.races) @name("Race") race?: string[];`,
    );
    expectDiagnostics(diagnostics, {
      code: "simpler-forms/mapping-from-object-mismatch",
    });
  });

  it("passes @Mapping.transform's params to the transform", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "title?: string;",
      `@Mapping.from(Transform<Transforms.Transformation.truncate, Forms.Example.title, #{ max_length: 60 }>)
       @name("Title")
       title?: string;`,
    );
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      Title: {
        $transform: {
          name: "truncate_string",
          value: { $field: "title" },
          params: { max_length: 60 },
        },
      },
    });
  });
});

const errors = (diagnostics: readonly { severity: string }[]) =>
  diagnostics.filter((d) => d.severity === "error");

describe("@Mapping.from() with Item<> and Slice<>", () => {
  it("writes each item as a separate, numbered XML element", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "types?: string[];",
      `@Mapping.from(Item<Forms.Example.types, 0>)
       @name("ApplicantTypeCode1") code1?: string;
       @Mapping.from(Item<Forms.Example.types, 1>)
       @name("ApplicantTypeCode2") code2?: string;`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      ApplicantTypeCode1: { $field: "types[0]" },
      ApplicantTypeCode2: { $field: "types[1]" },
    });
  });

  it("writes first item as its own XML element and the rest as a list", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "sites?: Race[]; attachments?: string[];",
      `@Mapping.from(Item<Forms.Example.sites, 0>)
       @name("PrimarySite") primary?: Site;
       @Mapping.from(Slice<Forms.Example.sites, 1>)
       @name("OtherSite") others?: Site[];
       @Mapping.from(Item<Forms.Example.attachments, 0>)
       @name("ATT1") att1?: AttachedFile;
       @Mapping.from(Slice<Forms.Example.attachments, 1, 3>)
       @name("ATT") rest?: AttachedFile[];`,
      `@ns(Ns.Form)
       model Site {
         @Mapping.from(Forms.Race.name) @name("Name") name?: string;
       }`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      PrimarySite: { Name: { $field: "sites[0].name" } },
      OtherSite: {
        $each: {
          items: { $field: "sites[1:]" },
          map: { Name: { $field: "name" } },
        },
      },
      ATT1: { $attachment: "attachments[0]" },
      ATT: {
        $each: {
          items: { $field: "attachments[1:3]" },
          map: { $attachment: "." },
        },
      },
    });
  });
});

describe("@Mapping.from() on an element with a single value", () => {
  it.each([
    ["an object field", "Forms.Example.person"],
    ["an item of a list of objects", "Item<Forms.Example.people, 0>"],
  ])("reports an error when the element reads %s", async (_source, source) => {
    const { diagnostics } = await mappingOf(
      "person?: Race; people?: Race[];",
      `@Mapping.from(${source}) @name("Name") name?: string;`,
    );
    expectDiagnostics(diagnostics, {
      code: "simpler-forms/mapping-from-object-mismatch",
      severity: "error",
    });
  });

  it("reports an error when an attribute reads an object field", async () => {
    const { diagnostics } = await mappingOf(
      "person?: Race;",
      `@Mapping.from(Forms.Example.person) @attribute @name("Who") who?: string;`,
    );
    expectDiagnostics(diagnostics, {
      code: "simpler-forms/mapping-from-object-mismatch",
      message:
        "In mapping xml, Root.who is a single value but person, which fills it, is an object.",
    });
  });

  it("writes an item of a list of values", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "places?: string[];",
      `@Mapping.from(Item<Forms.Example.places, 2>)
       @name("PlaceofPerformance3") place3?: string;`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      PlaceofPerformance3: { $field: "places[2]" },
    });
  });
});

describe("@Mapping.match()", () => {
  it("looks up the answer in the cases, and writes the answer itself when no case matches", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "types?: string[];",
      `@Mapping.from(Lookup<
         Item<Forms.Example.types, 0>,
         In = #{ \`H: state\`: "H: State" },
         Else = Item<Forms.Example.types, 0>
       >)
       @name("ApplicantTypeCode1") code1?: string;`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      ApplicantTypeCode1: {
        $match: {
          value: { $field: "types[0]" },
          case: { "H: state": "H: State" },
          default: { $field: "types[0]" },
        },
      },
    });
  });
});

describe("@Mapping.when()", () => {
  const revision = async () =>
    mappingOf(
      "applicationType?: string; revisionCode?: string; explanation?: string;",
      `@Mapping.from(Forms.Example.revisionCode, When<Is<Forms.Example.applicationType, "eq", "Revision">>)
       @name("RevisionCode") code?: string;
       @Mapping.from(Forms.Example.explanation, When<And<[Is<Forms.Example.applicationType, "eq", "Revision">, Is<Forms.Example.revisionCode, "eq", "E">]>>)
       @name("RevisionCodeOtherExplanation") explanation?: string;`,
    );

  it("writes an element only while all its conditions are true", async () => {
    const { mapping, diagnostics } = await revision();
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot.RevisionCodeOtherExplanation).toEqual({
      $when: {
        condition: {
          all: [
            {
              field: "application_type",
              operator: "equals",
              value: "Revision",
            },
            { field: "revision_code", operator: "equals", value: "E" },
          ],
        },
        then: { $field: "explanation" },
      },
    });
  });

  it("leaves answers that no longer apply out of the XML without removing them from the draft", async () => {
    const { mapping } = await revision();
    const draft = {
      application_type: "New",
      revision_code: "E",
      explanation: "Changed scope",
    };
    const kept = structuredClone(draft);
    const elements = (response: object) =>
      ["RevisionCode", "RevisionCodeOtherExplanation"].filter((name) =>
        generateXml(mapping!, response).includes(`<Form:${name}>`),
      );

    expect(elements(draft)).toEqual([]);
    expect(
      elements({
        ...draft,
        application_type: "Revision",
        revision_code: "AC",
      }),
    ).toEqual(["RevisionCode"]);
    expect(elements({ ...draft, application_type: "Revision" })).toEqual([
      "RevisionCode",
      "RevisionCodeOtherExplanation",
    ]);
    expect(draft).toEqual(kept);
  });

  it("writes an element filled from an object only while its condition is true", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "hasPartner?: boolean; partner?: Race;",
      `@Mapping.from(Forms.Example.partner, When<Is<Forms.Example.hasPartner, "eq", true>>)
       @name("Partner") partner?: Partner;`,
      `@ns(Ns.Form)
       model Partner {
         @Mapping.from(Forms.Race.name) @name("Name") name?: string;
       }`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot.Partner).toEqual({
      $when: {
        condition: { field: "has_partner", operator: "equals", value: true },
        then: { Name: { $field: "partner.name" } },
      },
    });

    const partner = { name: "Partner Org" };
    expect(generateXml(mapping!, { has_partner: true, partner })).toContain(
      "<Form:Partner>",
    );
    expect(
      generateXml(mapping!, { has_partner: false, partner }),
    ).not.toContain("Partner");
  });

  it("writes a list only while its condition is true", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "hasSites?: boolean; sites?: Race[];",
      `@Mapping.from(Forms.Example.sites, When<Is<Forms.Example.hasSites, "eq", true>>)
       @name("Site") sites?: Site[];`,
      `@ns(Ns.Form)
       model Site {
         @Mapping.from(Forms.Race.name) @name("Name") name?: string;
       }`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot.Site).toEqual({
      $when: {
        condition: { field: "has_sites", operator: "equals", value: true },
        then: {
          $each: {
            items: { $field: "sites" },
            map: { Name: { $field: "name" } },
          },
        },
      },
    });

    const sites = [{ name: "Main" }, { name: "Annex" }];
    expect(
      generateXml(mapping!, { has_sites: true, sites }).match(/<Form:Site>/g),
    ).toHaveLength(2);
    expect(generateXml(mapping!, { has_sites: false, sites })).not.toContain(
      "Site",
    );
  });

  it("reports an error when a condition names a field outside the element's scope", async () => {
    const { diagnostics } = await mappingOf(
      "hasSites?: boolean; sites?: Race[];",
      `@Mapping.from(Forms.Example.sites) @name("Site") sites?: Site[];`,
      `@ns(Ns.Form)
       model Site {
         @Mapping.from(Forms.Race.name, When<Is<Forms.Example.hasSites, "eq", true>>)
         @name("Name") name?: string;
       }`,
    );
    expectDiagnostics(diagnostics, {
      code: "form-library-xml/xml-mapping-field-out-of-scope",
      message:
        "The @Mapping.from on Name reads hasSites, which isn't in Race: the model that Name reads its fields from. Name a field of Race, or of an object property of it. Inside a list, that's the list item.",
    });
  });
});

/**
 * The fixed-elements fixture: the issue's example, with a fixed element in another namespace
 * as `glob:FormVersionIdentifier` is.
 */
describe("Literal-typed elements", () => {
  it("writes a literal-typed element, and a wrapper of them, as fixed values", async () => {
    const [{ program }] = await Tester.compileAndDiagnose(
      spec(
        "name?: string;",
        `@ns(Ns.Glob)
         @name("FormVersionIdentifier")
         formVersionIdentifier: "1.0";

         @name("Fixed")
         fixed: "bar";

         @name("FixedGroup")
         fixedGroup: FixedGroup;

         @Mapping.from(Forms.Example.name)
         @name("Name")
         name?: string;`,
        `@ns(Ns.Form)
         model FixedGroup {
           @name("Foo") foo: "bar";
           @name("Baz") baz: 0;
         }`,
      ).replace(
        'enum Ns { Form: "http://example.gov/form" }',
        'enum Ns { Form: "http://example.gov/form", Glob: "http://example.gov/global" }',
      ),
    );
    expect(program.diagnostics.filter((d) => d.severity === "error")).toEqual(
      [],
    );
    const form = lookup<Model>(program, "Forms.Example");
    const target = lookup<EnumMember>(program, "Mappings.Target.xml");
    const mapping = xmlMapping(program, form, target, "snake")!;

    await expect(JSON.stringify(mapping, null, 2) + "\n").toMatchFileSnapshot(
      "fixtures/fixed-elements.xml-mapping.json",
    );
    await expect(generateXml(mapping, { name: "Example" })).toMatchFileSnapshot(
      "fixtures/fixed-elements.xml",
    );
  });

  it("leaves out an optional element with a fixed value when its field isn't answered", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "contact?: Race;",
      `@Mapping.from(Forms.Example.contact)
       @name("Contact") contact?: Contact;`,
      `@ns(Ns.Form)
       model Contact {
         @name("Kind") kind: "A";
         @Mapping.from(Forms.Race.name) @name("Name") name: string;
       }`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot).toEqual({
      Contact: {
        $when: {
          condition: { field: "contact", operator: "exists" },
          then: { Kind: { $const: "A" }, Name: { $field: "contact.name" } },
        },
      },
    });
    expect(generateXml(mapping!, {})).not.toContain("Contact");
    expect(generateXml(mapping!, { contact: { name: "Ada" } })).toContain(
      "<Form:Kind>A</Form:Kind>",
    );
  });
});

describe("@Mapping.otherwise()", () => {
  const contacts = async () =>
    mappingOf(
      "sameAsDirector?: boolean; director?: Race; contact?: Race; title?: string; altTitle?: string;",
      `@Mapping.from(If<Is<Forms.Example.sameAsDirector, "eq", true>, Then = Forms.Example.director, Else = Forms.Example.contact>)
       @name("Contact") contact?: Contact;
       @Mapping.from(If<Is<Forms.Example.sameAsDirector, "eq", true>, Then = Forms.Example.title, Else = Forms.Example.altTitle>)
       @name("Title") title?: string;`,
      `@ns(Ns.Form)
       model Contact {
         @Mapping.from(Forms.Race.name) @name("Name") name?: string;
       }`,
    );

  it("fills an element from a second field while its conditions are false", async () => {
    const { mapping, diagnostics } = await contacts();
    expect(errors(diagnostics)).toEqual([]);
    const condition = {
      field: "same_as_director",
      operator: "equals",
      value: true,
    };
    expect(mapping?.root.FormRoot.Contact).toEqual({
      $when: {
        condition,
        then: { Name: { $field: "director.name" } },
        else: { Name: { $field: "contact.name" } },
      },
    });
    expect(mapping?.root.FormRoot.Title).toEqual({
      $when: {
        condition,
        then: { $field: "title" },
        else: { $field: "alt_title" },
      },
    });
  });

  it("fills an element from an item of a list while its conditions are false", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "same?: boolean; title?: string; titles?: string[];",
      `@Mapping.from(If<Is<Forms.Example.same, "eq", true>, Then = Forms.Example.title, Else = Item<Forms.Example.titles, 0>>)
       @name("Title") title?: string;`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot.Title).toMatchObject({
      $when: { else: { $field: "titles[0]" } },
    });
  });

  it("reports an element the second field has no field for", async () => {
    const { diagnostics } = await mappingOf(
      "same?: boolean; director?: Race; contact?: { nickname?: string };",
      `@Mapping.from(If<Is<Forms.Example.same, "eq", true>, Then = Forms.Example.director, Else = Forms.Example.contact>)
       @name("Contact") contact?: Contact;`,
      `@ns(Ns.Form)
       model Contact {
         @Mapping.from(Forms.Race.name) @name("Name") name?: string;
       }`,
    );
    expectDiagnostics(diagnostics, {
      code: "form-library-xml/xml-mapping-otherwise-missing-field",
    });
  });

  it("writes the first field's answers while the condition is true, even if the second field is answered", async () => {
    const { mapping } = await contacts();
    const response = {
      director: { name: "Director" },
      contact: { name: "Contact" },
    };
    const contact = (answers: object) =>
      generateXml(mapping!, { ...response, ...answers }).match(
        /<Form:Contact>\s*<Form:Name>(.*?)<\/Form:Name>/,
      )?.[1];

    expect(contact({ same_as_director: true })).toBe("Director");
    expect(contact({ same_as_director: false })).toBe("Contact");
    expect(contact({})).toBe("Contact");
  });

  it("fills an attribute from a second field while its conditions are false", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "flag?: boolean; code?: string; altCode?: string; value?: string;",
      `@name("Entry") entry?: Entry;`,
      `@ns(Ns.Form)
       model Entry {
         @attribute
         @Mapping.from(If<Is<Forms.Example.flag, "eq", true>, Then = Forms.Example.code, Else = Forms.Example.altCode>)
         @name("Code") code?: string;
         @Mapping.from(Forms.Example.value) @name("Value") value?: string;
       }`,
    );
    expect(errors(diagnostics)).toEqual([]);
    expect(mapping?.root.FormRoot.Entry).toMatchObject({
      "@Form:Code": {
        $when: {
          condition: { field: "flag", operator: "equals", value: true },
          then: { $field: "code" },
          else: { $field: "alt_code" },
        },
      },
    });
  });

  it("fills an attribute from an item of a list while its conditions are false", async () => {
    const { mapping, diagnostics } = await mappingOf(
      "flag?: boolean; code?: string; alternatives?: string[]; value?: string;",
      `@name("Entry") entry?: Entry;`,
      `@ns(Ns.Form)
       model Entry {
         @attribute
         @Mapping.from(If<Is<Forms.Example.flag, "eq", true>, Then = Forms.Example.code, Else = Item<Forms.Example.alternatives, 1>>)
         @name("Code") code?: string;
         @Mapping.from(Forms.Example.value) @name("Value") value?: string;
       }`,
    );
    expect(errors(diagnostics)).toEqual([]);
    const xml = generateXml(mapping!, {
      alternatives: ["zero", "one"],
      value: "Value",
    });
    expect(xml).toMatch(/<Form:Entry Form:Code="one">/);
  });
});
