# Accessibility

This component is designed to be navigable from the keyboard alone and to work with assistive technologies via standard HTML semantics. This document covers what's currently shipped — keyboard model, ARIA labels, focus behavior — and any known gaps.

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| **Enter / ↓** (while closed) | Open the dropdown (every `open-trigger`, `manual` included) |
| **↑ / ↓** | Navigate up/down through options. When the "add new" prompt is shown (no matches, `allow-add-new`), highlights it |
| **Ctrl / ⌘ + ↑ / ↓** (⌘ on Apple, Ctrl elsewhere) | Jump between matched items (navigate mode only) |
| **Page Up / Page Down** | Move focus by 10 options at a time |
| **Home / End** | Jump to the first / last enabled option. Caret-aware: while the search box has text, Home/End first move the text caret and only jump in the list once the caret is already at that end |
| **Enter** | Toggle the focused option (selects it, or deselects it if already selected). With no focused option, `allow-add-new="true"`, no matches and search text: add the typed entry |
| **Escape** | Close popover → clear search → close dropdown (priority order) |
| **Tab** | Close dropdown and move to next field; first commits the focused option per `tab-behavior` (unset: `select-focused` in single-select, `close` in multi-select) |
| **Type** | `search-mode="filter"` (default): filter options by the search term. `search-mode="navigate"`: keep all options and jump to matches. With `enable-search="false"` printable keys are ignored |

What opens the dropdown is `open-trigger`: `focus` (default) — Tab in / a `<label>` click / a click, plus the keys above and typing; `typing` — focus and a click don't, a typed term and Enter / ↓ do; `manual` — only `open()` and Enter / ↓ (a keyboard user is never locked out; the chevron is hidden). See [usage.md](./usage.md).

