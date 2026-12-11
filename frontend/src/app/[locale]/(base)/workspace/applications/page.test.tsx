import { render, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { identity } from "lodash";
import Applications from "src/app/[locale]/(base)/workspace/applications/page";
import { UnauthorizedError } from "src/errors";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { DeepPartial } from "src/utils/testing/commonTestUtils";
import { localeParams } from "src/utils/testing/intlMocks";

import { PaginatedTableResponse } from "src/components/core/PaginatedTable";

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

// The applications list now renders through the client-side PaginatedTable,
// which drives pagination with next/navigation.
const mockRouterReplace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockRouterReplace, push: jest.fn() }),
  usePathname: () => "/workspace/applications",
  useSearchParams: () => ({
    get: (key: string) => (key === "page" ? null : null),
    toString: () => "",
  }),
}));

const fetchApplicationsPaginated = jest.fn();

jest.mock("src/services/fetch/fetchers/userApplicationsFetcher", () => ({
  fetchApplicationsPaginated: () =>
    fetchApplicationsPaginated() as Promise<
      PaginatedTableResponse<ApplicationDetail>
    >,
}));

const mockBreadcrumbs = jest.fn();

jest.mock("src/components/core/Breadcrumbs", () => ({
  __esModule: true,
  default: (props: { breadcrumbList: { title: string; path: string }[] }) => {
    mockBreadcrumbs(props);
    return <nav data-testid="mock-breadcrumbs" />;
  },
}));

const searchParams = Promise.resolve({});

/** Build a one-page response for the mocked fetcher. */
const pageResponse = (
  data: ApplicationDetail[],
  overrides: Partial<
    PaginatedTableResponse<ApplicationDetail>["paginationInfo"]
  > = {},
): PaginatedTableResponse<ApplicationDetail> => ({
  data,
  paginationInfo: {
    page_offset: 1,
    page_size: 25,
    total_pages: data.length > 0 ? 1 : 0,
    total_records: data.length,
    ...overrides,
  },
});

describe("Applications", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("no applications have been saved", () => {
    beforeEach(() => {
      fetchApplicationsPaginated.mockResolvedValue(pageResponse([]));
    });

    it("passes the correct breadcrumbs", async () => {
      const component = await Applications({
        params: localeParams,
        searchParams,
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
        searchParams,
      });
      render(component);

      expect(await screen.findByText("primary")).toBeVisible();
      expect(await screen.findByText("secondary")).toBeVisible();
    });

    it("passes accessibility scan", async () => {
      const component = await Applications({
        params: localeParams,
        searchParams,
      });
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });
  });

  describe("there was error fetching applications", () => {
    beforeEach(() => {
      fetchApplicationsPaginated.mockRejectedValue(new Error("failure"));
    });

    it("general errors render an alert", async () => {
      fetchApplicationsPaginated.mockRejectedValue(new Error("failure"));
      const component = await Applications({
        params: localeParams,
        searchParams,
      });
      render(component);

      expect(await screen.findByTestId("alert")).toBeVisible();
    });

    it("unauthorized errors continue up the stack", async () => {
      fetchApplicationsPaginated.mockRejectedValue(
        new UnauthorizedError("No active session"),
      );
      await expect(
        Applications({ params: localeParams, searchParams }),
      ).rejects.toThrow();
    });

    it("passes accessibility scan", async () => {
      fetchApplicationsPaginated.mockRejectedValue(new Error("failure"));
      const component = await Applications({
        params: localeParams,
        searchParams,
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
      fetchApplicationsPaginated.mockResolvedValue(
        pageResponse([basicApplication as ApplicationDetail]),
      );
      const component = await Applications({
        params: localeParams,
        searchParams,
      });
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });

    it("renders the application count", async () => {
      fetchApplicationsPaginated.mockResolvedValue(
        pageResponse([basicApplication as ApplicationDetail]),
      );
      const component = await Applications({
        params: localeParams,
        searchParams,
      });
      render(component);

      expect(
        await screen.findByText("Applications.numApplications"),
      ).toBeVisible();
    });

    it("renders headings", async () => {
      fetchApplicationsPaginated.mockResolvedValue(
        pageResponse([basicApplication as ApplicationDetail]),
      );
      const component = await Applications({
        params: localeParams,
        searchParams,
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
      fetchApplicationsPaginated.mockResolvedValue(
        pageResponse([basicApplication as ApplicationDetail]),
      );
      const component = await Applications({
        params: localeParams,
        searchParams,
      });
      render(component);

      expect(await screen.findByText("November 11, 2025")).toBeVisible();
    });

    it("renders application filing name", async () => {
      fetchApplicationsPaginated.mockResolvedValue(
        pageResponse([basicApplication as ApplicationDetail]),
      );
      const component = await Applications({
        params: localeParams,
        searchParams,
      });
      render(component);

      expect(await screen.findByText("first!!!")).toBeVisible();
    });

    it("renders opportunity name and agency", async () => {
      fetchApplicationsPaginated.mockResolvedValue(
        pageResponse([basicApplication as ApplicationDetail]),
      );
      const component = await Applications({
        params: localeParams,
        searchParams,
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
        fetchApplicationsPaginated.mockResolvedValue(
          pageResponse([basicApplication as ApplicationDetail]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.draft"),
        ).toBeVisible();
      });

      it("if submitted", async () => {
        fetchApplicationsPaginated.mockResolvedValue(
          pageResponse([
            {
              ...basicApplication,
              application_status: ApplicationStatus.SUBMITTED,
            } as ApplicationDetail,
          ]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });

      it("if approved", async () => {
        fetchApplicationsPaginated.mockResolvedValue(
          pageResponse([
            {
              ...basicApplication,
              application_status: ApplicationStatus.ACCEPTED,
            } as ApplicationDetail,
          ]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });
    });

    describe("renders type", () => {
      it("if started as an individual", async () => {
        fetchApplicationsPaginated.mockResolvedValue(
          pageResponse([basicApplication as ApplicationDetail]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams,
        });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.individual"),
        ).toBeVisible();
      });

      it("if started as an organization", async () => {
        fetchApplicationsPaginated.mockResolvedValue(
          pageResponse([
            {
              ...basicApplication,
              organization: {
                sam_gov_entity: { legal_business_name: "Great Organization" },
              },
            } as ApplicationDetail,
          ]),
        );
        const component = await Applications({
          params: localeParams,
          searchParams,
        });
        render(component);

        expect(await screen.findByText("Great Organization")).toBeVisible();
      });
    });
  });
});
