import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.PerformanceSites;

@UI.layout(PerformanceSites)
model PerformanceSitesLayout {
  /** Identify the primary location where the work will be performed. */
  @UI.label("Project/Performance Site Primary Location")
  primary: {
    @UI.field(PerformanceSites.primarySite)
    @UI.flatten
    primarySite: {
      submittingAsIndividual: PrimarySite.submittingAsIndividual;
      organizationName: PrimarySite.organizationName;
      uei: PrimarySite.uei;
      @UI.flatten address: PrimarySite.address;
      congressionalDistrict: PrimarySite.congressionalDistrict;
    };
  };

  /** Add each additional site separately. If there are more than 299, attach a file listing the rest. */
  @UI.label("Additional Project/Performance Site Location(s)")
  additional: {
    @UI.field(PerformanceSites.additionalSites)
    additionalSites: {
      submittingAsIndividual: Site.submittingAsIndividual;
      organizationName: Site.organizationName;
      uei: Site.uei;
      @UI.flatten address: Site.address;
      congressionalDistrict: Site.congressionalDistrict;
    };
  };

  @UI.label("Additional Locations")
  attachment: {
    additionalLocationsAttachment: PerformanceSites.additionalLocationsAttachment;
  };

  /**
   * **SF-424 PROJECT/PERFORMANCE SITE LOCATION(S) FORM (4040-0010)**
   *
   * According to the Paperwork Reduction Act of 1995, an agency may not conduct or sponsor, and a person is not required to respond to a collection of information unless it displays a valid OMB control number. The valid OMB control number for this information collection is 4040-0010. The time required to complete this information collection is estimated to average 14 minutes per response, including the time to review instructions, search existing data resources, gather the data needed and complete and review the information collection. If you have comments concerning the accuracy of the time estimate(s) or suggestions for improving this form, please write to: U.S. Department of Health & Human Services, OS/OCIO/PRA, 200 Independence Ave., S.W., Suite 537-H, Washington D.C. 20201, Attention: PRA Reports Clearance Officer.
   *
   * | Agency | Total Responses | Average Burden per response in Hours | Total Burden Hours |
   * | --- | --- | --- | --- |
   * | NSF | 34000 | 10/60 | 5667 |
   * | VA | 750 | 20/60 | 250 |
   * | USAID | 300 | 5/60 | 25 |
   * | IMLS | 420 | 5/60 | 35 |
   * | DOD | 12210 | 4/60 | 814 |
   * | HHS | 122339 | 11/60 | 22429 |
   * | DOI | 76132 | 19/60 | 24108 |
   * | SSA | 2000 | 2/60 | 67 |
   * | NEA | 5345 | 5/60 | 445 |
   * | DOJ | 34471 | 15/60 | 8618 |
   * | USDA | 7150 | 10/60 | 1192 |
   * | EPA | 15264 | 5/60 | 1272 |
   * | HUD | 9100 | 30/60 | 4550 |
   * | NASA | 9435 | 15/60 | 2359 |
   * | NARA | 150 | 10/60 | 25 |
   * | NEH | 3750 | 15/60 | 938 |
   * | DOT | 3400 | 53/60 | 3003 |
   * | ED | 14191 | 10/60 | 2365 |
   * | DOE | 7150 | 20/60 | 2383 |
   * | DHS | 23 | 30/60 | 12 |
   * | Total | 357580 |  | 80557 |
   *
   * 80557 total hrs. x 60 minutes = 4833420 total minutes.
   *
   * 4833420 / 357580 total responses = 14 minutes per response.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
