/**
 * The harness's entry point: `checkForm` runs every comparison for one form.
 *
 *   load.ts      reads plans, compiled artifacts and cached Grants.gov sources from disk
 *   flatten/     turns each artifact into `Fields`, a map of path -> field (no disk access)
 *   compare.ts   compares two `Fields` maps and applies a form's recorded differences
 *   model.ts     the vocabulary all three share
 */
import {
  comparePair,
  type Pair,
  type PairResult,
  type PairSpec,
} from "./compare.ts";
import { datFields } from "./flatten/dat.ts";
import { indexLeaves, jsonSchemaFields } from "./flatten/jsonSchema.ts";
import { planFields, walkFields, type Plan } from "./flatten/plan.ts";
import { uiSchemaFields } from "./flatten/uiSchema.ts";
import { xmlMappingCodes, type Code } from "./flatten/xmlMapping.ts";
import { link } from "./flatten/xmlTransform.ts";
import { xsdFields } from "./flatten/xsd.ts";
import {
  loadFormSchema,
  loadIndex,
  loadPlans,
  loadUiSchema,
  loadXmlMapping,
  readSource,
} from "./load.ts";
import {
  fromXmlPath,
  type Discrepancy,
  type Fields,
  type FormDiff,
  type Recorded,
  type Registers,
} from "./model.ts";
import { xmlFields, type XmlFormat } from "./xml.ts";

/**
 * What each comparison checks, as the tests name it. The DAT is compared on `maxLength`
 * only (see `datFields`); `enum` is compared only between the two artifacts that list values.
 * JSON schema vs XSD compares only fields the plan links, and lets the schema be stricter.
 * Labels compared with the DAT carry an asterisk only where the DAT's Required? column
 * doesn't already say the field is required (see `withAsterisk`).
 */
export const SPECS = {
  dat: {
    subject: "plan",
    order: true,
    labels: true,
    help: true,
    constraints: { keywords: ["maxLength"], mode: "equal" },
    occurrences: "equal",
  },
  xsd: {
    subject: "plan",
    constraints: {
      keywords: [
        "minLength",
        "maxLength",
        "pattern",
        "minimum",
        "maximum",
        "enumType",
      ],
      mode: "equal",
    },
    occurrences: "equal",
  },
  jsonSchema: {
    subject: "source",
    constraints: {
      keywords: [
        "minLength",
        "maxLength",
        "pattern",
        "format",
        "minimum",
        "maximum",
        "enum",
      ],
      mode: "equal",
    },
    occurrences: "equal",
  },
  uiSchema: { subject: "source", order: true, labels: true, help: true },
  /** Each field the plan links to an element, mapped to that element. */
  xmlMapping: { subject: "source" },
  xmlMappingVsJsonSchema: { subject: "plan" },
  /** Order too: the API writes elements in rule order, and the XSD is a sequence. */
  xmlMappingVsXsd: { subject: "plan", order: true },
  jsonSchemaVsXsd: {
    subject: "plan",
    fields: false,
    constraints: {
      keywords: [
        "minLength",
        "maxLength",
        "pattern",
        "minimum",
        "maximum",
        "enum",
      ],
      mode: "contains",
    },
    occurrences: "contains",
  },
} satisfies Record<string, PairSpec>;

/** Every comparison for one form, grouped as the tests report them. */
export interface FormCheck {
  requirements: { dat: PairResult; xsd: PairResult };
  /** Absent for a plan without a `spec_id`: there is nothing compiled to check. */
  implementation?: {
    jsonSchema: PairResult;
    uiSchema: PairResult;
    /** Absent for a form with no emitted XML transform. */
    xmlMapping?: PairResult;
  };
  xml?: {
    jsonSchemaVsXsd: PairResult;
    /** Absent for a form with no emitted XML transform. */
    xmlMappingVsJsonSchema?: PairResult;
    xmlMappingVsXsd?: PairResult;
  };
  suite: {
    /** Plan text the suite could not read. */
    planProblems: Discrepancy[];
    /** Leaves of the compiled schema and its `index.json` that do not agree. */
    indexProblems: Discrepancy[];
    /** Recorded differences, from every comparison, that no longer exist. */
    stale: Discrepancy[];
  };
}

const pair = (
  registers: Pair["registers"] = {},
  plan: Fields,
  source: Fields,
): Pair => ({ registers, plan, source });

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`missing ${what}`);
  return value;
}

/**
 * Each XSD field keyed by the compiled-schema path the plan says answers it, beside that
 * schema field, so the two can be compared directly. Fields the plan does not link are left
 * out; the plan-vs-schema and plan-vs-XSD comparisons already report them.
 */
