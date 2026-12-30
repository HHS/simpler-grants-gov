import { expect, type Page } from "@playwright/test";
import type { ExpectedOmb } from "tests/e2e/utils/common/types";

export async function verifyFormOmb(page: Page, expected: ExpectedOmb) {
  for (const [label, value] of [
    ["OMB Number", expected.ombNumber],
    ["Expiration Date", expected.expirationDate],
  ] as const) {
    if (value === null) {
      await expect(page.getByText(new RegExp(`^${label}:`))).toBeHidden();
    } else {
      await expect(
        page.getByText(`${label}: ${value}`, { exact: true }),
      ).toBeVisible();
    }
  }
}
