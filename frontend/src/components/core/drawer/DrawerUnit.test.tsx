import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expectDialogClosed } from "src/utils/testing/modalTestUtils";

import { DrawerUnit } from "src/components/core/drawer/DrawerUnit";

describe("DrawerUnit", () => {
  it("controls modal state correctly", async () => {
    const { rerender } = render(
      <DrawerUnit
        closeText="close me"
        openText="open me"
        drawerId="drawer"
        headingText="heading"
      >
        <div>drawer content</div>
      </DrawerUnit>,
    );
    const content = screen.getByText("drawer content");

    expect(content).toBeInTheDocument();
    // closed: hidden from assistive technology
    expectDialogClosed();

    const openButton = screen.getByText("open me");
    await userEvent.click(openButton);

    rerender(
      <DrawerUnit
        closeText="close me"
        openText="open me"
        drawerId="drawer"
        headingText="heading"
      >
        <div>drawer content</div>
      </DrawerUnit>,
    );

    expect(screen.getByRole("dialog", { name: "heading" })).toBeInTheDocument();

    const closeButton = screen.getByText("close me");
    await userEvent.click(closeButton);
    rerender(
      <DrawerUnit
        closeText="close me"
        openText="open me"
        drawerId="drawer"
        headingText="heading"
      >
        <div>drawer content</div>
      </DrawerUnit>,
    );

    expectDialogClosed();
  });
});
