import { render, screen } from "@testing-library/react";
import FormPage from "src/app/[locale]/(base)/workspace/applications/[applicationId]/form/[appFormId]/page";
import {
  ForbiddenError,
  InternalServerError,
  MissingAuthError,
  NotFoundError,
  UnauthorizedError,
} from "src/errors";

import { JSX } from "react";

const mockGetFormData = jest.fn();
const mockGetApplicationDetails = jest.fn();
const mockRedirect = jest.fn();
const mockNotFound = jest.fn();
const mockApplyForm = jest.fn();

jest.mock("src/services/featureFlags/withFeatureFlag", () => ({
  __esModule: true,
  default: (component: unknown) => component,
}));

jest.mock("src/utils/getFormData", () => ({
  __esModule: true,
  default: (...args: unknown[]): unknown => mockGetFormData(...args),
}));

jest.mock("src/services/fetch/fetchers/applicationFetcher", () => ({
  getApplicationDetails: (...args: unknown[]): unknown =>
    mockGetApplicationDetails(...args),
}));

jest.mock("next-intl/server", () => ({
  getTranslations: () => (key: string) => key,
}));

jest.mock("next/navigation", () => ({
  redirect: (...args: unknown[]): unknown => mockRedirect(...args),
  notFound: (): unknown => mockNotFound(),
}));

jest.mock("src/components/core/UnauthenticatedMessage", () => ({
  UnauthenticatedMessage: () => <div>SHARED SIGNED OUT MESSAGE</div>,
}));

jest.mock("src/app/[locale]/(base)/error/page", () => ({
  __esModule: true,
  default: () => <div>TOP LEVEL ERROR</div>,
}));

jest.mock(
  "src/app/[locale]/(base)/workspace/applications/[applicationId]/form/[appFormId]/_components/ApplyForm",
  () => ({
    __esModule: true,
    default: (props: unknown) => {
      mockApplyForm(props);
      return <div>APPLY FORM</div>;
    },
  }),
);

const renderFormPage = async () => {
  const page = await (
    FormPage as unknown as (props: {
      params: Promise<{
        applicationId: string;
        appFormId: string;
        locale: string;
      }>;
    }) => Promise<JSX.Element>
  )({
    params: Promise.resolve({
      applicationId: "app-1",
      appFormId: "form-1",
      locale: "en",
    }),
  });
  render(page);
};

