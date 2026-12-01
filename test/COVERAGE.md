# E2E Test Coverage Checklist

Tracks which features of `web-multiselect` have end-to-end test coverage in
`e2e/`. Each row is one user-observable feature. Status legend:

- `✗` — no coverage
- `△` — partial coverage (some paths)
- `✓` — covered

When a row is marked `✓`/`△`, the **Spec** column points at the file under
`e2e/` that exercises it, and **Fixture** at the dedicated HTML page under
`test/` (the spec hits no example pages, only fixtures).

---

## 1. Selection & multiplicity

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| Single-select mode (`multiple="false"`)                       | ✓      | `selection.spec.ts`          | `selection.html`          |
| Multi-select mode (default)                                   | ✓      | `selection.spec.ts`          | `selection.html`          |
| Clicking an option toggles selection                          | ✓      | `selection.spec.ts`          | `selection.html`          |
| `close-on-select` closes after each selection                 | ✓      | `selection.spec.ts`          | `selection.html`          |
| `show-checkboxes="false"` hides checkboxes                    | ✓      | `selection.spec.ts`          | `selection.html`          |
| Initial values via `value` attr                      | ✓      | `selection.spec.ts`          | `selection.html`          |
| `data-options` attribute (HTML-only setup, no JS)             | ✓      | `selection.spec.ts`          | `selection.html`          |
| Initial values via programmatic `selectedValues` setter       | ✗      |      |         |
| Selected option styling (`.ms__option--selected`)             | ✓      | `selection.spec.ts`          | `selection.html`          |
| Member defaults (`value`/`label`/`group`/`icon`/`subtitle`/`disabled`) with no config; callback overrides member; `null` clears | ✓ | `member-defaults.spec.ts` | `placeholder.html` (inline pickers) |
| Primitive option arrays (strings / numbers) | ✓ | `member-defaults.spec.ts` | `placeholder.html` (inline pickers) |
| `max-selected-count`: 6th pick blocked (click + Enter), `aria-disabled` + `ms__option--limit` set / cleared, Select All capped in display order, `messages.limitReached` announced, placeholder `{ctx.remaining}` live, Czech plurals via `translateCallback` on `params.ctx.count`, custom text at the limit, attribute removal lifts it; unit: controller funnels, single mode ignores it, programmatic value not truncated, cascade tree counts emitted values; min / max in a tree follow `cascade-select-policy` (rolled-up 1 / leaves 4 / all 7 for one branch) | ✓ | `max-selected-count.spec.ts`, `max-selected-count.test.ts` | `max-selected-count.html` |
| `required` / `min-selected-count` / `max-selected-count` validity: required + empty → `valueMissing`, `checkValidity()` false, `:state(required)`, `aria-required`; form submit blocked, valid selection submits; user pick → `rangeUnderflow` → valid; programmatic above max → `rangeOverflow`; min without required (empty valid); readonly / disabled (own + fieldset) never missing, readonly suspends the counts; `required` removal + reflection; form reset; `errors.*` labels; `reportValidity()` anchor; placeholder `{ctx.missing}`; unit: count rules, ctx, single mode ignores, placeholder `ctx.count` priority | ✓ | `required-validity.spec.ts`, `required-validity.test.ts` | `required-validity.html` |

## 2. Badges display

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `badges-display-mode="badges"` (default)                      | ✓      | `badges.spec.ts`             | `badges.html`             |
| `badges-display-mode="count"` shows count badge in input      | ✓      | `badges.spec.ts`             | `badges.html`             |
| `badges-display-mode="compact"` shows first + "+N more"       | ✓      | `badges.spec.ts`             | `badges.html`             |
| `badges-display-mode="partial"` shows up to `max-visible-badge-count` | ✓    | `badges.spec.ts`             | `badges.html`             |
| `badges-display-mode="none"` hides badges entirely            | ✓      | `badges.spec.ts`             | `badges.html`             |
| `badges-position="top"` / `"bottom"` / `"left"` / `"right"`   | ✓      | `badges.spec.ts`             | `badges.html`             |
| `badges-threshold` auto-switches badges → count               | ✓      | `badges.spec.ts`             | `badges.html`             |
| `badges-threshold-mode="partial"` shows partial badges + more | ✓      | `badges.spec.ts`             | `badges.html`             |
| Badge X button removes the item                               | ✓      | `badges.spec.ts`             | `badges.html`             |
| Clicking count badge opens selected-items popover             | ✓      | `badges.spec.ts`             | `badges.html`             |

