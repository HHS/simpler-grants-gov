import type { ControlProps } from "@jsonforms/core";

/**
 * Return a control's help text: its `options.description` when the layout sets one, and the
 * JSON schema's description otherwise. JSON Forms reads a control's description only from
 * the schema, so this renderer set adds the option, which allows a layout to word a shared
 * question's help text for one form, as a Group's `options.description` does for a section.
 */
export const controlDescription = ({
  uischema,
  description,
}: Pick<ControlProps, "uischema" | "description">): string | undefined => {
  const option = (uischema.options as { description?: unknown } | undefined)
    ?.description;
  return typeof option === "string" ? option : description;
};