function joinThroughPlan(
  diff: FormDiff,
  plan: Plan,
  schema: Fields,
  xsd: Fields,
) {
  const toSchema = diff.jsonSchema?.renamed ?? {};
  const toXsd = diff.xsd?.renamed ?? {};
  const left: Fields = new Map();
  const right: Fields = new Map();
  /** Schema path -> the plan's XSD path, which plan-vs-XSD records are keyed by. */
  const xmlPaths = new Map<string, string>();
  for (const { field } of walkFields(plan.children)) {
    if (!field.json_path || !field.xml_path) continue;
    const schemaPath = toSchema[field.json_path]?.to ?? field.json_path;
    const xmlPath = fromXmlPath(field.xml_path);
    const xsdField = xsd.get(toXsd[xmlPath]?.to ?? xmlPath);
    const schemaField = schema.get(schemaPath);
    if (!xsdField || !schemaField) continue;
    // Copy post_populated from the plan so the schema-vs-XSD check skips the same requiredness.
    left.set(
      schemaPath,
      field.post_populated
        ? { ...schemaField, postPopulated: true }
        : schemaField,
    );
    right.set(schemaPath, xsdField);
    xmlPaths.set(schemaPath, xmlPath);
  }
  return { left, right, xmlPaths };
}

/**
 * DAT Popups whose plan field takes free text, with their max characters as `maxLength`. A
 * Popup that the plan gives a code list keeps no length: its max is the longest code.
 */
function withPopupLengths(plan: Fields, dat: Fields): Fields {
  return new Map(
    [...dat].map(([path, field]) => {
      const rules = plan.get(path)?.rules;
      const freeText = rules && !rules.enum && !rules.enumType;
      return field.popupMax !== undefined && freeText
        ? [
            path,
            { ...field, rules: { ...field.rules, maxLength: field.popupMax } },
          ]
        : [path, field];
    }),
  );
}

/**
 * Fields with each listed value replaced by the code the XML mapping writes for it, so a
 * field that stores readable answers is compared with the XSD's codes. An answer with no
 * code is listed as one, which the XSD's list won't contain.
 */
function asCodes(fields: Fields, codes: Map<string, Code>): Fields {
  return new Map(
    [...fields].map(([path, field]) => {
      const code = codes.get(path);
      const values = field.rules.enum;
      if (!code || !Array.isArray(values)) return [path, field];
      const rules = {
        ...field.rules,
        enum: values.map((value) =>
          String(code(String(value)) ?? `no code for ${value}`),
        ),
      };
      return [path, { ...field, rules }];
    }),
  );
}

/** A dollar amount's pattern: up to N digits, then optional cents. */
const AMOUNT = /^\^\\d\{1,(\d+)\}\(\[\.\]\\d\{2\}\)\?\$$/;

/**
 * Amounts stored as strings, with the numeric range their pattern allows in place of the
 * pattern and length, where the XSD's element is a number. Compare an amount's range with
 * the XSD instead of a string pattern the XSD has no counterpart for.
 */
function asAmounts(fields: Fields, xsd: Fields): Fields {
  return new Map(
    [...fields].map(([path, field]) => {
      const digits = AMOUNT.exec(String(field.rules.pattern ?? ""))?.[1];
      const element = xsd.get(path)?.rules;
      const numeric =
        element?.minimum !== undefined || element?.maximum !== undefined;
      if (!digits || !numeric) return [path, field];
      const rules = { ...field.rules };
      delete rules.pattern;
      delete rules.maxLength;
      rules.minimum = 0;
      rules.maximum = Number(`${"9".repeat(Number(digits))}.99`);
      return [path, { ...field, rules }];
    }),
  );
}

/**
 * Plan fields that name an XSD code list (`StateCodeDataType enumeration`), with that list's
 * values as their `enum`. The form states values, not the type's name, so compare those.
 */
function withListedValues(plan: Plan, fields: Fields, xsd: Fields): Fields {
  for (const { field } of walkFields(plan.children)) {
    const flat = field.json_path && fields.get(field.json_path);
    const element = field.xml_path ?? field.source_bindings?.xml?.[0]?.path;
    if (!flat || !element || !flat.rules.enumType || flat.rules.enum) continue;
    const listed = xsd.get(fromXmlPath(element))?.rules;
    if (listed?.enumType === flat.rules.enumType && listed.enum)
      flat.rules.enum = listed.enum;
  }
  return fields;
}

/**
 * The plan-vs-XSD record for a difference, if there is one. The form matches the plan, so the
 * form's difference from the XSD is the plan's difference, with the same reason.
 */
const xsdRecord = (
  diff: FormDiff,
  register: keyof Registers,
  key: string,
): Recorded | undefined => {
  const entry =
    register === "renamed" ? undefined : diff.xsd?.[register]?.[key];
  // Drop the pinned values: they're the plan's and the XSD's, and plan vs XSD checks them.
  return entry && { category: entry.category, reason: entry.reason };
};

