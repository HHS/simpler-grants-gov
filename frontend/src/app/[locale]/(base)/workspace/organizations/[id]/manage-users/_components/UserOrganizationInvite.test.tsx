import { render, screen } from "@testing-library/react";
import { UserOrganizationInvite } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/UserOrganizationInvite";
import { fakeUserRole } from "src/utils/testing/fixtures";

type UserInviteFormProps = { externalCollaboratorsEnabled?: boolean };

const UserInviteFormMock = jest.fn<void, [UserInviteFormProps]>();

jest.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));

jest.mock("src/services/fetch/fetchers/organizationsFetcher", () => ({
  getOrganizationRoles: () => Promise.resolve([fakeUserRole]),
}));

jest.mock(
  "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/UserInviteForm",
  () => ({
    UserInviteForm: (props: UserInviteFormProps) => {
      UserInviteFormMock(props);
      return <div data-testid="user-invite-form" />;
    },
  }),
);

describe("UserOrganizationInvite", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("shows the current heading and introduction when external collaborators are disabled", async () => {
    render(await UserOrganizationInvite({ organizationId: "1" }));

    expect(screen.getByRole("heading")).toHaveTextContent("heading");
    expect(screen.getByText("description")).toBeInTheDocument();
    expect(
      UserInviteFormMock.mock.calls[0][0].externalCollaboratorsEnabled,
    ).toBe(false);
  });

  it("shows the updated heading without the introduction when external collaborators are enabled", async () => {
    render(
      await UserOrganizationInvite({
        organizationId: "1",
        externalCollaboratorsEnabled: true,
      }),
    );

    expect(screen.getByRole("heading")).toHaveTextContent(
      "externalCollaborators.heading",
    );
    expect(screen.queryByText("description")).not.toBeInTheDocument();
    expect(
      UserInviteFormMock.mock.calls[0][0].externalCollaboratorsEnabled,
    ).toBe(true);
  });
});
