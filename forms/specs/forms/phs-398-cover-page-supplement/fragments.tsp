import "#questions/types/yes-no.tsp";
import "simpler-forms";
import "#questions/organization/index.tsp";
import "#questions/person/name.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/budget.tsp";
using SimplerForms;
namespace Forms.Phs398CoverPageSupplement;

@UI.label("1. Vertebrate Animals")
model PhsCoverVertebrateAnimals {
  /** Answer this question if you indicated animal use on R&R Other Project Information. */
  @UI.label("Are vertebrate animals euthanized?")
  euthanized?: Questions.Types.YesNo;

  /** Answer this if you selected Yes to animal euthanasia. */
  @UI.label("Is method consistent with American Veterinary Medical Association (AVMA) guidelines?")
  avmaConsistent?: Questions.Types.YesNo;

  /** If your method does not follow the AVMA guidelines, describe the method and explain why you will use it. */
  @UI.label("If \"No\" to AVMA guidelines, describe method and provide scientific justification")
  @minLength(1)
  @maxLength(1000)
  methodAndScientificJustification?: string;
}

@UI.label("Program income details")
model PhsCoverProgramIncomePeriodsItem {
  /** If program income is anticipated, enter the budget period in this column. If the application is funded, the Notice of Award will provide specific instructions regarding the use of such income. */
  @UI.label("Budget Period")
  @minValue(1)
  @maxValue(10)
  budgetPeriod: integer;

  /** If program income is anticipated, enter the amount of anticipated program income for the specified budget period. */
  @UI.label("Anticipated Amount ($)")
  anticipatedAmount: Questions.Types.BudgetAmount;

  /** If program income is anticipated, enter the source of program income for the specified budget period. */
  @UI.label("Source(s)")
  @minLength(1)
  @maxLength(150)
  sources: string;
}

@UI.label("4. Human Fetal Tissue")
model PhsCoverHumanFetalTissue {
  /** If you select Yes, upload the compliance assurance and sample IRB consent form below. */
  @UI.label("Does the proposed project involve human fetal tissue obtained from elective abortions?")
  involved: Questions.Types.YesNo;

  /** Attach PDF formatted file. Required if answered “Yes” for the “Does the proposed project involve human fetal tissue obtained from elective abortions?” question. See agency-specific instructions for additional information. */
  @UI.label("If \"yes\" then provide the HFT Compliance Assurance")
  complianceAssurance?: Questions.Types.Attachment;

  /** Attach PDF formatted file. Required if answered “Yes” for the “Does the proposed project involve human fetal tissue obtained from elective abortions?” question. See agency-specific instructions for additional information. */
  @UI.label("If \"yes\" then provide the HFT Sample IRB Consent Form")
  sampleIrbConsentForm?: Questions.Types.Attachment;
}

@UI.label("5. Inventions and Patents")
model PhsCoverInventionsAndPatents {
  /** For a renewal or resubmission of a renewal, select Yes if any inventions were conceived or reduced to practice during the previous period of support. You must answer for a renewal. */
  @UI.label("Inventions and Patents")
  inventionsAndPatents?: Questions.Types.YesNo;

  /** If you answered Yes, indicate whether you previously reported the invention or patent information to the Public Health Service agency or to the official responsible for patent matters at your organization. */
  @UI.label("Previously Reported")
  previouslyReported?: Questions.Types.YesNo;
}

@UI.label("Former project director/principal investigator")
model PhsCoverChangesFormerInvestigator {
  /** Enter the former project director or principal investigator’s prefix, if applicable. */
  @UI.label("Prefix")
  prefix?: Questions.People.NameParts.Prefix;

  /** If this application reflects a change in project director/principal investigator, enter the first (given) name of the former project director/principal investigator. */
  @UI.label("First Name")
  firstName?: Questions.People.NameParts.FirstName;

  /** If this application reflects a change in project director/principal investigator, enter the middle name of the former project director/principal investigator. */
  @UI.label("Middle Name")
  middleName?: Questions.People.NameParts.MiddleName;

  /** If this application reflects a change in project director/principal investigator, enter the last (family) name of the former project director/principal investigator. */
  @UI.label("Last Name")
  lastName?: Questions.People.NameParts.LastName;

  /** Enter the former project director or principal investigator’s suffix, if applicable. */
  @UI.label("Suffix")
  suffix?: Questions.People.NameParts.Suffix;
}

@UI.label("6. Change of Investigator or Recipient")
model PhsCoverChanges {
  /** Select Yes if the project director or principal investigator changed since your previous application or award. Leave this blank for a new application. */
  @UI.label("Change of Project Director/Principal Investigator")
  investigatorChanged?: Questions.Types.YesNo;

  @UI.label("Former project director/principal investigator")
  formerInvestigator?: PhsCoverChangesFormerInvestigator;

  /** Select Yes if the recipient organization changed since your previous application or award. Leave this blank for a new application. */
  @UI.label("Change of Recipient Organization")
  recipientChanged?: Questions.Types.YesNo;

  /** Enter the name of the previous recipient organization. */
  @UI.label("Name of former organization")
  formerOrganization?: Questions.Organizations.OrgName;
}
