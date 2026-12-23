export type FeatureFlags = { [name: string]: boolean };

export const defaultFeatureFlags: FeatureFlags = {
  applyFormPrototypeOff: false,
  enableCmsPages: false,
  enableExternalCollaborators: false,
  enableSessionExpirationAlerts: false,
  featureFlagAdminOff: false,
  maintenanceBannerEnabled: false,
  maintenanceMode: false,
};
