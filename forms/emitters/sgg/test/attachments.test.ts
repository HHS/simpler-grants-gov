import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, NodeHost, type Program } from "@typespec/compiler";
import { describe, expect, it } from "vitest";

import { ruleSchema } from "../src/model.js";

const MAIN = fileURLToPath(new URL("../../../specs/main.tsp", import.meta.url));

/** The rule schema of a form named `Form` with `body`, mapped to XML by `Root` in `xsd`. */
const emit = async (body: string, xsd: string, models = "") => {
  const dir = await mkdtemp(path.join(tmpdir(), "sgg-attachments-"));
  const entry = path.join(dir, "main.tsp");
  await writeFile(
    entry,
    [
      `import "${MAIN}";`,
      "using SimplerForms;",
      "namespace AttachmentTest;",
      "alias File = Questions.Types.Attachment;",
      `@Meta.form(#{ id: "attachment-test", formName: "Attachment Test" })`,
      `model Form {\n${body}\n}`,
      models,
      `@Mapping.for(Mappings.Target.grantsGovXml, Form)`,
      `@GrantsGov.xsd("https://example.com/Test.xsd")`,
      `model Root {\n${xsd}\n}`,
    ].join("\n"),
  );
  const p = await compile(NodeHost, entry, { noEmit: true });
  const form = p
    .getGlobalNamespaceType()
    .namespaces.get("AttachmentTest")!
    .models.get("Form")!;
  return { p, rules: ruleSchema(p, form, "snake") };
};

const errors = (p: Program) => p.diagnostics.map((d) => [d.code, d.message]);

const RESUBMISSION = {
  $is: { left: { $get: "type" }, operator: "eq", right: "Resubmission" },
};

