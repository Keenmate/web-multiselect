# Usage & API reference

This document covers the public surface of `<web-multiselect>` — declarative HTML usage, the full attribute / property / method / event tables, and the data shape.

## Declarative (no JavaScript)

Perfect for simple forms — just use standard HTML `<option>` and `<optgroup>` elements:

```html
<!-- Simple choice -->
<web-multiselect multiple="false">
  <option value="yes">Yes</option>
  <option value="no">No</option>
  <option value="maybe" selected>Maybe</option>
</web-multiselect>

<!-- With icons -->
<web-multiselect>
  <option value="apple" data-icon="🍎">Apple</option>
  <option value="banana" data-icon="🍌" selected>Banana</option>
  <option value="orange" data-icon="🍊">Orange</option>
</web-multiselect>

<!-- With groups -->
<web-multiselect>
  <optgroup label="Frontend">
    <option value="js" data-icon="🟨">JavaScript</option>
    <option value="ts" data-icon="🔷">TypeScript</option>
  </optgroup>
  <optgroup label="Backend">
    <option value="python" data-icon="🐍" selected>Python</option>
    <option value="java" data-icon="☕">Java</option>
  </optgroup>
</web-multiselect>
```

### Option data in HTML (`data-options`)

For simple static lists without `<option>` children or JavaScript, put the data
in the `data-options` attribute and pick a format with `data-options-format`:

```html
<!-- json (default): array of objects or [value, label] tuples -->
<web-multiselect
  data-options='[{"value":"js","label":"JavaScript"},{"value":"ts","label":"TypeScript"}]'>
</web-multiselect>

<!-- csv: first row is a header; map the columns via *-member -->
<web-multiselect
  data-options-format="csv"
  value-member="value" display-value-member="label"
  data-options="value,label&#10;js,JavaScript&#10;ts,TypeScript">
</web-multiselect>

<!-- plain: comma/newline-separated bare values (value === label), no member config -->
<web-multiselect data-options-format="plain" data-options="Apple,Banana,Cherry"></web-multiselect>

<!-- custom delimiters: semicolon cells, pipe rows (single-line csv) -->
<web-multiselect
  data-options-format="csv"
  data-options-splitter=";" data-options-row-splitter="|"
  value-member="value" display-value-member="label"
  data-options="value;label|js;JavaScript|ts;TypeScript">
</web-multiselect>
```

`data-options-splitter` / `data-options-row-splitter` customize the `csv` and
`plain` delimiters (default `,` and newline); use `\t` for a tab (TSV). They're
ignored for `json`.

Both attributes are reactive — changing either re-renders. Declarative `<option>`
children and a `.options` property set in JS both take precedence over `data-options`.

## Reserving space before the element loads

The component's own styles live inside its shadow root, so they can't apply until
the JS defines `<web-multiselect>`. Until then an undefined element is inline and
collapses, and the page jumps once it upgrades. `dist/style.css` holds the light-DOM
rule (`web-multiselect:not(:defined)`) that reserves the input height in the
meantime. **Link it in `<head>`** so it applies before the module runs:

```html
<link rel="stylesheet" href="node_modules/@keenmate/web-multiselect/dist/style.css">
```

Importing it from JS (`import '@keenmate/web-multiselect/style.css'`) only helps if your
bundler extracts it into a `<link>` (e.g. a Vite production build). In dev mode, CSS
imported from JS is injected by that same JS, so it arrives too late to reserve anything.

The reservation covers the gap; to also shorten it, preload the module so it downloads
in parallel with the HTML instead of after it:

```html
<link rel="modulepreload" href="node_modules/@keenmate/web-multiselect/dist/multiselect.js">
```

## Programmatic (with JavaScript)

For dynamic data and advanced features:

```html
<!-- Multi-select -->
<web-multiselect
  id="my-select"
  value='["js","ts"]' labels='{"placeholders.search": "Search options..."}'>
</web-multiselect>
```

```typescript
// Import the component (its shadow-DOM styles are bundled in the JS)
import '@keenmate/web-multiselect';

const multiselect = document.querySelector('web-multiselect');

// Set options programmatically
multiselect.options = [
  { value: 'js', label: 'JavaScript', icon: '🟨' },
  { value: 'ts', label: 'TypeScript', icon: '🔷' },
  { value: 'py', label: 'Python', icon: '🐍' }
];

// Listen for events
multiselect.addEventListener('change', (e) => {
  console.log('Selected:', e.detail.selectedOptions);
  console.log('Values:', e.detail.selectedValues);
});

// Public API
const selected = multiselect.selectedOptions;
multiselect.setSelected(['js', 'ts']);
```

## Attributes

