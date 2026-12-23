import { Metadata } from "next";
import withFeatureFlag from "src/services/featureFlags/withFeatureFlag";
import { WithFeatureFlagProps } from "src/types/uiTypes";

import { notFound } from "next/navigation";
import React from "react";

export function generateMetadata() {
  const meta: Metadata = {
    title: "CMS demo",
  };

  return meta;
}

function CmsDemo() {
  return (
    <div className="grid-container">
      <h1>Drupal page</h1>
    </div>
  );
}

const FeatureDisabled = () => notFound();

export default withFeatureFlag<WithFeatureFlagProps, React.JSX.Element>(
  FeatureDisabled,
  "enableCmsPages",
  () => <CmsDemo />,
);
