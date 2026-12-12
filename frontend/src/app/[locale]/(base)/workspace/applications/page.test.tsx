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

import {
  PaginatedTableProps,
  ResolvedPaginatedTable,
} from "src/components/core/PaginatedTable";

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

const applications = jest.fn<
  Promise<DeepPartial<ApplicationDetail>[]>,
  [number]
>();
applications.mockResolvedValue([]);

jest.mock("src/services/fetch/fetchers/userApplicationsFetcher", () => ({
  fetchApplicationsPage: (page: number) =>
    applications(page).then((data: DeepPartial<ApplicationDetail>[]) => ({
      data,
      totalPages: data.length ? 1 : 0,
      totalRecords: data.length,
    })),
}));

const mockPaginatedTable = jest.fn<void, [unknown]>();

jest.mock("src/components/core/PaginatedTable", () => {
  const actual = jest.requireActual<
    typeof import("src/components/core/PaginatedTable")
  >("src/components/core/PaginatedTable");

  return {
    ...actual,
    PaginatedTable: (props: unknown) => {
      mockPaginatedTable(props);
      return <div data-testid="mock-paginated-table" />;
    },
  };
});

jest.mock("src/components/core/PaginatedTableClient", () => ({
  PaginatedTableClient: ({ children }: { children: React.ReactNode }) => (
    <section aria-label="Applications">{children}</section>
  ),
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
  });

  const getApplicationsTableProps = async (
    searchParams?: Promise<{ page?: string | string[] }>,
  ) => {
    const component = await Applications({
      params: localeParams,
      searchParams,
    });
    render(component);

    const tableProps = mockPaginatedTable.mock.lastCall?.[0] as
      PaginatedTableProps<ApplicationDetail> | undefined;
    if (!tableProps) {
      throw new Error("Applications did not render a paginated table");
    }
    return tableProps;
  };

  const renderApplicationsTable = async (
    searchParams?: Promise<{ page?: string | string[] }>,
  ) => {
    const tableProps = await getApplicationsTableProps(searchParams);
    return render(await ResolvedPaginatedTable(tableProps));
  };

  describe("no applications have been saved", () => {
    beforeEach(() => {
      applications.mockResolvedValue([]);
    });

    it("passes the correct breadcrumbs", async () => {
      await renderApplicationsTable();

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

    it("uses the requested query-string page", async () => {
      await renderApplicationsTable(Promise.resolve({ page: "3" }));

      expect(applications).toHaveBeenCalledWith(3);
    });

    it("renders correct text", async () => {
      await renderApplicationsTable();

      expect(await screen.findByText("primary")).toBeVisible();
      expect(await screen.findByText("secondary")).toBeVisible();
    });

    it("passes accessibility scan", async () => {
      const { container } = await renderApplicationsTable();
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });
  });

  describe("there was error fetching applications", () => {
    beforeEach(() => {
      applications.mockRejectedValue(new Error("failure"));
    });

    it("general errors render an alert", async () => {
      const tableProps = await getApplicationsTableProps();
      render(await ResolvedPaginatedTable(tableProps));

      expect(await screen.findByTestId("alert")).toBeVisible();
    });

    it("unauthorized errors continue up the stack", async () => {
      applications.mockRejectedValue(
        new UnauthorizedError("No active session"),
      );
      const tableProps = await getApplicationsTableProps();
      await expect(ResolvedPaginatedTable(tableProps)).rejects.toThrow();
    });

    it("passes accessibility scan", async () => {
      const tableProps = await getApplicationsTableProps();
      const { container } = render(await ResolvedPaginatedTable(tableProps));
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
      applications.mockResolvedValue([basicApplication]);
      const { container } = await renderApplicationsTable();
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });

    it("renders headings", async () => {
      applications.mockResolvedValue([basicApplication]);
      await renderApplicationsTable();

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
      applications.mockResolvedValue([basicApplication]);
      await renderApplicationsTable();

      expect(await screen.findByText("November 11, 2025")).toBeVisible();
    });

    it("renders application filing name", async () => {
      applications.mockResolvedValue([basicApplication]);
      await renderApplicationsTable();

      expect(await screen.findByText("first!!!")).toBeVisible();
    });

    it("renders opportunity name and agency", async () => {
      applications.mockResolvedValue([basicApplication]);
      await renderApplicationsTable();

      expect(
        await screen.findByText("Local Pilot-equivalent Opportunity"),
      ).toBeVisible();
      expect(
        await screen.findByText("Health Resources and Services Administration"),
      ).toBeVisible();
    });

    describe("renders status", () => {
      it("if in draft", async () => {
        applications.mockResolvedValue([basicApplication]);
        await renderApplicationsTable();

        expect(
          await screen.findByText("Applications.tableContents.draft"),
        ).toBeVisible();
      });

      it("if submitted", async () => {
        applications.mockResolvedValue([
          {
            ...basicApplication,
            application_status: ApplicationStatus.SUBMITTED,
          },
        ]);
        await renderApplicationsTable();

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });

      it("if approved", async () => {
        applications.mockResolvedValue([
          {
            ...basicApplication,
            application_status: ApplicationStatus.ACCEPTED,
          },
        ]);
        await renderApplicationsTable();

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });
    });

    describe("renders type", () => {
      it("if started as an individual", async () => {
        applications.mockResolvedValue([basicApplication]);
        await renderApplicationsTable();

        expect(
          await screen.findByText("Applications.tableContents.individual"),
        ).toBeVisible();
      });

      it("if started as an organization", async () => {
        applications.mockResolvedValue([
          {
            ...basicApplication,
            organization: {
              sam_gov_entity: { legal_business_name: "Great Organization" },
            },
          },
        ]);
        await renderApplicationsTable();

        expect(await screen.findByText("Great Organization")).toBeVisible();
      });
    });
  });
});