describe("attachment rule", () => {
  it("has the condition of a conditional mapping as its when", async () => {
    const { p, rules } = await emit(
      "type?: string;\nintro?: File;",
      `@Mapping.from(Form.intro, When<Is<Form.type, "eq", "Resubmission">>) intro?: string;`,
    );
    expect(errors(p)).toEqual([]);
    expect(rules).toEqual({
      intro: { gg_validation: { rule: "attachment", when: RESUBMISSION } },
    });
  });

  it.each([
    ["unconditional mapping", `@Mapping.from(Form.intro) intro?: string;`],
    [
      "conditional and unconditional mappings",
      `@Mapping.from(Form.intro, When<Is<Form.type, "eq", "Resubmission">>) intro?: string;
       @Mapping.from(Form.intro) copy?: string;`,
    ],
    ["no mapping", `@Mapping.from(Form.type) type?: string;`],
  ])("has no when (%s)", async (_, xsd) => {
    const { p, rules } = await emit("type?: string;\nintro?: File;", xsd);
    expect(errors(p)).toEqual([]);
    expect(rules).toEqual({ intro: { gg_validation: { rule: "attachment" } } });
  });

  it("has the conditions of each conditional mapping as an $or", async () => {
    const { rules } = await emit(
      "type?: string;\nintro?: File;",
      `@Mapping.from(Form.intro, When<Is<Form.type, "eq", "Resubmission">>) intro?: string;
       @Mapping.from(Form.intro, When<Is<Form.type, "eq", "Revision">>) copy?: string;`,
    );
    expect(rules).toEqual({
      intro: {
        gg_validation: {
          rule: "attachment",
          when: {
            $or: [
              RESUBMISSION,
              {
                $is: {
                  left: { $get: "type" },
                  operator: "eq",
                  right: "Revision",
                },
              },
            ],
          },
        },
      },
    });
  });

  it("has the negated condition of an If's else", async () => {
    const { rules } = await emit(
      "type?: string;\nintro?: File;\nother?: File;",
      `@Mapping.from(If<Is<Form.type, "eq", "Resubmission">, Form.intro, Form.other>) file?: string;`,
    );
    expect(rules).toEqual({
      intro: { gg_validation: { rule: "attachment", when: RESUBMISSION } },
      other: {
        gg_validation: { rule: "attachment", when: { $not: RESUBMISSION } },
      },
    });
  });

  it("has a condition on the list item with paths in the item", async () => {
    const { p, rules } = await emit(
      "people?: Person[];",
      `@Mapping.from(Form.people) people?: XmlPerson[];`,
      `model Person { type?: string; biosketch?: File; }
       model XmlPerson {
         @Mapping.from(Person.biosketch, When<Is<Person.type, "eq", "Resubmission">>)
         biosketch?: string;
       }`,
    );
    expect(errors(p)).toEqual([]);
    expect(rules).toEqual({
      people: {
        gg_type: "array",
        biosketch: {
          gg_validation: { rule: "attachment", when: RESUBMISSION },
        },
      },
    });
  });

  it("has a condition on the form with $$INPUT paths in a list", async () => {
    const { p, rules } = await emit(
      "type?: string;\npeople?: Person[];",
      `@Mapping.from(Form.people, When<Is<Form.type, "eq", "Resubmission">>)
       people?: XmlPerson[];`,
      `model Person { biosketch?: File; }
       model XmlPerson { @Mapping.from(Person.biosketch) biosketch?: string; }`,
    );
    expect(errors(p)).toEqual([]);
    expect(rules).toEqual({
      people: {
        gg_type: "array",
        biosketch: {
          gg_validation: {
            rule: "attachment",
            when: {
              $is: {
                left: { $get: "$$INPUT.type" },
                operator: "eq",
                right: "Resubmission",
              },
            },
          },
        },
      },
    });
  });

  it("reports a condition on an outer list's item, and has no when", async () => {
    const { p, rules } = await emit(
      "groups?: Group[];",
      `@Mapping.from(Form.groups) groups?: XmlGroup[];`,
      `model Group { type?: string; people?: Person[]; }
       model Person { biosketch?: File; }
       model XmlGroup {
         @Mapping.from(Group.people, When<Is<Group.type, "eq", "Resubmission">>)
         people?: XmlPerson[];
       }
       model XmlPerson { @Mapping.from(Person.biosketch) biosketch?: string; }`,
    );
    expect(errors(p)).toEqual([
      [
        "simpler-forms-sgg/attachment-condition-unsupported",
        "biosketch's attachment rule has no condition, so the submission ZIP includes the file whenever it's uploaded, even when the XML leaves it out: its XML condition uses each groups item, and the API checks an attachment's condition against the form or the attachment's own list item.",
      ],
    ]);
    expect(rules).toEqual({
      groups: {
        gg_type: "array",
        people: {
          gg_type: "array",
          biosketch: { gg_validation: { rule: "attachment" } },
        },
      },
    });
  });

  it.each([
    [
      "Exists",
      `@Mapping.from(Form.intro, When<Exists<Form.type>>) intro?: string;`,
    ],
    [
      "Exists in an If",
      `@Mapping.from(If<Exists<Form.type>, Form.intro, Form.other>) intro?: string;`,
    ],
    [
      "eq null",
      `@Mapping.from(Form.intro, When<Is<Form.type, "eq", null>>) intro?: string;`,
    ],
    [
      "in a list with null",
      `@Mapping.from(Form.intro, When<Is<Form.type, "in", ["A", null]>>) intro?: string;`,
    ],
  ])(
    "reports a blank-sensitive condition, and has no when (%s)",
    async (_, xsd) => {
      const { p, rules } = await emit(
        "type?: string;\nintro?: File;\nother?: File;",
        xsd,
      );
      expect(errors(p).map(([code]) => code)).toContain(
        "simpler-forms-sgg/attachment-condition-unsupported",
      );
      expect(rules.intro).toEqual({ gg_validation: { rule: "attachment" } });
    },
  );

  it("applies a condition on one list item to the whole list", async () => {
    const { p, rules } = await emit(
      "type?: string;\nfiles?: File[];",
      `@Mapping.from(Item<Form.files, 0>, When<Is<Form.type, "eq", "Resubmission">>)
       first?: string;`,
    );
    expect(errors(p)).toEqual([]);
    expect(rules).toEqual({
      files: { gg_validation: { rule: "attachment", when: RESUBMISSION } },
    });
  });
});
