# Form parity

Whether each form's artifacts agree: the form plan (`site/src/content/forms/<slug>.json`),
the Grants.gov DAT and XSD it cites, the JSON Schema and UI schema compiled from its
TypeSpec (`dist/canonical/forms/<spec_id>/`), and the XML mapping emitted from its
`@Mapping` links, in both formats the API reads (`xml-transform.json` and `xml-mapping.json`,
in the same directory). It is static analysis: every artifact is
flattened to `{path: field}` and the maps are compared. Nothing is validated or rendered.

## Running it

```bash
npm run compile        # the compiled artifacts under test
npm run test:parity    # fetches any missing sources first, then runs vitest
npm run check:parity   # type-checks the suite
```

## Sources

DATs and XSDs are not committed. `npm run parity:fetch` downloads them from each registered
plan's `dat_url` and `xsd_url`, and every schema those XSDs import, into `.cache/sources/`
(ignored by git). Tests read only that cache and never touch the network.

`sources/sources.lock.json` records each file's SHA-256. A cached file that matches is not
downloaded again, so a warm cache makes the fetch a no-op; CI restores the cache keyed on
the lockfile. If Grants.gov revises a file, the fetch fails rather than silently changing
what the suite compares. Review the revision, then accept it with
`npm run parity:fetch -- --update` and commit the new lockfile.

## What is checked

Each comparison names a subject and runs some of the same seven checks against it:
_has no missing fields_, _has no extra fields_, _matches field order_, _matches field
labels_, _matches field occurrences_, _matches field constraints_ and _matches help text_. Requirements checks ask
whether the plan says what Grants.gov says, so the plan is the subject. Implementation
checks ask whether what we built does what the plan says, so the artifact is the subject.

| Group          | Comparison                  | Subject           | Checks                                                        | Matched by              |
| -------------- | --------------------------- | ----------------- | ------------------------------------------------------------- | ----------------------- |
| Requirements   | plan vs DAT                 | plan              | missing, extra, order, labels, occurrences, constraints, help | `dat_field`             |
| Requirements   | plan vs XSD                 | plan              | missing, extra, occurrences, constraints                      | `xml_path`              |
| Implementation | plan vs Grants.gov identity | `@GrantsGov.form` | OMB number, OMB expiration date                               | the form                |
| Implementation | plan vs JSON schema         | JSON schema       | missing, extra, occurrences, constraints                      | `json_path`             |
| Implementation | plan vs UI schema           | UI schema         | missing, extra, order, labels, help                           | `json_path`             |
| Implementation | plan vs rules schema        | rules schema      | not yet emitted (`it.todo`)                                   |                         |
| Implementation | plan vs XML mapping         | XML mapping       | missing, extra                                                | `json_path -> xml_path` |
| XML            | XML mapping vs JSON schema  | XML mapping       | missing, extra                                                | `json_path`             |
| XML            | XML mapping vs XSD          | XML mapping       | missing, extra, order                                         | `xml_path`              |
| XML            | JSON schema vs XSD          | JSON schema       | occurrences, constraints (the schema may be stricter)         | the plan's link         |

Labels and help text are compared ignoring whitespace and case, so a DAT's "Enter the
Middle Name." matches the question bank's "Enter the middle name.". Some DAT rows leave
the label blank and print the question on the Label row above, so the label check skips them.

The XML mapping comparisons run only for a form with emitted rules, i.e. one whose XSD
TypeSpec model names it with `@Mapping.from` in the `grantsGovXml` mapping. Plan vs XML mapping matches each field by its
JSON path and element path together, so a field the mapping writes to a different element
than the plan says shows as both missing and extra. Order is checked against the XSD
because the API writes elements in the order of the rules, and the XSD is a sequence.

The three XML mapping comparisons run twice per form: once for `xml-transform.json`, the
rules keyed by the response's properties, and once for `xml-mapping.json`, the mapping shaped
like the XML. Both flatten to the same `{path: field}` maps, so one record in `parity/diffs/`
covers both.

`xsdModels.test.ts` checks the XSD TypeSpec models (each form's `xsd.tsp`, and the shared ones
in `specs/xsd/`), the XML mapping target
the rules are read off, against the XSDs they model: missing and extra elements, order,
requiredness, occurrences and namespaces. It compiles the specs in memory and finds each
model by its `@GrantsGov.xsd` URL, so it needs no plan, and it checks a model no form links
to yet. Its flattener reads a compiled program, so only that test imports it; the site
bundles `harness/index.ts`.

Suite checks then confirm the results can be trusted for each form: the plan's text is
readable, the walked JSON schema agrees with the emitter's `index.json`, and every
recorded difference still exists.

Constraints are requiredness plus the keywords each comparison reads (`SPECS` in
`harness/index.ts`). Requiredness is always from the form's root, so a field inside an
optional section is optional. A plan's `Conditional (...)` counts as optional. A plan field with `post_populated` meets a source that
requires it: SGG fills it on submission, so the plan and form can leave it optional for drafts.

Forms store a dollar amount as a string whose pattern allows up to N digits and optional
cents (`^\d{1,12}([.]\d{2})?$`). Where the XSD's element is a number, the XSD comparisons read
that pattern as the range it allows (0 to 999999999999.99) and compare the range, so the
string's pattern and length aren't reported against a number.