describe("application form page", () => {
  beforeEach(() => {
    mockGetApplicationDetails.mockResolvedValue({
      status_code: 200,
      data: { application_status: "in_progress" },
    });
  });
  afterEach(() => jest.clearAllMocks());

  it("renders the shared signed-out message at the requested URL when there is no session", async () => {
    // both requests fail the way they do without a session
    mockGetFormData.mockResolvedValue({ error: "UnauthorizedError" });
    mockGetApplicationDetails.mockRejectedValue(new MissingAuthError());

    await renderFormPage();

    expect(screen.getByText("SHARED SIGNED OUT MESSAGE")).toBeInTheDocument();
    expect(screen.queryByText("TOP LEVEL ERROR")).not.toBeInTheDocument();
    expect(screen.queryByText("APPLY FORM")).not.toBeInTheDocument();
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it("renders the shared signed-out message when the API rejects the session token", async () => {
    mockGetFormData.mockResolvedValue({ error: "UnauthorizedError" });
    mockGetApplicationDetails.mockRejectedValue(
      new UnauthorizedError("unauthorized"),
    );

    await renderFormPage();

    expect(screen.getByText("SHARED SIGNED OUT MESSAGE")).toBeInTheDocument();
    expect(screen.queryByText("TOP LEVEL ERROR")).not.toBeInTheDocument();
    expect(screen.queryByText("APPLY FORM")).not.toBeInTheDocument();
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it("renders the shared signed-out message when application details are missing auth", async () => {
    mockGetFormData.mockResolvedValue({ data: {} });
    mockGetApplicationDetails.mockRejectedValue(new MissingAuthError());

    await renderFormPage();

    expect(screen.getByText("SHARED SIGNED OUT MESSAGE")).toBeInTheDocument();
    expect(screen.queryByText("TOP LEVEL ERROR")).not.toBeInTheDocument();
    expect(screen.queryByText("APPLY FORM")).not.toBeInTheDocument();
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it("calls notFound when the form is not found", async () => {
    mockGetFormData.mockResolvedValue({ error: "NotFound" });

    await renderFormPage();

    expect(mockNotFound).toHaveBeenCalled();
    expect(
      screen.queryByText("SHARED SIGNED OUT MESSAGE"),
    ).not.toBeInTheDocument();
  });

  it("renders the shared signed-out message when application details reject the session after the form data loads", async () => {
    mockGetFormData.mockResolvedValue({ data: {} });
    mockGetApplicationDetails.mockRejectedValue(
      new UnauthorizedError("unauthorized"),
    );

    await renderFormPage();

    expect(screen.getByText("SHARED SIGNED OUT MESSAGE")).toBeInTheDocument();
    expect(screen.queryByText("TOP LEVEL ERROR")).not.toBeInTheDocument();
    expect(screen.queryByText("APPLY FORM")).not.toBeInTheDocument();
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it("calls notFound when the application does not exist", async () => {
    mockGetFormData.mockResolvedValue({ error: "NotFound" });
    mockGetApplicationDetails.mockRejectedValue(new NotFoundError("not found"));
    mockNotFound.mockImplementationOnce(() => {
      throw new Error("NEXT_NOT_FOUND");
    });

    await expect(renderFormPage()).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mockNotFound).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("TOP LEVEL ERROR")).not.toBeInTheDocument();
  });

  it.each([
    ["forbidden", new ForbiddenError("forbidden")],
    ["server", new InternalServerError("server error")],
  ])(
    "renders the error page for a %s application details error",
    async (_label, err) => {
      mockGetFormData.mockResolvedValue({ error: "TopLevelError" });
      mockGetApplicationDetails.mockRejectedValue(err);

      await renderFormPage();

      expect(screen.getByText("TOP LEVEL ERROR")).toBeInTheDocument();
      expect(
        screen.queryByText("SHARED SIGNED OUT MESSAGE"),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("APPLY FORM")).not.toBeInTheDocument();
      expect(mockNotFound).not.toHaveBeenCalled();
    },
  );

  it("still renders the error page for other form errors", async () => {
    mockGetFormData.mockResolvedValue({ error: "TopLevelError" });

    await renderFormPage();

    expect(screen.getByText("TOP LEVEL ERROR")).toBeInTheDocument();
    expect(
      screen.queryByText("SHARED SIGNED OUT MESSAGE"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("APPLY FORM")).not.toBeInTheDocument();
  });

  it("shows the warning for a missing conditionally required object on its required field", async () => {
    const formSchema = {
      type: "object",
      properties: {
        application: {
          type: "object",
          properties: {
            application_type: { type: "string" },
            revision: {
              type: "object",
              properties: { type: { type: "string", title: "Type" } },
            },
          },
        },
      },
    };
    mockGetFormData.mockResolvedValue({
      data: {
        applicationName: "Application",
        formName: "Form",
        formId: "form",
        applicationAttachments: [],
        applicationResponse: { application: { application_type: "Revision" } },
        formSchema,
        jsonSchema: {
          ...formSchema,
          if: {
            properties: {
              application: {
                properties: { application_type: { const: "Revision" } },
              },
            },
          },
          then: {
            properties: {
              application: {
                properties: { revision: { required: ["type"] } },
              },
            },
          },
        },
        formUiSchema: [
          {
            type: "field",
            definition:
              "/properties/application/properties/revision/properties/type",
          },
        ],
        formValidationWarnings: [
          {
            field: "$.application.revision",
            message: "'revision' is a required property",
            type: "required",
            value: null,
          },
        ],
      },
    });

    await renderFormPage();

    expect(mockApplyForm).toHaveBeenCalledWith(
      expect.objectContaining({
        validationWarnings: [
          expect.objectContaining({ htmlField: "application--revision--type" }),
        ],
      }),
    );
  });
});