## 3. Search behavior

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| Default filter mode hides non-matching options                | ✓      | `search.spec.ts`             | `search.html`             |
| `search-mode="navigate"` keeps options visible, jumps to match | ✓     | `search.spec.ts`             | `search.html`             |
| `enable-search="false"` disables search subsystem             | ✓      | `search.spec.ts`             | `search.html`             |
| Empty result shows `labels['messages.noResults']` / no options `labels['messages.noData']` | ✓      | `search.spec.ts`             | `search.html`             |
| `min-search-length` defers search until threshold             | ✓      | `search.spec.ts`             | `search.html`             |
| `searchCallback` async loading + loading message              | ✓      | `search.spec.ts`             | `search.html`             |
| Shared loader: default + role/aria-label, page hook, instance `renderLoadingCallback`, add-new pending | ✓ | `loader.spec.ts` | `loader.html` |
| `keep-options-on-search` retains options when search clears   | ✓      | `search.spec.ts`             | `search.html`             |
| `keep-search-on-close` retains search on close         | ✓      | `search.spec.ts`             | `search.html`             |
| `beforeSearchCallback` pre-processes / blocks search          | ✓      | `search.spec.ts`             | `search.html`             |

## 4. Floating panels (dropdown, hint, selected popover)

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| Dropdown opens below input by default                         | ✓      | `positioning.spec.ts`        | `positioning.html`        |
| Dropdown flips above when no room below                       | ✓      | `positioning.spec.ts`        | `positioning.html`        |
| `lock-placement="false"` re-flips on every update             | ✗      |      |         |
| `dropdown-min-width` / `dropdown-max-width`                   | ✓      | `positioning.spec.ts`        | `positioning.html`        |
| Dropdown escapes `overflow:auto` ancestor (SPFx fix)          | ✓      | `floating-panels.spec.ts`    | `floating-panels.html`    |
| Search hint escapes `overflow:auto` ancestor                  | ✓      | `floating-panels.spec.ts`    | `floating-panels.html`    |
| Selected-items popover escapes `overflow:auto` ancestor       | △      | `floating-panels.spec.ts`    | `floating-panels.html`    |
| Panel stays anchored to input on outer scroll                 | ✓      | `positioning.spec.ts`        | `positioning.html`        |
| Outside click closes dropdown                                 | ✓      | `positioning.spec.ts`        | `positioning.html`        |

## 5. Virtual scrolling

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `enable-virtual-scroll` activates at `virtual-scroll-threshold` | ✓    | `virtual-scroll.spec.ts`     | `virtual-scroll.html`     |
| `virtual-scroll-item-height` applied to virtual options                    | ✓      | `virtual-scroll.spec.ts`     | `virtual-scroll.html`     |
| `badge-height` applied to virtual badges in popover           | ✓      | `virtual-scroll.spec.ts`     | `virtual-scroll.html`     |
| `virtual-scroll-overscan` renders extra above/below             | ✓      | `virtual-scroll.spec.ts`     | `virtual-scroll.html`     |
| Search resets scroll position when results change             | ✓      | `virtual-scroll.spec.ts`     | `virtual-scroll.html`     |
| Scroll preserves keyboard focus visibility                    | ✗      |      |         |

## 6. Keyboard navigation

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| Down/Up arrows move focused index                             | ✓      | `keyboard.spec.ts`           | `keyboard.html`           |
| Home/End jump to first/last option                            | ✓      | `keyboard.spec.ts`           | `keyboard.html`           |
| PageDown/PageUp move 10 options                               | ✓      | `keyboard.spec.ts`           | `keyboard.html`           |
| Enter toggles focused option's selection                      | ✓      | `keyboard.spec.ts`           | `keyboard.html`           |
| Escape clears search (or closes if empty)                     | ✓      | `keyboard.spec.ts`           | `keyboard.html`           |
| Tab leaves the component cleanly                              | ✓      | `tab-behavior.spec.ts`       | `tab-behavior.html`       |
| `open-trigger` focus / typing / manual: Tab, label click, click, chevron, ↓ / Enter, typing, `open()`, fullscreen sheet | ✓ | `open-trigger.spec.ts` | `open-trigger.html` |
| `tab-behavior`: Tab / Shift+Tab select per mode, never deselect | ✓    | `tab-behavior.spec.ts`       | `tab-behavior.html`       |
| Single-select clears search on close by default               | ✓      | `tab-behavior.spec.ts`       | `tab-behavior.html`       |
| Navigate-mode: Ctrl/Cmd + ↓ jumps to next match               | △      | `keyboard.spec.ts`           | `keyboard.html`           |
| Navigate-mode: Ctrl/Cmd + ↑ jumps to previous match           | ✗      |      |         |
| Focused option scrolls into view                              | ✓      | `keyboard.spec.ts`           | `keyboard.html`           |
| Focused option highlight only on the focused one (grouped)    | ✓      | `keyboard.spec.ts`           | `keyboard.html`           |
| `beforeScrollCallback`: every self-initiated scroll (`keyboard` / `search` / `open` / `api`, virtual too); `false` skips, a partial replaces the defaults | ✓ | `before-scroll.spec.ts` | `before-scroll.html` |

