import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { noop } from "lodash";
import { UserInviteForm } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/UserInviteForm";
import { fakeUserRole } from "src/utils/testing/fixtures";

const mockUseActionState = jest.fn();

jest.mock("react", () => ({
  ...jest.requireActual<typeof import("react")>("react"),
  useActionState: () => mockUseActionState() as unknown,
}));

jest.mock(
  "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/actions",
  () => ({
    inviteUserAction: noop,
  }),
);

describe("UserInviteForm", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });
  it("renders validation errors", () => {
    mockUseActionState.mockReturnValue([
      { validationErrors: { email: ["some error"] } },
      noop,
      false,
    ]);

    render(<UserInviteForm organizationId="1" roles={[fakeUserRole]} />);

    const alert = screen.getByRole("alert");

    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent("some error");
  });
  it("displays error message on error", () => {
    mockUseActionState.mockReturnValue([
      {
        errorMessage: "big error",
      },
      noop,
      false,
    ]);

    render(<UserInviteForm organizationId="1" roles={[fakeUserRole]} />);

    const alert = screen.getByRole("heading");
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent("errorHeading");
  });
  it("calls action with expected values on submit", async () => {
    const mockAction = jest.fn();
    const expectedFormData = new FormData();
    expectedFormData.append("role", fakeUserRole.role_id);
    expectedFormData.append("email", "an@email.address");

    mockUseActionState.mockReturnValue([
      {
        success: false,
      },
      mockAction,
      false,
    ]);

    render(<UserInviteForm organizationId="1" roles={[fakeUserRole]} />);

    const textInput = screen.getByRole("textbox");
    const select = screen.getByRole("combobox");
    const submitButton = screen.getByRole("button");

    await userEvent.type(textInput, "an@email.address");
    await userEvent.selectOptions(select, fakeUserRole.role_name);
    await userEvent.click(submitButton);

    expect(mockAction).toHaveBeenCalled();
  });
  it("shows the current content when external collaborators are disabled", () => {
    mockUseActionState.mockReturnValue([{}, noop, false]);

    render(<UserInviteForm organizationId="1" roles={[fakeUserRole]} />);

    expect(screen.getByRole("button")).toHaveTextContent("button.label");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "externalCollaborators.roleDescriptions.administrator",
      ),
    ).not.toBeInTheDocument();
  });

  describe("with external collaborators enabled", () => {
    const renderForm = () =>
      render(
        <UserInviteForm
          organizationId="1"
          roles={[fakeUserRole]}
          externalCollaboratorsEnabled
        />,
      );

    it("shows the updated invitation content", () => {
      mockUseActionState.mockReturnValue([{}, noop, false]);

      renderForm();

      expect(
        screen.getByLabelText("externalCollaborators.inputs.email.label"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("combobox", {
          name: "externalCollaborators.inputs.role.label *",
        }),
      ).toHaveTextContent("externalCollaborators.inputs.role.placeholder");
      expect(
        screen.getByText(
          "externalCollaborators.roleDescriptions.administrator",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText("externalCollaborators.roleDescriptions.collaborator"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", {
          name: "externalCollaborators.confirmation.heading",
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("checkbox", {
          name: "externalCollaborators.confirmation.label",
        }),
      ).not.toBeChecked();
      expect(screen.getByRole("button")).toHaveTextContent(
        "externalCollaborators.button",
      );
    });

    it("submits without the confirmation so the required error can be shown", async () => {
      const mockAction = jest.fn();
      mockUseActionState.mockReturnValue([{}, mockAction, false]);

      renderForm();
      await userEvent.click(screen.getByRole("button"));

      expect(mockAction).toHaveBeenCalled();
    });

    it("renders the required error on the confirmation checkbox", () => {
      mockUseActionState.mockReturnValue([
        { validationErrors: { confirmRole: ["confirmation error"] } },
        noop,
        false,
      ]);

      renderForm();

      expect(screen.getByRole("alert")).toHaveTextContent("confirmation error");
    });

    it("sends the confirmation with the form when checked", async () => {
      mockUseActionState.mockReturnValue([{}, noop, false]);

      renderForm();
      const checkbox = screen.getByRole("checkbox");
      await userEvent.click(checkbox);

      expect(checkbox).toBeChecked();
      expect(checkbox).toHaveAttribute("name", "confirmRole");
    });
  });
});
