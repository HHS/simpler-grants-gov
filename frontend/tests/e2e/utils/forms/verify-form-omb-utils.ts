import { expect, type Page } from "@playwright/test";

export interface ExpectedOmb {
  ombNumber: string | null;
  expirationDate: string | null;
}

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
