// The JS that implements the `extern dec` declarations below. Imported here rather than
// only from an entry point so that this file type-checks on its own -- an editor opens
// one file, and an unimplemented `extern dec` is an error.
import "../dist/src/index.js";
import "simpler-forms";
import "form-library-xml";

using TypeSpec.Reflection;

namespace SimplerForms.Sgg;

/** How sync installs a form. */
model SyncOptions {
  /**
   * Whether, and in which format, to install how the form's submission XML is built:
   *
   *   - `"transform"` (or `true`, the default): `xml_transform.json`, rules keyed by the
   *     response's properties;
   *   - `"mapping"`: `xml_mapping.json`, a mapping shaped like the XML;
   *   - `false`: neither, while the form can't produce a valid document yet, e.g. when its
   *     mapping leaves out required elements.
   */
  xml?: boolean | "transform" | "mapping";

  /**
   * The form's version in Simpler Grants, which the API reports as its legacy form version.
   * Defaults to `1.0`, where every form starts. Sync installs each version in its own
   * `<major>/<minor>` folder.
   */
  sggVersion?: string;

  /**
   * The form's `FormType` in the API, e.g. `KeyContacts`. Leave it out for a form that
   * has no `FormType` yet.
   */
  formType?: string;

  /**
   * The UUID of the form's instructions: a form instruction record in the API, uploaded to
   * each environment with the API's `update-form-instruction` task. Without it, the form has
   * no instructions to download.
   */
  instructions?: string;
}

/**
 * Install this form into the API tree when `npm run sync` runs.
 *
 * Opt in rather than opt out: a form without it still compiles and still emits its
 * artifacts, but sync leaves it out of `api/src/form_schema/forms/`. A specification can
 * then be worked on in the tree without registering it anywhere. The form also needs
 * `@GrantsGov.form`, the identity the API registers it under.
 */
extern dec sync(target: Model, options?: valueof SyncOptions);

/**
 * This question's answer is the id of one of the application's uploads. The API checks
 * each one still belongs to the application, with a `gg_validation` attachment rule in the
 * form's rule schema.
 */
extern dec attachment(target: Scalar);

/** Rules the API runs before submission, such as filling the agency name or UEI. */
enum PrePopulationRule {
  agencyName: "agency_name",
  assistanceListingNumber: "assistance_listing_number",
  assistanceListingTitle: "assistance_listing_program_title",
  opportunityNumber: "opportunity_number",
  opportunityTitle: "opportunity_title",
  uei: "uei",
  competitionId: "public_competition_id",
  competitionTitle: "competition_title",
  competitionClosingDate: "competition_closing_date",
}

/** Rules the API runs on submission, such as filling the signature and date signed. */
enum PostPopulationRule {
  currentDate: "current_date",
  signature: "signature",
}

/**
 * This source is the common model, filled from each form's `@Mapping.for(mapping, …)` model.
 * The property's type is the common model: every model that a form maps into it has to be shaped
 * like part of it. The API reads the source as `common`.
 *
 * ```typespec
 * model Sources {
 *   @Populate.stage(Stage.pre)
 *   @Sgg.commonModel(Mappings.Target.commonModel)
 *   common: CommonModel.Proposal;
 * }
 * ```
 */
extern dec commonModel(target: ModelProperty, mapping: EnumMember);

/**
 * The forms that this form copies answers from through `Sources.common`, highest priority first.
 * For each answer, the API uses the first listed form in the application that has it. Each
 * listed form needs `@Sgg.sync` and a `@Mapping.for` model for the common model.
 */
extern dec priority(target: Model, ...forms: Model[]);

/** Populate this answer using an existing API provider before submission. */
extern dec prePopulate(target: ModelProperty, rule: PrePopulationRule);

/** Populate this answer using an existing API provider upon submission. */
extern dec postPopulate(target: ModelProperty, rule: PostPopulationRule);
