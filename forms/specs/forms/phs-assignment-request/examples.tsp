import "./form.tsp";

namespace Forms.PHSAssignmentRequest.Examples;

/** Every suggestion the form allows. */
const everySuggestion: PHSAssignmentRequest = #{
  awardingComponents: #["NCI", "NIGMS", "NHLBI"],
  studySections: #["AIRT", "BP10", "CAMP"],
  rationale: "The project studies antibiotic resistance in tumor-associated bacteria. Dr. Jane Smith (NCI) advised the NCI assignment.",
  expertiseAreas: #[
    "Microbiology",
    "Cancer biology",
    "Antimicrobial resistance",
    "Bioinformatics",
    "Clinical trials"
  ],
  reviewersToAvoid: "Dr. John Doe, because he collaborates with a competing laboratory.",
};

/** A single study section suggestion. */
const studySectionOnly: PHSAssignmentRequest = #{ studySections: #["AIRT"] };
