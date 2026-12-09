import {
  isLayout,
  type GroupLayout,
  type UISchemaElement,
} from "@jsonforms/core";

/*
  The form's sections: its labeled groups, with the ids the page links to.
*/

export type FormSection = { id: string; label: string };

/** Return a section's name from its group label: `Project Details` -> `project-details`. */
export const sectionName = (label: string): string =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Return the DOM id of a section, which the form's navigation links to. */
export const sectionId = (label: string): string =>
  `form-section-${sectionName(label)}`;

/**
 * Return the form's labeled groups in order, outermost first. The root layout is the form
 * itself, whose title the page already shows, so it isn't a section.
 */
export const formOutline = (uischema: UISchemaElement): FormSection[] =>
  isLayout(uischema) ? uischema.elements.flatMap(sections) : [];

const sections = (element: UISchemaElement): FormSection[] => {
  if (!isLayout(element)) return [];
  const { label } = element as GroupLayout;
  const own =
    element.type === "Group" && label ? [{ id: sectionId(label), label }] : [];
  return [...own, ...element.elements.flatMap(sections)];
};
