"use client";

import { useTranslations } from "next-intl";
import {
  Checkbox,
  ErrorMessage,
  Fieldset,
  FormGroup,
  Grid,
} from "@trussworks/react-uswds";

import { PermissionsApplication } from "./mockPermissionsData";

interface ApplicationPickerProps {
  applications: PermissionsApplication[];
  selectedApplicationIds: string[];
  disabled: boolean;
  onToggle: (applicationId: string, checked: boolean) => void;
  errorMessage?: string;
}

export const ApplicationPicker = ({
  applications,
  selectedApplicationIds,
  disabled,
  onToggle,
  errorMessage,
}: ApplicationPickerProps) => {
  const t = useTranslations("ManagePermissions.updatePermissions");

  const selectedApplications = applications.filter(({ applicationId }) =>
    selectedApplicationIds.includes(applicationId),
  );

  return (
    <Grid
      row
      gap
      className="simpler-application-picker margin-top-3 tablet:margin-left-4"
      data-testid="application-picker"
    >
      <Grid tablet={{ col: 7 }}>
        <FormGroup error={!!errorMessage} className="margin-top-0">
          <Fieldset
            // .usa-legend forces font-weight normal, so bold must be applied
            // inside the legend itself
            legend={
              <span className="text-bold">{t("applicationListLegend")}</span>
            }
            disabled={disabled}
          >
            {errorMessage && (
              <ErrorMessage id="application-selection-error">
                {errorMessage}
              </ErrorMessage>
            )}
            {applications.length === 0 ? (
              <ul className="usa-list" data-testid="no-applications-started">
                <li>{t("noApplicationsStarted")}</li>
              </ul>
            ) : (
              <div className="border border-base-light maxh-mobile overflow-y-auto">
                {applications.map(({ applicationId, applicationName }) => (
                  <Checkbox
                    key={applicationId}
                    id={`application-${applicationId}`}
                    name="selectedApplications"
                    value={applicationId}
                    label={applicationName}
                    // Keep position-relative: USWDS's hidden checkbox input is
                    // position:absolute, so without it clicking a checkbox in
                    // this scrollable list makes the page jump.
                    className="position-relative margin-0 padding-x-1 padding-bottom-1 border-bottom border-base-lighter"
                    checked={selectedApplicationIds.includes(applicationId)}
                    disabled={disabled}
                    onChange={(event) =>
                      onToggle(applicationId, event.target.checked)
                    }
                  />
                ))}
              </div>
            )}
          </Fieldset>
        </FormGroup>
      </Grid>
      <Grid tablet={{ col: 5 }}>
        <h4 className="margin-top-2 margin-bottom-1">
          {t("selectedApplicationsHeading")}
        </h4>
        {disabled ? (
          <ul className="usa-list margin-top-0" data-testid="all-applications">
            <li>{t("allApplications")}</li>
          </ul>
        ) : selectedApplications.length > 0 ? (
          // same scroll-wrapper structure as the checkbox list: scrolls
          // vertically when long instead of growing the page, names wrap
          <div className="maxh-mobile overflow-y-auto overflow-x-hidden">
            <ul
              className="usa-list margin-top-0"
              data-testid="selected-applications"
            >
              {selectedApplications.map(
                ({ applicationId, applicationName }) => (
                  <li key={applicationId}>{applicationName}</li>
                ),
              )}
            </ul>
          </div>
        ) : (
          <ul
            className="usa-list margin-top-0"
            data-testid="no-applications-selected"
          >
            <li>{t("noApplicationsSelected")}</li>
          </ul>
        )}
      </Grid>
    </Grid>
  );
};