## 7. Action buttons

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| Built-in `select-all` selects all visible options             | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| Built-in `clear-selection` clears all selections                    | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| Custom action button fires `onClick`                          | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| `getIsVisibleCallback` hides button dynamically                  | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| `getIsDisabledCallback` disables button dynamically              | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| `getTextCallback` / `getClassCallback` / `getTooltipCallback` | ✗      |      |         |
| Action button tooltip shows on hover                          | ✗      |      |         |
| `actions-sticky` keeps actions pinned while scrolling         | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| `actions-layout="wrap"` wraps buttons to multiple rows        | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| Select-all fires per-item `onSelect`                    | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |
| Clear-all fires per-item `onDeselect`                   | ✓      | `action-buttons.spec.ts`     | `action-buttons.html`     |

## 8. Groups

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `group-member` groups options by property                     | ✓      | `groups.spec.ts`             | `groups.html`             |
| `allow-groups="false"` disables grouping                      | ✓      | `groups.spec.ts`             | `groups.html`             |
| `renderGroupLabelContentCallback` custom group label          | ✓      | `groups.spec.ts`             | `groups.html`             |
| Group label sticks at top of dropdown during scroll           | ✗      |      |         |

## 9. Disabled state

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `is-disabled-member` marks specific options unselectable         | ✓      | `disabled.spec.ts`           | `disabled.html`           |
| Disabled option ignores click                                 | ✓      | `disabled.spec.ts`           | `disabled.html`           |
| Disabled option ignores keyboard select                       | ✓      | `disabled.spec.ts`           | `disabled.html`           |
| Disabled / readonly control (`disabled` / `readonly`, `<fieldset disabled>`), not submitted / submitted | ✓ | `control-state.spec.ts` | `control-state.html` |
| Disabled / readonly: controller selection methods from code still work (SPEC §6.4) | ✓ | `control-state.spec.ts` | `control-state.html` |

## 10. Add new

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `allow-add-new` reveals "Add new" affordance                  | ✗      |      |         |
| `addNewCallback` injects new option + selects it              | ✓      | `add-new.spec.ts`            | `add-new.html`            |
| Enter creates new when no matches exist                       | ✓      | `add-new.spec.ts`            | `add-new.html`            |

## 11. Form integration

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `name` attribute creates hidden form input(s)                 | ✓      | `form.spec.ts`               | `form.html`               |
| `value-format="json"` (default) serialization                 | ✓      | `form.spec.ts`               | `form.html`               |
| `value-format="text"` serialization                           | ✓      | `form.spec.ts`               | `form.html`               |
| `value-separator` + initial value submitted + `el.value` get/set | ✓    | `form.spec.ts`, `default-value.test.ts` | `form.html`   |
| `el.options` live after build (core `getLiveValue`)           | ✓      | `default-value.test.ts`      | —                         |
| `value-format="array"` (multiple hidden inputs)               | ✓      | `form.spec.ts`               | `form.html`               |
| `getValueFormatCallback` overrides serialization              | ✓      | `form.spec.ts`               | `form.html`               |
| Throwing `getValueFormatCallback`: `''` submitted, host invalid (submit blocked / `invalid`), `novalidate` submits `''`, `value-format-error` + twin, recovery, `labels['errors.valueFormat']` | ✓ | `form.spec.ts`, `default-value.test.ts` | — |
| Form `reset` restores `value` (or clears without them); no events; JS selection doesn't rewrite the attribute (formAssociated + formResetCallback) | ✓ | `form.spec.ts`               | `form.html`               |
| Labels (core): `<label for>` / wrapping `<label>` click focuses the combobox input (and opens the dropdown, like Tab); the label text / host `aria-label` is the combobox's accessible name; unlabelled keeps its own (`Search…`); label removed → own name back; disabled host: no focus | ✓ | `form.spec.ts` | `form.html` |

