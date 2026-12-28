/**
 * @jest-environment ./src/utils/testing/jsdomNodeEnvironment.ts
 */

import { render, screen } from "@testing-library/react";
import CmsDemoPage from "src/app/[locale]/(base)/cms-demo/page";

import React from "react";

const mockNotFound = jest.fn();
let mockFlagEnabled = false;

jest.mock("next/navigation", () => ({
  notFound: () => mockNotFound() as unknown,
}));

jest.mock("src/services/featureFlags/withFeatureFlag", () => ({
  __esModule: true,
  default:
    (
      WrappedComponent: React.FC,
      _flagName: string,
      onEnabled: () => React.ReactNode,
    ) =>
    () => (mockFlagEnabled ? onEnabled() : <WrappedComponent />),
}));

describe("CMS demo page", () => {
  beforeEach(() => {
    mockNotFound.mockClear();
  });

  it("renders the page when the flag is on", () => {
    mockFlagEnabled = true;
    render(<CmsDemoPage />);
    expect(
      screen.getByRole("heading", { name: "Drupal page" }),
    ).toBeInTheDocument();
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it("returns a 404 when the flag is off", () => {
    mockFlagEnabled = false;
    render(<CmsDemoPage />);
    expect(mockNotFound).toHaveBeenCalled();
    expect(screen.queryByText("Drupal page")).not.toBeInTheDocument();
  });
});