Any key can be intercepted or overridden with `beforeKeydownCallback`, which runs before the built-in handling (return `false` to suppress the built-in handling of that key) — see [usage.md → Properties](./usage.md#properties).

> 💡 To surface these shortcuts to your users, set `labels['labels.searchHint']` — the hint floats above the input when focused. Example:
>
> ```html
> <web-multiselect
>   search-mode="navigate"
>   labels='{"labels.searchHint":"Ctrl / ⌘ + ↓ / ↑ to jump between matches"}'>
> </web-multiselect>
> ```

## ARIA labels

The component ships an `aria-label` on every icon-only control. All of them are translatable through the `labels` property (see [Translating labels](#translating-labels)); templates read the text spot's context (`{ctx.displayValue}`, `{ctx.count}` — the number the noun agrees with).

| Control | Default label | `labels` key |
|---------|---------------|--------------|
| Per-badge remove button | `Remove {ctx.displayValue}` | `ariaLabels.removeItem` (tooltip: `tooltips.removeItem`) |
| Hidden-items remove badge (partial mode "+N more") | `Remove hidden items: {ctx.count}` | `ariaLabels.removeHiddenItems` (tooltip: `tooltips.removeHiddenItems`) |
| Clear-all button on the count / compact badge | `Clear all selections` | `ariaLabels.clearAllSelections` |
| Inline ✕ clear button (`show-clear`) | `Clear all selections` | `ariaLabels.clearAllSelections` |
| Selected-items popover close / fullscreen close | `Close` | `ariaLabels.close` |
| Fullscreen search clear (✕) | `Clear search` | `ariaLabels.clearSearch` |
| Fullscreen navigate-mode previous / next match buttons | `Previous match` / `Next match` | `ariaLabels.prevMatch` / `ariaLabels.nextMatch` |
| Option info button revealing a clipped label (fullscreen) | `Show full label` | `ariaLabels.showFullLabel` |
| Group-header selected-count chip (visually hidden text; the visible `[N]` is `aria-hidden`) | `{ctx.count} selected` | `ariaLabels.groupSelected` |
| Counter tooltip overflow tail (beyond 12 items) | `…and {ctx.count} more` | `tooltips.andMore` |
| Fullscreen search-mode toggle (`show-search-mode-toggle`) | `Switch to filter mode` / `Switch to navigate mode` | `ariaLabels.switchToFilterMode` / `ariaLabels.switchToNavigateMode` (`title`: `tooltips.*`) |

> **Tooltip vs. accessible name.** Each surface has its own key: `labels['ariaLabels.removeItem']` is the badge remove button's `aria-label`, `labels['tooltips.removeItem']` its hover tooltip (shown with `enable-badge-tooltips`; same English default); `getRemoveButtonTooltipCallback` overrides only the tooltip. The pair shares `<name>`, so translating only one of them is enough: an unset `tooltips.x` follows a customized `ariaLabels.x` (and vice versa) — set both only when they should differ.

> **Text buttons have no `aria-label`.** The `select-all` / `clear-selection` action buttons are named by their visible text (`buttons.selectAll` / `buttons.clearSelection`) — there is no `ariaLabels.*` twin to translate.

### Translating labels

Pass a partial map to the `labels` property; unset keys keep their English defaults:

```javascript
multiselect.labels = {
  'ariaLabels.removeItem': 'Odebrat {ctx.displayValue}',
  'tooltips.removeItem': 'Odebrat {ctx.displayValue}',
  'ariaLabels.removeHiddenItems': 'Odebrat skryté položky: {ctx.count}',
  'ariaLabels.clearAllSelections': 'Zrušit výběr',
  'ariaLabels.close': 'Zavřít',
};
```

These are the ARIA keys; `labels` also holds every visible string — all keys and defaults are in [usage.md → Labels (i18n)](./usage.md#labels-i18n).

## Other ARIA semantics

- **Messages** (`el.controller.showMessage()` — e.g. called from a `beforeSelectCallback` / `beforeDeselectCallback` to explain a veto) are announced through core `announce()` (a page-level live region): politely for `info` / `success`, assertively for `warning` / `danger`. The visible toast itself carries no live region, so nothing is read twice.
- **Tristate checkboxes** (tree `checkbox-mode="cascade"` branches, `group-select-mode="cascade"` headers) expose the partial state as `aria-checked="mixed"`.
- **"Add new" prompt** is `role="button"`; while an async `beforeAddCallback` runs, the pending prompt carries `aria-busy="true"`.
- **Fullscreen search-mode toggle** exposes the current mode with `aria-pressed` (`true` = navigate). Its `aria-label` / `title` are the translatable `ariaLabels.switchToFilterMode` / `ariaLabels.switchToNavigateMode` (`tooltips.*`) labels.
- Decorative icons (empty icon gutters, spinners, add-new icon) are `aria-hidden="true"`.

## Focus & input behavior

- The dropdown opens when the input gains focus (or on click / Enter / ↓); DOM focus stays in the input. In the phone fullscreen overlay the search field is focused on open only with `fullscreen-autofocus`.
- Arrow-key navigation moves a *visual* focus indicator through options without moving DOM focus — the search input stays focused so typing continues to filter.
- **Escape** behaves in priority order: close the selected-items popover (if open) → clear the search text (if any) → close the dropdown.
- **Tab** / Shift+Tab closes the dropdown and moves DOM focus to the next / previous focusable element in the page, matching native `<select>` semantics. Before it closes, `tab-behavior` decides whether the focused option is selected: `select-focused` selects the focused option (including the first match focused while typing), `select-navigated` only one the user arrowed to, `close` selects nothing. Unset: `select-focused` in single-select, `close` in multi-select. Tab only ever adds — it never deselects an option.
- **The phone sheets are modal** (the fullscreen dropdown and the fullscreen selected-items popover, core `startModalSession`): `role="dialog"` + `aria-modal="true"`, the page behind is `inert`, Tab cycles inside the sheet (it never closes it), Escape (after clearing a typed search) and the phone Back gesture close it. A keyboard close returns focus to the control's input; a touch close leaves focus alone so the soft keyboard doesn't pop up.
- Disabled options and, in tree mode, non-selectable nodes (`is-selectable-member` / `getIsSelectableCallback`) are skipped by every navigation key (↑ / ↓, Home / End, Page Up / Page Down, Ctrl / ⌘ + ↑ / ↓) and by the auto-focus of the first search result or the selected option on open — the same rule as core's menus. Arrowing past the last enabled option stays on it; when every option is disabled nothing is highlighted. Hovering a disabled option doesn't highlight it either, and Enter / click are ignored on it.

## Form integration & screen readers

When the `name` attribute is set, the component creates `type="hidden"` inputs in the **light DOM** (outside the shadow root) for form submission, and the element is form-associated (`form.reset()` clears the selection). Hidden inputs are not exposed to assistive technology, so give the control an accessible name yourself.

For best results, wrap the component with a `<label>` so the label's text becomes the accessible name:

```html
<label>
  Pick your skills
  <web-multiselect name="skills"></web-multiselect>
</label>
```

## Combobox pattern

The search field (and the phone sheet's own search field) is a `role="combobox"` with `aria-autocomplete="list"`,
`aria-expanded` and `aria-controls` pointing at the options `role="listbox"` (`aria-multiselectable` in multi-select).
Each option row is a `role="option"` with `aria-selected` (and `aria-disabled` — a disabled option, or an unselected
one while `max-selected-count` is reached, which stays reachable with the arrow keys and is announced via core
`announce()` when the limit is hit; tree rows add `aria-level`,
non-selectable tree nodes are `role="presentation"`). Focus never leaves the field: `aria-activedescendant` follows
the keyboard highlight (core `/a11y` `createActiveDescendant`), also across virtual-list recycling. The row
checkboxes are decorative (`aria-hidden`, not focusable) — `aria-selected` carries the state.

## Required and validation

`required` sets `aria-required="true"` on the element (core, through `ElementInternals.ariaRequired` — no attribute
is written) and `:state(required)`. An invalid control (`required` + empty → `valueMissing`, `min-selected-count` →
`rangeUnderflow`, above `max-selected-count` → `rangeOverflow`) reports through the platform: a submit attempt or
`reportValidity()` shows the browser's validation bubble at the control's input and focuses it, and assistive tech
reads the element as invalid with the `errors.*` label as its message. Readonly / disabled controls are never invalid.
See [usage.md → Required and validation](./usage.md#required-and-validation).

## Known gaps

Group headers (and their group-select checkbox) are not exposed as ARIA groups yet.

## See also

- [Keyboard shortcuts as a search hint](./usage.md#attributes) — `labels['labels.searchHint']` reference.
- [`examples-basic.html`](../examples-basic.html) — interactive demos including keyboard navigation and focus behavior.
