import { describe, expect, it } from "vitest";

import { loadUiSchema } from "../../../parity/harness/load.ts";

interface UiNode {
  type: string;
  scope?: string;
  rule?: { effect: string; condition: { scope: string; schema: unknown } };
  elements?: UiNode[];
}

const POINT_OF_CONTACT = "#/properties/contacts/properties/point_of_contact";
const SAME_AS = `${POINT_OF_CONTACT}/properties/same_as_project_director`;

/** Each control under item 8, with whether it or a layout above it is disabled while the box is checked. */
function pointOfContactControls(
  node: UiNode,
  disabled = false,
  found = new Map<string, boolean>(),
) {
  const rule = node.rule;
  const disables =
    disabled ||
    (rule?.effect === "ENABLE" &&
      rule.condition.scope === SAME_AS &&
      JSON.stringify(rule.condition.schema) === '{"not":{"const":true}}');
  if (node.type === "Control" && node.scope?.startsWith(POINT_OF_CONTACT))
    found.set(node.scope.slice(POINT_OF_CONTACT.length), disables);
  for (const child of node.elements ?? [])
    pointOfContactControls(child, disables, found);
  return found;
}

describe("SF-424 Short layout", () => {
  it("disables every item 8 field while same as project director is checked", () => {
    const controls = pointOfContactControls(
      loadUiSchema("sf424-short") as unknown as UiNode,
    );
    expect(controls.get("/properties/same_as_project_director")).toBe(false);
    controls.delete("/properties/same_as_project_director");
    expect(controls.get("/properties/address/properties/province")).toBe(true);
    expect([...controls].filter(([, disabled]) => !disabled)).toEqual([]);
  });
});
