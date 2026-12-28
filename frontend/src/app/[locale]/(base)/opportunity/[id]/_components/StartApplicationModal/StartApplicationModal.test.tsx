import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeUserOrganization } from "src/utils/testing/fixtures";

import { createRef } from "react";
import { ModalRef } from "@trussworks/react-uswds";

import { StartApplicationModal } from "./StartApplicationModal";

const mockRouterPush = jest.fn();
const clientFetchMock = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
}));

jest.mock("src/hooks/useClientFetch", () => ({
  useClientFetch: () => ({
    clientFetch: (...args: unknown[]) => clientFetchMock(...args) as unknown,
  }),
}));

describe("StartApplicationModal", () => {
  beforeEach(() => {
    mockRouterPush.mockResolvedValue(true);
  });
  afterEach(() => {
    jest.resetAllMocks();
  });

  it("sends a view_start_application_modal user event beacon when it becomes visible", async () => {
    const sendBeaconMock = jest.fn();
    Object.defineProperty(navigator, "sendBeacon", {
      value: sendBeaconMock,
      writable: true,
    });
    const modalRef = createRef<ModalRef>();

    render(
      <StartApplicationModal
        competitionId="1"
        opportunityId="opp-1"
        opportunityTitle="blessed opportunity"
        modalRef={modalRef}
        applicantTypes={["individual"]}
        organizations={[]}
        isLoggedIn={true}
        loading={false}
      />,
    );

    expect(sendBeaconMock).not.toHaveBeenCalled();

    act(() => {
      modalRef.current?.toggleModal(undefined, true);
    });

    await waitFor(() => {
      expect(sendBeaconMock).toHaveBeenCalledTimes(1);
    });
    const [url, blob] = sendBeaconMock.mock.calls[0] as [string, Blob];
    expect(url).toBe("/api/events");
    const blobText = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error("failed to read blob"));
      reader.readAsText(blob);
    });
    expect(JSON.parse(blobText)).toEqual({
      name: "view_start_application_modal",
      properties: { competitionId: "1", opportunityId: "opp-1" },
    });
  });

  it("displays validation error if submitted without a name", async () => {
    render(
      <StartApplicationModal
        competitionId="1"
        opportunityId="opp-1"
        opportunityTitle="blessed opportunity"
        modalRef={createRef()}
        applicantTypes={["individual"]}
        organizations={[]}
        isLoggedIn={true}
        loading={false}
      />,
    );

    expect(
      screen.queryByText("fields.name.validationError"),
    ).not.toBeInTheDocument();

    const saveButton = await screen.findByTestId("application-start-save");
    act(() => saveButton.click());

    const validationError = await screen.findByText(
      "fields.name.validationError",
    );

    expect(validationError).toBeInTheDocument();
  });

  it("displays validation error if submitted without an organization", async () => {
    render(
      <StartApplicationModal
        competitionId="1"
        opportunityId="opp-1"
        opportunityTitle="blessed opportunity"
        modalRef={createRef()}
        applicantTypes={["organization"]}
        organizations={[fakeUserOrganization]}
        isLoggedIn={true}
        loading={false}
      />,
    );

    expect(
      screen.queryByText("fields.organizationSelect.validationError"),
    ).not.toBeInTheDocument();

    const saveButton = await screen.findByTestId("application-start-save");
    act(() => saveButton.click());

    const validationError = await screen.findByText(
      "fields.organizationSelect.validationError",
    );

    expect(validationError).toBeInTheDocument();
  });

  it("displays an API error if API returns an error", async () => {
    clientFetchMock.mockRejectedValue(new Error());
    render(
      <StartApplicationModal
        competitionId="1"
        opportunityId="opp-1"
        opportunityTitle="blessed opportunity"
        modalRef={createRef()}
        applicantTypes={["individual"]}
        organizations={[]}
        isLoggedIn={true}
        loading={false}
      />,
    );

    const saveButton = await screen.findByTestId("application-start-save");
    const input = await screen.findByTestId("textInput");
    await userEvent.type(input, "new application");
    await userEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText("error")).toBeInTheDocument();
    });
  });
  it.each([
    [401, "loggedOut", "error"],
    [500, "error", "loggedOut"],
  ])(
    "displays the matching message when the start request fails with status %i",
    async (status, expectedMessage, unexpectedMessage) => {
      clientFetchMock.mockRejectedValue(
        new Error(`Error starting application: ${status}`, {
          cause: { status, body: { message: "request failed" } },
        }),
      );
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["individual"]}
          organizations={[]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      const saveButton = await screen.findByTestId("application-start-save");
      const input = await screen.findByTestId("textInput");
      await userEvent.type(input, "new application");
      await userEvent.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText(expectedMessage)).toBeInTheDocument();
      });
      expect(screen.queryByText(unexpectedMessage)).not.toBeInTheDocument();
    },
  );
  it("re-routes on successful save", async () => {
    clientFetchMock.mockResolvedValue({ applicationId: "999" });
    render(
      <StartApplicationModal
        competitionId="1"
        opportunityId="opp-1"
        opportunityTitle="blessed opportunity"
        modalRef={createRef()}
        applicantTypes={["organization"]}
        organizations={[fakeUserOrganization]}
        isLoggedIn={true}
        loading={false}
      />,
    );

    const saveButton = await screen.findByTestId("application-start-save");
    const input = await screen.findByTestId("textInput");
    const select = await screen.findByTestId("Select");
    await userEvent.type(input, "new application");
    await userEvent.selectOptions(select, fakeUserOrganization.organization_id);

    act(() => saveButton.click());
    expect(clientFetchMock).toHaveBeenCalledWith("/api/applications/start", {
      method: "POST",
      body: JSON.stringify({
        applicationName: "new application",
        competitionId: "1",
        organization: fakeUserOrganization.organization_id,
      }),
    });

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith(
        `/workspace/applications/999`,
      );
    });
  });
  it("renders the standard modal for org-only competitions even when user has no organizations", async () => {
    clientFetchMock.mockResolvedValue({ applicationId: "999" });
    render(
      <StartApplicationModal
        competitionId="1"
        opportunityId="opp-1"
        opportunityTitle="blessed opportunity"
        modalRef={createRef()}
        applicantTypes={["organization"]}
        organizations={[]}
        isLoggedIn={true}
        loading={false}
      />,
    );

    // Standard modal should render (not an ineligible view)
    expect(await screen.findByTestId("opportunity-title")).toBeInTheDocument();
    expect(await screen.findByTestId("textInput")).toBeInTheDocument();

    const saveButton = await screen.findByTestId("application-start-save");
    const input = await screen.findByTestId("textInput");
    await userEvent.type(input, "new application");
    const select = await screen.findByTestId("Select");
    await userEvent.selectOptions(select, "NOT_LISTED");

    act(() => saveButton.click());

    // Because no organization is selected, organization should be omitted from the body
    expect(clientFetchMock).toHaveBeenCalledWith("/api/applications/start", {
      method: "POST",
      body: JSON.stringify({
        applicationName: "new application",
        competitionId: "1",
      }),
    });

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith(
        `/workspace/applications/999`,
      );
    });
  });

  describe("Individual selection", () => {
    it("sends undefined organization when 'As an individual' is selected", async () => {
      clientFetchMock.mockResolvedValue({ applicationId: "999" });
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["individual", "organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      const input = await screen.findByTestId("textInput");
      const select = await screen.findByTestId("Select");

      await userEvent.type(input, "new application");
      await userEvent.selectOptions(select, "INDIVIDUAL");

      const saveButton = await screen.findByTestId("application-start-save");
      act(() => saveButton.click());

      expect(clientFetchMock).toHaveBeenCalledWith("/api/applications/start", {
        method: "POST",
        body: JSON.stringify({
          applicationName: "new application",
          competitionId: "1",
          organization: undefined,
        }),
      });
    });

    it("sends undefined organization when 'I don't see my org listed' is selected", async () => {
      clientFetchMock.mockResolvedValue({ applicationId: "999" });
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["individual", "organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      const input = await screen.findByTestId("textInput");
      const select = await screen.findByTestId("Select");

      await userEvent.type(input, "new application");
      await userEvent.selectOptions(select, "NOT_LISTED");

      const saveButton = await screen.findByTestId("application-start-save");
      act(() => saveButton.click());

      expect(clientFetchMock).toHaveBeenCalledWith("/api/applications/start", {
        method: "POST",
        body: JSON.stringify({
          applicationName: "new application",
          competitionId: "1",
          organization: undefined,
        }),
      });
    });
  });

  describe("Dropdown options", () => {
    it("shows 'As an individual' option when individual applicant type is allowed", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["individual", "organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      expect(screen.getByText("asIndividual")).toBeInTheDocument();
    });

    it("does not show 'As an individual' option when only organization type is allowed", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      expect(screen.queryByText("asIndividual")).not.toBeInTheDocument();
    });

    it("shows 'I don't see my org listed' option for organization-only competitions", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      expect(screen.getByText("notListed")).toBeInTheDocument();
    });

    it("shows 'I don't see my org listed' option for mixed competitions", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["individual", "organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      expect(screen.getByText("notListed")).toBeInTheDocument();
    });
  });

  describe("UI updates", () => {
    it("renders info banner", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      expect(screen.getByTestId("helpful-tips-banner")).toBeInTheDocument();
    });

    it("button has default USWDS styling", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      const button = screen.getByTestId("application-start-save");
      expect(button).toHaveClass("usa-button");
    });

    it("button is disabled when organizationsError is true", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
          organizationsError={true}
        />,
      );

      const button = screen.getByTestId("application-start-save");
      expect(button).toBeDisabled();
    });

    it("button is enabled when organizationsError is false", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
          organizationsError={false}
        />,
      );

      const button = screen.getByTestId("application-start-save");
      expect(button).toBeEnabled();
    });

    it("button is enabled when organizationsError is undefined", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[fakeUserOrganization]}
          isLoggedIn={true}
          loading={false}
        />,
      );

      const button = screen.getByTestId("application-start-save");
      expect(button).toBeEnabled();
    });

    it("shows main modal with error banner when organizationsError is true with empty organizations", () => {
      render(
        <StartApplicationModal
          competitionId="1"
          opportunityId="opp-1"
          opportunityTitle="blessed opportunity"
          modalRef={createRef()}
          applicantTypes={["organization"]}
          organizations={[]}
          isLoggedIn={true}
          loading={false}
          organizationsError={true}
        />,
      );

      // Should show error banner, not ineligible modal
      expect(screen.queryByText(/not eligible/i)).not.toBeInTheDocument();
      // Button should be disabled
      const button = screen.getByTestId("application-start-save");
      expect(button).toBeDisabled();
    });
  });
});
