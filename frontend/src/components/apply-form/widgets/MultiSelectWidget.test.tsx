import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApplyFormMessage } from "src/app/[locale]/(base)/workspace/applications/[applicationId]/form/[appFormId]/_components/ApplyFormMessage";
import { useTranslationsMock } from "src/utils/testing/intlMocks";

import MultiSelect from "./MultiSelectWidget";

jest.mock("next-intl", () => ({
  useTranslations: () => useTranslationsMock(),
}));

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

it("focuses the combobox when an error summary link for its field is clicked", async () => {
  const user = userEvent.setup();
  render(
    <>
      <ApplyFormMessage
        error={false}
        validationWarnings={[
          {
            field: "$.roles",
            message: "'roles' is a required property",
            formatted: "Roles is required",
            type: "required",
            value: null,
            htmlField: "roles",
            definition: "/properties/roles",
          },
        ]}
        saved={true}
      />
      <MultiSelect
        id="roles"
        schema={{ title: "Roles" }}
        value={[]}
        required
        options={{ enumOptions: [{ label: "Equipment", value: "Equipment" }] }}
      />
    </>,
  );

  await user.click(screen.getByRole("link", { name: "Roles is required" }));

  expect(screen.getByRole("combobox")).toHaveFocus();
});
