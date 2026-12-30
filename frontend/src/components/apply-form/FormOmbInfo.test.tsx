import { render, screen } from "@testing-library/react";

import FormOmbInfo from "./FormOmbInfo";

describe("FormOmbInfo", () => {
  it("shows the control number and the calendar date with leading zeros", () => {
    const { container } = render(
      <FormOmbInfo ombNumber="4040-0006" expirationDate="2028-02-09" />,
    );

    expect(container).toHaveTextContent("4040-0006");
    expect(container).toHaveTextContent("02/09/2028");
  });

  it("omits only the expiration label when the date is missing", () => {
    render(<FormOmbInfo ombNumber="4040-0006" expirationDate={null} />);
    expect(screen.getByText("ombNumber")).toBeVisible();
    expect(screen.queryByText("expirationDate")).not.toBeInTheDocument();
  });

  it("omits only the OMB label when the number is missing", () => {
    render(<FormOmbInfo ombNumber={null} expirationDate="2028-06-30" />);
    expect(screen.getByText("expirationDate")).toBeVisible();
    expect(screen.queryByText("ombNumber")).not.toBeInTheDocument();
  });

  it("leaves no empty row when both values are missing", () => {
    const { container } = render(
      <FormOmbInfo ombNumber={null} expirationDate={null} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
