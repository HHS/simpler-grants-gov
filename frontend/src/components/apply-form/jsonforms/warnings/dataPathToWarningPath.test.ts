import { dataPathToWarningPath } from "src/components/apply-form/jsonforms/warnings";

describe("dataPathToWarningPath", () => {
  it.each([
    ["title", "$.title"],
    ["people", "$.people"],
    ["people.0.phones.1.number", "$.people[0].phones[1].number"],
  ])("converts %s to the API's validation warning path", (path, warning) => {
    expect(dataPathToWarningPath(path)).toEqual(warning);
  });
});