## 12. Tooltips

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `enable-badge-tooltips` shows badge tooltip on hover          | ✓      | `tooltips.spec.ts`           | `tooltips.html`           |
| `getBadgeTooltipCallback` custom tooltip content              | ✓      | `tooltips.spec.ts`           | `tooltips.html`           |
| Remove-button tooltip                                         | ✓      | `tooltips.spec.ts`           | `tooltips.html`           |
| `badge-tooltip-placement` / `-delay` / `-offset`              | ✗      |      |         |
| Tooltips use `position:fixed` (escape overflow)               | ✓      | `tooltips.spec.ts`           | `tooltips.html`           |
| `--ms-tooltip-width` / `-min-width` / `-max-width` (+ option twins) take effect | ✓ | `tooltips.spec.ts`           | `tooltips.html`           |
| Clipped field text: ellipsis + full-text hover tooltip; none when it fits / widened / focused-open; kept disabled; count placeholder | ✓ | `input-overflow.spec.ts` | `input-overflow.html` |

## 13. Custom rendering

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `renderOptionContentCallback` custom option markup            | ✓      | `custom-rendering.spec.ts`   | `custom-rendering.html`   |
| `renderBadgeContentCallback` custom badge markup              | ✓      | `custom-rendering.spec.ts`   | `custom-rendering.html`   |
| `renderSelectedItemContentCallback` (popover items)           | ✗      |      |         |
| `getSelectedDisplayCallback` (single-select display)          | ✓      | `custom-rendering.spec.ts`, unit `selected-display.test.ts` | `custom-rendering.html` |
| `getBadgeClassCallback` adds custom classes                   | ✓      | `custom-rendering.spec.ts`   | `custom-rendering.html`   |
| `getSelectedItemClassCallback` adds classes in popover        | ✗      |      |         |
| `customStylesCallback` injects styles into Shadow DOM         | ✓      | `custom-rendering.spec.ts`   | `custom-rendering.html`   |
| `iconMember` / `subtitleMember` rendered in options           | ✓      | `custom-rendering.spec.ts`   | `custom-rendering.html`   |
| render ctx `labels` / `isReadonly` / `isDisabled` re-run in place (labels, readonly, disabled, page locale; open + search kept) | ✓ | `custom-rendering.spec.ts` | `custom-rendering.html` |
| Icon strings via core `renderIcon` (markup / built-in mask / class list `<i class="ms__icon …">` / text); element `renderIconCallback` beats the page hook, `null` falls through, built-ins never reach a hook; live hook change re-renders; action-button icons + `ctx.item` | ✓ | `icons.spec.ts` | `icons.html` |
| ms's own icons by name (C-CA-42): `MS_ICONS` glyph defaults sized by their slot; `el.icons` (property + JSON attribute) replaces one in place (state kept), a built-in name as value, unset restores; page-wide `window.components.icons` (`web-multiselect.<name>` first), element beats page | ✓ | `icons.spec.ts` | `icons.html` (`#ms-own`) |
| Element `translateCallback` beats the page-wide `window.components.locale.translateCallback`; `null` falls through; instance `labels` beat both; a change rebuilds (selection kept) | ✓ | `labels.spec.ts` | `labels.html` |

## 14. Counter badge (in input)

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `show-counter` displays count next to toggle                  | ✓      | `counter.spec.ts`            | `counter.html`            |
| Counter click opens selected-items popover                    | ✓      | `counter.spec.ts`            | `counter.html`            |
| Selected-items popover closes on an outside click / Escape / another overlay opening (core overlay tree); the counter toggles it | ✓ | `counter.spec.ts` | `counter.html` |
| `getCounterCallback` formats count text (i18n)                | ✓      | `counter.spec.ts`            | `counter.html`            |
| `show-clear` ✕ appears only while something is selected       | ✓      | `clear-button.spec.ts`       | `clear-button.html`       |
| Clicking ✕ wipes the selection and fires one `change`         | ✓      | `clear-button.spec.ts`       | `clear-button.html`       |
| ✕ single-select clears value + input; absent without opt-in   | ✓      | `clear-button.spec.ts`       | `clear-button.html`       |

