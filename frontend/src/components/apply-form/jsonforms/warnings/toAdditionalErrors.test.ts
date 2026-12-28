import { toAdditionalErrors } from "src/components/apply-form/jsonforms/warnings";

describe("toAdditionalErrors", () => {
  it.each([
    ["$.title", "/title"],
    ["$.applicant.address.city", "/applicant/address/city"],
    ["$.people[0].first_name", "/people/0/first_name"],
    ["$.people[1].phones[0]", "/people/1/phones/0"],
    ["$.people", "/people"],
  ])("points a warning on %s at %s", (field, instancePath) => {
    expect(toAdditionalErrors([{ field, message: "m" }])).toEqual([
      expect.objectContaining({ instancePath }),
    ]);
  });

  it.each([
    [
      "$.applicant.name",
      "/properties/applicant/properties/name/properties/first_name",
      "/applicant/name/first_name",
    ],
    [
      "$.applicant",
      "/properties/applicant/properties/name/properties/first_name",
      "/applicant/name/first_name",
    ],
    [
      "$.people[1].name",
      "/properties/people/items/properties/name/properties/first_name",
      "/people/1/name/first_name",
    ],
    ["$.title", "/properties/title", "/title"],
    // No index for the entry, so the warning stays on the list.
    ["$.people", "/properties/people/items/properties/first_name", "/people"],
    ["$.other", "/properties/applicant/properties/name", "/other"],
  ])(
    "points a warning on %s that the page matched to %s at %s",
    (field, definition, instancePath) => {
      expect(toAdditionalErrors([{ field, definition, message: "m" }])).toEqual(
        [expect.objectContaining({ instancePath })],
      );
    },
  );

  it("shows a warning's formatted message when it has one", () => {
    expect(
      toAdditionalErrors([
        {
          field: "$.title",
          message: "'title' is a required property",
          formatted: "Project Title is required",
        },
        { field: "$.title", message: "is too long" },
      ]).map((error) => error.message),
    ).toEqual(["Project Title is required", "is too long"]);
  });

  it("shows a message once when the page passes the same warning twice", () => {
    const warning = {
      field: "$.people[0].city",
      message: "'city' is a required property",
      formatted: "City is required",
    };

    expect(toAdditionalErrors([warning, { ...warning }])).toEqual([
      expect.objectContaining({
        instancePath: "/people/0/city",
        message: "City is required",
      }),
    ]);
  });
});
