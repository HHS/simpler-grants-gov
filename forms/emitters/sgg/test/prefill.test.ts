import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, NodeHost, type Program } from "@typespec/compiler";
import { describe, expect, it } from "vitest";

import { ruleSchema } from "../src/model.js";

const MAIN = fileURLToPath(new URL("../../../specs/main.tsp", import.meta.url));

// The specs register `Population.Sources.common` as the common model, and SF-424 maps into
// it, so each test's form copies from SF-424.
const TITLE = `Path<[Population.Sources.common, CommonModel.Proposal.project, CommonModel.Project.title]>`;

const programWith = async (source: string) => {
  const dir = await mkdtemp(path.join(tmpdir(), "sgg-prefill-"));
  const entry = path.join(dir, "main.tsp");
  await writeFile(
    entry,
    `import "${MAIN}";\nusing SimplerForms;\nnamespace PrefillTest;\n${source}\n`,
  );
  return compile(NodeHost, entry, { noEmit: true });
};

/** A form named `Form` with `decorators` and `body`, its rule schema, and its program. */
const emit = async (decorators: string, body: string, models = "") => {
  const p = await programWith(
    `@Meta.form(#{ id: "prefill-test", formName: "Prefill Test" })\n${decorators}\nmodel Form {\n${body}\n}\n${models}`,
  );
  const form = p
    .getGlobalNamespaceType()
    .namespaces.get("PrefillTest")!
    .models.get("Form")!;
  return { p, rules: ruleSchema(p, form, "snake") };
};

const messages = (p: Program) =>
  p.diagnostics
    .filter((d) => d.code.startsWith("simpler-forms-sgg/"))
    .map((d) => [d.code.replace("simpler-forms-sgg/", ""), d.message]);

describe("@Populate.value that reads Sources.common", () => {
  it("writes a prefill rule that reads the common model", async () => {
    const { p, rules } = await emit(
      "@Sgg.priority(Forms.SF424Regular.SF424)",
      `@Populate.value(${TITLE}) title?: string;`,
    );
    expect(p.diagnostics).toEqual([]);
    expect(rules).toEqual({
      title: {
        gg_pre_population: {
          rule: "prefill",
          expression: { $get: "common.project.title" },
        },
      },
    });
  });

  it("reports a form with no @Sgg.priority", async () => {
    const { p } = await emit("", `@Populate.value(${TITLE}) title?: string;`);
    expect(messages(p)).toEqual([
      [
        "prefill-without-priority",
        "title copies an answer from Sources.common, but its form has no @Sgg.priority, so the API has no forms to copy from.",
      ],
    ]);
  });

  it("reports a value that also reads the form's answers", async () => {
    const { p, rules } = await emit(
      "@Sgg.priority(Forms.SF424Regular.SF424)",
      `own?: string;
       @Populate.value(If<Exists<Form.own>, Then = Form.own, Else = ${TITLE}>) title?: string;`,
    );
    expect(rules).toEqual({});
    expect(messages(p)).toEqual([
      [
        "unsupported-formula",
        "title isn't calculated by the API: it reads the form's answers and Sources together, and the prefill rule reads only Sources.",
      ],
    ]);
  });
});

describe("@Populate.value with a condition", () => {
  it("writes the condition as the rule's when, with its order", async () => {
    const { p, rules } = await emit(
      "@Sgg.priority(Forms.SF424Regular.SF424)",
      `@Populate.value(Exists<${TITLE}>) coverSheetHasTitle?: boolean;
       @Populate.value(${TITLE}, When<Form.coverSheetHasTitle>) title?: string;`,
    );
    expect(p.diagnostics).toEqual([]);
    expect(rules.title).toEqual({
      gg_pre_population: {
        rule: "prefill",
        expression: { $get: "common.project.title" },
        order: 2,
        when: { $get: "cover_sheet_has_title" },
      },
    });
  });

  it("writes the condition on a calculated rule", async () => {
    const { p, rules } = await emit(
      "",
      `federal?: Questions.Types.BudgetAmount;
       nonFederal?: Questions.Types.BudgetAmount;
       @Populate.value(
         Sum<[Form.federal, Form.nonFederal]>,
         When<Not<Exists<Form.total>>>
       )
       total?: Questions.Types.BudgetAmount;`,
    );
    expect(p.diagnostics).toEqual([]);
    expect(rules.total).toEqual({
      gg_pre_population: {
        rule: "expression",
        result: "money",
        expression: { $sum: [{ $get: "federal" }, { $get: "non_federal" }] },
        when: { $not: { $exists: { $get: "total" } } },
      },
    });
  });

  it("reports a condition that reads Sources", async () => {
    const { p, rules } = await emit(
      "@Sgg.priority(Forms.SF424Regular.SF424)",
      `@Populate.value(${TITLE}, When<Exists<${TITLE}>>) title?: string;`,
    );
    expect(rules).toEqual({});
    expect(messages(p)).toEqual([
      [
        "unsupported-formula",
        "title isn't calculated by the API: its condition reads Sources, and the API checks a condition against the form's answers.",
      ],
    ]);
  });
});

