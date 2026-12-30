import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

import { loadFormValidator } from "../../../parity/harness/validate.ts";

describe("PHS 398 Modular Budget", () => {
  let form: Awaited<ReturnType<typeof loadFormValidator>>;
  beforeAll(async () => {
    form = await loadFormValidator("phs-398-modular-budget");
  });

  const period = { direct_costs_less_consortium_indirect: "25000.00" };
  const row = { type: "Salary & Wages", funds_requested: "0.00" };
  const withRows = (...rows: object[]) => ({
    periods: [{ ...period, indirect_costs: rows }],
  });

  it("accepts the example answers before any totals are calculated", () => {
    for (const sample of form.schema.examples) {
      expect(form.validate(sample), JSON.stringify(form.validate.errors)).toBe(
        true,
      );
    }
  });

  it("requires one to five periods", () => {
    for (const count of [0, 1, 5, 6]) {
      const periods = Array(count).fill(period);
      expect(form.validate({ periods })).toBe(count >= 1 && count <= 5);
    }
  });

  it("accepts all eleven module amounts, including zero", () => {
    for (let i = 0; i <= 10; i++) {
      const direct_costs_less_consortium_indirect = (25000 * i).toFixed(2);
      expect(
        form.validate({
          periods: [{ direct_costs_less_consortium_indirect }],
        }),
      ).toBe(true);
    }
  });

  it.each([undefined, "-25000", "25001.00", "25000.01", "275000"])(
    "rejects %s in a later period",
    (amount) => {
      const periods = [
        period,
        { direct_costs_less_consortium_indirect: amount },
      ];
      expect(form.validate({ periods })).toBe(false);
      expect(form.validate.errors?.[0].instancePath).toMatch(
        /^\/periods\/1(\/|$)/,
      );
    },
  );

  it("allows four indirect costs in each of five periods", () => {
    const periods = Array.from({ length: 5 }, () => ({
      ...period,
      indirect_costs: Array(4).fill(row),
    }));
    expect(form.validate({ periods })).toBe(true);
    periods[4].indirect_costs.push(row);
    expect(form.validate({ periods })).toBe(false);
    expect(form.validate.errors?.[0]).toMatchObject({
      instancePath: "/periods/4/indirect_costs",
      keyword: "maxItems",
    });
  });

  it("rejects an indirect cost type containing only spaces", () => {
    expect(form.validate(withRows({ ...row, type: "  " }))).toBe(false);
    expect(form.validate.errors?.[0].instancePath).toBe(
      "/periods/0/indirect_costs/0/type",
    );
  });

  it.each(["type", "funds_requested"])(
    "requires %s for every indirect cost",
    (key) => {
      const incomplete = { ...row };
      delete incomplete[key as keyof typeof row];
      expect(form.validate(withRows(row, incomplete))).toBe(false);
      expect(form.validate.errors?.[0]).toMatchObject({
        keyword: "required",
        instancePath: "/periods/0/indirect_costs/1",
        params: { missingProperty: key },
      });
    },
  );

  it("limits the indirect cost rate to 0 through 999.99 with up to two decimal places", () => {
    for (const rate of ["0", "25.5", "999.99"]) {
      expect(form.validate(withRows({ ...row, rate }))).toBe(true);
    }
    for (const rate of ["-0.01", "0.005", "1000"]) {
      expect(form.validate(withRows({ ...row, rate }))).toBe(false);
    }
  });

  it.each(["/periods/[]/totals/", "/totals/"])(
    "marks each calculated value under %s as a system value",
    (group) => {
      const index = JSON.parse(
        readFileSync(
          "dist/canonical/forms/phs-398-modular-budget/index.json",
          "utf8",
        ),
      ) as {
        fieldOccurrences: {
          path: string;
          leaf: boolean;
          responseRole?: string;
        }[];
      };
      const fields = index.fieldOccurrences.filter(
        ({ path, leaf }) => leaf && path.startsWith(group),
      );
      expect(fields.length).toBeGreaterThan(0);
      expect(
        fields.filter(({ responseRole }) => responseRole !== "systemValue"),
      ).toEqual([]);
    },
  );
});
