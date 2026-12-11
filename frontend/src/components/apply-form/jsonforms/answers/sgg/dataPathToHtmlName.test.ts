import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";

describe("dataPathToHtmlName", () => {
  it.each([
    ["title", "title"],
    ["address.city", "address--city"],
    ["people.0.bio", "people[0]--bio"],
    ["a.0.b.1.c", "a[0]--b[1]--c"],
    ["places.0", "places[0]"],
  ])(
    "converts %s to the HTML field name the save action reads",
    (path, name) => {
      expect(dataPathToHtmlName(path)).toEqual(name);
    },
  );
});