describe("@Sgg.priority", () => {
  it.each([
    [
      "form with no @Sgg.sync",
      "PrefillTest.Draft",
      "priority-form-not-synced",
      "Form's @Sgg.priority lists Draft, which has no @Sgg.sync, so the API has no such form to copy from.",
    ],
    [
      "form not mapped into the common model",
      "Forms.ProjectAbstractSummary.ProjectAbstractSummary",
      "priority-form-without-common-model",
      "Form's @Sgg.priority lists ProjectAbstractSummary, which has no @Mapping.for model for the common model, so it has no answers to copy.",
    ],
  ])("reports a listed %s", async (_case, listed, code, message) => {
    const { p } = await emit(
      `@Sgg.priority(${listed})`,
      "title?: string;",
      `@Meta.form(#{ id: "prefill-draft", formName: "Draft" }) model Draft { title?: string; }`,
    );
    expect(messages(p)).toEqual([[code, message]]);
  });
});

describe("@Mapping.for model for the common model", () => {
  it.each([
    [
      "property the common model doesn't have",
      "projectTitle?: string;",
      "projectTitle has no property in the common model's Proposal.",
    ],
    [
      "field where the common model has an object",
      "project?: string;",
      "project isn't the same kind of answer as its property in the common model's Proposal.",
    ],
  ])("reports a %s", async (_case, property, problem) => {
    const { p } = await emit(
      "",
      "title?: string;",
      `@Mapping.for(Mappings.Target.commonModel, Form)
       model FormCommon { @Mapping.from(Form.title) ${property} }`,
    );
    expect(messages(p)).toEqual([
      [
        "common-model-mismatch",
        `${problem} Shape each model that a form maps into the common model like the part of the common model that it fills.`,
      ],
    ]);
  });
});

describe("@Mapping.for model with an object for the common model", () => {
  const form = `applicant?: FormApplicant;`;
  const models = (name: string) => `
    model FormApplicant { org?: FormOrganization; }
    model FormOrganization { legalName?: string; }
    @Mapping.for(Mappings.Target.commonModel, Form)
    model FormCommon { @Mapping.from(Form.applicant) applicant?: CommonApplicant; }
    model CommonApplicant {
      @Mapping.from(FormApplicant.org) organization?: CommonOrganization;
    }
    model CommonOrganization { ${name} }`;

  it("copies a field with a @Mapping.from", async () => {
    const { p } = await emit(
      "",
      form,
      models("@Mapping.from(FormOrganization.legalName) name?: string;"),
    );
    expect(p.diagnostics).toEqual([]);
  });

  it("reports an object without a @Mapping.from on any of its fields", async () => {
    const { p } = await emit("", form, models("name?: string;"));
    expect(messages(p)).toEqual([
      [
        "common-model-empty-object",
        "FormCommon.applicant.organization doesn't copy any fields into the common model. Add a @Mapping.from to each field of its model, like Common.Name.",
      ],
    ]);
  });
});

describe("@Mapping.for model with a name for the common model", () => {
  const form = `contacts?: FormContacts;`;
  const models = (name: string) => `
    model FormContacts { rep?: FormRep; }
    model FormRep { name?: Questions.People.PersonName; }
    @Mapping.for(Mappings.Target.commonModel, Form)
    model FormCommon { @Mapping.from(Form.contacts) contacts?: CommonContacts; }
    model CommonContacts {
      @Mapping.from(FormContacts.rep) authorizedRepresentative?: CommonContact;
    }
    model CommonContact { @Mapping.from(FormRep.name) name?: ${name}; }`;

  it("copies each part of a name through Common.Name", async () => {
    const { p } = await emit("", form, models("Common.Name"));
    expect(messages(p)).toEqual([]);
  });

  it("reports a name with the question's type, which doesn't copy any parts", async () => {
    const { p } = await emit("", form, models("Questions.People.PersonName"));
    expect(messages(p)).toEqual([
      [
        "common-model-empty-object",
        "FormCommon.contacts.authorizedRepresentative.name doesn't copy any fields into the common model. Add a @Mapping.from to each field of its model, like Common.Name.",
      ],
    ]);
  });
});
