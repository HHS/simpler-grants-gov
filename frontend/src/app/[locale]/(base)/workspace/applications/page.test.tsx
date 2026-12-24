import { render, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import { identity } from "lodash";
import Applications from "src/app/[locale]/(base)/workspace/applications/page";
import { MissingAuthError, UnauthorizedError } from "src/errors";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { DeepPartial } from "src/utils/testing/commonTestUtils";
import { localeParams } from "src/utils/testing/intlMocks";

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

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/workspace/applications",
  useSearchParams: () => new URLSearchParams(),
}));

const emptyApplicationsPage = {
  data: [],
  pagination_info: {
    page_offset: 1,
    page_size: 25,
    total_pages: 0,
    total_records: 0,
  },
};

const applicationPage = (
  data: DeepPartial<ApplicationDetail>[],
  totalRecords = data.length,
) => ({
  data,
  pagination_info: {
    page_offset: 1,
    page_size: 25,
    total_pages: totalRecords > 0 ? 1 : 0,
    total_records: totalRecords,
  },
});

const pageProps = {
  params: localeParams,
  searchParams: Promise.resolve({}),
};

const applications = jest.fn().mockResolvedValue(emptyApplicationsPage);

jest.mock("src/services/logger/simplerLogger", () => ({
  logger: { error: jest.fn() },
}));

jest.mock("src/services/fetch/fetchers/userApplicationsFetcher", () => ({
  fetchApplicationsPage: (page: number) =>
    applications(page) as Promise<{ data: ApplicationDetail[] }>,
}));

const mockBreadcrumbs = jest.fn();

jest.mock("src/components/core/UnauthenticatedMessage", () => ({
  UnauthenticatedMessage: () => <div>SHARED SIGNED OUT MESSAGE</div>,
}));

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
      applications.mockResolvedValue(emptyApplicationsPage);
    });

    it("passes the correct breadcrumbs", async () => {
      const component = await Applications(pageProps);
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
      const component = await Applications(pageProps);
      render(component);

      expect(await screen.findByText("primary")).toBeVisible();
      expect(await screen.findByText("secondary")).toBeVisible();
    });

    it("passes accessibility scan", async () => {
      const component = await Applications(pageProps);
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });
  });

  describe("there was error fetching applications", () => {
    beforeEach(() => {
      applications.mockRejectedValue(new Error("failure"));
    });

    it("general errors render an alert", async () => {
      applications.mockRejectedValue(new Error("failure"));
      const component = await Applications(pageProps);
      render(component);

      expect(await screen.findByTestId("alert")).toBeVisible();
    });

    it.each([
      ["missing", new MissingAuthError()],
      ["rejected", new UnauthorizedError("unauthorized")],
    ])(
      "renders the shared signed-out message when authentication is %s",
      async (_label, authenticationError) => {
        applications.mockRejectedValue(authenticationError);
        const component = await Applications(pageProps);
        render(component);

        expect(
          screen.getByText("SHARED SIGNED OUT MESSAGE"),
        ).toBeInTheDocument();
        expect(screen.queryByTestId("alert")).not.toBeInTheDocument();
      },
    );

    it("passes accessibility scan", async () => {
      applications.mockRejectedValue(new Error("failure"));
      const component = await Applications(pageProps);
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
      applications.mockResolvedValue(applicationPage([basicApplication]));
      const component = await Applications(pageProps);
      const { container } = render(component);
      const results = await waitFor(() => axe(container));

      expect(results).toHaveNoViolations();
    });

    it("renders headings", async () => {
      applications.mockResolvedValue(applicationPage([basicApplication]));
      const component = await Applications(pageProps);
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
      applications.mockResolvedValue(applicationPage([basicApplication]));
      const component = await Applications(pageProps);
      render(component);

      expect(await screen.findByText("November 11, 2025")).toBeVisible();
    });

    it("renders application filing name", async () => {
      applications.mockResolvedValue(applicationPage([basicApplication]));
      const component = await Applications(pageProps);
      render(component);

      expect(await screen.findByText("first!!!")).toBeVisible();
    });

    it("renders opportunity name and agency", async () => {
      applications.mockResolvedValue(applicationPage([basicApplication]));
      const component = await Applications(pageProps);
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
        applications.mockResolvedValue(applicationPage([basicApplication]));
        const component = await Applications(pageProps);
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.draft"),
        ).toBeVisible();
      });

      it("if submitted", async () => {
        applications.mockResolvedValue(
          applicationPage([
            {
              ...basicApplication,
              application_status: ApplicationStatus.SUBMITTED,
            },
          ]),
        );
        const component = await Applications(pageProps);
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });

      it("if approved", async () => {
        applications.mockResolvedValue(
          applicationPage([
            {
              ...basicApplication,
              application_status: ApplicationStatus.ACCEPTED,
            },
          ]),
        );
        const component = await Applications(pageProps);
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.submitted"),
        ).toBeVisible();
      });
    });

    describe("renders type", () => {
      it("if started as an individual", async () => {
        applications.mockResolvedValue(applicationPage([basicApplication]));
        const component = await Applications(pageProps);
        render(component);

        expect(
          await screen.findByText("Applications.tableContents.individual"),
        ).toBeVisible();
      });

      it("if started as an organization", async () => {
        applications.mockResolvedValue(
          applicationPage([
            {
              ...basicApplication,
              organization: {
                sam_gov_entity: { legal_business_name: "Great Organization" },
              },
            },
          ]),
        );
        const component = await Applications(pageProps);
        render(component);

        expect(await screen.findByText("Great Organization")).toBeVisible();
      });
    });

    it("asks the fetcher for the page in the query string", async () => {
      applications.mockResolvedValue(applicationPage([basicApplication], 40));
      await Applications({
        params: localeParams,
        searchParams: Promise.resolve({ page: "2" }),
      });

      expect(applications).toHaveBeenCalledWith(2);
    });

    it("treats a missing or invalid page param as page 1", async () => {
      applications.mockResolvedValue(applicationPage([basicApplication]));
      await Applications({
        params: localeParams,
        searchParams: Promise.resolve({ page: "abc" }),
      });

      expect(applications).toHaveBeenCalledWith(1);
    });

    it("shows one page of pagination controls", async () => {
      applications.mockResolvedValue(applicationPage([basicApplication]));
      const component = await Applications(pageProps);
      render(component);

      expect(
        screen.getByRole("navigation", { name: /pagination/i }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /next page/i }),
      ).not.toBeInTheDocument();
    });
  });
});
