import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

import { loadFormValidator } from "../../../parity/harness/validate.ts";

describe("PHS 398 Training Budget", () => {
  let form: Awaited<ReturnType<typeof loadFormValidator>>;
  beforeAll(async () => {
    form = await loadFormValidator("phs-398-training-budget");
  });

  const period = { start_date: "2027-01-01", end_date: "2027-12-31" };
  const minimum = {
    organization: { uei: "AB12CD34EF56" },
    budget_type: "Project",
    periods: [period],
    justification: "00000000-0000-4000-8000-000000008005",
  };
  const withPeriod = (fields: object) => ({
    ...minimum,
    periods: [{ ...period, ...fields }],
  });

  it("accepts the two-period example before the API calculates totals", () => {
    expect(form.validate(form.schema.examples[0])).toBe(true);
  });

  it.each(["predoc_total", "postdoc_total"])(
    "validates both amounts alongside the counts in %s",
    (group) => {
      const row = {
        full_time: 5,
        stipends: "100.00",
        tuition_and_fees: "0.29",
      };
      expect(form.validate(withPeriod({ [group]: row }))).toBe(true);
      for (const key of ["stipends", "tuition_and_fees"]) {
        expect(
          form.validate(withPeriod({ [group]: { ...row, [key]: "0.001" } })),
        ).toBe(false);
        expect(form.validate.errors?.[0].instancePath).toBe(
          `/periods/0/${group}/${key}`,
        );
      }
    },
  );

  it("requires dates in every period and a single project justification", () => {
    const { justification, ...withoutFile } = minimum;
    expect(form.validate(minimum)).toBe(true);
    expect(form.validate(withoutFile)).toBe(false);
    expect(form.validate({ ...minimum, justification: [justification] })).toBe(
      false,
    );
    for (const dates of [
      { start_date: period.start_date },
      { end_date: period.end_date },
    ]) {
      expect(form.validate({ ...minimum, periods: [period, dates] })).toBe(
        false,
      );
      expect(form.validate.errors?.[0].instancePath).toBe("/periods/1");
    }
  });

  it("allows one through five periods", () => {
    for (const count of [0, 1, 5, 6]) {
      expect(
        form.validate({ ...minimum, periods: Array(count).fill(period) }),
      ).toBe(count >= 1 && count <= 5);
    }
  });

  it("distinguishes a trainee count from the combined count at the same level", () => {
    for (const count of [-1, 0, 1.5, 999, 1000, 9999, 10000]) {
      const level = { stipend_counts: { level7: count } };
      const whole = Number.isInteger(count) && count >= 0;
      expect(form.validate(withPeriod({ postdoc_degree: level }))).toBe(
        whole && count <= 999,
      );
      expect(form.validate(withPeriod({ postdoc_total: level }))).toBe(
        whole && count <= 9999,
      );
    }
  });

  it("allows either budget type and requires a recognized choice", () => {
    for (const budget_type of [
      "Project",
      "Subaward/Consortium",
      "",
      "Other",
      undefined,
    ]) {
      const organization = {
        ...minimum.organization,
        subaward_uei: "XY12ZZ34AB56",
      };
      expect(form.validate({ ...minimum, organization, budget_type })).toBe(
        ["Project", "Subaward/Consortium"].includes(budget_type ?? ""),
      );
    }
  });

  it("requires only the selected organization's UEI", () => {
    const partner = { subaward_uei: "XY12ZZ34AB56" };
    expect(form.validate({ ...minimum, organization: partner })).toBe(false);
    expect(
      form.validate({
        ...minimum,
        organization: partner,
        budget_type: "Subaward/Consortium",
      }),
    ).toBe(true);
    expect(form.validate(minimum)).toBe(true);
    expect(
      form.validate({ ...minimum, budget_type: "Subaward/Consortium" }),
    ).toBe(false);
    expect(
      form.validate.errors?.some(
        (e) => e.params.missingProperty === "subaward_uei",
      ),
    ).toBe(true);
  });

  it("accepts a 64-character cost type and rejects a longer description", () => {
    for (const size of [64, 65]) {
      const cost = { type: "a".repeat(size), funds_requested: "0.29" };
      expect(
        form.validate(
          withPeriod({ indirect_cost1: cost, indirect_cost2: cost }),
        ),
      ).toBe(size === 64);
    }
  });

  it.each(["indirect_cost1", "indirect_cost2"])(
    "requires a type and funds only when the applicant includes %s",
    (key) => {
      const type = "Off-site";
      const funds_requested = "0.00";
      for (const incomplete of [
        { type },
        { funds_requested },
        { rate: "12.50" },
      ]) {
        expect(form.validate(withPeriod({ [key]: incomplete }))).toBe(false);
        expect(form.validate.errors?.[0]).toMatchObject({
          instancePath: "/periods/0/" + key,
          keyword: "required",
        });
      }
      expect(
        form.validate(withPeriod({ [key]: { type: "  ", funds_requested } })),
      ).toBe(false);
      expect(form.validate.errors?.[0].instancePath).toBe(
        "/periods/0/" + key + "/type",
      );
      for (const rate of ["0", "999.99", "-1", "1000", "0.005"]) {
        expect(
          form.validate(withPeriod({ [key]: { type, funds_requested, rate } })),
        ).toBe(rate === "0" || rate === "999.99");
      }
    },
  );

  it.each([
    "/periods/[]/totals/",
    "/periods/[]/predoc_total/",
    "/periods/[]/postdoc_total/",
    "/totals/",
  ])("marks each calculated value under %s as a system value", (group) => {
    const index = JSON.parse(
      readFileSync(
        "dist/canonical/forms/phs-398-training-budget/index.json",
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
  });
});
