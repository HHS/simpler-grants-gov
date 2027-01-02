# JSON Forms renderer

Instead of the [SGG UI schema](../README.md#ui-schema), a form can use a [JSON Forms](https://jsonforms.io/docs/) UI schema. To opt in, the form's API response sets `form_renderer` to `"jsonforms"`. When `form_renderer` is `"sgg"` or missing, the form uses the SGG UI schema.

JSON Forms holds the answers, evaluates rules and picks a renderer for each element. The page around the form (navigation, saving, the warnings summary) is still the SGG app's. This folder is the boundary between the two.

## How a form crosses the boundary

The folders follow a form's lifecycle. Each stage's `index.ts` is its seam: stable exports first, then a deprecated group of SGG adapters with the condition that ends it. Adapter code lives in an `sgg/` folder inside its stage, so each can be deleted on its own.

| Stage            | What happens                                                                                                                  | What still crosses into SGG (`sgg/`)                                                                                         | Delete the `sgg/` folder when                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `load/` (server) | `getFormData` prepares the form. `formOutline` lists its sections; `findUnsupportedControls` finds controls that can't render | The SGG section/field tree (`convertJsonFormsUiSchema`), read by navigation, `buildWarningTree` and the UI schema validator  | Navigation reads `formOutline` and the warnings summary reads the API's warnings |
| `renderers/`     | `JsonFormsFields` renders the form with our USWDS renderer set                                                                | `SggWidgetControl` draws a control with an SGG widget, for controls without a native renderer                                | `renderers/index.test.ts` shows no control resolving to an SGG widget            |
| `warnings/`      | `expandMissingSections` finds the questions in a missing section, and `additionalErrors` passes each control its warnings     | Nothing                                                                                                                      | —                                                                                |
| `answers/`       | The page saves the answers                                                                                                    | The save action reads the HTML `<form>`'s FormData, so inputs need SGG field names (`dataPathToHtmlName`: `people[0]--name`) | The page saves the JSON Forms data from `onChange`                               |

## Public API

Import from `index.ts`, or `server.ts` on the server. Lint rules (below) block imports of anything else.

- **The page and print view:** `JsonFormsFields` and its props, `JsonFormsUiSchema`, `ApiWarning`.
- **The server:** `prepareJsonFormsUiSchema` and `expandMissingSections` in `server.ts`, kept apart so the server logger stays out of client bundles.
- **Renderer authors and the form library:** `defaultRenderers`, `uswdsRenderers`, `RANK`, `FormPage`, `isFieldRequired`, `HeadingLevel`, `Heading`, `useHeadingLevel`, `FORM_HEADING_LEVEL`, `MarkdownDescription`, `formOutline`, `sectionId`, `findUnsupportedControls`, `expandMissingSections`.
- **Deprecated:** `sggRenderers`, `SggWidgetContext`, `convertJsonFormsUiSchema`, `controlToNodes`.

`JsonFormsFields` takes the standard `<JsonForms>` props (`schema`, `uischema`, `data`, `readonly`, `config`, `onChange`, `renderers`) and three from the page:

- `warnings`: the API's validation warnings, shown on the control at each warning's path.
- `onListEntryRemove(path, index)`: called when a list entry is deleted, with the list's path in the warnings' format (`$.people`), so the page can move later entries' warnings up.
- `sggFormContext` (deprecated): the `formContext` SGG widgets read.

Renderers read everything else from JSON Forms: `enabled` (from `readonly` and rules), `errors` (from `warnings`), `config.print`, the data, and enum option labels (`options`, translated with the app's `Form` messages, so `AL: Alabama` reads `Alabama`). Required fields use `isFieldRequired`, the SGG renderer's rule: a field is required when it and every object above it, up to its list entry or the form's root, is required. JSON Forms' own `required` prop checks only the parent, which would mark fields in optional objects required.

## Renderers

`renderers/` is organized like [`@jsonforms/material-renderers`](https://github.com/eclipsesource/jsonforms/tree/master/packages/material-renderers/src), so its conventions are easy to trace:

- Kind folders: `layouts/`, `complex/`, `controls/` and `additional/`.
- `Uswds<Thing><Kind>` names, like `UswdsObjectRenderer`.
- One file per renderer, exporting the component, its camelCase tester and the wrapped default.

### Ranks

Testers rank with the bands in `RANK`; the highest rank wins.

| Band         | Rank | Used for                                                                      |
| ------------ | ---- | ----------------------------------------------------------------------------- |
| `UNKNOWN`    | 1    | `UswdsUnknownRenderer`, which hides a control no other renderer matches       |
| `SGG_WIDGET` | 10   | `renderers/sgg/`: an SGG widget, for controls without a native renderer       |
| `DEFAULT`    | 20   | The native renderer for a kind of element                                     |
| `OPT_IN`     | 30   | A renderer a control asks for by name in `options.widget`, and `Legacy*` pins |

`options.widget` names describe the field, not its implementation (the `Widget` enum in `forms/specs/ui/widgets.tsp`). A native control that becomes the default claims the SGG widget's name, so switching needs no layout edits and reaches every form at once.

### Sections

`UswdsGroupLayout` renders a labeled group as a form section: a fieldset with the id navigation links to (`sectionId`), named by its heading (`aria-labelledby`), with the same classes as the SGG renderer's sections. The root layout and unlabeled groups render their elements alone.

- **Heading levels:** A section's heading is one level below the nearest heading (`useHeadingLevel`), so a section inside a section is one level deeper. The form's sections are h4, one below `FORM_HEADING_LEVEL`. `Heading` renders an ARIA heading below h6.
- **Descriptions:** A group's `options.description` is markdown, rendered with `MarkdownDescription` ([`markdown-to-jsx`](https://github.com/quantizor/markdown-to-jsx)). Raw HTML shows as text, headings become bold paragraphs so the description stays out of the page outline, and links open in a new tab.

### Lists

`UswdsArrayLayout` renders a list of objects or plain values anywhere in the form: at the root, inside an object, or inside another list's entry. It uses the same markup, classes and strings as the SGG field-list widget, and respects the schema's `minItems` and `maxItems`. A list of enum values or attachments still uses its SGG multi-select or attachment widget.

- **Entries:** JSON Forms holds the entries. Each entry is dispatched at its data path (`people.0`) with the control's `options.detail`, or a control per item property, so rules, sections and lists inside an entry work as they do at the root. A section inside an entry is a smaller sub-section without an id. A plain value's entry is a control on the entry itself (`#`), labeled with the item's title or the list's.
- **Headings:** The list's title is one level below the nearest heading, and each entry's heading one level below that. Each entry's heading also describes the fields in that entry (`useFieldHeadingId`, `aria-describedby`).
- **Warnings:** A field shows the warnings at its path (`$.people[0].phones[1].number`); the list shows the warnings on the list itself (`$.people`). Deleting an entry calls `FormPage.removeListEntry`, which the page receives as `onListEntryRemove("$.people", index)` and uses to move later entries' warnings up.

### Adding a native control

One PR per stage, so each stage can be reverted on its own.

| Stage                 | What changes                                                                                                                      | Who sees it                           |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 0. Name               | A new `Widget` enum entry (`Money`, or `CheckboxPreview` when replacing one); a test form's layout names it                       | Nobody: the app ignores unknown names |
| 1. Preview (optional) | A renderer in the form library's `previewRenderers` at `OPT_IN`                                                                   | The form library's preview            |
| 2. Port               | `controls/Uswds<Name>Control.tsx` at `OPT_IN`, with tests; delete the form library's copy                                         | Apply forms that name it              |
| 3. Default            | The tester matches the schema type and claims the SGG name at `DEFAULT`; remove any `*Preview` name. The tracker snapshot changes | Every JSON Forms form of that type    |
| 4. Retire             | `chooseSggWidgetType` drops the name. Delete `renderers/sgg/` once the tracker has no SGG rows                                    | —                                     |

Escape hatches: revert the stage's PR, or pin one unlocked form to the SGG widget with a `Legacy<Name>` widget name (`LegacyCheckbox`). Every pin has to go before `renderers/sgg/` is deleted.

A native control renders its inputs with `dataPathToHtmlName(path)` as their `name`, until the page saves from `onChange` (see `answers/`).

## Boundary rules

`import/no-restricted-paths` in `frontend/eslint.config.mjs` enforces three rules (test files are exempt):

1. Only `sgg/` folders, `JsonFormsFields.tsx` and `server.ts` import from the rest of the SGG app. Any file may import the shared components in `src/components/core/` (labels, errors, icons).
2. Only a stage's `index.ts` imports its `sgg/` folder.
3. The rest of the app imports only `index.ts` and `server.ts`.

Import across folders with absolute `src/components/apply-form/jsonforms/...` paths, and within a folder with `./`.

`load/`, `answers/` and `warnings/` are plain TypeScript, and React lives only in `renderers/` and `JsonFormsFields.tsx`, so splitting the folder into components and utils later only changes import paths and lint globs.

## How SGG widgets run inside JSON Forms

`SggWidgetControl` builds a widget's props with the SGG renderer's `getFieldConfig`, then replaces what JSON Forms knows better (`buildSggWidgetProps`): the value and its changes, the warnings at the control's path, the HTML name for its data path, and whether it's required or enabled. The widget runs controlled (`updateOnInput`), so each change updates JSON Forms' data and rules re-evaluate as the applicant types. `toSchemaValue` gives each value the type the save action gives it, so a rule and the saved answer agree.

- **Radio buttons** stay uncontrolled. They report each change anyway, and controlled they render without the `value` the save action reads.
- **An unchecked checkbox** holds `false` in JSON Forms' data, where the save action leaves it out.
- **Widgets without a controlled mode** (multi-select, budget, table) show their saved value but don't update JSON Forms' data, so a rule can't depend on them. No JSON Forms form uses them.

## Hidden couplings

- The SGG app reads inputs by HTML name: `actions.ts` shapes FormData named `people[0]--name` into `people[0].name`.
- Section ids (`form-section-<name>`) must match the navigation links that `getFieldsForNav` builds from the SGG tree; both come from `sectionName`.
- Warnings reach a control only when the warning's `field` is the control's path (`$.people[0].name` on `people.0.name`). The page's `buildWarningTree` still formats them and drops warnings that match no field in the SGG tree.
- `UswdsArrayLayout` shares the SGG field list's CSS classes (`.field-list-widget` in `src/styles/_uswds-theme-custom-styles.scss`, which hides the add and delete buttons in print) and its strings (`Application.applyForm.fieldListWidget`).

## Known limitations

- **The SGG section/field tree** (`load/sgg/`) still has a field list only for a list at the top of the form, so navigation and the warnings summary don't know about a list inside an object or an entry. No installed form has one.
- **The SGG list options** (`minItemsHeading`, `maxItemsHelperText`, and so on) have no JSON Forms equivalent yet.
