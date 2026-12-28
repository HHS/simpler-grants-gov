import "./form.tsp";
using SimplerForms;
namespace Forms.Phs398CoverPageSupplement;

@UI.layout(PhsCoverSupplementForm)
model CoverPageLayout {
  @UI.label("Answers from other forms")
  savedAnswers: {
    applicationType: PhsCoverSupplementForm.applicationType;
    vertebrateAnimalsUsed: PhsCoverSupplementForm.vertebrateAnimalsUsed;
  };

  @UI.enabled(
    When<Is<PhsCoverSupplementForm.vertebrateAnimalsUsed, "eq", true>>
  )
  @UI.field(PhsCoverSupplementForm.vertebrateAnimals)
  vertebrateAnimals: {
    euthanized: PhsCoverVertebrateAnimals.euthanized;

    @UI.enabled(When<Is<PhsCoverVertebrateAnimals.euthanized, "eq", true>>)
    avmaConsistent: PhsCoverVertebrateAnimals.avmaConsistent;

    @UI.enabled(
      When<And<[
        Is<PhsCoverVertebrateAnimals.euthanized, "eq", true>,
        Is<PhsCoverVertebrateAnimals.avmaConsistent, "eq", false>
      ]>>
    )
    methodAndScientificJustification: PhsCoverVertebrateAnimals.methodAndScientificJustification;
  };

  /** If you expect program income, enter the amount and source for each budget period. Otherwise, leave the income rows blank. */
  @UI.label("2. Program Income")
  programIncome: {
    incomeAnticipated: PhsCoverSupplementForm.incomeAnticipated;
    periods: PhsCoverSupplementForm.periods;
  };

  @UI.label("3. Human Embryonic Stem Cells")
  stemCells: {
    humanStemCells: PhsCoverSupplementForm.humanStemCells;

    /** If the project involves human embryonic stem cells, enter the numbers from the [NIH Human Embryonic Stem Cell Registry](https://grants.nih.gov/stem_cells/registry/current.htm) or indicate that the numbers are unavailable. */
    @UI.label("Stem cell registry")
    @UI.enabled(When<Is<PhsCoverSupplementForm.humanStemCells, "eq", true>>)
    registry: {
      registryNumberUnavailable: PhsCoverSupplementForm.registryNumberUnavailable;
      registryNumbers: PhsCoverSupplementForm.registryNumbers;
    };
  };

  @UI.field(PhsCoverSupplementForm.humanFetalTissue)
  humanFetalTissue: {};

  @UI.enabled(When<InventionsApply>)
  @UI.field(PhsCoverSupplementForm.inventionsAndPatents)
  inventionsAndPatents: {};

  @UI.enabled(When<ChangesApply>)
  @UI.field(PhsCoverSupplementForm.changes)
  changes: {};

  /**
   * Public reporting burden for this collection of information is estimated to average 1 hour per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001). Do not return the completed form to this address.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
