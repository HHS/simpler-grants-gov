import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import { PaginatedTableControls } from "src/components/core/paginatedTable/PaginatedTableControls";

const mockPush = jest.fn();
let search = "";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => "/workspace/applications",
  useSearchParams: () => new URLSearchParams(search),
}));

const scrollIntoView = jest.fn();

describe("PaginatedTableControls", () => {
  beforeEach(() => {
    mockPush.mockReset();
    search = "";
    scrollIntoView.mockReset();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    window.history.replaceState(null, "", "/workspace/applications");
  });

  it("shows a single page of pagination, without a next arrow", () => {
    render(
      <PaginatedTableControls page={1} totalPages={1}>
        <p>Only row</p>
      </PaginatedTableControls>,
    );

    expect(
      screen.getByRole("navigation", { name: /pagination/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /next page/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Only row")).toBeVisible();
  });

  it("uses seven slots, so a long page list collapses with an ellipsis", () => {
    render(
      <PaginatedTableControls page={1} totalPages={20}>
        <p>Row</p>
      </PaginatedTableControls>,
    );

    expect(screen.getByRole("button", { name: /next page/i })).toBeVisible();
    expect(screen.getAllByText("…").length).toBeGreaterThan(0);
  });

  it("activates the next page from the keyboard", async () => {
    const user = userEvent.setup();
    render(
      <PaginatedTableControls page={1} totalPages={4}>
        <p>Row</p>
      </PaginatedTableControls>,
    );

    const next = screen.getByRole("button", { name: /next page/i });
    next.focus();
    await user.keyboard("{Enter}");

    expect(mockPush).toHaveBeenCalledWith("/workspace/applications?page=2", {
      scroll: false,
    });
  });

  it("writes the next page into the url and then ignores further clicks", () => {
    search = "status=draft&page=1";
    render(
      <PaginatedTableControls page={1} totalPages={4}>
        <p>Row</p>
      </PaginatedTableControls>,
    );

    fireEvent.click(screen.getByRole("button", { name: /next page/i }));
    fireEvent.click(screen.getByRole("button", { name: /page 3/i }));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(
      "/workspace/applications?status=draft&page=2",
      { scroll: false },
    );
    expect(screen.getByTestId("paginated-table-loading")).toHaveTextContent(
      "loading",
    );
    expect(screen.getByTestId("paginated-table")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByTestId("paginated-table-pagination")).toHaveAttribute(
      "inert",
    );
    expect(screen.getByTestId("paginated-table-content")).toHaveAttribute(
      "inert",
    );
  });

  it("moves focus to the top of the table after the new page arrives", () => {
    const { rerender } = render(
      <PaginatedTableControls page={1} totalPages={4}>
        <p>Row</p>
      </PaginatedTableControls>,
    );
    fireEvent.click(screen.getByRole("button", { name: /next page/i }));

    rerender(
      <PaginatedTableControls page={2} totalPages={4}>
        <p>Next row</p>
      </PaginatedTableControls>,
    );

    expect(
      screen.queryByTestId("paginated-table-loading"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("paginated-table")).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  });

  it("does not move focus when the page changes without a click", () => {
    const { rerender } = render(
      <PaginatedTableControls page={1} totalPages={4}>
        <p>Row</p>
      </PaginatedTableControls>,
    );

    rerender(
      <PaginatedTableControls page={2} totalPages={4}>
        <p>Row</p>
      </PaginatedTableControls>,
    );

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("keeps pagination disabled when loading is forced", () => {
    render(
      <PaginatedTableControls page={2} totalPages={4} isLoading>
        <p>Row</p>
      </PaginatedTableControls>,
    );

    fireEvent.click(screen.getByRole("button", { name: /previous page/i }));

    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("loading");
  });

  it("rewrites an out-of-range url without navigating", () => {
    window.history.replaceState(null, "", "/workspace/applications?page=99");
    const replaceState = jest.spyOn(window.history, "replaceState");

    render(
      <PaginatedTableControls
        page={3}
        totalPages={3}
        syncUrl
        lastPageNotice="The results have changed since this link was created. You’re now viewing the last available page."
      >
        <p>Last</p>
      </PaginatedTableControls>,
    );

    expect(replaceState).toHaveBeenCalledWith(
      window.history.state,
      "",
      "/workspace/applications?page=3",
    );
    expect(mockPush).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        "The results have changed since this link was created. You’re now viewing the last available page.",
      ),
    ).toBeVisible();
  });

  it("does not rewrite a url that already names the current page", () => {
    window.history.replaceState(null, "", "/workspace/applications?page=3");
    const replaceState = jest.spyOn(window.history, "replaceState");
    replaceState.mockClear();

    render(
      <PaginatedTableControls page={3} totalPages={3} syncUrl>
        <p>Last</p>
      </PaginatedTableControls>,
    );

    expect(replaceState).not.toHaveBeenCalled();
  });

  it("passes an accessibility scan with the table, the notice, and while loading", async () => {
    const { container, rerender } = render(
      <PaginatedTableControls page={2} totalPages={5} lastPageNotice="Moved.">
        <table>
          <caption>Example</caption>
          <tbody>
            <tr>
              <td>Cell</td>
            </tr>
          </tbody>
        </table>
      </PaginatedTableControls>,
    );

    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <PaginatedTableControls page={2} totalPages={5} isLoading>
        <p>Cell</p>
      </PaginatedTableControls>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
