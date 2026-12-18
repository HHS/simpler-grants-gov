import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, NodeHost, type Program } from "@typespec/compiler";
import { describe, expect, it } from "vitest";

import { ruleSchema } from "../src/model.js";

const MAIN = fileURLToPath(new URL("../../../specs/main.tsp", import.meta.url));

// The question bank has no shared money, count or percentage question yet, so each test
// declares its own. CostRow is the SF-424C's row: a total, the part that isn't allowable,
// and the allowable rest.
const SCALARS = `
@Meta.tag(Catalogue.Tag.money)
scalar Money extends string;
@Meta.tag(Catalogue.Tag.count)
scalar Count extends int32;
scalar Percent extends int32;
model CostRow {
  total?: Money;
  nonAllowable?: Money;
  @Populate.value(Subtract<CostRow.total, [CostRow.nonAllowable]>) allowable?: Money;
}
`;

const programWith = async (source: string) => {
  const dir = await mkdtemp(path.join(tmpdir(), "sgg-formulas-"));
  const entry = path.join(dir, "main.tsp");
  await writeFile(
    entry,
    `import "${MAIN}";\nusing SimplerForms;\nnamespace FormulaTest;\n${SCALARS}\n${source}\n`,
  );
  return compile(NodeHost, entry, { noEmit: true });
};

/** The rule schema of a form model named `Form`, with the diagnostics it reported. */
const emit = async (
  body: string,
  casing: "preserve" | "snake" = "preserve",
) => {
  const p = await programWith(
    `@Meta.form(#{ id: "formula-test", formName: "Formula Test" })\nmodel Form {\n${body}\n}`,
  );
  const rules = ruleSchema(p, model(p, "Form"), casing);
  return { p, rules };
};

const model = (p: Program, name: string) =>
  p.getGlobalNamespaceType().namespaces.get("FormulaTest")!.models.get(name)!;

const messages = (p: Program, code: string) =>
  p.diagnostics
    .filter((d) => d.code === `simpler-forms-sgg/${code}`)
    .map((d) => [d.severity, d.message]);

const rule = (name: string, config: object, order?: number) => ({
  gg_pre_population: { rule: name, ...config, ...(order ? { order } : {}) },
});
const sum = (fields: string[], order?: number) =>
  rule("sum_monetary", { fields }, order);
const subtract = (fields: string[], order?: number) =>
  rule("subtract_monetary", { fields }, order);

/** Check that a formula is reported as one the API can't run, for `reason`. */
const expectUnsupported = async (body: string, reason: string) => {
  const { p } = await emit(body);
  expect(messages(p, "unsupported-formula")).toEqual([
    ["error", `answer isn't calculated by the API: ${reason}.`],
  ]);
};

