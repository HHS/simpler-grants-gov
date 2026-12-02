import { fireEvent, render, screen } from "@testing-library/react";
import { shouldSubmitOnEnter } from "src/utils/keyboardUtils";

const submitHandler = jest.fn();

const Form = () => (
  <div
    onKeyDown={(event) => {
      if (shouldSubmitOnEnter(event)) submitHandler();
    }}
  >
    <label htmlFor="name">Name</label>
    <input id="name" type="text" />
    <button type="button">Cancel</button>
    <a href="#help">Help</a>
  </div>
);

describe("shouldSubmitOnEnter", () => {
  afterEach(() => submitHandler.mockReset());

  it("submits when Enter is pressed in a field", () => {
    render(<Form />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "Enter",
    });
    expect(submitHandler).toHaveBeenCalledTimes(1);
  });

  it("does not submit when Enter activates a button", () => {
    render(<Form />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Cancel" }), {
      key: "Enter",
    });
    expect(submitHandler).not.toHaveBeenCalled();
  });

  it("does not submit when Enter activates a link", () => {
    render(<Form />);
    fireEvent.keyDown(screen.getByRole("link", { name: "Help" }), {
      key: "Enter",
    });
    expect(submitHandler).not.toHaveBeenCalled();
  });

  it("does not submit for other keys", () => {
    render(<Form />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), {
      key: "a",
    });
    expect(submitHandler).not.toHaveBeenCalled();
  });
});
