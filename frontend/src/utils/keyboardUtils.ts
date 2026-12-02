import { KeyboardEvent } from "react";

/**
 * Whether a key press should trigger a container-level "submit on Enter"
 * shortcut, such as a modal form that submits when Enter is pressed in its
 * field.
 *
 * Enter on a button or link already activates that element, so the shortcut
 * must ignore it. Otherwise pressing Enter on Cancel or the close button would
 * also submit the form.
 */
export const shouldSubmitOnEnter = (event: KeyboardEvent<HTMLElement>) =>
  event.key === "Enter" &&
  !(
    event.target instanceof HTMLButtonElement ||
    event.target instanceof HTMLAnchorElement
  );
