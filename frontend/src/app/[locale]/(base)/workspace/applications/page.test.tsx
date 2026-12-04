import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

const mockPush = jest.fn();
const mockReplace = jest.fn();
let currentQueryString = "";

jest.mock("next/navigation", () => ({
  usePathname: () => "/workspace/applications",
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  useSearchParams: () => new URLSearchParams(currentQueryString),
}));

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

const mockFetchApplicationsPaginated = jest.fn();

const toPaginatedResponse = (
  items: DeepPartial<ApplicationDetail>[],
  pageOffset = 1,
  totalPages?: number,
  totalRecords?: number,
): PaginatedTableResponse<ApplicationDetail> => ({
  data: items as ApplicationDetail[],
  paginationInfo: {
    page_offset: pageOffset,
    page_size: 25,
    total_pages: totalPages ?? (items.length > 0 ? 1 : 0),
    total_records: totalRecords ?? items.length,
  },
});

jest.mock("src/services/fetch/fetchers/userApplicationsFetcher", () => ({
  fetchApplicationsPaginated: (page?: number) =>
    mockFetchApplicationsPaginated(page) as Promise<
      PaginatedTableResponse<ApplicationDetail>
    >,
}));

jest.mock("src/app/[locale]/(base)/workspace/applications/actions", () => ({
  fetchApplicationsPageAction: (page: number) =>
    mockFetchApplicationsPaginated(page) as Promise<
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

describe("Applications", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    currentQueryString = "";
  });

  describe("no applications have been saved", () => {
    beforeEach(() => {
      mockFetchApplicationsPaginated.mockResolvedValue(toPaginatedResponse([]));
    });

    it("passes the correct breadcrumbs", async () => {
      const component = await Applications({ params: localeParams });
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
      const component = await Applications({ params: localeParams });
      render(component);

      expect(await screen.findByText("primary")).toBeVisible();
      expect(await screen.findByText("secondary")).toBeVisible();
    });

    it("passes accessibility scan", async () => {
      const component = await Applications({ params: localeParams });
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });
  });

  describe("there was error fetching applications", () => {
    beforeEach(() => {
      mockFetchApplicationsPaginated.mockRejectedValue(new Error("failure"));
    });

    it("general errors render an alert", async () => {
      const component = await Applications({ params: localeParams });
      render(component);

      expect(await screen.findByTestId("alert")).toBeVisible();
    });

    it("unauthorized errors continue up the stack", async () => {
      mockFetchApplicationsPaginated.mockRejectedValue(
        new UnauthorizedError("No active session"),
      );
      await expect(Applications({ params: localeParams })).rejects.toThrow();
    });

    it("passes accessibility scan", async () => {
      const component = await Applications({ params: localeParams });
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
      mockFetchApplicationsPaginated.mockResolvedValue(
        toPaginatedResponse([basicApplication]),
      );
      const component = await Applications({ params: localeParams });
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });

    it("renders headings and single-page pagination UI", async () => {
      mockFetchApplicationsPaginated.mockResolvedValue(
        toPaginatedResponse([basicApplication]),
      );
      const component = await Applications({ params: localeParams });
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
      expect(
        screen.getByRole("navigation", { name: /pagination/i }),
      ).toBeInTheDocument();
    });

    it("renders close date", async () => {
      mockFetchApplicationsPaginated.mockResolvedValue(
        toPaginatedResponse([basicApplication]),
      );
      const component = await Applications({ params: localeParams });
      render(component);

      expect(await screen.findByText("November 11, 2025")).toBeVisible();
    });

    it("renders application filing name", async () => {
      mockFetchApplicationsPaginated.mockResolvedValue(
        toPaginatedResponse([basicApplication]),
      );
      const component = await Applications({ params: localeParams });
      render(component);

      expect(await screen.findByText("first!!!")).toBeVisible();
    });

    it("renders opportunity name and agency", async () => {
      mockFetchApplicationsPaginated.mockResolvedValue(
        toPaginatedResponse([basicApplication]),
      );
      const component = await Applications({ params: localeParams });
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
        mockFetchApplicationsPaginated.mockResolvedValue(
          toPaginatedResponse([basicApplication]),
        );
        const component = await Applications({ params: localeParams });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.draft"),
        ).toBeVisible();
      });

      it("if submitted", async () => {
        mockFetchApplicationsPaginated.mockResolvedValue(
          toPaginatedResponse([
            {
              ...basicApplication,
              application_status: ApplicationStatus.SUBMITTED,
            },
          ]),
        );
        const component = await Applications({ params: localeParams });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });

      it("if approved", async () => {
        mockFetchApplicationsPaginated.mockResolvedValue(
          toPaginatedResponse([
            {
              ...basicApplication,
              application_status: ApplicationStatus.ACCEPTED,
            },
          ]),
        );
        const component = await Applications({ params: localeParams });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });
    });

    describe("renders type", () => {
      it("if started as an individual", async () => {
        mockFetchApplicationsPaginated.mockResolvedValue(
          toPaginatedResponse([basicApplication]),
        );
        const component = await Applications({ params: localeParams });
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.individual"),
        ).toBeVisible();
      });

      it("if started as an organization", async () => {
        mockFetchApplicationsPaginated.mockResolvedValue(
          toPaginatedResponse([
            {
              ...basicApplication,
              organization: {
                sam_gov_entity: { legal_business_name: "Great Organization" },
              },
            },
          ]),
        );
        const component = await Applications({ params: localeParams });
        render(component);

        expect(await screen.findByText("Great Organization")).toBeVisible();
      });
    });

    it("supports multi-page navigation and URL updates via PaginatedTable", async () => {
      const user = userEvent.setup();
      const page2App: DeepPartial<ApplicationDetail> = {
        ...basicApplication,
        application_id: "2b4d247b-ca08-4855-bdcd-e48432cd6d72",
        application_name: "page two application",
      };

      mockFetchApplicationsPaginated.mockImplementation((page = 1) => {
        if (page === 2) {
          return Promise.resolve(toPaginatedResponse([page2App], 2, 3, 60));
        }
        return Promise.resolve(
          toPaginatedResponse([basicApplication], 1, 3, 60),
        );
      });

      const component = await Applications({
        params: localeParams,
        searchParams: Promise.resolve({ page: "1" }),
      });
      render(component);

      expect(await screen.findByText("first!!!")).toBeVisible();
      const page2Button = screen.getByRole("button", { name: /page 2/i });
      await user.click(page2Button);

      expect(await screen.findByText("page two application")).toBeVisible();
      expect(mockPush).toHaveBeenCalledWith("/workspace/applications?page=2", {
        scroll: false,
      });
    });
  });
});
