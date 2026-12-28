import "simpler-forms";
import "simpler-forms-sgg";

import "#common-model/index.tsp";
import "#mapping/targets.tsp";

using SimplerForms;

/** The stages that the API populates answers in, and the sources outside the form that it reads. */
namespace Population;

/**
 * `pre` runs before validation, when the application starts and on every save. `post` runs
 * when the application is submitted.
 */
enum Stage {
  pre,
  post,
}

/** The sources outside the form that `@Populate.value` can read. */
model Sources {
  /** The other forms in the application, mapped into the common model. */
  @Populate.stage(Stage.pre)
  @Sgg.commonModel(Mappings.Target.commonModel)
  common: CommonModel.Proposal;
}
