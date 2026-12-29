namespace Forms.PHSAssignmentRequest;

/** An NIH Institute or Center's short abbreviation, e.g., NCI. */
@minLength(1)
@maxLength(7)
scalar AwardingComponent extends string;

/** A study section's short code, e.g., AIRT. */
@minLength(1)
@maxLength(20)
scalar StudySection extends string;

/** A scientific area of expertise, not a person's name. */
@minLength(1)
@maxLength(40)
scalar ExpertiseArea extends string;