The DAT is compared on `maxLength` only. Its minimum is 0 for every optional field and 1
for every required one, so it restates requiredness; the XSD is the authority on
`minLength`. A DAT row implemented as a `Radio` with no Agency Field Name is one choice of
the Radio Group above it, not an answer, so it is left out. A DAT Popup's "max chars" is the longest code when its list is fixed,
so it's compared as a length only where the plan's field takes free text and names no code
list, as a prefix with suggested values does. Likewise, a row whose Data Type is `$` uses the maximum column for a
dollar amount rather than a character limit, so a plan's `maxLength` isn't compared
against it. The XSD comparison checks explicit numeric bounds. For an exact length,
write `minLength 12, maxLength 12` in the plan.

The DAT prints `*` before a required field's label. Labels compared with the DAT keep it,
and the plan's label gets one wherever the plan says the field is required, so a label only
differs on the asterisk where the DAT and the plan disagree about requiredness (a DAT `*`
on a field the plan makes conditional, for example).

A plan field for a list that the DAT and XSD split into one row or element per entry
(SF-424's three applicant types, for example) names each of them in `source_bindings`.
The DAT, XSD and XML mapping comparisons check each bound row or element as a field of its
own, with the list's label, help and rules. The first `min_items` are required when the list
is, and the rest are optional.

A plan field whose answer fills more than one XSD element (a code and its name, for example)
names the others in `also_writes`, with `xml_path` for the one that holds the answer. Plan vs
XSD and the XML mapping comparisons count those elements as present, but don't compare their
order, labels, help, requiredness, or rules: the plan states those once, for `xml_path`.

Occurrences are how many times a field can appear in one form: `max_items` on a plan
node (a field's own, else its nearest repeating section's; 1 by default), the DAT's Maximum
Occurrences, the product of `maxOccurs` above an XSD element, and the product of `maxItems`
above a schema field. Only the maximum is compared: the DAT's minimum occurrences restates
requiredness, like its minimum characters.

Everything else is compared for equality, except JSON schema vs XSD: there the compiled
schema must accept nothing the XSD rejects, but may be stricter.

The form matches the plan, so a difference between the form and the XSD is the plan's
difference from the XSD. The JSON schema vs XSD and XML mapping vs XSD comparisons accept a
difference that plan vs XSD records for the same field and rule (a code list's values against
its type's name), so it's recorded once, in the form's `xsd` register.

The form states a code list's values, not its XSD type's name, so a plan field that names a
code list (`StateCodeDataType enumeration`) is compared with the form by that list's values,
read from the XSD element the plan links. The form stores Yes/No answers as booleans, which
the harness reads as `YesNoDataType`'s codes (`Y: Yes`, `N: No`), so the plan names
`YesNoDataType` for them. A checkbox that must be checked reads as `Y: Yes` alone.

For enumerations whose values contain commas, use a JSON string array in the plan
constraint, for example `enum ["Application", "Other, specify"]`. Values remain whole;
malformed, empty or non-string arrays are not accepted as readable constraints.

## Adding a form

Write `diffs/<form>.ts` exporting a `FormDiff` whose `slug` is the plan's, and add it to
`DIFFS` in `diffs/index.ts`. The plan needs `dat_url`, `xsd_url`, and fields with
`dat_field`, `json_path` and `xml_path`. A plan without a `spec_id` gets the requirements
checks only; the rest are skipped until the form is compiled. A test fails if a plan with a
`spec_id` is not registered.

## When a check fails

Each failure lists every difference of one kind. For each, either fix the artifact that is
wrong, or record the difference in the form's `diffs/` file. Every entry has a `category`
and a `reason`:

| `category`    | Shown as               | Meaning                                               |
| ------------- | ---------------------- | ----------------------------------------------------- |
| `upstream`    | Upstream discrepancy   | The Grants.gov DAT and XSD disagree.                  |
| `intentional` | Intentional difference | Simpler Grants intentionally differs from Grants.gov. |
| `gap`         | Known gap              | A known gap awaiting a fix.                           |

`renamed` maps a plan path to the artifact's path (`to`) where the two name one field
differently.

A difference in a value (a rule, a label or help text) is recorded with the values it was
accepted at, so it cannot drift unnoticed. Use `null` for a side that states nothing:

```ts
dat: {
  differingRules: {
    "7-01/maxLength": {
      plan: 6,
      source: 4,
      category: "upstream",
      reason: "The DAT says 4; the XSD's type allows 6.",
    },
  },
},
```

If either value later changes, the difference is reported again under its own check, with
what was recorded (`plan 5, source 6; recorded as plan 4, source 6`). A field that is absent
or out of order is recorded by path alone.

A recorded difference that stops being real fails _recorded differences still exist_, so
the record cannot rot.

Every recorded difference is shown on the form's page in the form library, in the field
tree's comparison sheet (see `comparison.ts`). Context that cannot be checked goes in the
plan's `notes` instead, which the page shows separately.

## Layout

Read top-down; each layer only imports the ones below it. Unit tests sit beside the module
they cover.

```
forms.test.ts       every check, per registered form -- start here
harness.test.ts     each check, on hand-built fields: does it report what its name says?
diffs/              one record of known differences per form
comparison.ts       each plan field against every source, as the form library's field tree shows it
sources/
  fetch.ts            the parity:fetch CLI
  sources.lock.json   SHA-256 of every cached Grants.gov file
harness/
  index.ts            checkForm() and SPECS: what each comparison checks
  load.ts             every disk read: plans, compiled artifacts, cached sources
  flatten/            one pure flattener per artifact, each with its own *.test.ts
  compare.ts          comparePair(): the six checks, with recorded differences applied
  model.ts            paths, fields, discrepancies, recorded differences (+ model.test.ts)
  validate.ts         loadFormValidator(): an ajv validator for a compiled form schema
```
