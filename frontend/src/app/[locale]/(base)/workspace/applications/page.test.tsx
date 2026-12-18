import { render, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { identity } from "lodash";
import Applications from "src/app/[locale]/(base)/workspace/applications/page";
import { UnauthorizedError } from "src/errors";
import { ApplicationsPage } from "src/services/fetch/fetchers/userApplicationsFetcher";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { DeepPartial } from "src/utils/testing/commonTestUtils";
import { localeParams } from "src/utils/testing/intlMocks";

import { LAST_PAGE_MESSAGE } from "src/components/core/PaginatedTable";

jest.mock("react", () => ({
  ...jest.requireActual<typeof import("react")>("react"),
  use: jest.fn(() => ({
    locale: "en",
  })),
}));

jest.mock("next-intl/server", () => ({
  getTranslations: () => identity,
  setRequestLocale: identity,
}));

const applicationsPage = jest.fn();

jest.mock("src/services/fetch/fetchers/userApplicationsFetcher", () => ({
  fetchApplicationsPage: (page: number) =>
    applicationsPage(page) as Promise<ApplicationsPage>,
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => "/en/workspace/applications",
  useSearchParams: () => new URLSearchParams(),
}));

const mockUrlUpdater = jest.fn();

jest.mock("src/components/core/ClientSideUrlUpdater", () => ({
  ClientSideUrlUpdater: (props: { param?: string; value?: string }) => {
    mockUrlUpdater(props);
    return null;
  },
}));

const pageResult = (
  applications: unknown[],
  totalPages = 1,
  totalRecords?: number,
) => ({
  applications,
  paginationInfo: {
    order_by: "created_at",
    page_offset: 1,
    page_size: 25,
    sort_direction: "descending",
    total_pages: totalPages,
    total_records: totalRecords ?? applications.length,
  },
});

const noSearchParams = Promise.resolve({});
const searchParamsWithPage = (page: string) => Promise.resolve({ page });

const mockBreadcrumbs = jest.fn();

jest.mock("src/components/core/Breadcrumbs", () => ({
  __esModule: true,
  default: (props: { breadcrumbList: { title: string; path: string }[] }) => {
    mockBreadcrumbs(props);
    return <nav data-testid="mock-breadcrumbs" />;
  },
}));

describe("Applications", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("no applications have been saved", () => {
    beforeEach(() => {
      applicationsPage.mockResolvedValue(pageResult([]));
    });

    it("passes the correct breadcrumbs", async () => {
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(screen.getByTestId("mock-breadcrumbs")).toBeInTheDocument();

      expect(mockBreadcrumbs).toHaveBeenCalledWith({
        breadcrumbList: [
          {
            title: "breadcrumbWorkspace",
            path: "/workspace",
          },
          {
            title: "breadcrumbApplications",
          },
        ],
      });
    });

    it("renders correct text", async () => {
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(await screen.findByText("primary")).toBeVisible();
      expect(await screen.findByText("secondary")).toBeVisible();
    });

    it("passes accessibility scan", async () => {
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });
  });

  describe("there was error fetching applications", () => {
    beforeEach(() => {
      applicationsPage.mockRejectedValue(new Error("failure"));
    });

    it("general errors render an alert", async () => {
      applicationsPage.mockRejectedValue(new Error("failure"));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(await screen.findByTestId("alert")).toBeVisible();
    });

    it("unauthorized errors continue up the stack", async () => {
      applicationsPage.mockRejectedValue(
        new UnauthorizedError("No active session"),
      );
      await expect(
        Applications({ params: localeParams, searchParams: noSearchParams }),
      ).rejects.toThrow();
    });

    it("passes accessibility scan", async () => {
      applicationsPage.mockRejectedValue(new Error("failure"));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });
  });

  describe("an application is returned", () => {
    let basicApplication: DeepPartial<ApplicationDetail>;
    beforeEach(() => {
      basicApplication = {
        application_id: "1a4d247b-ca08-4855-bdcd-e48432cd6d71",
        application_name: "first!!!",
        application_status: ApplicationStatus.IN_PROGRESS,
        competition: {
          closing_date: "2025-11-11",
          competition_id: "642a4dda-8c13-4bc6-bbae-1a0d133d90a6",
          competition_title: "Truth common can board.",
          is_open: true,
          opening_date: "2025-10-26",
          opportunity: {
            agency_name: "Health Resources and Services Administration",
            opportunity_id: "c9e472ab-2561-4ac3-b514-63781bc6a404",
            opportunity_title: "Local Pilot-equivalent Opportunity",
          },
        },
      };
    });

    it("passes accessibility scan", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication]));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });

    it("renders headings", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication]));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(
        screen.getAllByText("Applications.tableHeadings.closeDate"),
      ).toHaveLength(2);
      expect(
        screen.getAllByText("Applications.tableHeadings.status"),
      ).toHaveLength(2);
      expect(
        screen.getAllByText("Applications.tableHeadings.applicationName"),
      ).toHaveLength(2);
      expect(
        screen.getAllByText("Applications.tableHeadings.type"),
      ).toHaveLength(2);
      expect(
        screen.getAllByText("Applications.tableHeadings.opportunity"),
      ).toHaveLength(2);
    });

    it("renders close date", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication]));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(await screen.findByText("November 11, 2025")).toBeVisible();
    });

    it("renders application filing name", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication]));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(await screen.findByText("first!!!")).toBeVisible();
    });

    it("renders opportunity name and agency", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication]));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(
        await screen.findByText("Local Pilot-equivalent Opportunity"),
      ).toBeVisible();
      expect(
        await screen.findByText("Health Resources and Services Administration"),
      ).toBeVisible();
    });

    describe("renders status", () => {
      it("if in draft", async () => {
        applicationsPage.mockResolvedValue(pageResult([basicApplication]));
        const component = await Applications({
          params: localeParams,
          searchParams: noSearchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.draft"),
        ).toBeVisible();
      });

      it("if submitted", async () => {
        applicationsPage.mockResolvedValue(
          pageResult([
            {
              ...basicApplication,
              application_status: ApplicationStatus.SUBMITTED,
            },
          ]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams: noSearchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });

      it("if approved", async () => {
        applicationsPage.mockResolvedValue(
          pageResult([
            {
              ...basicApplication,
              application_status: ApplicationStatus.ACCEPTED,
            },
          ]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams: noSearchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });
    });

    describe("renders type", () => {
      it("if started as an individual", async () => {
        applicationsPage.mockResolvedValue(pageResult([basicApplication]));
        const component = await Applications({
          params: localeParams,
          searchParams: noSearchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.individual"),
        ).toBeVisible();
      });

      it("if started as an organization", async () => {
        applicationsPage.mockResolvedValue(
          pageResult([
            {
              ...basicApplication,
              organization: {
                sam_gov_entity: { legal_business_name: "Great Organization" },
              },
            },
          ]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams: noSearchParams,
        });
        render(component);

        expect(await screen.findByText("Great Organization")).toBeVisible();
      });
    });
  });
  describe("pagination", () => {
    let basicApplication: DeepPartial<ApplicationDetail>;
    beforeEach(() => {
      basicApplication = {
        application_id: "1a4d247b-ca08-4855-bdcd-e48432cd6d71",
        application_name: "first!!!",
        application_status: ApplicationStatus.IN_PROGRESS,
        competition: {
          closing_date: "2025-11-11",
          competition_id: "642a4dda-8c13-4bc6-bbae-1a0d133d90a6",
          competition_title: "Truth common can board.",
          is_open: true,
          opening_date: "2025-10-26",
          opportunity: {
            agency_name: "Health Resources and Services Administration",
            opportunity_id: "c9e472ab-2561-4ac3-b514-63781bc6a404",
            opportunity_title: "Local Pilot-equivalent Opportunity",
          },
        },
      };
    });

    it("fetches page 1 when no page search param is present", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication], 3, 60));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(applicationsPage).toHaveBeenCalledWith(1);
    });

    it("fetches and renders the page named in the search params", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication], 3, 60));
      const component = await Applications({
        params: localeParams,
        searchParams: searchParamsWithPage("2"),
      });
      render(component);

      expect(applicationsPage).toHaveBeenCalledWith(2);
      expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(
        screen.getByRole("button", { name: "Next page" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Previous page" }),
      ).toBeInTheDocument();
    });

    it("shows pagination with a single page when there is only one page", async () => {
      applicationsPage.mockResolvedValue(pageResult([basicApplication], 1, 1));
      const component = await Applications({
        params: localeParams,
        searchParams: noSearchParams,
      });
      render(component);

      expect(
        screen.getByRole("button", { name: "Last page, page 1" }),
      ).toBeInTheDocument();
    });

    it("refetches the last page and shows a notice when the page is out of range", async () => {
      applicationsPage.mockImplementation((page: number) =>
        Promise.resolve(
          page === 2
            ? pageResult([basicApplication], 2, 30)
            : pageResult([], 2, 30),
        ),
      );
      const component = await Applications({
        params: localeParams,
        searchParams: searchParamsWithPage("9"),
      });
      render(component);

      expect(applicationsPage).toHaveBeenCalledWith(9);
      expect(applicationsPage).toHaveBeenCalledWith(2);
      expect(await screen.findByText(LAST_PAGE_MESSAGE)).toBeVisible();
      expect(await screen.findByText("first!!!")).toBeVisible();
      expect(mockUrlUpdater).toHaveBeenCalledWith({
        param: "page",
        value: "2",
      });
    });
  });
});
