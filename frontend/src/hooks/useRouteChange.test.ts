import { renderHook } from "@testing-library/react";
import { useRouteChange } from "src/hooks/useRouteChange";

let params = "hi";
let pathname = "hello";

jest.mock("next/navigation", () => ({
  useSearchParams: () => params,
  usePathname: () => pathname,
}));

describe("useRouteChange", () => {
  it("calls the passed handler on load", () => {
    const mockHandler = jest.fn();
    renderHook(() => useRouteChange(mockHandler));
    expect(mockHandler).toHaveBeenCalledTimes(1);
  });
  it("calls the passed handler whenenver path changes", () => {
    const mockHandler = jest.fn();
    const { rerender } = renderHook(() => useRouteChange(mockHandler));
    expect(mockHandler).toHaveBeenCalledTimes(1);

    pathname += "hello";
    rerender();

    expect(mockHandler).toHaveBeenCalledTimes(2);
  });
  it("calls the passed handler whenenver query params change", () => {
    const mockHandler = jest.fn();
    const { rerender } = renderHook(() => useRouteChange(mockHandler));
    expect(mockHandler).toHaveBeenCalledTimes(1);

    params += "hi";
    rerender();

    expect(mockHandler).toHaveBeenCalledTimes(2);
  });
  it("does not call the handler again when only the handler changes", () => {
    const firstHandler = jest.fn();
    const nextHandler = jest.fn();
    const { rerender } = renderHook(
      ({ handler }: { handler: () => void }) => useRouteChange(handler),
      { initialProps: { handler: firstHandler } },
    );

    rerender({ handler: nextHandler });

    expect(firstHandler).toHaveBeenCalledTimes(1);
    expect(nextHandler).not.toHaveBeenCalled();
  });
  it("calls the latest handler when the route changes", () => {
    const firstHandler = jest.fn();
    const nextHandler = jest.fn();
    const { rerender } = renderHook(
      ({ handler }: { handler: () => void }) => useRouteChange(handler),
      { initialProps: { handler: firstHandler } },
    );

    pathname += "hello";
    rerender({ handler: nextHandler });

    expect(firstHandler).toHaveBeenCalledTimes(1);
    expect(nextHandler).toHaveBeenCalledTimes(1);
  });
});