// Each pattern in the API's hand-written forms (SF-424, SF-424C and the NEH cover sheet) is
// tested under the expression it uses, named after the form it comes from. simpler-forms
// checks the paths and loops; these check the rules.
describe("@Populate.value", () => {
  describe("Sum", () => {
    it("sums siblings at the form's root by their plain names (SF-424)", async () => {
      const { p, rules } = await emit(`
        federal?: Money;
        applicant?: Money;
        @Populate.value(Sum<[Form.federal, Form.applicant]>) total?: Money;
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules).toEqual({ total: sum(["federal", "applicant"]) });
    });

    it("adds up every item of a list of amounts", async () => {
      const { p, rules } = await emit(`
        amounts?: Money[];
        @Populate.value(Sum<Form.amounts>) total?: Money;
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules).toEqual({ total: sum(["amounts[*]"]) });
    });

    it("orders a sum after the sums it reads (NEH cover sheet)", async () => {
      const { p, rules } = await emit(`
        outright?: Money;
        match?: Money;
        costSharing?: Money;
        @Populate.value(Sum<[Form.outright, Form.match]>) fromNeh?: Money;
        @Populate.value(Sum<[Form.fromNeh, Form.costSharing]>) projectCosts?: Money;
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules).toEqual({
        fromNeh: sum(["outright", "match"]),
        projectCosts: sum(["fromNeh", "costSharing"], 2),
      });
    });

    it("copies a field of a model that contains the formula (SF-424C federal funding)", async () => {
      const { p, rules } = await emit(`
        budget?: Budget;
        funding?: Funding;
      }
      model Budget {
        costs?: Money;
      }
      model Funding {
        @Populate.value(Sum<[Path<[Form.budget, Budget.costs]>]>) projectCosts?: Money;
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules).toEqual({
        funding: { projectCosts: sum(["budget.costs"]) },
      });
    });

    it("reads a field a copy renames under its new name", async () => {
      const { p, rules } = await emit(`
        row?: RenamedRow;
        @Populate.value(Sum<[Path<[Form.row, CostRow.total]>]>) rowTotal?: Money;
      }
      model RenamedRow is CostRow;
      @@encodedName(RenamedRow.total, "application/json", "renamedTotal");
      model Unused {
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules.rowTotal).toEqual(sum(["row.renamedTotal"]));
    });

    it("leaves out a sum the API can't run", async () => {
      const { rules } = await emit(`
        count?: Count;
        @Populate.value(Sum<[Form.count]>) answer?: Money;
      `);
      expect(rules).toEqual({});
    });

    it.each([
      [
        "a sum of counts",
        `count?: Count;
         @Populate.value(Sum<[Form.count]>) answer?: Money;`,
        "count isn't money",
      ],
      [
        "an answer that isn't money",
        `amount?: Money;
         @Populate.value(Sum<[Form.amount]>) answer?: Count;`,
        "the API only calculates money",
      ],
      [
        "a field of a containing model inside a list",
        `items?: Item[];
       }
       model Item {
         amount?: Money;
         inner?: Inner;
       }
       model Inner {
         @Populate.value(Sum<[Item.amount]>) answer?: Money;`,
        "it reads Item from inside a list, which the API can't read by absolute path",
      ],
    ])("reports %s as an error", (_, body, reason) =>
      expectUnsupported(body, reason),
    );
    it("reads a field of another model by its Path<> from the form's root", async () => {
      const { p, rules } = await emit(`
        inner?: Inner;
        outer?: Outer;
      }
      model Outer {
        amount?: Money;
        inner?: Inner;
      }
      model Inner {
        @Populate.value(Sum<[Path<[Form.outer, Outer.amount]>]>) answer?: Money;
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules).toEqual({
        inner: { answer: sum(["outer.amount"]) },
        outer: { inner: { answer: sum(["outer.amount"]) } },
      });
    });
  });

  describe("Subtract", () => {
    it("reads each copy of a model from that copy (SF-424C rows)", async () => {
      const { p, rules } = await emit(
        `
        landCosts?: CostRow;
        siteWork?: CopiedRow;
        relocation?: SpreadRow;
        otherRows?: CostRow[];
      }
      model CopiedRow is CostRow;
      model SpreadRow {
        ...CostRow;
      `,
        "snake",
      );
      expect(p.diagnostics).toEqual([]);
      const row = {
        allowable: subtract(["@THIS.total", "@THIS.non_allowable"]),
      };
      expect(rules).toEqual({
        land_costs: row,
        site_work: row,
        relocation: row,
        other_rows: { gg_type: "array", ...row },
      });
    });

    it("reads a field a copy renames under its new name", async () => {
      const { p, rules } = await emit(`
        row?: RenamedRow;
      }
      model RenamedRow is CostRow;
      @@encodedName(RenamedRow.total, "application/json", "renamedTotal");
      model Unused {
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules.row).toEqual({
        allowable: subtract(["@THIS.renamedTotal", "@THIS.nonAllowable"]),
      });
    });

    it.each([
      [
        "a subtraction from every item of a list",
        `bases?: Money[];
         amount?: Money;
         @Populate.value(Subtract<Form.bases, [Form.amount]>) answer?: Money;`,
        "bases is every item of a list, so there's no one amount to subtract from",
      ],
    ])("reports %s as an error", (_, body, reason) =>
      expectUnsupported(body, reason),
    );
  });

  describe("Multiply by a percentage", () => {
    it("takes a percentage of a calculated amount (SF-424C federal share)", async () => {
      const { p, rules } = await emit(`
        funding?: Funding;
      }
      model Funding {
        costs?: Money;
        @Populate.value(Sum<[Funding.costs]>) projectCosts?: Money;
        share?: Percent;
        @Populate.value(Multiply<[Funding.projectCosts, Funding.share, 0.01]>) federalShare?: Money;
      `);
      expect(p.diagnostics).toEqual([]);
      expect(rules.funding.federalShare).toEqual(
        rule(
          "multiply_by_percentage",
          { amount: "@THIS.projectCosts", percentage: "@THIS.share" },
          2,
        ),
      );
    });

    it.each([
      [
        "a percentage that isn't a whole number",
        `base?: Money;
         rate?: string;
         @Populate.value(Multiply<[Form.base, Form.rate, 0.01]>) answer?: Money;`,
        "the percentage rate isn't a whole number",
      ],
      [
        "a percentage of every item of a list",
        `bases?: Money[];
         rate?: Percent;
         @Populate.value(Multiply<[Form.bases, Form.rate, 0.01]>) answer?: Money;`,
        "a percentage reads one amount and one percentage, not every item of a list",
      ],
    ])("reports %s as an error", (_, body, reason) =>
      expectUnsupported(body, reason),
    );
  });

  describe("@Populate.value with @Sgg.prePopulate", () => {
    it("reports a formula on an answer the API populates", async () => {
      const { p } = await emit(`
        amount?: Money;
        @Populate.value(Sum<[Form.amount]>)
        @Sgg.prePopulate(Sgg.PrePopulationRule.agencyName)
        answer?: Money;
      `);
      expect(messages(p, "conflicting-formula")).toEqual([
        [
          "error",
          "answer has both @Populate.value and @Sgg.prePopulate. Use one or the other.",
        ],
      ]);
    });
  });

  describe("@Populate.value with @Sgg.attachment", () => {
    it("reports a formula on an attachment", () =>
      expectUnsupported(
        `amount?: Money;
         @Populate.value(Sum<[Form.amount]>) answer?: Upload;
       }
       @Sgg.attachment
       scalar Upload extends string;
       model Unused {`,
        "it's an attachment, which the API doesn't calculate",
      ));
  });
});
