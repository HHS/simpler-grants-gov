import { Metadata } from "next";
import withFeatureFlag from "src/services/featureFlags/withFeatureFlag";
import { WithFeatureFlagProps } from "src/types/uiTypes";

import { redirect } from "next/navigation";
import { Alert, AlertHeading, AlertText } from "@trussworks/react-uswds";

export function generateMetadata() {
  const meta: Metadata = {
    title: `Form test for form React JSON Schema`,
    description: "this is the form",
  };
  return meta;
}

// is this still used anywhere? or can it be removed?
function FormSuccess() {
  return (
    <>
      <h1>Form save success</h1>
      <Alert type="success">
        <AlertHeading level="h3">Successful form submission</AlertHeading>
        <AlertText>You successfully submitted the form.</AlertText>
      </Alert>
    </>
  );
}

export default withFeatureFlag<WithFeatureFlagProps, never>(
  FormSuccess,
  "applyFormPrototypeOff",
  () => redirect("/maintenance"),
);
