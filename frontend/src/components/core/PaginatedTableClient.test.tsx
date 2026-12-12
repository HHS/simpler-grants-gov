import "@testing-library/jest-dom";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import React from "react";

import { PaginatedTableClient } from "src/components/core/PaginatedTableClient";

const mockPush = jest.fn();
const mockUsePathname = jest.fn<string, []>();
const mockUseSearchParams = jest.fn<URLSearchParams, []>();
type StartTransition = (callback: () => void) => void;
const mockUseTransition = jest.fn<[boolean, StartTransition], []>();
let mockScrollIntoView: jest.Mock<void, []>;

jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => mockUseSearchParams(),
}));

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return {
    ...actual,
    useTransition: () => mockUseTransition(),
  };
});

const table = (
  <table>
    <caption>Applications</caption>
    <thead>
      <tr>
        <th scope="col">Name</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Application one</td>
      </tr>
    </tbody>
  </table>
);

const renderTable = (
  overrides: Partial<React.ComponentProps<typeof PaginatedTableClient>> = {},
) =>
  render(
    <PaginatedTableClient
      currentPage={2}
      label="Application results"
      loadingMessage="Loading applications"
      paginationLabel="Application results pages"
      totalPages={5}
      {...overrides}
    >
      {table}
    </PaginatedTableClient>,
  );

const setRoute = (query = "filter=active&page=2&sort=desc") => {
  mockUsePathname.mockReturnValue("/en/workspace/applications");
  mockUseSearchParams.mockReturnValue(new URLSearchParams(query));
  window.history.replaceState(
    {},
    "",
    `/en/workspace/applications?${query}#applications-table`,
  );
};