| Attribute | Type | Default | Description |
|-----------|------|---------|-------------|
| `multiple` | `boolean` | `true` | Allow multiple selections |
| `labels` | `JSON object` | - | Every UI string (placeholders, empty / loading text, hint, counters, "add new" prompt, popover title, ARIA labels) — partial map, unset keys stay English. See [Labels (i18n)](#labels-i18n) |
| `locale` | `string` | - | BCP-47 locale for the numbers in labels (`{ctx.count}`) and the group count chip, or unset (the page-wide `window.components.locale`, else the browser language). UI strings are `labels`. |
| `disabled` | `boolean` | `false` | Disabled control (`isDisabled`): no interaction, not focusable, value not submitted; calls from code (`setSelected()`, `el.controller.selectValue()`, …) still work. An ancestor `<fieldset disabled>` disables it too. Reflects |
| `required` | `boolean` | `false` | A selection is required (`isRequired`): nothing selected → `validity.valueMissing`, the form won't submit. Never missing while readonly / disabled. See [Required and validation](#required-and-validation). Reflects |
| `readonly` | `boolean` | `false` | Read-only control (`isReadonly`): the user can't change the selection and the dropdown doesn't open; still focusable, copyable and submitted. Calls from code (`setSelected()`, `el.controller.selectValue()`, …) still work. Reflects |
| `defer` | `boolean` | `false` | Hold the first render. When present, the component builds nothing on upgrade (reserves space only) — wire `options`, callbacks (e.g. `getCustomStylesCallback`) and listeners first, then release with `release()` (or by removing the attribute) so the picker builds once, flash-free. See [examples.md → Deferred initialization](./examples.md#deferred-initialization-defer--ready). Latched — once released it never re-closes; the element reflects an `ready` attribute after building |
| `allow-groups` | `boolean` | `true` | Enable option grouping |
| `group-select-mode` | `'none' \| 'cascade'` | `'none'` | Group-header selection in a flat (non-tree) grouped multi-select list. `none`: headers are inert labels. `cascade`: each header shows a tristate checkbox that checks/unchecks all of the group's currently-visible members (the group itself is never a selected value). No effect in tree mode (use `checkbox-mode`) or single-select |
| `show-checkboxes` | `boolean` | `true` | Show checkboxes next to options |
| `checkbox-align` | `'top' \| 'center' \| 'bottom'` | `'center'` | Vertical alignment of an option's checkbox |
| `reserve-icon-slot` | `boolean` | `false` | Reserve a fixed-width icon gutter on every option row, including icon-less rows, so all labels share one start column (useful when a list mixes icon and icon-less rows) |
| `close-on-select` | `boolean` | `false` | Close dropdown after selecting |
| `close-on-scroll` | `boolean` | `true` | Close the floating dropdown when the page (or a scroll container around the control) scrolls, like a native select; a scroll inside the dropdown never closes it |
| `dropdown-min-width` | `string \| number` | - | Min width for dropdown, a CSS length (`'20rem'`); a bare number means px (`300` → `'300px'`) |
| `dropdown-max-width` | `string \| number` | - | Max width for dropdown, a CSS length; a bare number means px |
| `dropdown-width` | `string \| number` | - | Fixed dropdown width, a CSS length (a bare number means px); mirrored to the `--ms-dropdown-width` CSS variable |
| `badges-display-mode` | `'badges' \| 'count' \| 'compact' \| 'partial' \| 'none'` | `'badges'` | How to display selected items. `badges`: one pill per item. `compact`: first item + count. `none`: no display |
| `badges-threshold` | `number` | - | Auto-switch mode when exceeded (see `badges-threshold-mode`) |
| `badges-threshold-mode` | `'count' \| 'partial'` | `'count'` | Mode after threshold: `count` shows badge, `partial` shows limited badges + more badge |
| `max-visible-badge-count` | `number` | `3` | Max badges shown in partial mode |
| `max-selected-count` | `number` | - (no limit) | Multiple mode: the most options the **user** may pick (a positive integer; single mode ignores it); a programmatic value above it is `rangeOverflow`. See [Selection limit](#selection-limit-max-selected-count) |
| `min-selected-count` | `number` | - (no minimum) | Multiple mode: the fewest options a submitted selection may hold (1 … min−1 selected → `rangeUnderflow`, the form won't submit; empty is not checked). See [Required and validation](#required-and-validation) |
| `badges-position` | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'` | Position of badges container |
| `collapse-badges-below` | `number` | - | Container-responsive opt-in: a px width. While the control's **own** box is narrower than this, `badges-display-mode` collapses to `count`; widening past it restores the configured mode. Watches the element, not the window |
| `badge-height` | `number` | — (`--ms-badge-height`) | Row height in px of the selected-items popover in virtual-scroll mode (100+ selected). Unset, the rows use `--ms-badge-height` like every other badge |
| `show-badge-full-title` | `boolean` | `false` | Show the full title (`full-title-member` / `getFullTitleCallback`) on badges instead of the short label |
| `selected-order` | `'as-selected' \| 'label-asc' \| 'label-desc' \| 'member' \| 'custom'` | `'as-selected'` | Display order of the **selected** items (badges, partial mode, selected-items popover). `as-selected`: pick order. `label-asc`/`label-desc`: by badge label (locale-aware). `member`: by `selected-order-member` (or `getSelectedOrderCallback`). `custom`: `selectedOrderCompareCallback`. Display only — `selectedValue`, `selectedOptions` and form output keep pick order; the dropdown is never reordered |
| `selected-order-member` | `string` | - | Property used as the sort key when `selected-order="member"`. Numeric keys sort numerically. Overridden by `getSelectedOrderCallback` |
| `enable-selected-popover` | `boolean` | `true` | Allow the selected-items popover to open (from the count/compact/"+N more" badge or the in-input counter). Turn off when you render your own selection UI |
| `selected-popover-width` | `string \| number` | - | Selected-items popover width, a CSS length (a bare number means px); mirrored to the `--ms-selected-popover-width` CSS variable |
| `show-counter` | `boolean` | `false` | Show `[3]` badge next to toggle icon |
| `show-clear` | `boolean` | `false` | Show an inline clear (✕) button inside the input that wipes the whole selection. Appears only while something is selected and the control is enabled; clicking it clears the selection and any search text, fires `change`, and refocuses |
| `enable-badge-tooltips` | `boolean` | `false` | Enable tooltips on selected badges |
| `badge-tooltip-placement` | floating-ui placement: `'top' \| 'top-start' \| 'top-end' \| 'bottom' \| 'bottom-start' \| 'bottom-end' \| 'left' \| 'left-start' \| 'left-end' \| 'right' \| 'right-start' \| 'right-end'` | `'top'` | Tooltip placement relative to badge |
| `badge-tooltip-delay` | `number` | `100` | Delay in ms before showing tooltip |
| `badge-tooltip-offset` | `number` | `8` | Distance in pixels between badge and tooltip |
| `enable-option-tooltips` | `boolean` | `false` | Enable hover tooltips on dropdown options |
| `option-tooltip-placement` | floating-ui placement (same 12 values as `badge-tooltip-placement`) | `'top-start'` | Option tooltip placement (anchored to the row's start edge by default; use `left`/`right` for the start/end side on a narrow control) |
| `option-tooltip-delay` | `number` | inherits `badge-tooltip-delay`, then `100` | Delay in ms before showing an option tooltip |
| `option-tooltip-offset` | `number` | inherits `badge-tooltip-offset`, then `8` | Distance in pixels between row and option tooltip |
| `option-tooltip-follow-cursor` | `boolean` | `false` | Anchor the option tooltip to the mouse pointer and follow it across the row (best for full-width rows) |
| `max-height` | `string \| number` | `'20rem'` | Maximum height of dropdown, a CSS length; a bare number means px. An invalid length is refused (`input-rejected`) |
| `min-search-length` | `number` | `0` | Minimum characters before searching starts (local filter/navigate and async `searchCallback`), counted as typed — whitespace included (`" b"` is 2); shorter terms show all options. For a stricter rule, return `''` from `getSearchTermCallback` or `false` from `beforeSearchCallback` |
| `search-debounce` | `number` | `0` | Debounce (ms) before the async `searchCallback` fires; coalesces keystroke bursts into one request. Resets on each keystroke. Async callback only — local filtering stays instant. `0` = no debounce |
| `keep-options-on-search` | `boolean` | `true` | Keep initial options visible when `searchCallback` is active (hybrid search) |
| `keep-search-on-close` | `boolean` | unset | Preserve search text and filtered results when the dropdown closes. Unset: kept in multi-select, cleared in single-select |
| `open-trigger` | `'focus' \| 'typing' \| 'manual'` | `'focus'` | What opens the dropdown from the control (the same values as web-daterangepicker): `focus` — focusing the input (Tab, a `<label>` click), a press on the input, the chevron, ↓ / Enter and typing; `typing` — not focus or a press on the input, but a typed search term, the chevron and ↓ / Enter (the explicit open gestures); `manual` — only deliberate acts: `open()` / `toggle()` / `isOpen = true` and ↓ / Alt+↓ / Enter in the input (never focus, a label click, a click or typing; the chevron is hidden). Closing is unchanged. In the phone fullscreen sheet, `typing` opens on the first character and keeps typing in the sheet's search |
| `tab-behavior` | `'select-focused' \| 'select-navigated' \| 'close'` | unset | What Tab / Shift+Tab selects before focus moves on: the highlighted option (also the first match highlighted while typing), only an option the user arrowed to, or nothing. Unset: `select-focused` in single-select, `close` in multi-select. Tab never deselects |
| `actions-sticky` | `boolean` | `true` | Keep the action-buttons block pinned to its edge while scrolling |
| `actions-layout` | `'nowrap' \| 'wrap'` | `'nowrap'` | Whether buttons in a row wrap: `nowrap` (single line) or `wrap` |
| `actions-position` | `'top' \| 'bottom'` | `'top'` | Place the actions block at the top or bottom (sticky footer) of the dropdown |
| `actions-align` | `'stretch' \| 'left' \| 'right' \| 'center' \| 'space-between'` | `'stretch'` | Horizontal arrangement of buttons within a row (`stretch` = full-width) |
| `lock-placement` | `boolean` | `true` | Lock dropdown placement after first open to prevent flipping |
| `enable-search` | `boolean` | `true` | Enable/disable search functionality |
| `search-mode` | `'filter' \| 'navigate'` | `'filter'` | Search behavior: `filter` hides non-matches, `navigate` jumps to matches |
| `search-behavior` | `'normalized' \| 'case-insensitive' \| 'exact'` | `'normalized'` | How internal search normalizes text. `normalized` ignores case and diacritics (`ces` finds `Český`), `case-insensitive` ignores case only, `exact` matches both. Live: changing it re-runs the current search. Not applied to `searchCallback` or `regex` matching. See [How search works](#how-search-works) |
| `search-match` | `'contains' \| 'equals' \| 'starts-with' \| 'word-starts-with' \| 'ends-with' \| 'word-ends-with' \| 'regex'` | `'contains'` | Where internal search looks for the term: anywhere, the whole value, at the start/end of the whole value, at the start/end of any word, or as a regular expression. Live. See [How search works](#how-search-works) |
| `overlay-group` | `string` | — | Scope the "one overlay open at a time" coordination to a named group. Overlays (multiselects, datepickers, external popovers) sharing a group dismiss each other when one opens; different groups are independent. Unset = the default (ungrouped) group |
| `show-search-mode-toggle` | `boolean` | `false` | In the phone fullscreen overlay, show a leading icon in the search bar that flips `search-mode` between `filter` and `navigate` live (no reopen). Fullscreen-only |
| `presentation` | `'auto' \| 'floating' \| 'fullscreen'` | `'auto'` | How the open dropdown is presented on phones. `auto`: floating panel on desktop/tablet, full-screen overlay on phone-sized touch devices. `floating`: anchored panel everywhere. `fullscreen`: full-screen overlay on any device (handy for previews/testing) |
| `responsive` | JSON | — | Instance responsive rules (core SPEC §6.7): `{ device?, breakpoint?, container? }` → partial config — `device` = device class (touch capability) and `breakpoint` = window width (768 / 1024px), each `mobile`/`tablet`/`desktop`; `container` = the picker's own width, `narrow` (< 480px) / `medium` (< 768px) / `wide` (lines `--base-container-narrow` / `-medium`, read at the element). The breakpoint entry applies first, then container, then device — a later axis wins on the same key. E.g. `responsive='{"device":{"mobile":{"presentation":"floating"}}}'` (keys are **configKeys**). Beats page rules and the element's own attributes; never reflected. Property twin `el.responsive`; computed form `el.responsiveCallback = (ctx) => partial`. See [README → Responsive rules](../README.md#responsive-rules) |
| `fullscreen-autofocus` | `boolean` | `false` | In the phone fullscreen overlay, focus the search field on open (pops the soft keyboard immediately). Default: the sheet opens with the list visible and the keyboard closed. No effect in the floating presentation |
| `allow-add-new` | `boolean` | `false` | Allow adding new options not in the list (fires the `add` event) |
| `value-member` | `string` | `'value'` | Property name for value/ID extraction. `getValueCallback` overrides it. Primitive options (strings/numbers) are their own value |
| `display-value-member` | `string` | `'label'` | Property name for display text extraction. `getDisplayValueCallback` overrides it. Primitive options display themselves |
| `search-value-member` | `string` | - | Property name for search text extraction from custom objects |
| `icon-member` | `string` | `'icon'` | Property name for icon extraction. `getIconCallback` overrides it |
| `subtitle-member` | `string` | `'subtitle'` | Property name for subtitle extraction. `getSubtitleCallback` overrides it |
| `group-member` | `string` | `'group'` | Property name for group extraction. `getGroupCallback` overrides it. Set the property to `null` to ignore a `group` field |
| `is-disabled-member` | `string` | `'disabled'` | Property name for disabled state extraction. `getIsDisabledCallback` overrides it |
| `full-title-member` | `string` | - | Property name for a full/long title (shown on badges with `show-badge-full-title`) |
| `path-member` | `string` | - | Tree mode: property holding a node's materialized path (e.g. `1.1.2`). Setting a path source enables tree mode |
| `parent-path-member` | `string` | - | Tree mode: property holding a node's parent path. `getParentPathCallback` overrides it |
| `level-member` | `string` | - | Tree mode: property holding a node's depth level. `getLevelCallback` overrides it |
| `has-children-member` | `string` | - | Tree mode: property flagging that a node has children. `getHasChildrenCallback` overrides it |
| `is-selectable-member` | `string` | - | Tree mode: property marking whether a node can be selected |
| `tree-path-separator` | `string` | `'.'` | Tree mode: separator between segments of a materialized path |
| `checkbox-mode` | `'independent' \| 'cascade'` | `'cascade'` | Tree checkbox interaction. `cascade`: checks a node's whole subtree, tristate boxes on branches. `independent`: toggles only the clicked node. Tree + multiple only |
| `cascade-select-policy` | `'rolled-up' \| 'leaves' \| 'all'` | `'rolled-up'` | In `cascade` mode, which values a selection emits (badges / form / `change`). `rolled-up`: a fully-selected subtree collapses to its root. `leaves`: only checked leaves. `all`: every fully-checked node |
| `name` | `string` | - | HTML form field name for form integration (creates hidden input) |
| `value-format` | `'json' \| 'text' \| 'array'` | `'json'` | The submitted form value (and `el.value`): `json` — one field, a JSON array; `text` — one field, the values joined by `value-separator`; `array` — one `name[]` field per value. `getValueFormatCallback` overrides it |
| `value-separator` | `string` | `','` | Joins the values in the `text` format (`value-separator="\|"` → `a\|b`) and splits a `text` `value` |
| `value` | `string` (per `value-format`) | - | Initial selection — property `defaultValue` (like a native `defaultValue`; the live selection is `selectedValue`). Parsed per `value-format`, the grammar the control submits: `json` (default) / `array` → `["js","ts"]` (a bare `js,ts` also works), `text` → `js,ts` (split on `value-separator`). Also the default `form.reset()` restores (none → reset clears); selecting from JS never rewrites it |
| `data-options` | `string` | - | HTML-authoring source for the option list, parsed per `data-options-format`. Prefer the `options` property in JS. Reactive; declarative `<option>` children and a set `options` property both take precedence |
| `data-options-format` | `'json' \| 'csv' \| 'plain'` | `'json'` | How to parse `data-options`: `json` (array of objects or `[value,label]` tuples), `csv` (first row = header → object per row, keyed by the header cells; map columns via `*-member`), or `plain` (bare values → `value=label` options) |
| `data-options-splitter` | `string` | `','` | Field/cell delimiter for the `csv` and `plain` formats (e.g. `;`, `\|`). Escapes `\t` `\n` `\r` are honoured (`"\t"` → TSV). Ignored for `json` |
| `data-options-row-splitter` | `string` | newline | Row/record delimiter for the `csv` and `plain` formats (e.g. `;` for single-line data). Escapes honoured. Ignored for `json` |
| `prune-missing-selection` | `boolean` | `false` | When the option set is replaced (`options` / `data-options`), silently drop selected values whose option is no longer present. Default keeps them (safe for search/paged lists) |
| `enable-virtual-scroll` | `boolean` | `false` | Enable virtual scrolling for large datasets |
| `virtual-scroll-threshold` | `number` | `100` | Minimum items before virtual scroll activates |
| `virtual-scroll-item-height` | `number` | `50` | Fixed height for each option in pixels (required for virtual scroll) |
| `virtual-scroll-overscan` | `number` | `10` | Buffer size — extra items rendered above/below viewport |
| `custom-styles` | `string` | - | Raw CSS injected into the Shadow DOM (a full stylesheet, selectors and all) — the declarative alternative to `getCustomStylesCallback`, which wins when both are set. Overrides the page-wide `window.components['web-multiselect'].customStyles` — see [theming.md → Custom CSS in the shadow root](./theming.md#custom-css-in-the-shadow-root) |

**Number attributes are strict.** A `number` attribute must be the whole integer: `badge-height="24px"`,
`virtual-scroll-item-height="1.5"` or `badge-tooltip-offset="1e1"` is rejected — a console warning plus an
`input-rejected` event — and the previous value is kept. The pixel inputs (`badge-height`,
`virtual-scroll-item-height`, `badge-tooltip-offset`, `option-tooltip-offset`) take a bare number of pixels,
because the component computes with them.

## Properties

```typescript
// Get/set options
multiselect.options = [
  { value: 'js', label: 'JavaScript' },
  { value: 'ts', label: 'TypeScript' }
];

// Async data loading. `signal` aborts when a newer search supersedes this one —
// forward it to fetch to cancel the stale request.
multiselect.searchCallback = async ({ term, signal }) => {
  const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal });
  return await response.json();
};

// Pre-process search terms before calling searchCallback
multiselect.beforeSearchCallback = ({ term }) => {
  // Remove accents: "café" → "cafe"
  const normalized = term.normalize('NFD').replace(/[̀-ͯ]/g, '');

  // Skip the search if too short (return false to prevent search)
  if (normalized.length < 2) return false;

  return normalized; // Return transformed term
};

```

### How search works

There are two ways to search, and they don't mix:

**Internal search** (no `searchCallback`). Each option's search value is the string from
`search-value-member` / `getSearchValueCallback` (else the display value), normalized per
`search-behavior` and **prepared once per option** — a keystroke is one lookup per option,
not a re-normalization. The typed term goes through:

```
term → beforeSearchCallback → getSearchTermCallback (or: trim + normalize) → match per search-match
```

| `search-match` | `kru` vs `Český Krumlov` | `town` vs `Old Town` / `Townsend` |
|---|---|---|
| `contains` (default) | ✅ | both |
| `equals` | ❌ | neither |
| `starts-with` | ❌ | `Townsend` |
| `word-starts-with` | ✅ | both |
| `ends-with` | ❌ | `Old Town` |
| `word-ends-with` | ❌ | `Old Town` |

`equals` is for codes: with the default `normalized` behavior, `haxkl324` finds `HAxKL324` but
not `HAxKL3245`. Use `search-behavior="case-insensitive"` if accents must still count.

> **`regex` skips normalization.** With `search-match="regex"` (or a `RegExp` returned from
> `getSearchTermCallback`) the pattern is tested against the **raw** search value —
> `search-behavior` does not apply, so case and accents are up to your pattern (use the `i`
> flag, character classes, …). Mixing a regex with expectations of normalized matching can give
> unexpected results. A typed pattern that doesn't compile (e.g. mid-typing `(`) keeps the last
> valid result.

`getSearchTermCallback` lets you prepare the term yourself — e.g. make part numbers match
whatever separators the user types:

```javascript
// "ha-324/56" finds "HA 324-56" and "HA32456"
multiselect.getSearchTermCallback = ({ term }) =>
  new RegExp(term.split(/[^a-z0-9]+/i).filter(Boolean).join('[^a-z0-9]*'), 'i');
```

A string it returns is used as-is (normalize it yourself — `normalizeSearchText` is exported —
to match the prepared option values). `null` / `''` means no search.

**Your own search** (`searchCallback`) — FlexSearch, a server, anything, sync or async.
`search-behavior` / `search-match` don't apply; you normalize however you want. Its `ctx`
gives you `term` — the typed text, or what `getSearchTermCallback` returned for
`ctx.target === 'callback'` (any shape) — the abort `signal`, and `entries`, every
option paired with its raw search value — which may
be an object:

```javascript
import { normalizeSearchText } from '@keenmate/web-multiselect';

multiselect.getSearchValueCallback = ({ option: city }) => ({
  title: normalizeSearchText(city.name),     // optional: the standard normalization
  zip: city.zip.replace(/\s/g, ''),
});
multiselect.getSearchTermCallback = ({ term, target }) =>
  target === 'callback' ? { zip: term.replace(/\s/g, ''), text: normalizeSearchText(term) } : term;

multiselect.searchCallback = ({ term, entries }) =>
  entries
    .filter(e => e.searchValue.zip.startsWith(term.zip) || e.searchValue.title.includes(term.text))
    .map(e => e.data);
```

`entries` is built on first access (a server-backed callback that ignores it pays nothing),
each value is computed once, and it's the **same array** until the options change — key your
search-engine index on it. Internal search needs a string: an object search value without a
`searchCallback` falls back to the display value, with a console warning.

```typescript
// Interceptors — veto a selection/deselection before it happens.
// One ctx argument: { option, selectedOptions, selectedValues, source, controller, element, … }.
// Return false to block; return nothing to allow. May be async. No event fires on a veto.
// To explain a veto, show a message yourself via ctx.controller.showMessage() — a
// returned string no longer vetoes. `ctx.source` is the gesture ('option', 'badge',
// 'group', 'select-all', 'clear-selection', 'clear'): bulk gestures (Select-All, Clear-All, a
// group checkbox, …) run the veto per option and skip the vetoed ones.
// Programmatic setSelected() and form reset bypass these.
multiselect.beforeSelectCallback = ({ option, selectedOptions }) => {
  // Example: don't allow selecting "item1" while "item2" is already selected
  if (option.value === 'item1' && selectedOptions.some(o => o.value === 'item2')) {
    return false; // blocked silently
  }
};

multiselect.beforeDeselectCallback = ({ option, controller }) => {
  // Example: "item1" is required — can't be removed once chosen
  if (option.value === 'item1') {
    controller.showMessage('Item 1 is required', { variant: 'warning' });
    return false; // blocked + message shown
  }
};

// Keyboard hook — runs on every keydown BEFORE the built-in handling (synchronous).
// Return false to suppress the built-in handling of the key (you own preventDefault);
// return nothing to fall through to the defaults. `ctx.controller` is the public
// controller (same object as el.controller).
multiselect.beforeKeydownCallback = (ctx) => {
  // Vim-style navigation. Returning false means you own the key — call
  // preventDefault() so a printable key like 'j' isn't also typed into search.
  if (ctx.key === 'j') { ctx.event.preventDefault(); ctx.controller.focusNext(); return false; }
  if (ctx.key === 'k') { ctx.event.preventDefault(); ctx.controller.focusPrevious(); return false; }
  // Ctrl+A → select all currently-filtered options (selectValue is a no-op if
  // already selected — so it's a true "select all", not a toggle/invert)
  if ((ctx.event.ctrlKey || ctx.event.metaKey) && ctx.key === 'a') {
    ctx.event.preventDefault();
    ctx.filteredOptions.forEach(o => ctx.controller.selectValue(o.value));
    return false;
  }
  // ctx also exposes: event, key, isOpen, presentation, searchTerm,
  // focusedIndex, focusedOption, filteredOptions, selectedValues (the real values).
  // controller — see "Controller (el.controller)" below.
};

// Scroll hook — runs before the dropdown scrolls an option into view on its own
// (synchronous). See "Scrolling" below.
multiselect.beforeScrollCallback = ({ source }) => {
  if (source === 'open') return false;                  // keep the list at the top on open
  if (source === 'api') return { block: 'center' };     // centre scrollToValue() jumps
};

// Event handler properties (on* twins). Each receives the event DETAIL (not the
// CustomEvent) and runs right before the event is dispatched.
// addEventListener('select', (e) => e.detail.option) is unchanged.
multiselect.onAdd = (detail) => {
  console.log('Add requested:', detail.value, detail.option);
};

multiselect.onSelect = ({ option }) => {
  console.log('Selected:', option);
};

multiselect.onDeselect = ({ option }) => {
  console.log('Deselected:', option);
};

multiselect.onChange = ({ selectedOptions, selectedValues }) => {
  console.log('Changed:', selectedOptions, selectedValues);
};

// Every action-button activation and every data-action element inside rendered
// option / badge content or a showMessage element (see the `action` event).
multiselect.onAction = (detail) => {
  console.log('Action:', detail.action, detail.id, detail.source, detail.option);
};

// Veto an action item (its onClick, the `action` event and the built-in behaviour)
multiselect.beforeActionCallback = (detail) => {
  if (detail.action === 'clear-selection' && !confirm('Clear everything?')) return false;
};

// Badge display customization (show different text in badges vs dropdown)
multiselect.getBadgeDisplayCallback = ({ option }) => {
  // Show shorter text in badges (e.g., just name instead of "name (email)")
  return option.name; // Dropdown might show "John Doe (john@example.com)"
};

// Badge tooltip customization
multiselect.getBadgeTooltipCallback = ({ option }) => {
  return `${option.label} - ${option.subtitle}`;
};

// Option (dropdown row) tooltip customization — requires enable-option-tooltips
multiselect.getOptionTooltipCallback = ({ option }) => {
  return `${option.label} — ${option.description}`;
};

// Action buttons (core action items). None render unless you set actionButtons.
// Built-ins: 'select-all', 'clear-selection' (string shorthand or { action, … });
// custom items are identified by `id`. Every get*Callback receives ONE ctx — the
// selection snapshot: selectedValues, selectedOptions, options, selectedCount,
// optionCount, isOpen, searchTerm, presentation, controller and element (the host).
// onClick(detail) receives the `action` event detail (ctx + action, id, item,
// source, sourceEvent, triggerElement, dataset) and runs for built-ins too
// (before the built-in; the `action` event fires after it). Text and icon are plain text (not HTML).
// Optional `row` (1-based) stacks buttons into multiple rows.
multiselect.actionButtons = ['select-all', 'clear-selection']; // shorthand (text from labels['buttons.selectAll'] / labels['buttons.clearSelection'])

multiselect.actionButtons = [
  {
    action: 'select-all',
    text: 'Select All',
    tooltip: 'Select all items',
    cssClass: 'my-custom-class',
    getIsVisibleCallback: (ctx) => ctx.selectedCount < 5  // Hide if 5+ selected
  },
  {
    action: 'clear-selection',
    text: 'Clear All',
    icon: '✕',
    isDanger: true,   // destructive styling
    tooltip: 'Clear selection',
    isVisible: true,  // Static visibility
    isDisabled: false // Static disabled state
  },
  {
    id: 'invert',
    text: 'Invert',
    tooltip: 'Invert selection',
    onClick: ({ options, selectedValues, controller }) => {
      // Custom action - invert selection (assumes options with a `value` field)
      const allValues = options.map(opt => opt.value);
      const inverted = allValues.filter(v => !selectedValues.includes(v));
      controller.setSelected(inverted, { notify: true }); // emit one `change`
    },
    // Dynamic callbacks (take priority over static properties)
    getIsDisabledCallback: (ctx) => ctx.selectedCount === 0,
    getTextCallback: (ctx) => ctx.selectedCount > 0 ? 'Invert' : 'Select Items First',
    getClassCallback: (ctx) => ctx.selectedCount > 0 ? 'active' : 'inactive',
    getTooltipCallback: (ctx) => `Invert ${ctx.selectedCount} of ${ctx.optionCount}`,
    getIsToggledCallback: (ctx) => ctx.selectedCount > 0  // toggle state → aria-pressed
  }
];

// Counter i18n/pluralization
// (a label template does the same: labels['labels.moreCount'] = '+{ctx.count} more' — prefer labels + translateCallback)
multiselect.getCounterCallback = ({ selectedCount, moreCount }) => {
  if (moreCount !== undefined) {
    return `+${moreCount} more`; // Partial mode badge
  }
  return `${selectedCount} selected`; // Count mode display
};

// Data extraction - Member properties (for simple property names)
multiselect.valueMember = 'id';
multiselect.displayValueMember = 'name';
multiselect.iconMember = 'icon';
multiselect.subtitleMember = 'description';
multiselect.groupMember = 'category';
multiselect.isDisabledMember = 'isDisabled';

// Data extraction - Callback functions (for complex logic). Each takes ONE ctx;
// the option is ctx.option.
multiselect.getValueCallback = ({ option }) => option.id || option.value;
multiselect.getDisplayValueCallback = ({ option }) => option.label || option.name;
multiselect.getSearchValueCallback = ({ option }) => `${option.name} ${option.tags.join(' ')}`;
multiselect.getIconCallback = ({ option }) => option.icon || '📄';
multiselect.getSubtitleCallback = ({ option }) => `${option.price} - ${option.stock} in stock`;
multiselect.getGroupCallback = ({ option }) => option.category;
multiselect.getIsDisabledCallback = ({ option }) => option.stock === 0;
multiselect.getFullTitleCallback = ({ option }) => `${option.name} (${option.email})`; // badges, with show-badge-full-title

// Tree of options (alternative to path-member etc.)
multiselect.getPathCallback = ({ option }) => option.path;            // e.g. "1.2.3"; enables tree mode
multiselect.getParentPathCallback = ({ option }) => option.parent;    // otherwise derived from the path
multiselect.getLevelCallback = ({ option }) => option.depth;          // otherwise derived from the path
multiselect.getHasChildrenCallback = ({ option }) => option.isFolder; // otherwise derived from the tree
multiselect.getIsSelectableCallback = ({ option, node }) => !option.isFolder; // node: the built tree node
multiselect.isTreeEnabled = true; // tristate: true / false force tree mode; null (default) = auto when a path source is set

// Selected-items display order (with selected-order="member" / "custom")
multiselect.getSelectedOrderCallback = ({ option }) => option.priority;   // sort key
multiselect.selectedOrderCompareCallback = ({ a, b }) => a.rank - b.rank; // comparator ctx

// Extra CSS classes (ctx: { option, displayMode, isInPopover })
multiselect.getBadgeClassCallback = ({ option }) => option.isVip ? 'vip' : '';                // badges (string | string[])
multiselect.getSelectedItemClassCallback = ({ option }) => option.isVip ? ['vip', 'bold'] : []; // popover items (falls back to getBadgeClassCallback)

// Count chip shared by the in-input counter and group-header counts (default `[selected]`)
multiselect.getCountLabelCallback = ({ selectedCount, totalCount }) => `${selectedCount}/${totalCount}`;

// Badge remove-button hover tooltip (shown with enable-badge-tooltips; the
// button's aria-label comes from labels['ariaLabels.removeItem'] instead)
multiselect.getRemoveButtonTooltipCallback = ({ option }) => `Unassign ${option.name}`;

// Custom rendering - Full HTML control. Every render*ContentCallback / renderBadgeCallback result is
// read the same way (core renderSlotHtml): a string is HTML, null / undefined = the built-in content,
// false = empty (renderBadgeCallback: no badge). Markup only — a returned element is serialized, so
// its listeners don't survive; use [data-action] / [data-ms-action] attributes for clicks.
multiselect.renderGroupLabelContentCallback = (ctx) => {
  // ctx: groupName, members, selectedMembers, selectedCount, memberCount,
  // selectableCount, checkState, plus presentation / isFullscreen / isModal
  return `<strong>📦 ${ctx.groupName.toUpperCase()}</strong> ${ctx.selectedCount}/${ctx.memberCount}`;
};

// ctx: { option, optionIndex, isSelected, isFocused, isMatched, isOptionDisabled, …tree fields,
//        labels, isReadonly, isDisabled } — every render callback's ctx carries labels (ctx.labels.text(key)),
//        isReadonly and isDisabled (the component's effective state); a change of one re-runs them in place.
// A [data-action] element inside fires the `action` event (source 'option') and
// never toggles the row.
multiselect.renderOptionContentCallback = ({ option }) => {
  return `<strong>${option.name}</strong> <span class="badge">${option.status}</span>`;
};

// Loading states (async search, async add-new) — the shared Keenmate loader.
// ctx: { component, context: 'search' | 'add-new', containerElement, element, label, labels, isReadonly, isDisabled }.
// Fill containerElement (already role="status" + aria-label); optionally return a cleanup.
// Beats the page-wide window.components.renderLoadingCallback (one hook for every
// Keenmate component); unset = the default .ms__loader drawn from --ms-loader-* tokens.
multiselect.renderLoadingCallback = ({ containerElement }) => {
  containerElement.innerHTML = '<span class="my-dots"><i></i><i></i><i></i></span>';
};

multiselect.renderBadgeContentCallback = ({ option, isInPopover }) => {
  return isInPopover
    ? `${option.icon} ${option.name} - ${option.description}`
    : `${option.icon} ${option.name}`;
};

// Replace the WHOLE badge (not just its content). Wrapped in
// .ms__badge.ms__badge--custom; an inner [data-ms-action="remove"] (or
// .ms__badge-remove) removes the item.
// Return null to fall back to the default pill for that item, false for no badge.
multiselect.renderBadgeCallback = ({ option }) => {
  return `<span class="my-chip">${option.name} <button data-ms-action="remove">×</button></span>`;
};

// One selected item inside the selected-items popover (ctx.isInPopover === true)
multiselect.renderSelectedItemContentCallback = ({ option }) => {
  return `${option.name} <small>${option.email}</small>`;
};

multiselect.getSelectedDisplayCallback = ({ option }) => {
  // Customize selected option text in single-select mode (plain text only).
  // ctx also has presentation / isFullscreen / isModal
  return option.firstName;
};

// Inject CSS into the Shadow DOM (wins over the custom-styles attribute)
multiselect.getCustomStylesCallback = (ctx) => `.ms__badge { border-radius: 0; }`;

// Form integration
multiselect.name = 'selected_items';
multiselect.valueFormat = 'json'; // 'json' | 'text' | 'array'
multiselect.valueSeparator = '|'; // joins the values in the 'text' format (default ',')
multiselect.getValueFormatCallback = ({ selectedValues }) => selectedValues.join('|'); // Custom format (a throw → `value-format-error`, host invalid)

// The submitted value: exactly what the form sends under `name` (string; string[] for 'array').
// Assigning takes the same form, selects silently and leaves the `value` attribute (defaultValue) alone.
const submitted = multiselect.value;
multiselect.value = '["js","ts"]';

// After the first build `options` reads the LIVE option list (any source + added-new options)
const liveOptions = multiselect.options;

// Read-only properties
const selectedValue = multiselect.selectedValue; // string | number | array | null
const selectedOption = multiselect.selectedOption;   // First selected item object

// Add-new hook (requires allow-add-new). May be async. Return the new option
// (appended + selected, `add` event carries it), `false` to cancel (no add, no
// `add` event), or nothing → only the `add` event fires (create it yourself there).
multiselect.beforeAddCallback = async ({ value }) => {
  const newOption = await fetch('/api/options', {
    method: 'POST',
    body: JSON.stringify({ name: value })
  }).then(r => r.json());
  return newOption;
};

// "Add new" prompt label (plain text; wins over labels['labels.addNew'])
multiselect.getAddNewTextCallback = ({ value }) => `Create "${value}"`;

// i18n of every UI string — see "Labels (i18n)" below
multiselect.labels = { 'ariaLabels.removeItem': 'Odebrat {ctx.displayValue}', 'tooltips.removeItem': 'Odebrat {ctx.displayValue}', 'ariaLabels.close': 'Zavřít' };
```

### Selection limit (`max-selected-count`)

`max-selected-count="5"` (property `maxSelectedCount`) caps what the **user** can pick in multiple mode (single mode
ignores it; unset / removing the attribute = no limit):

- At the limit every unselected option is not selectable — click, Enter / Space, a group checkbox, "add new" (the
  prompt hides) and `controller.selectValue()` / `toggleValue()` alike. Those rows get `aria-disabled="true"` and the
  `ms__option--limit` class (dimmed like a disabled option, still reachable with the arrow keys). Deselecting frees a
  slot.
- **Select All picks only up to the limit**, in display order (a group checkbox too); with the limit reached the
  `select-all` button is disabled. In a cascade tree the limit counts the emitted values (`selectedValue`).
- Reaching the limit is announced once to screen readers (core `announce()`, `labels['messages.limitReached']`,
  default `Limit reached: {ctx.max}`).
- **A programmatic value is not truncated** — `el.value`, `setSelected()` and the `value` attribute set whatever the
  app passes (the app's call). Lowering the limit below the current selection keeps the selection and only blocks
  adding; while the selection is above the limit the host is invalid (`validity.rangeOverflow`, see
  [Required and validation](#required-and-validation)).

The placeholder reads the picks left as `{ctx.remaining}` (`PlaceholderContext`; `ctx.count` = the remaining picks, so
plural rules agree with it):

```html
<web-multiselect multiple max-selected-count="5"
  labels='{"placeholders.search": "Select up to {ctx.remaining} more"}'></web-multiselect>
```

```js
// a different text at the limit: the element's own translateCallback, null = not mine
el.translateCallback = ({ key, params }) =>
  key === 'web-multiselect.placeholders.search' && params.ctx.remaining === 0
    ? 'All 5 picked — remove one to change'
    : null;
```

Live demo: `examples-localization.html` LO07–LO09 (incl. Czech plurals via `Intl.PluralRules`).

### Required and validation

The element is form-associated and validates through core (`ElementInternals`): `el.validity`,
`el.validationMessage`, `el.checkValidity()`, `el.reportValidity()`, `:invalid` / `:valid`. Each rule sets its own
flag, so `validity` tells "empty" from "too few" / "too many":

| Rule | Flag | When | Message label (default) |
|------|------|------|-------------------------|
| `required` (`isRequired`) | `valueMissing` | nothing is selected | `errors.required` (`Select an item.`) |
| `min-selected-count` (`minSelectedCount`, multiple mode) | `rangeUnderflow` | 1 … min−1 selected — an **empty** selection is not checked (like a native min rule on an empty field); add `required` for that | `errors.minSelected` (`Select at least {ctx.min}.`) |
| `max-selected-count` (`maxSelectedCount`, multiple mode) | `rangeOverflow` | more than max selected — only a programmatic value gets there (user picks stop at the limit) | `errors.maxSelected` (`Select at most {ctx.max}.`) |
| a throwing `getValueFormatCallback` | `customError` | the value can't be formatted | `errors.valueFormat` |

- While invalid the form won't submit (unless `<form novalidate>`); a submit attempt shows the browser's validation
  bubble at the control's input (as `reportValidity()` does).
- **Readonly and disabled are never invalid** (native semantics) — neither missing nor out of range.
- Re-evaluated on every value change — user picks, `setSelected()`, `el.value`, form reset — and on a change of
  `required` / the counts / `readonly` / `disabled` / `labels`.
- `required` also sets `aria-required` (on the element internals) and `:state(required)` (the native `:required`
  doesn't match a custom element): `web-multiselect:state(required)` / `web-multiselect[required]`.
- `min-selected-count` blocks nothing — it's a submit rule. `{ctx.missing}` (the picks still missing) belongs in
  `errors.minSelected`, which shows only while it is 1 or more. The placeholder has it too (`PlaceholderContext`;
  `ctx.count` = `missing` while the minimum isn't met), but a placeholder stays visible once the minimum is met
  ("Select 0 more") — give it a count that always reads right (`{ctx.selectedCount}`), or a `translateCallback`
  whose plural forms include a zero form.
- In a tree (`checkbox-mode="cascade"`) both counts are the values the picker submits, so they follow
  `cascade-select-policy`: under `rolled-up` (default) a fully checked branch is ONE value, under `leaves` it is
  its checked leaves, under `all` every fully checked node — checking "Fruit" (2 branches, 4 leaves) counts 1 /
  4 / 7. A branch click that would push the count past `max-selected-count` is blocked as a whole.

```html
<form>
  <web-multiselect name="team" required min-selected-count="3" max-selected-count="5"
    labels='{"placeholders.search": "{ctx.selectedCount} of 3–5 picked"}'></web-multiselect>
  <button>Submit</button>
</form>
```

```js
el.labels = {
  'errors.required': 'Pick your team.',
  'errors.minSelected': 'Pick at least {ctx.min} ({ctx.missing} to go).',   // MinSelectedContext: min, selectedCount, missing; count = min
  'errors.maxSelected': 'At most {ctx.max}: remove {ctx.excess}.',          // MaxSelectedContext: max, selectedCount, excess; count = max
};
el.validity.rangeUnderflow;   // too few
el.validationMessage;         // the label text
```

Live demo: `examples-data-api.html` API11 · Required + validation.

### Labels (i18n)

`labels` is a partial `MultiSelectLabels` map holding **every** user-facing string — set it as a
property (object) or as a JSON attribute (`labels='{"messages.noResults":"Nic","placeholders.search":"Hledat…"}'`).
Keys are flat `<elementType>.<name>` (rulebook D-NC-24): `placeholders.*`, `messages.*` (empty / progress
texts), `labels.*` (other visible text), `headers.*`, `buttons.*`, `ariaLabels.*` (screen-reader-only names),
`tooltips.*` (hover titles), `errors.*`. A control with both an `aria-label` and a tooltip has one key of each
(same English default). Any key you leave unset falls back to its English default; a key set to `''` is
deliberately empty (renders nothing). Labels shown inside the dropdown / badges (`messages.noData`,
`messages.noResults`, `messages.searching`, `labels.addNew`, `messages.addNewPending`, `labels.selectedCount`,
`labels.moreCount`) may contain HTML (inserted as-is — sanitize untrusted text); ARIA labels, tooltips and
placeholders are plain text. A `labels` change applies in place (no rebuild — selection, search, an open dropdown
and its scroll are kept) and re-runs the render callbacks, whose `ctx.labels` reads the same chain.

**Templates read the text spot's context — `{ctx.<path>}`.** A dynamic text hands its context to the label as
`{ ctx }`: the SAME object the spot's callback gets, where it has one (`labels.selectedCount` / `labels.moreCount`
read the `CounterContext` that `getCounterCallback` gets; `labels.addNew` the `AddContext` of
`getAddNewTextCallback`). So `'Add "{ctx.value}"'`, `'+{ctx.count} more'`, `'Remove {ctx.displayValue}'`,
`'Picked {ctx.selectedCount} of {ctx.totalCount}'` (a placeholder). Numbers are locale-formatted, the values in an
HTML label are escaped (the typed `{ctx.value}` included). Each key's context type is in the table below and in the
`MultiSelectLabels` JSDoc.

**`ctx.count` = the number the text's noun agrees with** — the selection count for `labels.selectedCount`, but the
HIDDEN items for `labels.moreCount` ("+3 more" agrees with 3), the matches for `labels.matchPosition` ("2 of 12"
agrees with 12). Texts with no countable noun (`labels.addNew`, `ariaLabels.removeItem`) have no `count`. The English
defaults put no plural noun after a number (`Matches: {ctx.count}`, `Remove hidden items: {ctx.count}`), so one
template fits every count; real plurals come from your i18n library through `translateCallback`, which gets the
context RAW as `params.ctx` — one generic bridge pluralizes every key:

Labels resolve per key through core `/locale` (`createLabels`): the instance `labels` (short key, or the full
`web-multiselect.<key>`) → the page-wide flat dictionary `window.components.locale.labels['web-multiselect.<key>']`
→ the English default. Assigning `window.components.locale` re-renders every live picker in place (selection kept); a
page-wide `translateCallback({ component, key, template, params, locale })` (i18next / ICU) gets the full key of
every label the instance didn't set (return a string, or `null` = not mine), and `window.components.security =
{ shouldEscapeLabels: true }` turns the HTML labels above into plain text. The element's own `translateCallback`
property (same shape) is asked first — one multiselect needs no page setup; `null` passes the key on to the
page-wide one, and the instance `labels` beat both. Changing it applies in place (selection kept).

```js
select.translateCallback = ({ key, params }) => {
  const options = { ...params, count: params.ctx?.count };   // ctx.count → i18next's plural count
  return i18next.exists(key, options) ? i18next.t(key, options) : null;   // exists() needs count too (plural keys)
};
```

```js
window.components.locale = {
  labels: {
    'web-multiselect.messages.noResults': 'Nic nenalezeno',
    'web-multiselect.ariaLabels.removeItem': 'Odebrat {ctx.displayValue}',
    'web-multiselect.tooltips.removeItem': 'Odebrat {ctx.displayValue}',
  },
};
```

The placeholder key: search disabled → `placeholders.select`; `show-search-mode-toggle` on → `placeholders.filter` /
`placeholders.navigate` by mode; otherwise `placeholders.search`; no options at all and a non-empty
`placeholders.noData` → that. Every `placeholders.*` key gets a `PlaceholderContext` (`key`, `searchMode`, `isOpen`,
`selectedCount`, `totalCount`, `maxSelectedCount`, `remaining`, `minSelectedCount`, `missing`; `count` = `missing` while
`min-selected-count` isn't met, else `remaining` when `max-selected-count` is set, else `selectedCount`) and is recomputed on every selection change (open or
closed), mode switch, open / close and labels / locale change. The closed count-mode text
(`badgesThresholdMode: 'count'`) is `labels.selectedCount`, not a placeholder key.

| Key | Default | ctx (`ctx.count`) | Used for |
|-----|---------|-------------------|----------|
| `placeholders.select` | `Pick an option…` | `PlaceholderContext` (selection count) | Closed-input placeholder when search is not usable (picker mode) |
| `placeholders.search` | `Search…` | `PlaceholderContext` (selection count; the missing picks with `min-selected-count` until met, then the remaining picks with `max-selected-count`) | Search input placeholder (the mode toggle hidden) |
| `placeholders.filter` / `placeholders.navigate` | `Filter…` / `Search…` | `PlaceholderContext` (selection count) | Placeholder by mode while `show-search-mode-toggle` is on |
| `placeholders.noData` | (empty = off) | `PlaceholderContext` (selection count) | Closed-input placeholder when the option list is empty (e.g. an unresolved cascade parent) |
| `messages.noData` | `No data` | — | Dropdown text when there are no options at all |
| `messages.noResults` | `No results found` | — | Dropdown text when options exist but the search matched nothing (also the fullscreen "no matches" counter) |
| `messages.searching` | `Searching…` | — | Dropdown text (and the loader's accessible name) while an async `searchCallback` search is in flight |
| `messages.limitReached` | `Limit reached: {ctx.max}` | `LimitContext` (`max`) | Screen-reader announcement when a pick reaches `max-selected-count` |
| `messages.addNewPending` | `Adding "{ctx.value}"…` | `AddContext` (no count) | Pending prompt while an async `beforeAddCallback` runs |
| `labels.noDisplayValue` | `[N/A]` | — | Shown for an option with no display value |
| `labels.searchHint` | (empty = no hint) | — | Hint under the search input while open |
| `labels.addNew` | `Add "{ctx.value}"` | `AddContext` (no count) | "Add new" prompt (`allow-add-new`); `getAddNewTextCallback` wins |
| `labels.selectedCount` | `{ctx.count} selected` | `CounterContext` (selection count) | Badges-area count text (`getCounterCallback` wins) |
| `labels.moreCount` | `+{ctx.count} more` | `CounterContext` (`moreCount`, the hidden items) | The "+X more" badge (`getCounterCallback` wins) |
| `labels.matchPosition` | `{ctx.position} of {ctx.total}` | `MatchCountContext` (`total`) | Fullscreen navigate-mode position |
| `labels.matchCount` | `Matches: {ctx.count}` | `MatchCountContext` (`total`) | Fullscreen navigate-mode match count (no match focused) |
| `headers.selectedPopover` | `Selected Items ({ctx.count})` | `SelectionCountContext` (selection count) | Selected-items popover header |
| `buttons.selectAll` / `buttons.clearSelection` | `Select all` / `Clear all` | — | Built-in `select-all` / `clear-selection` action buttons |
| `ariaLabels.close` | `Close` | — | Selected-items popover / fullscreen close button |
| `ariaLabels.clearAllSelections` | `Clear all selections` | — | Inline ✕ clear button (`show-clear`) and the clear (×) on the count / compact badge |
| `ariaLabels.clearSearch` | `Clear search` | — | Fullscreen search clear (✕) |
| `ariaLabels.showFullLabel` | `Show full label` | — | Option info button that reveals a clipped label (fullscreen) |
| `ariaLabels.removeItem` / `tooltips.removeItem` | `Remove {ctx.displayValue}` | `RemoveItemContext` (no count) | Badge remove (×) aria-label / its tooltip; `{ctx.displayValue}` = the badge text (`getRemoveButtonTooltipCallback` wins for the tooltip, same ctx) |
| `ariaLabels.removeHiddenItems` / `tooltips.removeHiddenItems` | `Remove hidden items: {ctx.count}` | `CounterContext` (`moreCount`, the hidden items) | "+N more" badge remove (×) aria-label / its tooltip |
| `ariaLabels.groupSelected` | `{ctx.count} selected` | `CountLabelContext` (`selectedCount`) | Group-header selected-count chip |
| `ariaLabels.prevMatch` / `ariaLabels.nextMatch` | `Previous match` / `Next match` | — | Fullscreen navigate-mode buttons |
| `ariaLabels.switchToFilterMode` / `tooltips.switchToFilterMode` | `Switch to filter mode` | — | Fullscreen search-mode toggle (in navigate mode): aria-label / `title` |
| `ariaLabels.switchToNavigateMode` / `tooltips.switchToNavigateMode` | `Switch to navigate mode` | — | Fullscreen search-mode toggle (in filter mode): aria-label / `title` |
| `tooltips.andMore` | `…and {ctx.count} more` | `CounterTooltipContext` (`remainingCount`) | Counter tooltip overflow tail (beyond 12 items) |
| `errors.valueFormat` | `The value could not be formatted.` | — | Validation message when `getValueFormatCallback` throws |
| `errors.required` | `Select an item.` | `MultiSelectContext` (no count) | Validation message (`valueMissing`) while `required` and nothing is selected |
| `errors.minSelected` | `Select at least {ctx.min}.` | `MinSelectedContext` (`min`) | Validation message (`rangeUnderflow`) while 1 … `min-selected-count`−1 are selected |
| `errors.maxSelected` | `Select at most {ctx.max}.` | `MaxSelectedContext` (`max`) | Validation message (`rangeOverflow`) while more than `max-selected-count` are selected |

### Reading back state after a write (v2)

Since v2, **property writes are coalesced** — setting a property (e.g. `el.options = […]`) applies on a microtask, not synchronously. This only matters when you read *rendered DOM* right after a write:

```javascript
el.options = data;
await el.whenSettled();      // wait for the pending re-render
console.log(el.shadowRoot.querySelectorAll('.ms__option').length);
```

You do **not** need to await between a property write and an imperative method — `selectedOptions` / `setSelected()` / `selectedValue` / `selectedValue` / `selectedOption` flush any pending write internally, so `el.options = data; el.setSelected(sel)` works with no `await` in between. `setProperties()` and `batch()` also flush synchronously.

## Methods

| Method | Description |
|--------|-------------|
| `selectedOptions` | Get currently selected options as array of option objects |
| `setSelected(values: (string \| number)[], opts?: { notify?: boolean })` | Set selected values by ID/value. Silent by default; pass `{ notify: true }` to emit one aggregate `change` |
| `selectedValue` | Get selected value(s) — returns single value in single-select mode, array in multi-select mode |
| `open()` | Open the dropdown |
| `close()` | Close the dropdown |
| `toggle()` | Toggle the dropdown open/closed |
| `isOpen` | Property: `true` when the dropdown is open. Assigning `true`/`false` opens/closes it |
| `refresh()` | Re-render from the current option set without re-ingesting it — use after mutating option objects in place (e.g. a `disabled` flag) or changing external state a render callback reads. Silent (no events). Assign `options` instead when the set itself changed |
| `search(term: string)` | Set the search text and filter as if typed (runs `beforeSearchCallback` / `min-search-length` / `searchCallback`). Does not open the dropdown. `''` clears |
| `clearSearch()` | Clear the search text and restore the full list (selection untouched) |
| `searchTerm` | Property (read-only): the current search text (`''` when empty) |
| `getOptionByValue(value: string \| number)` | The option whose value equals `value` (compared as strings), or `null`. Also finds a selected option no longer in `options` (e.g. picked from async search results) |
| `scrollToIndex(index: number, opts?: { block?: ScrollLogicalPosition })` | Scroll the open dropdown to an index in the filtered list. Returns `Promise<boolean>` (`true` once scrolled, `false` if closed or out of range). `el.open(); el.scrollToIndex(i)` works |
| `scrollToValue(value: string \| number, opts?: { block?: ScrollLogicalPosition })` | Scroll to the option with this value. Resolves `false` if it's not in the visible list (filtered out, or under a collapsed tree branch) — call `clearSearch()` first |
| `scrollToGroup(name: string, opts?: { block?: ScrollLogicalPosition })` | Scroll to a group header (or the group's first option under virtual scroll). Resolves `false` in tree mode or if the group is empty |
| `showMessage(content: string \| HTMLElement, opts?: MessageOptions)` | Show a transient message ("toast") on top of the component, visible even in the fullscreen overlay. `opts`: `variant` (`'info' \| 'warning' \| 'danger' \| 'success'`, default `'info'`), `autoHideMs` (ms, default `3000`, `0` = sticky), `placement` (floating-ui placement, default `'bottom'`; ignored in fullscreen) |
| `hideMessage()` | Dismiss the message shown by `showMessage()` |
| `isMessageShown` | Property (read-only): whether a `showMessage()` message is shown (also on the controller) |
| `whenSettled()` | Returns a `Promise<void>` that resolves once pending (coalesced) property writes have re-rendered — see below |
| `batch(fn: () => void)` | Run `fn` (e.g. several `setAttribute` calls) and apply the resulting changes as one update. Flushes synchronously |
| `setProperties(values: Record<string, unknown>)` | Apply several inputs as a single in-place update (one re-render instead of one per property). Keys are property names (`configKey`, e.g. `maxHeight`) or their kebab attribute (`max-height`); values are **typed property values**, validated exactly like a direct property assignment — not raw attribute strings. Flushes synchronously. Handy for i18n switches that change several strings at once. To batch raw attribute **strings** instead, use `batch(() => { setAttribute('max-height', '…'); setAttribute('labels', '{…}'); … })` |
| `release()` | Release the `defer` render gate: build the picker once with everything wired while deferred (flushes pending property writes first). No-op if not deferred or already built. Latched. Fires the `ready` event |
| `isReady` | Property (read-only): `true` once the picker has been built (the `ready` event has fired). `false` while a `defer` gate is still held. Reflected as the `ready` attribute |
| `whenReady()` | `Promise<void>` resolving once the first build is live (right after the `ready` event); at once when it already is. Core `BlissElement` |
| `destroy()` | Final teardown (core `BlissElement`): tears the picker down for good; the element stays inert (no rebuild on re-insert) |

### Scrolling

The dropdown scrolls an option into view on its own in four cases, and only the list moves, never
the page (core `scrollIntoContainer`). Each runs **`beforeScrollCallback(ctx)`** first, once per
scroll:

| `source` | When | Defaults (`ctx.options`) |
|---|---|---|
| `'keyboard'` | A focus move: arrow keys, Page Up / Down, Home / End, the fullscreen ▲ / ▼, the controller `focus*()` methods | `block: 'nearest'`, `behavior: 'auto'` (keys never animate) |
| `'search'` | Navigate mode (`search-mode="navigate"`) jumps to the match of the typed term | `block: 'nearest'`, `behavior: 'auto'` |
| `'open'` | A single-select opens and centres its selected option | `block: 'center'`, `behavior: 'auto'` |
| `'api'` | `scrollToIndex()` / `scrollToValue()` / `scrollToGroup()` | the call's `block` (`'start'`), `behavior` from `--ms-scroll-behavior` |

In the phone fullscreen sheet every scroll is `block: 'center'`, `behavior: 'auto'` (so a match never
lands behind the soft keyboard). `ctx` = `{ option, index, group, source, container, options,
controller, element }` — `option` is `null` for a group header (`scrollToGroup()`, with `group` set),
`index` is the position in the visible (filtered) list, `container` the list's scroller (the virtual
viewport under virtual scroll; `null` when the list fits). Return:

- `false` — skip the scroll (`scrollTo*()` still resolves `true`: the option was found);
- a partial `{ block, behavior }` — merged over the defaults (virtual scroll ignores `behavior`, it always jumps);
- nothing — the defaults.

A throwing callback skips the scroll (logged). There is no scroll event. Demo:
`examples-basic.html` BU10.

### Controller (`el.controller`)

`el.controller` is the public facade — the same object every callback `ctx` and event detail carries as `controller`. It delegates to the live picker, so it survives rebuilds. Interactive methods behave like the matching gesture (vetoes included); `setSelected` is the programmatic, veto-free path. The selection methods also work on a `disabled` / `readonly` control (a call from code, like a native control's `value`); only the user's gestures are blocked there.

| Group | Members |
|-------|---------|
| Read state | `selectedOptions`, `selectedValue`, `options`, `isOpen`, `getOptionByValue(v)` |
| Selection | `setSelected(values, { notify })`, `selectAll()`, `clearSelection()`, `toggleValue(v)`, `selectValue(v)`, `deselectValue(v)`, `toggleFocused()` |
| Dropdown | `open()`, `close()`, `toggle()`, `search(term)`, `clearSearch()`, `scrollToValue(v)`, `scrollToGroup(g)`, `scrollToIndex(i)` (return `Promise<boolean>`), `refresh()` |
| Keyboard focus | `focusNext()`, `focusPrevious()`, `focusFirst()`, `focusLast()`, `focusPageUp()`, `focusPageDown()`, `focusNextMatch()`, `focusPreviousMatch()`, `focusIndex(i)` |
| Feedback | `showMessage(content, { variant, autoHideMs, placement })`, `hideMessage()`, `isMessageShown` |

```javascript
document.querySelector('web-multiselect').controller.selectAll();
```

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `select` | `{ option, selectedOptions, selectedValues }` | Fired when an option is selected. Twin: `onSelect(detail)` |
| `deselect` | `{ option, selectedOptions, selectedValues }` | Fired when an option is deselected. Twin: `onDeselect(detail)` |
| `change` | `{ selectedOptions, selectedValues }` | Fired when selection changes. Twin: `onChange(detail)` |
| `add` | `{ value, option?, selectedOptions, selectedValues }` | Fired when the user chooses to create a new option from the typed text (the "add new" prompt or Enter) — requires `allow-add-new`. `value` is the typed text; `option` is the created item when `beforeAddCallback` returned one. Not fired if `beforeAddCallback` returns `false`. Twin: `onAdd(detail)` |
| `action` | `{ action, id, item, source, option?, sourceEvent, triggerElement, dataset, selectedValues, selectedOptions, options, selectedCount, optionCount, isOpen, searchTerm }` | Fired for every action-button activation (built-in or custom) and every `data-action` element inside rendered option content (`source: 'option'`, `detail.option`), badge content (`source: 'badge'`) or a `showMessage` element (`source: 'message'`). Order: `beforeActionCallback` (→ `false` cancels) → the item's `onClick` → the built-in → `action` (a notification after the fact: the selection snapshot is re-read, so `select-all` reports the new selection). Twin: `onAction(detail)` |
| `ready` | `{ controller, element, presentation, … }` | Fired once, on the microtask after the first build (a listener added right after `createElement` still catches it) — at upgrade for a normal element, or when the `defer` gate is released for a deferred one. Twin: `onReady(detail)` |
| `open` | `{ controller, element, presentation, … }` | The dropdown opened (user or `open()`). Twin: `onOpen(detail)` |
| `close` | `{ reason, controller, element, presentation, … }` | The dropdown closed — any reason; `detail.reason` says which (`api`, `toggle`, `escape`, `tab`, `select`, `outside-click`, `scroll`, `reference-removed`, `overlay`, `parent`, `back`, `close-button`, `disabled`, `destroy`). Twin: `onClose(detail)` |
| `value-format-error` | `{ error, value }` | `getValueFormatCallback` threw: the error is logged, `''` is written into the hidden input, and the host is marked invalid (`customError`, `validationMessage` = `labels['errors.valueFormat']`) so the form won't submit (`<form novalidate>` submits `''`). `error` = what was thrown, `value` = the selected values the callback got. The next successful format clears it. Twin: `onValueFormatError(detail)` |
| `input-rejected` | `{ configKey, attribute?, value, reason?, kept, source }` | (Core, every Keenmate component.) An attribute or property write was refused — an invalid value (`badge-height="24px"`, an unknown enum value, …) warns and keeps the previous value (`kept`). Fired synchronously, so it has fired when the write returns; `setProperties()` also returns the list. Twin: `onInputRejected(detail)` |

All events bubble and are **not** composed (`composed: false`) — they are dispatched on the host, so listeners on the element or its light-DOM ancestors receive them. Every detail also carries `controller` (= `el.controller`) and `element` (the host) as non-enumerable properties, so `JSON.stringify(e.detail)` sees only the data. The `on*` property twins (`onSelect`, `onDeselect`, `onChange`, `onAdd`, `onAction`, `onReady`) receive the **detail** (not the CustomEvent): `el.onSelect = ({ option }) => …`. Detail types: `SelectEventDetail`, `DeselectEventDetail`, `ChangeEventDetail`, `AddEventDetail`, `MultiSelectActionEventDetail`, `ReadyEventDetail`, `ValueFormatErrorEventDetail` (and `InputRejection` for `input-rejected`).

## Option structure

Options are your own objects — the element is generic over the option type (`MultiSelectElement<T>`,
`MultiSelectConfig<T>`); there is no option interface to import. With the default members an option object reads:

```typescript
interface MyOption {
  value: string | number;  // valueMember (default 'value'): unique identifier
  label: string;           // displayValueMember (default 'label'): display text
  icon?: string;           // iconMember (default 'icon'): icon or emoji
  subtitle?: string;       // subtitleMember (default 'subtitle'): subtitle / description
  group?: string;          // groupMember (default 'group'): group name
  disabled?: boolean;      // isDisabledMember (default 'disabled'): not selectable
}
```

The component also accepts:

- **Tuple arrays** like `[['js', 'JavaScript'], ['ts', 'TypeScript']]` — first element becomes value, second becomes display text.
- **Arbitrary custom objects** via member attributes (`value-member`, `display-value-member`, etc.) or callbacks (`getValueCallback`, `getDisplayValueCallback`, etc.). See [examples.md → Flexible Data Handling](./examples.md#flexible-data-handling).