/** The plan's links from a JSON path to an element, keyed as `xmlTransformFields` keys them. */
function planLinks(plan: Plan): Fields {
  const links: Fields = new Map();
  walkFields(plan.children).forEach(({ field }, order) => {
    if (!field.json_path) return;
    const elements = field.xml_path
      ? [field.xml_path]
      : (field.source_bindings?.xml ?? []).map((binding) => binding.path);
    for (const element of elements)
      links.set(link(field.json_path, fromXmlPath(element)), {
        order,
        rules: {},
      });
    for (const element of field.also_writes ?? [])
      links.set(link(field.json_path, fromXmlPath(element)), {
        presenceOnly: true,
        rules: {},
      });
  });
  return links;
}

/** Leaves of the walked schema and of `index.json` that the other does not have. */
function indexDisagreements(
  schema: Fields,
  leaves: Set<string>,
): Discrepancy[] {
  return [
    ...[...leaves]
      .filter((path) => !schema.has(path))
      .map((path) => ({ kind: "index leaf missing from schema", path })),
    ...[...schema.keys()]
      .filter((path) => !leaves.has(path))
      .map((path) => ({ kind: "schema leaf missing from index", path })),
  ];
}

/**
 * The plan and DAT labels with the DAT's asterisk compared only where it says something the
 * DAT's Required? column doesn't. Where that column says yes, neither label carries a star,
 * since requiredness is compared on its own. Elsewhere the plan stars every field it requires,
 * so a star the DAT prints for a conditional field shows up as a label difference.
 */
// Match the star after an item number too: some DATs print "3. *Research Strategy".
const DAT_STAR = /^(\d+[a-z]?\.\s*)?\*\s*/;

export const withAsterisk = (plan: Fields, dat: Fields): [Fields, Fields] => {
  const requiredByDat = (path: string) => dat.get(path)?.required === "yes";
  const unstarred = new Map(
    [...dat].map(([path, field]) => [
      path,
      requiredByDat(path) && field.label
        ? { ...field, label: field.label.replace(DAT_STAR, "$1") }
        : field,
    ]),
  );
  const starred = new Map(
    [...plan].map(([path, field]) => [
      path,
      field.required === "yes" && field.label && !requiredByDat(path)
        ? { ...field, label: `* ${field.label}` }
        : field,
    ]),
  );
  return [starred, unstarred];
};

/** One form's plan beside each of its other artifacts, flattened and ready to compare. */
export interface FormPairs {
  plan: Plan;
  /** Plan text the suite could not read. */
  planProblems: Discrepancy[];
  dat: Pair;
  xsd: Pair;
  /** Absent for a plan without a `spec_id`. */
  compiled?: {
    /** The compiled schema's leaves, as walked. */
    schema: Fields;
    jsonSchema: Pair;
    uiSchema: Pair;
    jsonSchemaVsXsd: Pair;
    /** The leaves `index.json` lists. */
    indexLeaves: Set<string>;
    /** Absent for a form with no emitted XML transform. */
    xmlMapping?: { plan: Pair; jsonSchema: Pair; xsd: Pair };
  };
}

/** Which of a form's emitted files to check. */
export interface CheckOptions {
  /** The format the XML mapping is read in. Defaults to the record's, then `xml-transform`. */
  xml?: XmlFormat;
}

