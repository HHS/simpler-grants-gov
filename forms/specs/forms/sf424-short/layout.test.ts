import { Ajv } from "ajv";
import { describe, expect, it } from "vitest";

import { loadUiSchema } from "../../../parity/harness/load.ts";

interface Condition {
  type?: "AND" | "OR";
  conditions?: Condition[];
  scope?: string;
  schema?: object;
  failWhenUndefined?: boolean;
}

interface UiNode {
  type: string;
  scope?: string;
  rule?: { effect: string; condition: Condition };
  elements?: UiNode[];
}

const POINT_OF_CONTACT = "#/properties/contacts/properties/point_of_contact";

// Use Ajv's draft-07 build, as JSON Forms does.
const ajv = new Ajv({ strict: false });

/** Return the answer a rule's scope points to. */
function answerAt(data: unknown, scope: string) {
  return scope
    .replace(/^#\/properties\//, "")
    .split("/properties/")
    .reduce<unknown>(
      (value, key) => (value as Record<string, unknown> | undefined)?.[key],
      data,
    );
}

/** Evaluate a rule condition the way JSON Forms does. */
function holds(condition: Condition, data: unknown): boolean {
  if (condition.type === "AND")
    return condition.conditions!.every((c) => holds(c, data));
  if (condition.type === "OR")
    return condition.conditions!.some((c) => holds(c, data));
  const value = answerAt(data, condition.scope!);
  if (value === undefined && condition.failWhenUndefined) return false;
  return ajv.validate(condition.schema!, value);
}

/**
 * Return each item 8 control as "enabled", "disabled", or "hidden" for `data`. As in JSON
 * Forms, a hidden layout hides everything under it, and a control's own enable rule replaces
 * the enablement its layout passes down.
 */
function pointOfContactStates(
  node: UiNode,
  data: unknown,
  enabled = true,
  found = new Map<string, string>(),
) {
  const { rule } = node;
  const result = rule && holds(rule.condition, data);
  if (
    (rule?.effect === "HIDE" && result) ||
    (rule?.effect === "SHOW" && !result)
  )
    return hide(node, found);
  if (rule?.effect === "ENABLE") enabled = !!result;
  if (rule?.effect === "DISABLE") enabled = !result;
  if (node.type === "Control" && node.scope?.startsWith(POINT_OF_CONTACT))
    found.set(
      node.scope.slice(POINT_OF_CONTACT.length),
      enabled ? "enabled" : "disabled",
    );
  for (const child of node.elements ?? [])
    pointOfContactStates(child, data, enabled, found);
  return found;
}

/** Record `node` and every item 8 control under it as "hidden". */
function hide(node: UiNode, found: Map<string, string>) {
  if (node.scope?.startsWith(POINT_OF_CONTACT))
    found.set(node.scope.slice(POINT_OF_CONTACT.length), "hidden");
  for (const child of node.elements ?? []) hide(child, found);
  return found;
}

describe("SF-424 Short layout", () => {
  it.each([{ country: undefined }, { country: "USA" }, { country: "CAN" }])(
    "disables or hides every item 8 field while same as project director is checked (country $country)",
    ({ country }) => {
      const states = pointOfContactStates(
        loadUiSchema("sf424-short") as unknown as UiNode,
        {
          contacts: {
            point_of_contact: {
              same_as_project_director: true,
              address: { country },
            },
          },
        },
      );
      expect(states.get("/properties/same_as_project_director")).toBe(
        "enabled",
      );
      states.delete("/properties/same_as_project_director");
      expect(states.get("/properties/address/properties/state")).toBe(
        "disabled",
      );
      expect(states.get("/properties/address/properties/province")).toBe(
        "hidden",
      );
      expect([...states].filter(([, state]) => state === "enabled")).toEqual(
        [],
      );
    },
  );
});
