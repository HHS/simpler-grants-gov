from enum import StrEnum


class GetSubmissionListFilter(StrEnum):
    STATUS = "Status"
    GRANTS_GOV_TRACKING_NUMBER = "GrantsGovTrackingNumber"
    CFDA_NUMBER = "CFDANumber"
    FUNDING_OPPORTUNITY_NUMBER = "FundingOpportunityNumber"
    OPPORTUNITY_ID = "OpportunityID"
    COMPETITION_ID = "CompetitionID"
    PACKAGE_ID = "PackageID"
    SUBMISSION_TITLE = "SubmissionTitle"
    SUBMISSION_METHOD = "SubmissionMethod"


# Maps submission method filter values (lowercased) between Simpler and Legacy.
# "web" is Simpler's term; "Workspace" is the equivalent in Legacy Grants.gov.
SUBMISSION_METHOD_MAP = {
    "web": "Workspace",
    "workspace": "web",
}
