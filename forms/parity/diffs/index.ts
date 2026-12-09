import type { FormDiff } from "../harness/model.ts";
import { DIFF as afriProjectType } from "./afri-project-type.ts";
import { DIFF as individual } from "./application-for-federal-domestic-assistance-individual.ts";
import { DIFF as short } from "./application-for-federal-domestic-assistance-short-organizational.ts";
import { DIFF as attachments } from "./attachments.ts";
import { DIFF as budgetNarrative } from "./budget-narrative-attachment-form.ts";
import { DIFF as edAbstract } from "./ed-abstract-form.ts";
import { DIFF as edSf424Supplement } from "./ed-sf424-supplement.ts";
import { DIFF as epaKeyContacts } from "./epa-key-contacts.ts";
import { DIFF as keyContacts } from "./key-contacts.ts";
import { DIFF as nasaPiAndAor } from "./nasa-pi-and-aor.ts";
import { DIFF as nehInstitutionalProfile } from "./neh-institutional-profile.ts";
import { DIFF as nifaSupplementalInformation } from "./nifa-supplemental-information.ts";
import { DIFF as nsfCoverPage } from "./nsf-cover-page.ts";
import { DIFF as nsfDeviation } from "./nsf-deviation-authorization.ts";
import { DIFF as nsfKeyPersonExpanded } from "./nsf-senior-key-person-profile-expanded.ts";
import { DIFF as nsfReviewers } from "./nsf-suggested-reviewers.ts";
import { DIFF as otherNarrative } from "./other-attachments-form.ts";
import { DIFF as phsCareerDevelopment } from "./phs-398-career-development-award-supplemental-form.ts";
import { DIFF as phsResearchPlan } from "./phs-398-research-plan.ts";
import { DIFF as phsResearchTraining } from "./phs-398-research-training-program-plan.ts";
import { DIFF as phsAssignmentRequest } from "./phs-assignment-request-form.ts";
import { DIFF as projectAbstractSummary } from "./project-abstract-summary.ts";
import { DIFF as projectAbstract } from "./project-abstract.ts";
import { DIFF as projectNarrative } from "./project-narrative-attachment-form.ts";
import { DIFF as performanceSites } from "./project-performance-site-location-s.ts";
import { DIFF as rrKeyPersonExpanded } from "./research-and-related-senior-key-person-profile-expanded.ts";
import { DIFF as rrKeyPerson } from "./research-related-senior-key-person-profile.ts";
import { DIFF as researchMultiProjectCover } from "./sf-424-r-r-multi-project-cover.ts";
import { DIFF as mandatory } from "./sf424-mandatory-form.ts";
import { DIFF as researchCover } from "./sf424-r-r.ts";
import { DIFF as regular } from "./sf424.ts";
import { DIFF as nehStateCouncils } from "./supplementary-cover-sheet-for-neh-state-councils.ts";

/** Every form the suite checks. A plan with a `spec_id` must be listed here. */
export const DIFFS: FormDiff[] = [
  phsResearchPlan,
  phsResearchTraining,
  phsCareerDevelopment,
  attachments,
  keyContacts,
  epaKeyContacts,
  projectNarrative,
  projectAbstract,
  edAbstract,
  budgetNarrative,
  otherNarrative,
  rrKeyPerson,
  rrKeyPersonExpanded,
  nsfKeyPersonExpanded,
  performanceSites,
  nsfDeviation,
  nsfReviewers,
  projectAbstractSummary,
  nasaPiAndAor,
  individual,
  mandatory,
  regular,
  short,
  researchCover,
  researchMultiProjectCover,
  afriProjectType,
  phsAssignmentRequest,
  nehInstitutionalProfile,
  nifaSupplementalInformation,
  nsfCoverPage,
  nehStateCouncils,
  edSf424Supplement,
];
