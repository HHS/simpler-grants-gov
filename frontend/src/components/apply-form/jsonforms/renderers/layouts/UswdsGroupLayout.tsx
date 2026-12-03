"use client";

import {
  rankWith,
  uiTypeIs,
  type GroupLayout,
  type LayoutProps,
} from "@jsonforms/core";
import { useJsonForms, withJsonFormsLayoutProps } from "@jsonforms/react";

import { useId } from "react";
import { Fieldset, FormGroup } from "@trussworks/react-uswds";

import { sectionId } from "src/components/apply-form/jsonforms/load";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { Heading, HeadingLevel, useHeadingLevel } from "./HeadingLevel";
import { LayoutElements } from "./LayoutElements";
import { MarkdownDescription } from "./MarkdownDescription";

/**
 * Render a labeled group as a form section: a fieldset with the id the form's navigation
 * links to (`form-section-<name>`), a heading one level below the nearest heading, and the
 * group's description as markdown. Use the same markup and classes as `FieldsetWidget`, so
 * JSON Forms forms and SGG forms look alike. The root layout is the form itself, whose title
 * the page already shows, so render it and unlabeled groups as their elements alone. Inside
 * a list entry, render a smaller sub-section without the id, since every entry repeats it.
 */
export const UswdsGroupLayout = ({ visible, ...props }: LayoutProps) => {
  const rootUiSchema = useJsonForms().core?.uischema;
  const level = useHeadingLevel();
  const headingId = useId();
  if (!visible) return null;

  const children = <LayoutElements {...props} />;
  const { label, options } = props.uischema as GroupLayout;
  if (props.uischema === rootUiSchema || !label) return children;

  const description = options?.description as string | undefined;
  const inEntry = /(^|\.)\d+(\.|$)/.test(props.path);
  return (
    <Fieldset
      id={inEntry ? undefined : sectionId(label)}
      className={inEntry ? "margin-top-3" : undefined}
      // Name the section by its heading, so assistive technology announces it.
      aria-labelledby={headingId}
    >
      <FormGroup className="simpler-formgroup">
        <Heading
          level={level + 1}
          id={headingId}
          className={
            inEntry
              ? "text-bold font-sans-sm margin-top-0"
              : "usa-legend font-sans-lg margin-bottom-05 margin-top-5"
          }
        >
          {label}
        </Heading>
        {description ? <MarkdownDescription text={description} /> : null}
        {/* Set the section's heading level, so a heading inside the section is one level below it. */}
        <HeadingLevel level={level + 1}>{children}</HeadingLevel>
      </FormGroup>
    </Fieldset>
  );
};

export const uswdsGroupLayoutTester = rankWith(RANK.DEFAULT, uiTypeIs("Group"));

export default withJsonFormsLayoutProps(UswdsGroupLayout);
