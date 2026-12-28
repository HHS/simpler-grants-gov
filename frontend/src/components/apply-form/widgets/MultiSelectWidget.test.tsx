import { render, screen } from "@testing-library/react";

import MultiSelect from "./MultiSelectWidget";

it("omits disabled choices on Save but submits an enabled list at its limit", () => {
  const choices = ["Equipment", "Facility"];
  const props = {
    id: "roles",
    schema: { title: "Roles", maxItems: 2 },
    value: choices,
    required: false,
    options: {
      enumOptions: choices.map((value) => ({ label: value, value })),
    },
  };
  const form = (disabled: boolean) => (
    <form aria-label="Participation">
      <MultiSelect {...props} disabled={disabled} />
    </form>
  );
  const { rerender } = render(form(false));
  const submitted = () =>
    Array.from(
      new FormData(screen.getByRole<HTMLFormElement>("form")).entries(),
    );

  expect(submitted()).toEqual([
    ["roles[0]", "Equipment"],
    ["roles[1]", "Facility"],
  ]);

  rerender(form(true));
  expect(submitted()).toEqual([]);
});
