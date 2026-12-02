# React USWDS

The frontend builds its UI with [`@trussworks/react-uswds`](https://github.com/trussworks/react-uswds) (React components for USWDS) and [`@uswds/uswds`](https://github.com/uswds/uswds) (the USWDS styles, compiled from Sass).

| Package                   | Version | Notes                                                       |
| ------------------------- | ------- | ----------------------------------------------------------- |
| `@trussworks/react-uswds` | 13.0.1  | Requires `@uswds/uswds ^3.14.0`                             |
| `@uswds/uswds`            | 3.14.0  | We compile its Sass ourselves; we don't load its JavaScript |

## Keep `frontend` and `forms/site` on the same version

`forms/site` renders components straight from `frontend/src`, but resolves `@trussworks/react-uswds` from its own `node_modules`. See `forms/site/src/vendor/sgg/vitePlugin.mjs`. Those components include the apply form widgets, `SimplerModal`, `DeleteFileModal`, `SimplerFileInput` and the SF-424A budget tables.

**Always upgrade `@trussworks/react-uswds` in both packages together.** If the versions differ:

- shared components behave differently in the two apps;
- a component that uses an export only one version has fails at runtime in `forms/site`. Vite doesn't type-check, so nothing warns you beforehand.

## Alerts

`Alert` is composable: there are no `heading` or `headingLevel` props. Compose it from `AlertHeading` and `AlertText`:

```tsx
<Alert type="error">
  <AlertHeading level="h2">{t("errorHeading")}</AlertHeading>
  <AlertText>{t("errorMessage")}</AlertText>
</Alert>
```

- **`AlertText` renders a `<p>`.** Use it for prose. Put lists or other block content directly in `Alert`; never nest a list or paragraph inside `AlertText`.
- **Validation alerts** (`validation`) keep their children unwrapped.
- **Choose the heading level** to fit the page's heading structure.
- **Render a heading only when it has text.** For example, `{message && <AlertHeading …>}`.
- **Live regions:** `Alert` adds no live region. Add `role="alert"` yourself when the alert appears in response to a user action and must be announced.

## Modals

Use `SimplerModal` rather than the react-uswds `Modal` directly.

### Initial focus

By default, react-uswds focuses the first enabled button in the modal footer, or else the first enabled button anywhere in the modal. In a confirmation dialog that is often the destructive action. Choose the initial focus deliberately by putting `data-focus` on **one** element per modal state:

| Dialog                                                        | Initial focus                                       |
| ------------------------------------------------------------- | --------------------------------------------------- |
| Destructive confirmation (remove, delete, change role)        | The least destructive action, usually Cancel        |
| Simple form                                                   | The first field                                     |
| Complex form, or a dialog with important introductory content | The heading, with `tabIndex={-1}`                   |
| Sign in                                                       | The sign in link (`LoginLink` accepts `data-focus`) |
| Typed confirmation (for example, API key delete)              | The confirmation field                              |
| Search filter drawer                                          | Its heading                                         |

These are provisional decisions pending design and accessibility review (issue #13632).

If the `data-focus` element is disabled or not focusable, focus falls back to the first tabbable element. Initial focus is applied just after the modal opens.

### Actions that take a moment (pending state)

When a modal's action sends a request that can't be cancelled:

- **Use `PendingActionButton` for the action.** It stays mounted, so keyboard focus isn't lost. While pending it is `aria-disabled`, ignores further presses, and announces the pending text through a status message.
- **Pass `dismissible={false}` to `SimplerModal` while the request is pending.** This removes the close button and ignores Escape and overlay clicks, and should be paired with disabling Cancel. Closing the modal wouldn't stop the request, so no close option is offered. Use `dismissible` rather than react-uswds `forceAction`: `forceAction` doesn't stop Escape if it changes after the modal first renders.

Don't swap the action button for a different element while it's pending. Removing the focused element moves focus to the close button, or drops it entirely.

### Submitting on Enter

A modal form that submits when Enter is pressed in a field should use `shouldSubmitOnEnter` (`src/utils/keyboardUtils.ts`). Enter on a button or link already activates that element, so it must not also submit the form. Ignore the shortcut while a request is already in flight. Destructive confirmation dialogs shouldn't have an Enter-to-confirm shortcut.

## Testing

- **Closed modals are hidden from assistive technology** (`aria-hidden="true"`), so role queries don't find them. In unit tests:
  - open a modal (through its opener, or `modalRef.current.toggleModal(undefined, true)` in `act`) before asserting its name, description or controls;
  - use `expectDialogClosed()` (`src/utils/testing/modalTestUtils.ts`) to check that a modal is closed but still rendered;
  - avoid `{ hidden: true }` unless the test is specifically about a closed dialog.
- **Focus behavior needs Playwright, not Jest.** Focus trapping depends on real layout that jsdom doesn't compute. `tests/e2e/modal-focus` covers initial focus, Tab and Shift+Tab staying inside, Escape, focus returning to the opener, and the pending state for representative dialogs.

## Visual compatibility with USWDS 3.14

USWDS 3.14 changed some component defaults. Until design decides otherwise, we keep our previous presentation. These are provisional deviations from USWDS defaults (see [CSS and design system](./css-and-design-system.md#defer-to-uswds-defaults)):

| Component                    | USWDS 3.14 default     | What we do                                       | Where                                                          |
| ---------------------------- | ---------------------- | ------------------------------------------------ | -------------------------------------------------------------- |
| Accordion                    | Icon at the start      | Icon at the end                                  | `$theme-accordion-icon-position: "end"` in `_uswds-theme.scss` |
| Breadcrumb                   | Wraps long breadcrumbs | Truncates to one line                            | `variant="truncate"` in `Breadcrumbs.tsx`                      |
| Borderless table row headers | 1px top border         | No border on the SF-424A budget tables           | `.sf424__table` rule in `_uswds-theme-custom-styles.scss`      |
| File input error border      | Red                    | Red (USWDS default; pending design confirmation) | none                                                           |

`forms/site` has its own stylesheet and already uses the USWDS 3.14 defaults for the accordion and tables.
