import "@typespec/json-schema";
import "simpler-forms";

import "#ui/widgets.tsp";
import "./population.tsp";

using SimplerForms;

/** Forms are declarations too; hosting base is supplied at build time. */
@JsonSchema.jsonSchema
@Populate.stages(Population.Stage)
@Populate.sources(Population.Sources)
namespace Forms;
