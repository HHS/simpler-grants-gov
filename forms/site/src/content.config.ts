import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "zod";

const widgets = z.enum([
  "TextWidget",
  "SelectWidget",
  "RadioWidget",
  "CheckboxWidget",
  "TextAreaWidget",
  "ApplicationAttachmentWidget",
  "ApplicationMultipleAttachmentWidget",
  "FieldListWidget",
  "FieldsetWidget",
  "MultiSelectWidget",
  "TableWidget",
]);

/** How many entries a repeating node allows; checked by `forms/parity`. */
const maxItems = z.union([z.number().int().positive(), z.literal("unbounded")]);

/** Metadata every node of a form plan can carry. */
const nodeBase = z.object({
  label: z.string(),
  help_text: z.string().optional(),
  dat_field: z.string().optional(),
  json_path: z.string().optional(),
  xml_path: z.string().optional(),
  widget: z.string().optional(),
  /** For a repeating node, how many entries it allows. Unset means exactly one. */
  min_items: z.number().int().nonnegative().optional(),
  max_items: maxItems.optional(),
});

/** One DAT row or XSD element that stores one entry of a list field. */
const sourceBinding = z.object({
  kind: z.literal("slot"),
  path: z.string(),
  index: z.number().int().nonnegative(),
});

const fieldNode = nodeBase.extend({
  /** Stable review-link identity. Keep it when the field moves or its answer path changes. */
  id: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  kind: z.literal("field"),
  required: z.union([z.boolean(), z.string()]),
  type: z.string(),
  constraints: z.string().optional(),
  pre_populated: z.string().optional(),
  post_populated: z.string().optional(),
  /** For a list the DAT and XSD split into one row or element per entry, where each entry goes. */
  source_bindings: z
    .object({
      at: z.string().optional(),
      dat: z.array(sourceBinding).optional(),
      xml: z.array(sourceBinding).optional(),
    })
    .optional(),
  /** XSD elements besides `xml_path` that the field's answer fills. */
  also_writes: z.array(z.string()).optional(),
});

/** A group of nodes, laid out the way the form groups them. */
const sectionNode = nodeBase.extend({
  kind: z.literal("section"),
  get children(): z.ZodArray<typeof formNode> {
    return z.array(formNode);
  },
});

const formNode = z.discriminatedUnion("kind", [fieldNode, sectionNode]);

const formSchema = z.object({
  title: z.string(),
  slug: z.string(),
  omb_number: z.string().optional().default(""),
  expiration_date: z.string().optional().default(""),
  fid_url: z.url().optional(),
  pdf_url: z.url().optional(),
  xsd_url: z.url().optional(),
  dat_url: z.url().optional(),
  apps_count: z.number().optional().default(0),
  status: z.enum([
    "backlog",
    "prioritized",
    "in_progress",
    "in_review",
    "migrated",
  ]),
  /** Grants.gov form families, e.g. ["R&R"]; empty for forms outside any family. */
  family: z.array(z.string()).default([]),
  category: z.string().optional(),
  widgets: z.array(z.string()).optional().default([]),
  sgg_form_id: z.string().nullable().optional().default(null),
  /** Id of the compiled TypeSpec form in forms/dist/canonical/forms/, if one exists. */
  spec_id: z.string().optional(),
  description: z.string().optional().default(""),
  new_concepts: z.array(widgets).optional(),
  /** The plan's top-level nodes, nested the way the form nests them. */
  children: z.array(formNode).optional().default([]),
  /**
   * Narrative context nothing verifies. Deviations from Grants.gov that can be verified are
   * recorded in `forms/parity/diffs/` instead.
   */
  notes: z.array(z.string()).optional(),
  risks: z.array(z.string()).optional(),
});

export type FormData = z.infer<typeof formSchema>;
export type FormNode = z.infer<typeof formNode>;
export type FieldNode = z.infer<typeof fieldNode>;
export type SectionNode = z.infer<typeof sectionNode>;

/**
 * Grants.gov applications submitted over two years. Most applications include several
 * forms, so the per-form shares of this total overlap and don't add up across forms.
 */
export const TOTAL_APPS = 621_077;

/** Every form's `apps_count` added up: one submission per form in each application. */
export const TOTAL_FORM_SUBMISSIONS = 4_072_033;

export const collections = {
  forms: defineCollection({
    loader: glob({ pattern: "**/*.json", base: "./src/content/forms" }),
    schema: formSchema,
  }),
};
