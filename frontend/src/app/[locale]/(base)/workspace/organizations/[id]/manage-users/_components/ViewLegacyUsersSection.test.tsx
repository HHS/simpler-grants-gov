import { render, screen } from "@testing-library/react";

import "@testing-library/jest-dom";

import { axe } from "jest-axe";
import { ViewLegacyUsersSection } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/ViewLegacyUsersSection";
import { mockUseTranslations } from "src/utils/testing/intlMocks";

jest.mock("next-intl/server", () => ({
  getTranslations: () => mockUseTranslations,
}));

describe("ViewLegacyUsersSection", () => {
  const organizationId = "org-123";

  it("renders the heading", async () => {
    render(await ViewLegacyUsersSection({ organizationId }));

    expect(
      screen.getByRole("heading", { level: 2, name: "heading" }),
    ).toBeVisible();
  });

  it("links to the legacy users page in a new tab", async () => {
    render(await ViewLegacyUsersSection({ organizationId }));

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute(
      "href",
      `/workspace/organizations/${organizationId}/manage-users/legacy`,
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent("opensInNewTab");
  });

  it("should not have accessibility violations", async () => {
    const { container } = render(
      await ViewLegacyUsersSection({ organizationId }),
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
