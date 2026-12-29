import "simpler-forms";
import "#mapping/targets.tsp";
import "./form.tsp";
using SimplerForms;
namespace Common.ResearchInfo;
alias Info = Forms.ResearchAndRelatedOtherProjectInformation;
alias Source = Info.ResearchAndRelatedOtherProjectInformation;

@Mapping.for(Mappings.Target.commonModel, Source)
model Research {
  @Mapping.from(Path<[Source.vertebrateAnimals, Info.AnimalUse.used]>)
  animalsUsed?: boolean;
}
