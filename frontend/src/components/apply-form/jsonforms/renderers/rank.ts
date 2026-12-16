/**
 * The rank bands renderer testers use. The highest rank wins, so a native renderer that
 * becomes the default (`DEFAULT`) replaces the SGG widget (`SGG_WIDGET`) for every control it
 * matches, and a form opts one control into a trial renderer (`OPT_IN`) by naming it in
 * `options.widget`.
 */
export const RANK = {
  /** Hides a control no other renderer matches. */
  UNKNOWN: 1,
  /** Renders a control with an SGG widget. Deprecated with renderers/sgg/. */
  SGG_WIDGET: 10,
  /** The native renderer for a type of control. */
  DEFAULT: 20,
  /** A renderer a control asks for by name, including `Legacy*` pins to an SGG widget. */
  OPT_IN: 30,
} as const;
