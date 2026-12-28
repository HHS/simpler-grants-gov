import { expect, it } from "vitest";

import { loadFormValidator } from "../../../parity/harness/validate.ts";

it("checks each registry number and rejects a conflicting unavailable answer", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-fellowship-supplemental-form",
  );
  const application = {
    ...schema.examples.find(
      (example: { human_stem_cells: boolean }) => !example.human_stem_cells,
    ),
    human_stem_cells: true,
  };
  // DAT G-1-03 requires either G-1-06 or G-1-09 when the applicant answers Yes.
  expect(validate(application)).toBe(false);
  expect(validate({ ...application, registry_numbers: [] })).toBe(false);
  expect(validate({ ...application, registry_number_unavailable: false })).toBe(
    false,
  );
  expect(validate({ ...application, registry_number_unavailable: true })).toBe(
    true,
  );
  expect(validate({ ...application, registry_numbers: ["0004"] })).toBe(true);
  expect(validate({ ...application, registry_numbers: ["0004", "12"] })).toBe(
    false,
  );
  expect(
    validate({
      ...application,
      registry_numbers: ["0004"],
      registry_number_unavailable: true,
    }),
  ).toBe(false);
});

it("requires a degree and completion date together", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-fellowship-supplemental-form",
  );
  const application = schema.examples[0];
  const degree_type = "MA: Master of Arts";
  const degree_date = "05/2028";
  expect(validate(application)).toBe(true);
  expect(validate({ ...application, degree_date })).toBe(false);
  expect(validate({ ...application, degree_type })).toBe(false);
  expect(validate({ ...application, degree_type, degree_date })).toBe(true);
  expect(
    validate({ ...application, degree_type, degree_date: "13/2028" }),
  ).toBe(false);
});

it("requires a level and type for each reported support period", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-fellowship-supplemental-form",
  );
  const application = { ...schema.examples[0], has_nrsa_support: true };
  expect(validate(application)).toBe(false);
  const row = { level: "Predoctoral", support_type: "Individual" };
  expect(validate({ ...application, prior_support_records: [row] })).toBe(true);
  expect(
    validate({
      ...application,
      prior_support_records: [row, { level: "Predoctoral" }],
    }),
  ).toBe(false);
});

it("accepts exact month fractions through the salary and stipend limits", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-fellowship-supplemental-form",
  );
  const valid = (salary: string, stipend: string) =>
    validate({
      ...schema.examples[0],
      institutional_base_salary: {
        amount: "100",
        academic_period: "9-month",
        number_of_months: salary,
      },
      federal_stipend_requested: { amount: "100", number_of_months: stipend },
      supplementation_from_other_sources: {
        amount: "100",
        number_of_months: stipend,
        type: "Salary",
        source: "Institution",
      },
    });
  expect(valid("0.29", "1.15")).toBe(true);
  expect(valid("24.00", "12.00")).toBe(true);
  expect(valid("0", "0")).toBe(true);
  expect(valid("24.01", "0")).toBe(false);
  expect(valid("0", "12.01")).toBe(false);
  expect(valid("-1", "0")).toBe(false);
  expect(valid("0", "1.111")).toBe(false);
});

it("changes required uploads when the cover answer changes", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-fellowship-supplemental-form",
  );
  const fresh = { ...schema.examples[0], application_type: "New" };
  expect(validate(fresh)).toBe(true);
  const intro = {
    introduction_to_application: "00000000-0000-4000-8000-000000000123",
  };
  const progress = {
    progress_report_publication_list: "00000000-0000-4000-8000-000000000124",
  };
  for (const application_type of ["Revision", "Resubmission"]) {
    const example = { ...fresh, application_type };
    expect(validate({ ...example, ...progress })).toBe(false);
    expect(validate({ ...example, ...intro })).toBe(true);
  }
  const renewal = { ...fresh, application_type: "Renewal" };
  expect(validate({ ...renewal, ...intro })).toBe(false);
  expect(validate({ ...renewal, ...progress })).toBe(true);
});

it.each(["tuition", "childcare"])(
  "validates the %s choice and each year independently",
  async (field) => {
    const { schema, validate } = await loadFormValidator(
      "phs-fellowship-supplemental-form",
    );
    const application = schema.examples[0];
    const requested = "Funds Requested";
    expect(validate({ ...application, [field]: {} })).toBe(false);
    expect(validate({ ...application, [field]: { requested: "Yes" } })).toBe(
      false,
    );
    expect(
      validate({
        ...application,
        [field]: { requested, year1: "0.00", year4: "1.15" },
      }),
    ).toBe(true);
    for (let year = 1; year <= 6; year++) {
      expect(
        validate({
          ...application,
          [field]: { requested, [`year${year}`]: "0.001" },
        }),
      ).toBe(false);
    }
  },
);

it("requires an explanation only while the animal answers call for it", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-fellowship-supplemental-form",
  );
  const active = {
    ...schema.examples[0],
    vertebrate_animals_used: true,
    vertebrate_animals: schema.examples[0].goals,
    are_animals_euthanized: true,
    avma_consistent: false,
  };
  expect(validate(active)).toBe(false);
  expect(
    validate({ ...active, euthanasia_method_description: "See protocol" }),
  ).toBe(true);
  expect(validate({ ...active, are_animals_euthanized: false })).toBe(true);
  expect(validate({ ...active, vertebrate_animals_used: false })).toBe(true);
});
