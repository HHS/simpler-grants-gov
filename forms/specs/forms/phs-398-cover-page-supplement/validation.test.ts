import { describe, expect, it } from "vitest";

import { loadFormValidator } from "../../../parity/harness/validate.ts";

describe("PHS 398 Cover Page Supplement", () => {
  it("requires a former investigator only after a change", async () => {
    const { validate } = await loadFormValidator(
      "phs-398-cover-page-supplement",
    );
    const application = {
      application_type: "Revision",
      income_anticipated: false,
      human_stem_cells: false,
      human_fetal_tissue: { involved: false },
    };
    expect(validate(application)).toBe(true);
    const changes = { investigator_changed: true };
    expect(validate({ ...application, changes })).toBe(false);
    for (const name of [{ first_name: "Rae" }, { last_name: "Lee" }]) {
      const partial = {
        ...application,
        changes: { ...changes, former_investigator: name },
      };
      expect(validate(partial)).toBe(false);
      expect(validate({ ...partial, application_type: "New" })).toBe(true);
      expect(
        validate({
          ...application,
          changes: { investigator_changed: false, former_investigator: name },
        }),
      ).toBe(true);
    }
    expect(
      validate({
        ...application,
        changes: {
          ...changes,
          former_investigator: { first_name: "Rae", last_name: "Lee" },
        },
      }),
    ).toBe(true);
  });
});

it("requires either four-digit registry numbers or an unavailable answer when using stem cells", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-398-cover-page-supplement",
  );
  const application = {
    ...schema.examples.find(
      (example: { human_stem_cells: boolean }) => !example.human_stem_cells,
    ),
    human_stem_cells: true,
  };
  expect(validate(application)).toBe(false);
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

it("requires justification only for a nonstandard euthanasia method", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-398-cover-page-supplement",
  );
  const valid = (
    euthanized: boolean,
    avma_consistent: boolean,
    explanation?: string,
  ) =>
    validate({
      ...schema.examples[0],
      vertebrate_animals_used: true,
      vertebrate_animals: {
        euthanized,
        avma_consistent,
        ...(explanation
          ? { method_and_scientific_justification: explanation }
          : {}),
      },
    });
  expect(valid(true, false)).toBe(false);
  expect(valid(true, false, "Explanation")).toBe(true);
  expect(valid(true, true)).toBe(true);
  expect(valid(false, false)).toBe(true);
});

it("accepts an empty income list only when no income is anticipated", async () => {
  const { schema, validate } = await loadFormValidator(
    "phs-398-cover-page-supplement",
  );
  const empty = {
    ...schema.examples[0],
    income_anticipated: false,
    periods: [],
  };
  expect(validate(empty)).toBe(true);
  expect(validate({ ...empty, income_anticipated: true })).toBe(false);
});

it("uses the two companion answers independently", async () => {
  const { validate } = await loadFormValidator("phs-398-cover-page-supplement");
  const fresh = {
    income_anticipated: false,
    human_stem_cells: false,
    human_fetal_tissue: { involved: false },
    application_type: "New",
    vertebrate_animals_used: false,
  };
  expect(validate(fresh)).toBe(true);
  const animal = { ...fresh, vertebrate_animals_used: true };
  expect(validate(animal)).toBe(false);
  const answered = { ...animal, vertebrate_animals: { euthanized: false } };
  expect(validate(answered)).toBe(true);
  const renewal = { ...answered, application_type: "Renewal" };
  expect(validate(renewal)).toBe(false);
  expect(
    validate({
      ...renewal,
      inventions_and_patents: { inventions_and_patents: false },
    }),
  ).toBe(true);
});

it("ignores inactive follow-ups when the R&R answers change", async () => {
  const { validate } = await loadFormValidator("phs-398-cover-page-supplement");
  const retained = {
    income_anticipated: false,
    human_stem_cells: false,
    human_fetal_tissue: { involved: false },
    application_type: "New",
    vertebrate_animals_used: false,
    vertebrate_animals: { euthanized: true },
    inventions_and_patents: { inventions_and_patents: true },
    changes: { investigator_changed: true, recipient_changed: true },
  };
  expect(validate(retained)).toBe(true);
  expect(
    validate({
      ...retained,
      vertebrate_animals: { euthanized: true, avma_consistent: false },
    }),
  ).toBe(true);
  expect(validate({ ...retained, vertebrate_animals_used: true })).toBe(false);
  expect(
    validate({ ...retained, application_type: "Renewal", changes: {} }),
  ).toBe(false);
  expect(
    validate({
      ...retained,
      application_type: "Revision",
      changes: { recipient_changed: true },
    }),
  ).toBe(false);
  expect(
    validate({
      ...retained,
      application_type: "Revision",
      changes: { recipient_changed: true, former_organization: "Example" },
    }),
  ).toBe(true);
});