## 15. Events & API

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `select` event with full detail                               | ✓      | `events-api.spec.ts`         | `events-api.html`         |
| `deselect` event with full detail                             | ✓      | `events-api.spec.ts`         | `events-api.html`         |
| `change` event fires once per bulk operation                  | ✓      | `events-api.spec.ts`         | `events-api.html`         |
| `onSelect` / `onDeselect` / `onChange`      | ✓      | `events-api.spec.ts`         | `events-api.html`         |
| `selectedValues` setter populates selection (no setter today) | ✗      |      |         |
| `options` setter replaces options                             | ✓      | `events-api.spec.ts`         | `events-api.html`         |
| `updateOptions(partial)` updates without rebuilding DOM       | ✗      |      |         |
| Attribute changes update without losing selection             | ✓      | `events-api.spec.ts`         | `events-api.html`         |
| `open()` from a consumer click opens and stays open           | ✓      | `open-close-api.spec.ts`     | `open-close-api.html`     |
| `close()` / `toggle()` drive the dropdown                     | ✓      | `open-close-api.spec.ts`     | `open-close-api.html`     |
| `isOpen` property get/set                                     | ✓      | `open-close-api.spec.ts`     | `open-close-api.html`     |

## 16. Sizing & theming

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `--ms-rem` scales the whole component                         | ✓      | `theming.spec.ts`            | `theming.html`            |
| Individual `--ms-*` variable overrides                        | ✓      | `theming.spec.ts`            | `theming.html`            |
| `--base-*` theme variables flow through                       | ✓      | `theming.spec.ts`            | `theming.html`            |
| `--base-hover-bg` drives `--ms-primary-bg` (option hover)     | ✓      | `theming.spec.ts`            | `theming.html`            |
| Focus marks use `--ms-focus-color` (a navy accent's field border + option ring lifted to 3:1 on a dark page) | ✓ | `dark-mode.spec.ts` | `dark-mode.html` |
| `customStylesCallback` injects valid Shadow-DOM styles        | ✓      | `custom-rendering.spec.ts`   | `custom-rendering.html`   |
| `custom-styles` / `customStyles` / `getCustomStylesCallback` + page-wide `window.components['web-multiselect'].customStyles` | ✓ | `custom-styles.spec.ts` | `custom-styles.html` |
| An `@import` in custom CSS applies and is linked once in `<head>` (fonts), released when cleared (core rc20) | ✓ | `custom-styles.spec.ts` | `custom-styles.html` + `custom-styles-import.css` |

## 17. RTL

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `dir="rtl"` flips layout                                      | ✓      | `rtl.spec.ts`                | `rtl.html`                |
| Direction is the effective CSS `direction` (core `isRtl`): nested `dir="ltr"` stays LTR, CSS `direction: rtl` counts | ✓ | `rtl.spec.ts` | `rtl.html` |
| Badge X position correct in RTL                               | ✗      |      |         |
| Dropdown alignment correct in RTL                             | ✗      |      |         |

## 18. Logging

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `setLogLevel` propagates to child loggers (no reload needed)  | ✓      | `logging.spec.ts`            | `logging.html`            |
| `setCategoryLevel('UI', ...)` normalizes bare names           | ✓      | `logging.spec.ts`            | `logging.html`            |
| Default level is silent; persisted level survives reload      | △      | `logging.spec.ts`            | `logging.html`            |
| `show-debug-info` removed (not observed, no debug panel)      | ✓      | `logging.spec.ts`            | `logging.html`            |

## 19. Upgrade, real data, example site

| Feature                                                       | Status | Spec | Fixture |
| ------------------------------------------------------------- | :----: | ---- | ------- |
| `value` / `options` assigned before the element is defined are applied (core rc20 replay) | ✓ | `pre-upgrade.spec.ts` | `pre-upgrade.html` |
| `el.options = …; el.setSelected(…)` synchronously (no init throw) | ✓ | `sync-imperative.spec.ts` | `sync-imperative.html` |
| Full ISCO-08 tree (619 groups): virtual scroll, leaves-only, breadcrumb badges | ✓ | `tree-isco.spec.ts` | `tree-isco.html` |
| External FlexSearch `searchCallback` (flat + tree)             | ✓      | `external-search.spec.ts`    | `external-search.html`    |
| Every example page loads cleanly; Builder playground wiring    | ✓      | `examples.spec.ts` (the only spec on `examples-*.html`) | — |