/** Reads and flattens every artifact for one form, pairing each with the plan. */
export async function formPairs(
  diff: FormDiff,
  plans: Map<string, Plan> = loadPlans(),
  options: CheckOptions = {},
): Promise<FormPairs> {
  const plan = required(plans.get(diff.slug), `plan with slug ${diff.slug}`);
  const planProblems: Discrepancy[] = [];

  const datSource = datFields(
    readSource(required(plan.dat_url, `dat_url in plan ${diff.slug}`)),
  );
  const xsdSource = xsdFields(
    required(plan.xsd_url, `xsd_url in plan ${diff.slug}`),
    (url) => readSource(url).toString("utf8"),
    plan.spec_id ? xmlRoot(plan.spec_id) : undefined,
  );
  const dat = {
    ...pair(
      diff.dat,
      ...withAsterisk(
        planFields(plan, "dat_field", planProblems),
        withPopupLengths(planFields(plan, "dat_field"), datSource),
      ),
    ),
    wording: diff.wording,
  };
  const xsd = pair(
    diff.xsd,
    asAmounts(planFields(plan, "xml_path"), xsdSource),
    xsdSource,
  );
  if (!plan.spec_id) return { plan, planProblems, dat, xsd };

  const specId = plan.spec_id;
  const schema = jsonSchemaFields(await loadFormSchema(specId));
  const jsonPlan = withListedValues(
    plan,
    planFields(plan, "json_path"),
    xsdSource,
  );
  const joined = joinThroughPlan(diff, plan, schema, xsdSource);
  const mapped = xmlFields(specId, options.xml ?? diff.xml);
  const mapping = loadXmlMapping(specId);
  const codes = mapping ? xmlMappingCodes(mapping) : new Map<string, Code>();
  return {
    plan,
    planProblems,
    dat,
    xsd,
    compiled: {
      schema,
      jsonSchema: pair(diff.jsonSchema, jsonPlan, schema),
      uiSchema: pair(
        diff.uiSchema,
        jsonPlan,
        uiSchemaFields(loadUiSchema(specId), schema),
      ),
      jsonSchemaVsXsd: {
        ...pair(
          diff.jsonSchemaVsXsd,
          asAmounts(asCodes(joined.left, codes), joined.right),
          joined.right,
        ),
        recordedElsewhere: (d) => {
          const key = d.recordAs?.key ?? "";
          const at = key.lastIndexOf("/");
          const xmlPath = joined.xmlPaths.get(key.slice(0, at));
          // Compare a code list by the codes the mapping writes, not by a record of its type.
          return xmlPath && d.recordAs
            ? xsdRecord(
                diff,
                d.recordAs.register,
                `${xmlPath}/${key.slice(at + 1)}`,
              )
            : undefined;
        },
      },
      indexLeaves: new Set(indexLeaves(loadIndex(specId))),
      xmlMapping: mapped && {
        plan: pair(diff.xmlMapping, planLinks(plan), mapped.byLink),
        jsonSchema: pair(
          diff.xmlMappingVsJsonSchema,
          mapped.byJsonPath,
          schema,
        ),
        xsd: {
          ...pair(diff.xmlMappingVsXsd, mapped.byXmlPath, xsdSource),
          recordedElsewhere: (d) =>
            d.recordAs && xsdRecord(diff, d.recordAs.register, d.recordAs.key),
        },
      },
    },
  };
}

export async function checkForm(
  diff: FormDiff,
  plans: Map<string, Plan> = loadPlans(),
  options: CheckOptions = {},
): Promise<FormCheck> {
  const { planProblems, ...pairs } = await formPairs(diff, plans, options);
  const dat = comparePair(pairs.dat, SPECS.dat);
  const xsd = comparePair(pairs.xsd, SPECS.xsd);
  const requirements = { dat, xsd };
  if (!pairs.compiled)
    return {
      requirements,
      suite: {
        planProblems,
        indexProblems: [],
        stale: [...dat.stale, ...xsd.stale],
      },
    };

  const { compiled } = pairs;
  const jsonSchema = comparePair(compiled.jsonSchema, SPECS.jsonSchema);
  const uiSchema = comparePair(compiled.uiSchema, SPECS.uiSchema);
  const jsonSchemaVsXsd = comparePair(
    compiled.jsonSchemaVsXsd,
    SPECS.jsonSchemaVsXsd,
  );
  const mapping = compiled.xmlMapping;
  const xmlMapping = mapping && comparePair(mapping.plan, SPECS.xmlMapping);
  const xmlMappingVsJsonSchema =
    mapping && comparePair(mapping.jsonSchema, SPECS.xmlMappingVsJsonSchema);
  const xmlMappingVsXsd =
    mapping && comparePair(mapping.xsd, SPECS.xmlMappingVsXsd);

  return {
    requirements,
    implementation: { jsonSchema, uiSchema, xmlMapping },
    xml: { jsonSchemaVsXsd, xmlMappingVsJsonSchema, xmlMappingVsXsd },
    suite: {
      planProblems,
      indexProblems: indexDisagreements(compiled.schema, compiled.indexLeaves),
      stale: [
        dat,
        xsd,
        jsonSchema,
        uiSchema,
        jsonSchemaVsXsd,
        xmlMapping,
        xmlMappingVsJsonSchema,
        xmlMappingVsXsd,
      ].flatMap((result) => result?.stale ?? []),
    },
  };
}

export {
  comparePair,
  matchFields,
  type Accepted,
  type Pair,
  type PairResult,
} from "./compare.ts";
export type {
  MaxItems,
  Plan,
  PlanField,
  PlanNode,
  PlanSection,
} from "./flatten/plan.ts";
export { walkFields } from "./flatten/plan.ts";
export { hasXmlTransform, loadGrantsGovIdentity, loadPlans } from "./load.ts";
export type { XmlFormat } from "./xml.ts";
export {
  report,
  type Discrepancy,
  type Fields,
  type FlatField,
  type FormDiff,
} from "./model.ts";

/** The root element the form's XML mapping writes, or undefined for a form not mapped. */
function xmlRoot(specId: string): string | undefined {
  const root = (loadXmlMapping(specId) as { root?: Record<string, unknown> })
    ?.root;
  return root ? Object.keys(root)[0] : undefined;
}
