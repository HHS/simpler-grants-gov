import { render, screen } from "@testing-library/react";

import {
  FORM_HEADING_LEVEL,
  Heading,
  HeadingLevel,
  useHeadingLevel,
} from "./HeadingLevel";

const NextHeading = ({ name }: { name: string }) => (
  <Heading level={useHeadingLevel() + 1}>{name}</Heading>
);

describe("HeadingLevel", () => {
  it("heads an element outside any section one level below the page heading", () => {
    render(<NextHeading name="Section" />);

    expect(
      screen.getByRole("heading", {
        level: FORM_HEADING_LEVEL + 1,
        name: "Section",
      }),
    ).toBeInTheDocument();
  });

  it("heads an element one level below the level its nearest provider sets", () => {
    render(
      <HeadingLevel level={5}>
        <NextHeading name="Nested" />
      </HeadingLevel>,
    );

    expect(screen.getByRole("heading", { name: "Nested" }).tagName).toBe("H6");
  });
});

describe("Heading", () => {
  it.each([1, 4, 6])("renders level %i as an HTML heading", (level) => {
    render(<Heading level={level}>Title</Heading>);

    expect(screen.getByRole("heading", { name: "Title" }).tagName).toBe(
      `H${level}`,
    );
  });

  it("renders a level below h6 as an ARIA heading", () => {
    render(<Heading level={7}>Deep</Heading>);

    const heading = screen.getByRole("heading", { level: 7, name: "Deep" });
    expect(heading.tagName).toBe("DIV");
  });
});