describe("PaginatedTableClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseTransition.mockReturnValue([
      false,
      (callback: () => void) => callback(),
    ]);
    mockScrollIntoView = jest.fn<void, []>(() => undefined);
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: mockScrollIntoView,
    });
    setRoute();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders the existing table and labeled USWDS pagination", () => {
    renderTable();

    expect(
      screen.getByRole("region", { name: "Application results" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Applications" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Application results pages" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("preserves unrelated query parameters and the hash when changing pages", async () => {
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole("button", { name: "Page 3" }));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(
      "/en/workspace/applications?filter=active&page=3&sort=desc#applications-table",
      { scroll: false },
    );
  });

  it("uses the same URL behavior for keyboard activation and ignores rapid repeats", async () => {
    const user = userEvent.setup();
    renderTable();

    const nextPage = screen.getByRole("button", { name: "Page 3" });
    nextPage.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(
      "/en/workspace/applications?filter=active&page=3&sort=desc#applications-table",
      { scroll: false },
    );
  });

  it("keeps the previous table visible but makes it inert during a pending transition", () => {
    mockUseTransition.mockReturnValue([
      true,
      jest.fn<void, [callback: () => void]>((callback) => callback()),
    ]);
    renderTable();

    const region = screen.getByRole("region", { name: "Application results" });
    const fieldset = screen.getByRole("group", {
      name: "Application results pages",
    });
    const nextPage = screen.getByRole("button", { name: "Next page" });

    expect(screen.getByRole("table", { name: "Applications" })).toBeVisible();
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region).toHaveAttribute("inert", "");
    expect(fieldset).toBeDisabled();
    expect(nextPage).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading applications",
    );

    expect(
      screen.getByTestId("paginated-table-loading-indicator"),
    ).toHaveAttribute("aria-hidden", "true");

    fireEvent.click(nextPage);

    expect(mockPush).not.toHaveBeenCalled();
  });

  it("does not render pagination when the server reports no pages", () => {
    renderTable({ currentPage: 1, totalPages: 0 });

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("corrects only the response URL and preserves its query and hash without refetching", () => {
    const replaceState = jest.spyOn(window.history, "replaceState");
    setRoute("filter=active&page=99&sort=desc");
    window.history.replaceState(
      { __NA: true },
      "",
      "/en/workspace/applications?filter=active&page=99&sort=desc#applications-table",
    );

    renderTable({
      correctPage: true,
      currentPage: 3,
      requestedPage: 99,
      totalPages: 3,
    });

    expect(window.location.pathname).toBe("/en/workspace/applications");
    expect(window.location.search).toBe("?filter=active&page=3&sort=desc");
    expect(window.location.hash).toBe("#applications-table");
    expect(replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/en/workspace/applications?filter=active&page=3&sort=desc#applications-table",
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("clears a click guard and focuses when last-page recovery keeps the same page", async () => {
    setRoute("filter=active&page=1&sort=desc");
    const { rerender } = renderTable({
      currentPage: 1,
      requestedPage: 1,
      totalPages: 5,
    });

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(mockPush).toHaveBeenCalledTimes(1);

    const region = screen.getByRole("region", { name: "Application results" });
    const focus = jest.spyOn(region, "focus");
    window.history.replaceState(
      {},
      "",
      "/en/workspace/applications?filter=active&page=2&sort=desc#applications-table",
    );
    mockUseSearchParams.mockReturnValue(
      new URLSearchParams("filter=active&page=2&sort=desc"),
    );
    const replaceState = jest.spyOn(window.history, "replaceState");

    rerender(
      <PaginatedTableClient
        correctPage={true}
        currentPage={1}
        label="Application results"
        loadingMessage="Loading applications"
        paginationLabel="Application results pages"
        requestedPage={2}
        totalPages={1}
      >
        {table}
      </PaginatedTableClient>,
    );

    await waitFor(() => expect(region).toHaveFocus());
    expect(window.location.search).toBe("?filter=active&page=1&sort=desc");
    expect(replaceState).toHaveBeenCalled();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("does not overwrite a newer URL while a correction response is pending", () => {
    setRoute("filter=active&page=99&sort=desc");
    const { rerender } = renderTable({
      currentPage: 3,
      requestedPage: 99,
      totalPages: 3,
    });

    const replaceState = jest.spyOn(window.history, "replaceState");
    window.history.replaceState(
      {},
      "",
      "/en/workspace/applications?filter=active&page=2&sort=desc#applications-table",
    );
    replaceState.mockClear();
    rerender(
      <PaginatedTableClient
        correctPage={true}
        currentPage={3}
        label="Application results"
        loadingMessage="Loading applications"
        paginationLabel="Application results pages"
        requestedPage={99}
        totalPages={3}
      >
        {table}
      </PaginatedTableClient>,
    );

    expect(window.location.search).toBe("?filter=active&page=2&sort=desc");
    expect(replaceState).not.toHaveBeenCalled();
  });

  it("focuses the table region after a new page arrives, but not on initial render", async () => {
    const { rerender } = renderTable();
    const region = screen.getByRole("region", { name: "Application results" });
    const focus = jest.spyOn(region, "focus");

    expect(region).not.toHaveFocus();

    rerender(
      <PaginatedTableClient
        currentPage={3}
        label="Application results"
        loadingMessage="Loading applications"
        paginationLabel="Application results pages"
        totalPages={5}
      >
        {table}
      </PaginatedTableClient>,
    );

    await waitFor(() => expect(region).toHaveFocus());
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(mockScrollIntoView).toHaveBeenCalledWith({ block: "start" });
  });

  it("waits for the transition to finish before moving focus on page arrival", async () => {
    mockUseTransition.mockReturnValue([
      true,
      jest.fn<void, [callback: () => void]>((callback) => callback()),
    ]);
    const { rerender } = renderTable();
    const region = screen.getByRole("region", { name: "Application results" });
    const focus = jest.spyOn(region, "focus");

    rerender(
      <PaginatedTableClient
        currentPage={3}
        label="Application results"
        loadingMessage="Loading applications"
        paginationLabel="Application results pages"
        totalPages={5}
      >
        {table}
      </PaginatedTableClient>,
    );

    expect(focus).not.toHaveBeenCalled();

    mockUseTransition.mockReturnValue([
      false,
      (callback: () => void) => callback(),
    ]);
    rerender(
      <PaginatedTableClient
        currentPage={3}
        label="Application results"
        loadingMessage="Loading applications"
        paginationLabel="Application results pages"
        totalPages={5}
      >
        {table}
      </PaginatedTableClient>,
    );

    await waitFor(() => expect(region).toHaveFocus());
  });

  it("has no basic accessibility violations in the idle state", async () => {
    const { container } = renderTable();

    const results = await axe(container, {
      rules: {
        list: { enabled: false },
        "svg-img-alt": { enabled: false },
      },
    });

    expect(results).toHaveNoViolations();
  });
});
