# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0-rc05] - 2026-11-27

### Added — virtual scroll for grouped lists (2026-12-05)
- Groups no longer turn `enable-virtual-scroll` off (the v1 limitation since 2025-11; a grouped list rendered every
  option). The virtual list's rows are each group's header followed by its members, in the standard render's order;
  a header row is `--_ms-option-height` tall (`virtual-scroll-item-height`) and keeps the count chip,
  `renderGroupLabelContentCallback` and the `group-select-mode="cascade"` checkbox. A later group's header draws the
  group divider (`.ms__group-label--divided`, `--ms-group-border-top`).
- The keyboard highlight moves by option, so it steps over header rows. `scrollToGroup()` scrolls to the header row
  (it scrolled to the group's first option; `beforeScrollCallback` now gets `option: null` + `group`, as in the
  standard render); `scrollToIndex()` / `scrollToValue()` and the keyboard / open / navigate-mode reveals map the
  option index to its row.
- Below `virtual-scroll-threshold` with virtual scroll enabled, group headers are pinned to the same row height as the
  options already were (`.ms__options--fixed-height`), so the list doesn't jump as a search crosses the threshold.
- Docs: `docs/usage.md` `scrollToGroup` row, `docs/examples.md` virtual-scroll limitations; VS03 demo; e2e
  `virtual scroll with groups` (`test/virtual-scroll.html` `#vs-grouped`).

### Fixed — `open()` then `scrollTo*()` lands on the requested option (2026-12-05)
- A single-select with a value reveals its selected option a frame after opening; `el.open(); el.scrollToValue(v)` scrolled
  to `v` first, and that late reveal then pulled the list back to the selection (`beforeScrollCallback` saw `api`, then
  `open`). An explicit `scrollToIndex()` / `scrollToValue()` / `scrollToGroup()` now cancels the pending reveal. Seen in the
  BU10 demo (open + jump to Item 40 landed on Item 25).
- Virtual scroll, a list opened before: the render's deferred `setItems()` (it resets the scroll to 0) ran after the
  jump and threw it away — the late reveal above used to hide that. A jump now waits for that frame. BU10 gains a
  virtual single-select (500 options) with `scrollToValue` / `scrollToIndex` buttons next to the plain list.

### Fixed — a blocked submit focuses the search input (2026-12-03)
- When `getValueFormatCallback` threw, the field turned invalid without naming its control, so a blocked submit tried to
  focus the host (Chromium: "An invalid form control … is not focusable") and showed no validation bubble. The engine now
  hands its input to the validity call (core `setFormatError(…, anchor)`), like the required and count rules already did.

### Internal — core `^1.0.0` (npm) and devkit `^1.0.0-rc21` (2026-12-03)
- `@keenmate/web-components-core` → `^1.0.0`, the first stable core, tested through a local link during the final audit.
  devkit `^1.0.0-rc21`: e2e tests that provoke an error now name it (`expectConsoleErrors` / `expectPageErrors`)
  instead of tolerating it; `kmwc sync` refreshed the generated Makefile and the CLAUDE.md devkit block.

### Changed — BREAKING: `collapse-badges-below` is removed — core's responsive `container` axis does it (2026-12-01)

- The `collapse-badges-below` attribute / `collapseBadgesBelow` property is gone (with its own-size watch), no alias —
  core's responsive `container` axis (the picker's own width, the way every Keenmate component does it; web-daterangepicker
  dropped `compact-below` the same way). Before: `collapse-badges-below="360"`. After:
  `responsive='{"container":{"<360":{"badgesDisplayMode":"count"}}}'` (core 1.0.0 px key — a line of the picker's own;
  `'>=N'` is the other side). The named bucket `{"container":{"narrow":…}}` follows the shared line
  `--base-container-narrow` (480px by default, read at the element, so a sidebar can move it for everything inside). The override never reflects; widening restores your `badges-display-mode`; a picker that starts narrow
  renders collapsed from the first build. Examples RS06–RS09 and the docs show the rule; e2e on `test/container-rule.html`.

### Changed — BREAKING: `configureBreakpoints` is no longer re-exported (2026-12-01)

- Core 1.0.0 replaced `configureBreakpoints(map)` with the page setting `window.components.breakpoints = map`
  (`null` = back to the `--base-breakpoint-*` tokens), next to `window.components.motion` / `locale`. The re-export
  is gone with it, no alias. Upgrade: `configureBreakpoints({ mobile: 640, desktop: Infinity })` →
  `window.components.breakpoints = { mobile: 640, desktop: Infinity }` (may be set before the component loads).
  New in the same core: `window.components.os = 'windows' | 'macos' | … | 'auto'` sets the OS that shortcut labels
  and `Mod` follow.
- `setThemeMode` / `getThemeMode` are no longer re-exported: core 1.0.0 made the forced theme the page setting
  `window.components.theme = 'dark' | 'light' | 'auto'`. Upgrade: `setThemeMode('dark')` →
  `window.components.theme = 'dark'`; `getThemeMode()` → `window.components.theme`. `getThemeContext` /
  `observeThemeContext` stay re-exported.

### Changed — BREAKING: the `@deprecated` `MultiSelectOption` type is removed (2026-12-01)

- The legacy `MultiSelectOption` interface (deprecated, never used by the component) is no longer exported, no alias.
  Options are your own type — the element is generic over it (`MultiSelectElement<T>`, `MultiSelectConfig<T>`,
  `ChangeEventDetail<T>`, …). Upgrade: replace `MultiSelectOption` with your own interface
  (`{ value; label; icon?; subtitle?; group?; disabled? }` matches the default members). Type-only, no runtime change.

### Changed — the match jump is core `Mod+↓` / `Mod+↑` (2026-12-01)
- Navigate mode's "jump to the next / previous match" is matched by core `matchesShortcut(e, 'Mod+ArrowDown' /
  'Mod+ArrowUp')` — ⌘ on Apple, Ctrl elsewhere, the one shortcut syntax — instead of a raw `ctrlKey || metaKey`. The
  other platform's modifier (⌘/Win on Windows / Linux, Ctrl on a Mac — both OS shortcuts) and extra modifiers
  (Ctrl+Shift+↓) now just step a row. Docs say "Ctrl / ⌘" throughout.

### Internal — small cleanups (2026-12-01)
- The phone sheet's full-label reveal closes on a list scroll through core `createPopover`'s `shouldCloseOnScroll`
  instead of its own capture scroll listener (same behaviour, e2e-covered). The internal engine → element validity
  bridge is `formatValidityCallback` (was an `on*` name); stale "standalone engine" comments corrected (the engine is
  not exported from the package).

### Internal — core `^1.0.0-rc29` (2026-12-01)
- `@keenmate/web-components-core` → `^1.0.0-rc29`, the release with the label support used by the "labels" fix below. No other change.

### Added — `open-trigger`: what opens the dropdown (2026-12-01)
- New `open-trigger` attribute / `openTrigger` property (`focus` | `typing` | `manual`, default `focus`) — the same name
  and values as web-daterangepicker. `focus` is today's behaviour (Tab in, a `<label>` click, a click on the input, the
  chevron, ↓ / Enter, typing). `typing`: focus, a label click and a click on the input don't open it (a click just
  places the caret, it no longer toggles); a typed search term does, and so do the explicit open gestures — the
  chevron and ↓ / Enter (with `enable-search="false"` they're the only way in). `manual`: only deliberate acts open
  it — `open()` / `toggle()` / `isOpen = true` and ↓ / Alt+↓ / Enter in the input (a keyboard user is never locked
  out); focus, a label click, a click and typing don't, and the chevron — which reads as "click to open" — is hidden. Closing is unchanged. Live (no rebuild). In the phone fullscreen sheet, `typing` opens on the first
  character and the typing continues in the sheet's search field (focused, whatever `fullscreen-autofocus` says).

### Fixed — labels reach the control (2026-11-30)
- A `<label for>` / wrapping `<label>` click now focuses the combobox input (which opens the dropdown, the same as
  tabbing in), and the label text (or the host's `aria-labelledby` / `aria-label`) is the input's accessible name —
  before, the click did nothing and screen readers announced the placeholder ("Search…"). Via core rc29 (form-associated
  hosts forward the label to the validity anchor).

### Changed — focus marks readable with any primary (base-css-variables 2.3.0) (2026-11-29)
- New `--ms-focus-color` (= `--base-focused-outline-color`, else the contract's formula on `--ms-accent-color`: the
  accent moved toward white / black just far enough for 3:1, so a navy primary's dark-mode ring goes from ~1.4:1 to
  ~5.8:1) + `--ms-focus-outline` / `--ms-focus-outline-offset`. Every keyboard-focus mark draws with it instead of the
  raw accent: the field (`--ms-input-border-focus` + `--ms-input-box-shadow-focus`, now a solid ring — border + ring =
  one 2px line, no 5% halo; the fullscreen search too), the focused option ring (2px, was 1px), the badge / count ✕
  ring (`--ms-badge-remove-box-shadow-focus`, was 50% accent), the checkbox, and the sheet close
  (`--ms-sheet-close-focus-color` unset → `--km-sheet-close-focus-color` → `--ms-focus-color`).
- The action buttons, the input ✕, the option info button, the sheet search clear / mode toggle and the popover close
  get a `:focus-visible` mark (`--ms-focus-outline`, inset) instead of the browser default.
- `@keenmate/base-css-variables` devDependency `^2.3.0`. The standalone `--ms-accent-text-color` fallback follows
  the contract's new 4.5:1 limit (`--base-primary-text-color`), so badge text / add-new / info icon match with and
  without the contract (a navy accent's dark-mode text goes from ~2.5:1 to ~6:1).

### Changed — the input's ✕ hugs its glyph and matches the toggle chevron (2026-11-28)
- `--ms-input-clear-icon-size` now defaults to `var(--ms-toggle-icon-size)` (1.6rem, was 1.4rem), so the ✕ reads at
  the chevron's weight; `--ms-input-clear-size` defaults to the glyph + 0.4rem (20px, was a fixed 2.4rem / 24px box),
  leaving a small hover rim instead of ~11px of empty space beside the ✕ in narrow fields. Both variables still
  override independently. The count-clear / badge-remove ✕s keep their own variables.

### BREAKING — `renderSelectedContentCallback` → `getSelectedDisplayCallback` (2026-11-28)
- The single-select display callback returns plain text (it becomes the input value), so it is a `get*` callback
  (rulebook C-CA-35: `render*` = markup, `get*` = text; sibling of `getBadgeDisplayCallback`). Its ctx type
  `SelectedContentRenderContext` → `SelectedDisplayContext`. No alias: rename the property and the type import.

### Added — long field text: ellipsis + a tooltip with the full text (2026-11-28)
- Text too long for the field (the single-mode selection / `getSelectedDisplayCallback` text, the closed count
  summary) ends in `…` (`text-overflow: ellipsis`) while the field isn't focused; focused, it scrolls as before.
- Hovering a clipped field shows the full text in a tooltip (the badge-tooltip look, `--ms-tooltip-*`; top, 6px,
  300ms show delay — the same as web-daterangepicker). None when the text fits, while the dropdown is open, while the
  input is focused (typing), in the phone sheet or on a no-hover device; kept on `disabled` / `readonly`. The clip is
  checked at every show, so a value / display / width change needs no observer.

### Added — the sheet close button follows `icons` (core 1.0.0-rc28 `createSheetHeader({ host })`) (2026-11-28)
- The phone dropdown sheet's ✕ is the icon `close` and the selected-items sheet's ✕ draws `closePopover` (core `renderIcon`): `el.icons` / `window.components.icons` / the icon hooks replace it;
  unset → the same built-in ✕ as before (the `--*-sheet-close-icon` variable still applies).

### Added — `renderLoadingCallback` ctx gets `labels` / `isReadonly` / `isDisabled` (core 1.0.0-rc28) (2026-11-28)
- The loader hook (instance and page-wide `window.components.renderLoadingCallback`) now receives the same render state as
  every other render callback: `ctx.labels.text(key)` / `.html(key)`, `ctx.isReadonly`, `ctx.isDisabled` (the effective
  state). Core `renderLoader()` requires them (core decision 7 of the final audit).

### Internal — core 1.0.0-rc28 option renames (rulebook D-NC-26 revised) (2026-11-28)
- Core option fields renamed in core rc28 (`on*` = an event, `*Callback` = the component relies on it): `createAsyncRunner` `onLoadingChange` / `onError`, `anchor` `onPlaced` / `onPositionDrift`, `createPopover` `onClose`, `animateOut` `afterExitCallback`. No behaviour change.

### Changed — built on core ^1.0.0-rc27 (2026-11-27)
- `@keenmate/web-components-core` `^1.0.0-rc27`: core's renamed internal verbs (`runAction`'s `emitAction` option is
  now `dispatchAction`; no consumer-facing change), and built-in icon names (`check`, `close`, … through
  `icon-member` / the `icons` map) now draw on a page without `base-css-variables` (core ships the contract glyphs as
  fallbacks).
- `@keenmate/base-css-variables` `^2.2.0`: without pure-admin the component now renders at its intended size (the
  contract's `--base-rem` is 10px, was 1rem → 1.6× too big); the `--base-rem` contract allowance is removed.

### Internal
- Private method and option names follow the rulebook's verbs (D-NC-30 / C-NC-16): no `notify*` / `sync*` / `apply*`
  internally (e.g. `applyScrollIntoContainer` → `scrollIntoDropdown`, the sheet exit's `finish` → `complete`, the
  `anchor()` flag `applyMaxWidth` → `shouldCapMaxWidth`). No public API change.
- Dev tooling: `@keenmate/web-components-devkit` `^1.0.0-rc15` (accent colour from the devkit registry, `social.png`
  link-preview card on the example pages).
- Dev tooling: `@keenmate/web-components-devkit` `^1.0.0-rc16` (CSS-variable controls, value readouts and the resize
  frame on the example pages).
- `registerComponent('web-multiselect', MultiSelectElement, …)` without the `as unknown as CustomElementConstructor`
  cast (core's signature accepts the class as is).
- Dev tooling: `@keenmate/web-components-devkit` `^1.0.0-rc17`; the e2e suite follows the rulebook's `testing.md`:
  `e2e/fixtures.ts` extends the devkit's base test (its page-error guard replaces ours), every `test/*.html` page calls
  `markFixtureReady()` and keeps its hooks under `window.fixture` (was `window.__*`), specs open pages with
  `loadFixture()`, `dark-mode.spec.ts` uses the devkit's contrast helpers, and each remaining sleep says what absence it
  proves. Touch-only specs are `*.touch.spec.ts` on the preset's `touch-chromium` / `touch-webkit` projects (were
  `mobile` / `mobile-webkit`); `test:e2e` runs `chromium` + `touch-chromium`; `test:e2e:all` no longer caps workers
  (the dev server binds `127.0.0.1`).

### Docs (2026-11-28)
- README / `docs/theming.md` / `THEMING.md` name `@keenmate/base-css-variables` 2.3.0 (was 2.0). README browser floor:
  Chrome / Edge 123+ (`light-dark()`; it said 119+).
- `docs/accessibility.md`: Tab describes `tab-behavior` (the focused option is committed first in single-select by
  default); the search-mode toggle's `aria-label` is translatable (`ariaLabels.switchTo*Mode`), not English-only.
- `ai/*.txt`: the option row flag is `ctx.isOptionDisabled` (`ctx.isDisabled` is the component's own state since
  rc04); the made-up `scroll-near-bottom` event and the nested `role="option"` examples are gone.

## [3.0.0-rc04] - 2026-11-24 [PUBLISHED]

### Internal — floating panel sizing through core anchor options (CONSOLIDATED §8 (T)) (2026-11-23)
- The `dropdown-max-width` cap is core `anchor({ maxWidth: { padding: 8, cap } })` (`min(cap, available)`) instead of
  ms re-writing `max-width` in `placedCallback` every frame. The cap is read when the dropdown opens (a change while it
  is open applies on the next open).
- The field width (`--_ms-input-current-width` on the host, the default of `--ms-dropdown-width`) is published by core
  `referenceWidthVar` before every computation instead of ms's own `beforeComputeCallback` write (now the rendered
  width, `getBoundingClientRect`, not the rounded `offsetWidth`).
- `clearFloatingInlineGeometry()` → `clearFloatingMinWidth()`: on a floating → fullscreen switch core already puts back
  the position / left / top and the max-width it wrote; only ms's own `dropdown-min-width` write is cleared.

### Added — render callbacks get `labels` / `isReadonly` / `isDisabled` and re-run in place when they change (2026-11-23)
- Every render / display callback's ctx (`MultiSelectRenderContext`, the web-treeview shape) carries `labels` (core
  `createLabelsView`: `ctx.labels.text(key, params)` / `ctx.labels.html(key, params)` — instance `labels` → the
  `translateCallback`s → page-wide labels → English), `isReadonly` and `isDisabled` (the effective state, a disabled
  `<fieldset>` included): `renderOptionContentCallback`, `getOptionTooltipCallback`, `renderBadgeContentCallback`,
  `renderBadgeCallback`, `renderSelectedItemContentCallback`, `renderSelectedContentCallback`,
  `renderGroupLabelContentCallback`, `getBadgeDisplayCallback`, `getBadgeClassCallback`, `getSelectedItemClassCallback`,
  `getBadgeTooltipCallback`, `getRemoveButtonTooltipCallback`, `getCounterCallback`, `getCountLabelCallback`,
  `getAddNewTextCallback` (+ `beforeAddCallback`, same `AddContext`). `renderLoadingCallback` keeps core's
  `LoaderRenderContext` (its `label` is already the resolved text).
- A change of `labels`, `locale`, `translateCallback`, the page-wide `window.components.locale`, `isReadonly` or the
  effective disabled state re-runs the rendered callbacks IN PLACE. **A `labels` / `locale` / `translateCallback` /
  page-wide locale change no longer rebuilds the picker**: the texts built once (inline clear, search hint — created /
  removed as its label turns non-empty / empty — placeholders, the phone sheet's controls, the selected-items popover)
  re-resolve where they are; the selection, the search term, an open dropdown and its scroll are kept. A disabled flip
  now re-renders the list + badges too (before, only the interaction state changed).
- **BREAKING:** `OptionContentRenderContext.isDisabled` (the ROW's disabled flag) is now `isOptionDisabled`;
  `ctx.isDisabled` is the component's effective disabled state, the same field every Keenmate component's render ctx
  has. `SelectedContentRenderContext` is an interface now (was an alias of `ItemContext`).
- Docs: `docs/examples.md` custom rendering (ctx list + the shared render ctx), `docs/usage.md`; example card CR12
  (`examples-custom-rendering.html`). e2e `custom-rendering.spec.ts`: readonly / labels / disabled / page-wide locale
  update the output in place (same input element, selection kept), a labels change keeps an open dropdown + its search;
  unit `placeholder.test.ts` (labels in place, hint created / removed).

### Changed — the phone sheets animate out; the dropdown sheet header is core's (W3) (2026-11-23)
- **Closing a phone sheet** (the fullscreen dropdown and the fullscreen selected-items popover — ✕, Escape, Back, a
  pick that closes, `el.close()`) now plays core's exit animation (`animateOut` with `km-sheet--closing`: the motion
  tokens, inert while it runs) instead of vanishing; `motion="none"` / OS reduced motion close it at once. The modal
  session (inert page, focus return) still ends at once. Reopening mid-exit shows a fresh sheet immediately.
- The dropdown sheet's header is built by core `createSheetHeader({ content, closeLabel, closeCallback })` (the search
  field is its content) instead of ms's own header / ✕ DOM — same classes (`km-sheet-header ms__fullscreen-header`,
  `km-sheet-close ms__fullscreen-close`) and layout. The selected-items popover keeps one header that switches between
  the floating and the sheet look.
- e2e (mobile): `presentation.spec.ts` header structure, closing animation, `motion="none"`, reopen mid-exit;
  `search.spec.ts` selected-items sheet closing animation.

### Added — ms's own icons have names: the `icons` map (Q12, C-CA-42) (2026-11-23)
- **New `icons` input** (property / JSON attribute, `MultiSelectIcons`): icon overrides by name, like `labels` for
  icons. The glyphs web-multiselect draws itself now render through core `renderIcon` under a name — `toggle` (the
  chevron), `clearSelection` (inline ✕), `removeItem` (badge ✕), `closePopover` (floating selected-items popover ✕),
  `clearSearch`, `navigateMode` / `filterMode`, `prevMatch` / `nextMatch`, `showFullLabel` (phone sheet), `addNew` —
  with ms's masked glyphs as renderIcon `defaults` (`src/icons.ts` `MS_ICONS`). `el.icons = { toggle: 'fa-solid
  fa-caret-down' }` or the page-wide `window.components.icons` (`'web-multiselect.<name>'` before `'<name>'`) replaces
  one; the `renderIconCallback` hooks see the names too. Order (core rc26): markup → `icons` → `window.components.icons`
  → built-in → hooks → ms's glyphs → class names → text. A change repaints every icon in place (selection, search,
  scroll, open dropdown kept). New exported types `MultiSelectIconName`, `MultiSelectIcons`.
- Unmapped, each icon looks as before: a glyph masked from its `--ms-icon-*` token, sized by the slot's
  `--ms-*-icon-size` token (which also sizes a replacement). The chevron / pager rotations apply to a replacement too.
  The checkbox mark stays CSS (`--ms-icon-check` / `-indeterminate`).
- Markup change: the icon is now a child element of its button / slot (`.ms__toggle > .ms__glyph--toggle`, …) instead
  of the button's `::before` — custom CSS that targeted `.ms__toggle::before` & co. targets the child now.
- Docs: `docs/examples.md` → "ms's own icons", API reference, README; example card CR11. e2e: `icons.spec.ts` (default
  glyphs, `el.icons` property + attribute in place, page-wide map with the tag-prefixed key, element beats page).

### Internal — option tooltips hide on scroll through core (G9b) (2026-11-23)
- ms's own "hide option tooltips on dropdown scroll" wiring (`hideOptionTooltips()`) is gone: core `createTooltip` hides a
  hover-shown tooltip on any scroll around its target by default (`shouldHideOnScroll`), and only once the row actually
  moved (≥ 3px), so a scroll event alone no longer hides it. The dropdown's capture scroll listener stays for the label
  reveal (ms's own popup). e2e `tooltips.spec.ts` now scrolls the list's real scroller (a 10px scroll, the pointer stays
  on the row).

### Changed — text sorting follows the `locale` (core `getCollator`) (G33) (2026-11-23)
- `selected-order="label-asc"` / `"label-desc"` / `"member"` (text keys) and the tree's sibling order sort with core
  `getCollator(locale, { numeric: true })` instead of `localeCompare()` with the browser's default collation: the
  `locale` input (→ page-wide `window.components.locale` → browser) now decides the order (`cs-CZ` sorts "ch" after "h"),
  and numbers inside text sort numerically ("item 2" before "item 10"). The tree (ltree) takes the comparer from the
  element (`compare` option). Unit: `collation.test.ts`.

### Internal — the custom-CSS variable lint is core's (G26) (2026-11-23)
- The dev-mode check that warns when `custom-styles` / `getCustomStylesCallback` / the page-wide `customStyles` sets a
  `--ms-*` variable no web-multiselect style reads now runs in core `createCustomStyles({ lintCssVars })` (passed only
  under `import.meta.env.DEV`, so it stays out of the production build). Same behaviour: once per variable per element,
  with "Did you mean …?" suggestions; the message text is core's (THEME category). ms's own copy
  (`#checkCustomStyleVars`, the consumed-variables cache) is gone. e2e: `custom-styles.spec.ts` dev-mode lint.

### Internal — the engine's `data-*` dialect is gone (Q13) (2026-11-23)

- The internal engine no longer reads ~30 settings off its container's `data-*` attributes (each with its own hard-coded
  default). Those reads were dead — the element's private container never carries them — and the defaults were a second
  copy of the input table's. The engine now takes its settings from config only: the element passes every input (its
  input-table defaults included) through core `getEngineConfig()`, so there is one source of defaults (C-CA-37).
- The initial selection reaches the engine as config (`initialSelection`, element → engine wiring) instead of a JSON
  `data-default-value` written onto the container; the options list likewise comes only from config (the container's
  `data-options` read is gone — the element's `data-options` attribute is parsed by the element, unchanged).
- No consumer-facing change: attributes, properties and events are unchanged (the engine is not exported since rc04).
  `MultiSelectConfig` (exported type) gains the engine-wiring member `initialSelection`, kept out of the element's config type.

### Changed — the phone sheets are modal, in core's full-screen frame (2026-11-23)
- **Both phone sheets (the fullscreen dropdown and the fullscreen selected-items popover) run through core
  `startModalSession`** (rulebook C-CA-19): `role="dialog"` + `aria-modal="true"`, the page behind is `inert`, Tab cycles
  inside the sheet (in the dropdown sheet Tab no longer closes it), Escape closes it (the dropdown sheet clears a typed
  search first, like the floating dropdown), the phone Back gesture closes it, page scroll is locked, the dropdown sheet
  shrinks above the soft keyboard, and the page's open dropdowns / popovers / menus are dismissed when it opens. A keyboard
  close returns focus to the control's input (without reopening); a touch close / Back leaves focus alone, so the soft
  keyboard stays down. A sheet opened by a press (the input / chevron `mousedown`) swallows that tap's trailing click
  (core ghost-click guard, C-CA-23). Replaces ms's own scroll lock / `claimBackEntry` / keyboard-inset wiring.
- **The sheet frame is core's `.km-sheet`** (`SHEET_CHROME_CSS`, SPEC §12.29) instead of ms's own `position: fixed` /
  100dvw × 100dvh / safe-area / modal-tier rules — same geometry, plus core's slide-in (motion tokens; instant with
  `motion="none"` / reduced motion). `--ms-fullscreen-bg`, `--ms-fullscreen-text-color` and `--ms-z-index-fullscreen` keep
  working (mapped onto core's `--_km-sheet-bg` / `-color` / `-z-index`); unset, a page-wide `--km-sheet-*` now applies.
- The "sheet trapped by a transformed ancestor" warning is core's (once per instance, on the first sheet); its text
  changed to core's `the full-screen sheet is trapped in <tag#id> (…)`.
- e2e: `presentation.spec.ts` "the phone sheet is modal" (viewport cover, inert page, Tab trap, Escape → focus back,
  Back / ✕ leave focus), `search.spec.ts` selected-items sheet modal; `fullscreen-containing-block.spec.ts` follows the
  core warning.

### Changed — built on core `1.0.0-rc26` (the naming release) (2026-11-23)
- `@keenmate/web-components-core` → `^1.0.0-rc26`; adopts core's final v1 names: `fitToVisibleViewport`
  (was `observeKeyboardInset`), `observeTextInput` (was `onTextInput`), `RenderLoadingCallback` (was
  `RenderLoaderCallback`), `getEngineConfig()` (was `engineConfig()`), `escapeHtml` from the main entry (was
  `/search`), and the `*Callback` option fields (`objectTermCallback`, `loadingChangeCallback` / `errorCallback`,
  `driftCallback`, `placedCallback`, `closeCallback`, `doneCallback`, `appliedCallback`). Internal only.
- **BREAKING: `el.setAttributes({ … })` is now `el.setProperties({ … })`** — the batched typed-property write is
  core's `BlissElement` method, renamed in core rc26; same arguments, same single update, same returned
  rejections, no alias. Docs, tests and the release notes follow.

### Added — `required` + count constraints through core validity (C-CA-41) (2026-11-22)
- **`required` / `isRequired`** (`toBool('presence')`, reflects, like native): while nothing is selected the host is
  invalid — `validity.valueMissing`, `:invalid`, the form won't submit (unless `novalidate`), a submit attempt /
  `reportValidity()` shows the browser bubble at the control's input. Core (rc25, SPEC §6.6) owns the flag, plus
  `aria-required` on the internals and `:state(required)`; the element implements `isValueEmpty()` (nothing selected),
  `getRequiredMessage()` and `getValidityAnchor()`, and re-evaluates on every value change (user, programmatic, form
  reset). Readonly / disabled (own attribute or a `<fieldset disabled>`) are never missing.
- **`min-selected-count` / `minSelectedCount`** (positive integer, unset = no minimum; multiple mode only; not
  reflected, like `maxSelectedCount`): 1 … min−1 selected → `validity.rangeUnderflow`; an EMPTY selection is not
  checked (native min semantics — add `required`). A submit rule only: it blocks no pick.
- **`max-selected-count` above the limit → `validity.rangeOverflow`** — only a programmatic value gets there (user picks
  stay blocked at the limit as before). Replaces "no form validity" from the entry below.
- Count rules are separate flags (core `setValidityFlag`), so `validity` tells "empty" from "too few" / "too many";
  readonly / disabled suspend them like `valueMissing`.
- New labels (`{ctx.*}` style): `errors.required` (`Select an item.`), `errors.minSelected` (`Select at least
  {ctx.min}.`, new `MinSelectedContext` = `{ min, selectedCount, missing, count: min }`), `errors.maxSelected`
  (`Select at most {ctx.max}.`, new `MaxSelectedContext` = `{ max, selectedCount, excess, count: max }`).
- `PlaceholderContext` gains `minSelectedCount` and `missing` (both null without a minimum); `ctx.count` = `missing`
  while the minimum isn't met, else `remaining` with a max, else `selectedCount` (`missing` is `0` once the minimum is
  met, so it suits `errors.minSelected` better than an always-visible placeholder).
- Example page: data-api API11 "Required + validation" (a form, the native bubble on submit, a live
  `validity` / `validationMessage` line). Docs: usage guide "Required and validation", accessibility guide; e2e
  `required-validity.spec.ts` (fixture `test/required-validity.html`), unit `required-validity.test.ts`; CEM regenerated.

### Added — `maxSelectedCount`: a limit on user picks (2026-11-22)
- **`max-selected-count` / `maxSelectedCount`** (positive integer, unset = no limit; multiple mode only — single mode
  ignores it; not reflected, like the other numeric inputs). At the limit every unselected option is not selectable by
  the user — click, Enter / Space, a group checkbox, "add new" (the prompt hides), `controller.selectValue()` /
  `toggleValue()` — and renders `aria-disabled="true"` + `ms__option--limit` (styled like a disabled option through the
  existing `--ms-disabled-opacity` / `--ms-option-disabled-bg`; still reachable with the arrow keys, the focus outline
  kept). Deselecting frees a slot. **Select All (and a group checkbox) picks only up to the limit, in display order**;
  the `select-all` button is disabled at the limit. A cascade tree counts the emitted values (`selectedValue`): a node
  toggle whose projection would pass the limit is blocked, Select All stops before it.
- Reaching the limit by a user pick is announced once through core `announce()` — new label `messages.limitReached`
  (`Limit reached: {ctx.max}`, ctx `LimitContext` = `{ max, selectedCount, count: max }`).
- **A programmatic value is not truncated** (`el.value`, `setSelected()`, the `value` attribute — the app's call);
  lowering the limit below the current selection keeps the selection and only blocks adding. No form validity.
- `PlaceholderContext` gains `maxSelectedCount` (null without a limit) and `remaining` (null without one); with a limit
  `ctx.count` = `remaining` — `labels: { 'placeholders.search': 'Select up to {ctx.remaining} more' }`, plurals via
  `translateCallback` on `params.ctx.count`. Example page: localization LO07–LO09 (the instance label, Czech plurals
  with `Intl.PluralRules('cs')`, the element's own `translateCallback` at the limit). Docs: usage guide "Selection
  limit", accessibility guide, README What's New, release notes; e2e `max-selected-count.spec.ts`, unit
  `max-selected-count.test.ts`; CEM regenerated.

### Changed — BREAKING: label templates read the text's context (`{ctx.*}`, `ctx.count`) (2026-11-22)
- **BREAKING: every dynamic label passes its text spot's context as `{ ctx }`** (core rc25 dotted-path labels,
  rulebook D-NC-24) — templates read `{ctx.<path>}`, numbers locale-formatted, values in HTML labels escaped; a
  `translateCallback` gets the context raw as `params.ctx`. The context is the SAME object the spot's callback gets:
  `labels.selectedCount` / `labels.moreCount` / `ariaLabels.removeHiddenItems` / `tooltips.removeHiddenItems` →
  `CounterContext` (`getCounterCallback`); `ariaLabels.groupSelected` → `CountLabelContext` (`getCountLabelCallback`);
  `labels.addNew` / `messages.addNewPending` → `AddContext` (`getAddNewTextCallback`); `ariaLabels.removeItem` /
  `tooltips.removeItem` → new `RemoveItemContext` (the badge context + `displayValue`; `getRemoveButtonTooltipCallback`
  gets it too); `headers.selectedPopover` → new `SelectionCountContext`; `tooltips.andMore` → new
  `CounterTooltipContext`; `labels.matchPosition` / `labels.matchCount` → new `MatchCountContext`; every
  `placeholders.*` key → new `PlaceholderContext` (`key`, `searchMode`, `isOpen`, `selectedCount`, `totalCount`).
  No aliases for the old `{count}` / `{item}` / `{value}` / `{position}` / `{total}` templates.
- **`ctx.count` = the number the text's noun agrees with** (for an i18n library's plurals:
  `i18next.t(key, { ...params, count: params.ctx?.count })`): the selection (`selectedCount`) for
  `labels.selectedCount` / `headers.selectedPopover` / `ariaLabels.groupSelected` / the placeholders; the hidden items
  (`moreCount`) for `labels.moreCount` and the "+N more" remove labels; the matches (`total`) for
  `labels.matchPosition` / `labels.matchCount`; the unlisted items (`remainingCount`) for `tooltips.andMore`. No
  countable noun (add-new, remove-item) → no `count`. **BREAKING:** `getCounterCallback`'s `ctx.count` for the "+X more"
  badge is now the hidden items (was the selection — read `ctx.selectedCount`, new); `CountLabelContext` gains `count`.
- **English defaults put no plural noun after a number:** `ariaLabels.removeHiddenItems` / `tooltips.removeHiddenItems`
  `Remove {count} hidden items` → `Remove hidden items: {ctx.count}`; `labels.matchCount` `{count} matches` →
  `Matches: {ctx.count}`. **BREAKING:** `labels.matchCountOne` is removed — `labels.matchCount` covers every count
  (plurals via `translateCallback`).
- **BREAKING: the placeholder key follows the mode toggle, no layer is special:** with `show-search-mode-toggle` the
  placeholder is `placeholders.filter` / `placeholders.navigate` by mode (a set `placeholders.search` no longer pins
  one text over them — the private "was it set" check is gone, so a page dictionary / `translateCallback` behave like
  the instance `labels`); otherwise `placeholders.search`. The placeholder is recomputed on every selection change
  (open or closed — it was refreshed only while closed), mode switch, open / close and labels / locale change. The
  closed count-mode text (`badgesThresholdMode: 'count'`) is unchanged.
- Docs: usage guide "Labels (i18n)" (the `{ctx.*}` rule, the per-key context table, the i18next bridge), README
  What's New, release notes, accessibility guide, example pages; CEM regenerated.

### Changed — runtime CSS variables are private (2026-11-22)
- **BREAKING:** the four custom properties the component writes from JS as internal state are now private
  (`--_ms-*`, the core `--_km-*` convention): `--ms-input-current-width` → `--_ms-input-current-width` (the live field
  width, published on the host each positioning frame), `--ms-option-height` → `--_ms-option-height` (the virtual-scroll
  row height, from `virtual-scroll-item-height`), `--ms-badge-height-virtual` → `--_ms-badge-height-virtual` (the
  virtual selected-popover row height, from `badge-height`), `--ms-tree-depth` → `--_ms-tree-depth` (a tree row's
  indent depth). None was a knob — JS overwrote any value a consumer set — and none is in the variable manifest; the
  public knobs stay (`--ms-dropdown-width` / `--ms-selected-popover-width` still default to the live field width,
  `--ms-tree-indent` / `--ms-tree-base-indent`, the `virtual-scroll-item-height` / `badge-height` attributes). A
  stylesheet that READ `var(--ms-input-current-width)` (an older changelog entry suggested it for the popover width)
  drops the `var()`: both panel widths already default to the field width. No visual change (screenshots of the
  basic, virtual-scroll and tree pages + the virtual selected popover identical).
- Verified against the new core `1.0.0-rc25` tarball (full Chromium + mobile e2e, core lifecycle guard).

### Internal — base-variables sweep (C-BV-3 / C-BV-6 / C-BV-9) (2026-11-22)
- `component-variables.manifest.json`: the 31 unset-by-design knobs are marked `"input": true` — the 19 `--ms-sheet-*`
  phone sheet overrides (mapped onto core's `--_km-sheet-*` with no fallback, so the page-wide `--km-sheet-*` still
  reaches them), the hover / selected / focused colour refinements, `--ms-font-family`,
  `--ms-fullscreen-mode-toggle-icon` and `--ms-tree-indent` / `--ms-tree-base-indent` (each falls back in the rule).
- The effective sheet geometry locals (`--_ms-sheet-*`, the only `--base-*` reads in `floating.css`) moved onto
  `:host` in `variables.css`. No visual change (screenshots pixel-identical, light + dark, desktop + phone sheet).

### Changed — tooltip motion from core (2026-11-22)
- Badge and option tooltips (`.ms__badge-tooltip` / `.ms__option-tooltip`) now take their motion from core
  `createTooltip`: a short fade + slide toward the anchor on show AND on hide (was a fade-in only, then gone at once),
  timed by `--base-duration-fast` (instant under `motion="none"` / OS reduced motion), and the tooltip carries
  `data-placement`. The local `opacity` / `visibility` transition and the `--visible` rules are gone; the
  fullscreen truncated-label reveal (`.ms__option-tooltip--fullscreen`, not a core tooltip) keeps its own fade-in.

### Added — page-wide icon hook repaint (2026-11-22)
- Changing `window.components.renderIconCallback` after the picker rendered repaints the option / action-button icons
  in place (core `iconsChanged()`, rulebook C-CA-40) — selection, search term, scroll and an open dropdown are kept, so
  the page hook may load after the components.

### Docs — localization page (2026-11-21)
- `examples-localization.html` — the shared localization page (LO01–LO06: instance `labels`, page-wide dictionary,
  `translateCallback`, aria-label / tooltip twin follow, `locale` number formatting, `shouldEscapeLabels`).

### Removed — `MultiSelectEngine` export (2026-11-20)
- **BREAKING: `MultiSelectEngine` is no longer exported: it only drew the same UI without the custom element.
  Use `<web-multiselect>`** (drive it through `el.controller`; set config as properties or with
  `el.setProperties({ … })`). The config / option / context / event-detail types stay exported (rulebook C-CA-37).

### Added — `translateCallback` (2026-11-20)
- **New input `translateCallback(ctx)`** (property, `on: 'update'`, core `TranslateCallback`): this element's own label
  translator (core `/locale`). Asked for every label key this instance's `labels` did not set, BEFORE the page-wide
  `window.components.locale.translateCallback` — one multiselect needs no page setup. Gets `{ component, key, template,
  params, locale }` (full `web-multiselect.<elementType>.<name>` key, raw params); return the string, or `null` /
  `undefined` = not mine (the page-wide callback decides). A change rebuilds the picker (selection kept), like a
  `labels` change. The standalone engine reads it from its options. `TranslateCallback` / `LabelTranslateContext`
  types re-exported.

### Added — `renderIconCallback` (2026-11-20)
- **New input `renderIconCallback(name, ctx)`** (property, `on: 'update'`): this element's own icon hook (core
  `renderIcon`, SPEC §12.33). Asked for an option / action-button icon string that is not markup and not a built-in
  name, BEFORE the page-wide `window.components.renderIconCallback` — one multiselect needs no page setup. Return
  markup (`''` = no icon), or `null` / `undefined` = not mine (the page hook decides). `ctx` = `{ component,
  element, prefix: 'ms' }` + `option` (an option icon) or `item` (an action button); both hooks get it now (the
  page hook used to get no `element` / item). Changing it re-renders the icons in place.
- `.ms__icon` rule (`flex: none`, font size inherited) so an icon-font `<i>` sits like the masked built-in glyph.

### Changed — the core icon order (2026-11-20)
- **BREAKING: a one-word icon that is NOT a built-in name is now an icon-font class, not a mask** (core rc25).
  Option `icon` / `getIconCallback` / action-button `icon` strings resolve: markup (`<…`) → raw; a built-in name
  (`check`, `close`, `settings`, `delete`, … — core `BUILT_IN_ICON_NAMES`, the `--base-icon-*` glyphs) → masked
  `.km-icon`, never sent to a hook; the element's `renderIconCallback`, then the page-wide one; ASCII class names
  → `<i class="ms__icon fa-solid fa-flag" aria-hidden="true">`; anything else → escaped text. Before, `'star'`
  rendered a `--base-icon-star` mask; now it renders `<i class="ms__icon star">`. Use a built-in name, markup, or
  map the name in `renderIconCallback`.

### Changed — label keys are flat `<elementType>.<name>` (2026-11-19)
- **BREAKING: every `labels` key is renamed** to the core `/locale` shape (rulebook D-NC-24): a flat
  `<elementType>.<name>` key, the element type chosen by where the text is shown. A string that fed both an
  `aria-label` and a tooltip / `title` is split into an `ariaLabels.*` and a `tooltips.*` key (same English
  default). The twin pairs share `<name>`, so core `/locale` lets an unset `tooltips.x` follow a customized
  `ariaLabels.x` (and vice versa) — translating one translates both; set both only when they should differ.
  English defaults are unchanged.
- One text, one key: a control named by its visible text has no `ariaLabels.*` key and no `aria-label` — the
  `select-all` / `clear-selection` action buttons are named by `buttons.selectAll` / `buttons.clearSelection`.
  Every remaining `ariaLabels.*` key names an icon-only control (or the `[N]` group chip, whose visible text
  is not its spoken name), so no key was removed.
- **BREAKING: the page-wide dictionary is flat and keyed by the full key** —
  `window.components.locale.labels = { 'web-multiselect.messages.noResults': 'Nic' }` (the nested
  `labels: { 'web-multiselect': { … } }` shape is gone). The instance `labels` takes short keys
  (`messages.noResults`) or full ones (`web-multiselect.messages.noResults`).
- **BREAKING: the page-wide `formatLabelCallback` is now `translateCallback({ component, key, template, params, locale })`**
  (core rc25): `key` is the full key (`web-multiselect.labels.selectedCount`); return a string, or `null` /
  `undefined` = not mine. It is never asked for a key the instance set.

  | Old key | New key |
  |---------|---------|
  | `selectPlaceholder` | `placeholders.select` |
  | `searchPlaceholder` | `placeholders.search` |
  | `filterPlaceholder` | `placeholders.filter` |
  | `navigatePlaceholder` | `placeholders.navigate` |
  | `noDataPlaceholder` | `placeholders.noData` |
  | `noData` | `messages.noData` |
  | `noResults` | `messages.noResults` |
  | `searching` | `messages.searching` |
  | `addNewPending` | `messages.addNewPending` |
  | `noDisplayValue` | `labels.noDisplayValue` |
  | `searchHint` | `labels.searchHint` |
  | `addNew` | `labels.addNew` |
  | `selectedCount` | `labels.selectedCount` |
  | `moreCount` | `labels.moreCount` |
  | `matchPosition` | `labels.matchPosition` |
  | `matchCount` | `labels.matchCount` |
  | `matchCountOne` | `labels.matchCountOne` |
  | `selectedPopoverTitle` | `headers.selectedPopover` |
  | `selectAll` | `buttons.selectAll` |
  | `clearSelection` | `buttons.clearSelection` |
  | `close` | `ariaLabels.close` |
  | `clearAllSelections` | `ariaLabels.clearAllSelections` |
  | `clearSearch` | `ariaLabels.clearSearch` |
  | `showFullLabel` | `ariaLabels.showFullLabel` |
  | `groupSelected` | `ariaLabels.groupSelected` |
  | `prevMatch` | `ariaLabels.prevMatch` |
  | `nextMatch` | `ariaLabels.nextMatch` |
  | `removeItem` | `ariaLabels.removeItem` + `tooltips.removeItem` (split) |
  | `removeHiddenItems` | `ariaLabels.removeHiddenItems` + `tooltips.removeHiddenItems` (split) |
  | `switchToFilterMode` | `ariaLabels.switchToFilterMode` + `tooltips.switchToFilterMode` (split) |
  | `switchToNavigateMode` | `ariaLabels.switchToNavigateMode` + `tooltips.switchToNavigateMode` (split) |
  | `andMore` | `tooltips.andMore` |
  | `valueFormatError` | `errors.valueFormat` |

### Fixed — the group count chip is spoken (2026-11-22)
- The group-header count chip's `ariaLabels.groupSelected` text (`{count} selected`) was an `aria-label` on a
  role-less `<span>`, which ARIA ignores, so a screen reader read `[10]`. The chip now holds the visible
  `<span class="ms__group-count-text" aria-hidden="true">[10]</span>` plus a visually hidden
  `<span class="ms__visually-hidden">10 selected</span>`; it looks the same. A test / style that read the chip's
  text should target `.ms__group-count-text`.

### Fixed — a key cancelled by `beforeKeydownCallback` is left alone (2026-11-17)
- A key a `beforeKeydownCallback` cancels (returns `false`) is no longer `preventDefault`'ed: the combobox ARIA runs
  on core `createActiveDescendant` with `shouldHandleKeys: false` (ARIA only), so the helper no longer handled the
  arrow / Enter / Home / End keys itself — the picker's own keyboard model is the only one.

### Added — `locale` input (2026-11-18)
- `locale` attribute / property (BCP-47, e.g. `cs-CZ`): the instance's locale for the numbers in labels and the
  group count chip. Per key: instance → page-wide `window.components.locale` → the browser language (`Intl`).
  A change re-renders the labels (selection kept), like a page-wide locale change. `'auto'` (or no attribute) =
  unset: the element follows the page-wide / browser locale (core `resolveLocale`), not an invalid value.

### Changed — locale-formatted counts in labels (2026-11-18)
- Counts in labels (`selectedCount`, `moreCount`, `selectedPopoverTitle`, `removeHiddenItems`, `groupSelected`,
  `andMore`, the fullscreen match counters) are locale-formatted by core `createLabels` (`1 234` in Czech,
  `1,234` in en-US); a page-wide `translateCallback` receives the raw number.
- The count chip's default `[N]` (group headers and the in-input counter) is locale-formatted too, through core
  `formatNumber` (`[1 234]` in Czech); a `getCountLabelCallback` still receives the raw numbers.

### Changed — internals on core helpers (2026-11-17)
- Virtual lists (options, selected-items popover) run on core `createVirtualWindow`: the rows sit in a
  `.km-virtual-spacer` → `.km-virtual-window.ms__virtual-scroll-viewport` (translateY) instead of an absolutely
  positioned wrapper / viewport; each row is still a fixed-height `.ms__virtual-item`. A hidden list keeps its
  last known size.
- Hidden form inputs via core `createFormInputs` / `formatFormValue` (same output; the inputs are reused instead
  of re-created on every change), async `searchCallback` via core `createAsyncRunner` (a synchronous callback
  no longer flashes the loader), `el.controller` via core `createControllerFacade` (now frozen), instance ids via
  `createId`, CSS lengths / scroll behavior via `readCssLengthPx` / `readScrollBehavior`.
- `showMessage()` is announced through core `announce()` (polite / assertive by variant) instead of a live region
  on the toast itself (a freshly inserted `aria-live` element is often not read), and it fades out on hide (core
  `animateOut`, `ms-message-out`; instant with motion off) instead of vanishing.
- The JS wheel guard on the dropdown is gone — `overscroll-behavior: contain` already keeps the page from
  scrolling at the list's ends.
- Typing is IME-safe (core `onTextInput` / `isImeEnter`): composing doesn't search, the Enter that confirms a
  candidate doesn't pick.

### Added — ARIA combobox / listbox (2026-11-17)
- The search field is a `role="combobox"` (`aria-expanded`, `aria-autocomplete="list"`, `aria-controls`) over a
  `role="listbox"` of `role="option"` rows with `aria-selected` / `aria-disabled`; `aria-activedescendant` follows
  the keyboard highlight (core `/a11y` `createActiveDescendant`), focus stays in the field. The row checkboxes are
  now decorative (`aria-hidden`, `tabindex="-1"`). See docs/accessibility.md → Combobox pattern.

### Changed — render-callback results read by core `renderSlotHtml` (2026-11-17)
- **`renderOptionContentCallback`, `renderGroupLabelContentCallback`, `renderBadgeContentCallback`,
  `renderSelectedItemContentCallback` and `renderBadgeCallback` follow core's one result contract.** A string is
  HTML (as before). `null` / `undefined` now draws the built-in content — the option's icon / title / subtitle,
  the group name + selected count, the badge text — where it used to leave the slot empty (a group label printed
  `null`). `false` leaves the slot empty (`renderBadgeCallback`: no badge for that item). A returned element is
  serialized as before — markup only, documented now: its listeners and properties don't survive.

### Changed — the phone sheet is the modal tier (2026-11-17)
- The fullscreen phone sheet stacks at `--base-z-modal` (7000; core `Z_INDEX`: dialogs, sheets and drawers) instead
  of one above the tooltip tier (9001), so the page's toasts (8000) and tooltips (9000) stay visible over it. The
  truncated-label reveal inside it uses the tooltip tier, the `showMessage()` toast the toast tier
  (`--base-z-toast`, 8000). Standalone values: 7000 / 9000 / 8000.

### Changed — icons read by core `renderIcon` (2026-11-17)
- **BREAKING (visible): option icons and action-button icons follow core's one icon rule.** Markup (a value
  starting with `<`: `<svg>`, `<img>`, `<i class="…">`) is inserted raw as before; an ASCII name (`star`,
  `chevron-right`) is now a glyph masked from the `--base-icon-<name>` token in `currentColor` (it used to show
  the word); anything else (an emoji, `1 < 2`) is text — an option icon used to be inserted as HTML, an action
  icon used to be escaped. `ICON_CSS` is adopted into the shadow root.

### Added — page-wide labels through core `/locale` (2026-11-17)
- Labels resolve through core `createLabels`: instance `labels` → page-wide
  `window.components.locale.labels['web-multiselect.<key>']` (flat, see below) → English. Assigning
  `window.components.locale` re-renders live pickers (core `localeChanged()`, selection kept); `translateCallback` and
  `window.components.security.shouldEscapeLabels` apply. The own `resolveLabel` seam is gone.

### Changed — the hidden form input has no `id` (2026-11-16)
- **BREAKING: the single hidden `<input type="hidden" name="…">` (`value-format` `json` / `text` /
  `getValueFormatCallback`) no longer gets `id = name`.** Two pickers with the same `name`, or
  `<web-multiselect id="tags" name="tags">`, put duplicate ids in the page (a `<label for="tags">` or
  `getElementById('tags')` found the hidden input). The `array` format never had one, nor do
  web-daterangepicker's / web-editor's hidden inputs. Select it by name:
  `form.elements.namedItem('tags')` / `input[type=hidden][name="tags"]`.

## [3.0.0-rc03] - 2026-11-15 [PUBLISHED]

### Changed — phone sheet bar variables renamed to `--ms-sheet-*` (2026-11-15)
- **BREAKING: the phone sheet bar variables are `--ms-sheet-*`** — the same 19 suffixes as core's `--km-sheet-*` and
  every other Keenmate component (`--cp-sheet-*`, `--dz-sheet-*`, `--wg-sheet-*`, `--drp-sheet-*`). A **sheet** is a
  panel that covers the page on a phone — a bottom sheet, a side drawer, a full-screen picker; these variables style
  its top bar: the strip (`header-*`), its title (`title-*`) and the round close button (`close-*`). Still unset by
  default (unset → page-wide `--km-sheet-*` → core default). Everything else stays `--ms-fullscreen-*` (bg,
  text-color, rem, search, nav, mode-toggle, info, tree). No aliases — rename in your theme:
  - `--ms-fullscreen-header-gap` → `--ms-sheet-header-gap`
  - `--ms-fullscreen-header-padding-v` → `--ms-sheet-header-padding-block`
  - `--ms-fullscreen-header-padding-h` → `--ms-sheet-header-padding-inline`
  - `--ms-fullscreen-header-min-height` → `--ms-sheet-header-min-height`
  - `--ms-fullscreen-header-bg` → `--ms-sheet-header-bg`
  - `--ms-fullscreen-header-border` → `--ms-sheet-header-border`
  - `--ms-fullscreen-title-font-size` → `--ms-sheet-title-font-size`
  - `--ms-fullscreen-title-font-weight` → `--ms-sheet-title-font-weight`
  - `--ms-fullscreen-close-size` → `--ms-sheet-close-size`
  - `--ms-fullscreen-close-icon-size` → `--ms-sheet-close-icon-size`
  - `--ms-fullscreen-close-color` → `--ms-sheet-close-color`
  - `--ms-fullscreen-close-bg` → `--ms-sheet-close-bg`
  - `--ms-fullscreen-close-bg-hover` → `--ms-sheet-close-bg-hover`
  - `--ms-fullscreen-close-border` → `--ms-sheet-close-border`
  - `--ms-fullscreen-close-border-radius` → `--ms-sheet-close-border-radius`
  - `--ms-fullscreen-close-edge-nudge` → `--ms-sheet-close-edge-nudge`
- **Added** the three suffixes multiselect lacked: `--ms-sheet-title-color`, `--ms-sheet-close-icon`,
  `--ms-sheet-close-focus-color`.

### Changed — the phone sheet header / close are core's sheet chrome (2026-11-13)
- **Both phone sheets (the fullscreen dropdown and the fullscreen selected-items popover) use core's shared sheet
  chrome** (`SHEET_CHROME_CSS`, `.km-sheet-header` / `.km-sheet-title` / `.km-sheet-close`, core SPEC §12.9;
  needs `@keenmate/web-components-core` `^1.0.0-rc24`; rulebook C-RO-17). multiselect's own close / header / title
  rules are gone; the search field, the navigate-mode match row and the leading mode toggle stay (the toggle now
  mirrors the close's EFFECTIVE size / edge nudge, whichever layer set them). Visual change: the bar, title and ✕
  follow core's base-token defaults (44px close chip, `--base-icon-close` glyph) — the same look as every other
  Keenmate phone sheet. The floating selected-items popover keeps its compact header. The close's `aria-label`
  still comes from `labels.close`.
- **`--ms-fullscreen-header-*` / `-title-*` / `-close-*` (now `--ms-sheet-*`, see above) are now unset-by-default instance overrides** mapped onto
  core's `--_km-sheet-*` (no fallback): unset → page-wide `--km-sheet-*` → core default. Setting them works as before.
- **BREAKING: `--ms-fullscreen-header-padding` (shorthand) removed** — core has no shorthand; use
  `--ms-sheet-header-padding-block` / `-inline` (or page-wide `--km-sheet-header-padding-block` / `-inline`).
  `--ms-fullscreen-mode-toggle-gap` now defaults to the effective sheet header gap.

### Changed — the phone Back entry is core `claimBackEntry()` (2026-11-13)
- **The fullscreen sheet and the fullscreen selected-items popover hold their Back history entry through
  core `claimBackEntry()`** (needs `@keenmate/web-components-core` `^1.0.0-rc23`; rulebook C-RO-15) instead
  of a private `pushState` / `popstate` copy. Back still closes the sheet / popover; any other close gives the
  entry back; the page keeps its scroll position (no jump to the top on close). `history.state` of the entry
  is now core's `{ kmBackEntry: true }` (was `{ msOverlay: <instanceId> }`), and a teardown (DOM move) while
  open now gives the entry back too.

### Internal — core 1.0.0-rc24 (2026-11-15)
- core `^1.0.0-rc24` (was `^1.0.0-rc22`).

### Internal — core 1.0.0-rc22 (2026-11-13)
- **Requires `@keenmate/web-components-core` `^1.0.0-rc22`** (was `^1.0.0-rc21`).

### Changed — core 1.0.0-rc20 alignment (2026-11-09)
- **BREAKING: the five length inputs are CSS lengths** — `dropdown-min-width`, `dropdown-max-width`, `max-height`,
  `dropdown-width` and `selected-popover-width` go through core `toCssLength()`: a bare number means px, an invalid
  length is refused (warning + `input-rejected`, previous value kept), and `null` is refused — remove the attribute
  or assign `undefined` to reset to the default.
- **The selected-items popover runs on core `createPopover()`**, like the dropdown: outside click, Escape and
  single-active coordination come from core's overlay tree (the document click / keydown listeners are gone).
  Opening another overlay of the same group now closes it.
- **Writing direction is the effective CSS direction** (core `isRtl`): a nested `dir="ltr"` inside an RTL section
  stays LTR, and a CSS `direction: rtl` counts.
- **An `@import` in custom CSS is also linked in `<head>`** by core, so an icon font's `@font-face` registers;
  `window.components.shouldHoistImports = false` turns it off.
- The close event's `detail.reason` gains `'reference-removed'` (the control left the page while open).
- **Requires `@keenmate/web-components-core` `^1.0.0-rc20`.**

### Added — `beforeScrollCallback` (2026-11-09)
- **`beforeScrollCallback(ctx)`** (property-only) gates every scroll the dropdown does on its own — keyboard focus
  moves, navigate-mode search, the single-select reveal on open, `scrollToIndex` / `scrollToValue` / `scrollToGroup`.
  `ctx = { option, index, group, source ('keyboard' | 'search' | 'open' | 'api'), container, options: { block,
  behavior }, controller, element }`; return `false` to skip the scroll (`scrollTo*` still resolve `true`), or a
  partial `{ block, behavior }` to replace the defaults. Virtual scroll runs it before its index scroll. New types
  `BeforeScrollContext`, `MultiSelectScrollSource`, `MultiSelectScrollOptions`. Demo BU09.

### Fixed — controller selection methods on a disabled / readonly control (2026-11-09)
- `el.controller.selectAll()` / `clearSelection()` / `selectValue()` / `deselectValue()` / `toggleValue()` /
  `toggleFocused()` were silently ignored while the control was disabled or readonly. Calls from code now work under
  both (native semantics, core SPEC §6.4; the before-callbacks still apply); clicks, keys, the clear / badge ✕ and
  `open()` stay blocked.

### Added — page-wide custom CSS (2026-11-08)
- **`window.components['web-multiselect'].customStyles` / `.getCustomStylesCallback(ctx)`** style every instance
  (core `createCustomStyles()`); an instance's own `customStyles` / `getCustomStylesCallback` comes after and
  overrides. Demo CR10.

### Fixed — WebKit Backspace on a read-only input (2026-11-08)
- On a read-only input (`readonly` / `enable-search="false"`) Backspace / Delete navigated the page Back in
  WebKit; they are now suppressed there. Copy shortcuts keep working.

### Changed — the dropdown on core `createPopover()`, close-on-scroll, close reasons (2026-11-07)
- **The dropdown runs on core `createPopover()`** — kept mounted between opens, anchored only while floating, outside
  click by core's overlay tree. Async results re-anchor the open panel in place (it can flip above); switching
  floating ↔ fullscreen while open re-anchors instead of re-creating.
- **`close-on-scroll` / `shouldCloseOnScroll` (default `true`)** — the floating dropdown now closes when the page or
  a scroll container around the control scrolls, like a native select. A scroll inside the dropdown never closes it;
  the fullscreen sheet is unaffected. Set `close-on-scroll="false"` for the old behaviour.
- **The close event carries `detail.reason`** (`DropdownCloseReason`: `api` | `toggle` | `escape` | `tab` |
  `select` | `outside-click` | `scroll` | `resize` | `overlay` | `parent` | `back` | `close-button` | `disabled` |
  `destroy`).
- **BREAKING: message `type` → `variant`, `'error'` → `'danger'`** — `controller.showMessage(text, { variant })`
  (was `type`), type `MessageVariant` (was `MessageType`), class `.ms__message--danger` (was `--error`), variables
  `--ms-message-danger-bg` / `-color` (were `--ms-message-error-*`). No aliases.
- **Added** `getParentPathCallback` / `getLevelCallback` / `getHasChildrenCallback` — callback twins of
  `parentPathMember` / `levelMember` / `hasChildrenMember`, taking precedence over them.
- **Added** `--ms-font-scale-xs` / `-sm` / `-base` and `--ms-tree-indent-scale` — the single entry point for the
  `--base-*` font / indent steps; rules read these instead of `--base-*` directly. Same values by default.
- The fullscreen sheet and the message use `100dvw` (was `100vw`).

### Internal — core rc19 / rc20 plumbing (2026-11-07 – 2026-11-09)
- core `^1.0.0-rc19`, then `^1.0.0-rc20`. The tag is defined only by core `registerComponent()` in the package entry;
  the own `<html>` overflow-x clamp around the sheets is gone (core `lockBodyScroll()`); virtual scroll watches its
  container through core `observeElementSize()`; every input is a typed property on `MultiSelectElement`.
- `formatValidityCallback` → `onFormatValidity` (the `@internal` engine → element bridge); tree files moved to
  `src/utils/` (`ltree-node.ts`, `tree-helpers.ts`).
- Example pages: sections converted to `<kmwc-demo>`; BU05 Disabled / Readonly States split out of BU04 (BU05–BU09
  renumbered to BU06–BU10).

### Added
- **Tooltip width variables `--ms-tooltip-width` (`auto`) and `--ms-tooltip-min-width` (`0`)** next to
  `--ms-tooltip-max-width` (web-treeview's width model): `auto` shrinks to the content and wraps at max-width; a length
  gives a fixed box (pair with `--ms-tooltip-max-width: none`); min-width is a floor that still grows up to max-width.
  The option-tooltip twins `--ms-option-tooltip-width` / `--ms-option-tooltip-min-width` default to the shared values,
  so one setting sizes badge and option tooltips alike. Defaults leave the rendering unchanged.

### Examples and docs
- Tooltips page: TT02 gets `--ms-option-tooltip-width` / `-min-width` controls and the width model; TT03's custom
  badge tooltip is now an element (bold name, italic description, a chip with the badge's place in the selection and
  where it is shown) instead of plain text; TT01's custom option tooltip no longer caps its own width, so the width
  variables govern it. `docs/theming.md` / `THEMING.md` list the new variables and the `--ms-option-tooltip-*` twins.
- e2e: the width variables take effect on an open tooltip (shared width covers badge + option tooltips, min-width
  floor, max-width cap, defaults).
- Example pages on devkit `^1.0.0-rc14`: reference tables stack into cards on a phone (RS09 / TH03 grids keep
  `table-scroll`), and every hand-written code block is plain text with `data-language`, highlighted by the kit with
  its Copy button (LG05's block had no `<pre>`; BU06's `Promise<false>` was swallowed as a tag). Reference fixes:
  TT04 lists the real properties `isOptionTooltipsEnabled` / `shouldOptionTooltipFollowCursor` (not
  `enableOptionTooltips` / `optionTooltipFollowCursor`); TH19 drops `--base-font-size-2xs` /
  `--base-font-weight-normal` (never read) and adds `--base-font-size-xl`.

### Changed
- **Requires `@keenmate/web-components-core` `^1.0.0-rc21`** (was `^1.0.0-rc20`).
- **The field → panel gap is the page token `--base-dropdown-offset`** (`@keenmate/base-css-variables` ^2.0.1,
  core rc21): the dropdown, the selected-items popover and the floating hint no longer hard-code `4`, core's
  anchor reads the token where the panel opens. Same 4px by default; set it page-wide, per section or on
  `web-multiselect { --base-dropdown-offset: … }`. The message bubble and tooltips keep their own spacing.

### Fixed
- **Virtual list jumps honour the options padding and `scroll-padding`**: a keyboard / search / `scrollToIndex()` jump
  in a virtual list now measures rows from the padded content top (`--ms-options-padding`) and clamps to the real
  scroll range, so with a non-zero padding the last row can be brought fully into view (it stopped one padding short)
  and `start` / `nearest` / `end` no longer land one padding off. A `scroll-padding-top/bottom` on
  `.ms__options` is honoured too. Default (padding 0, no scroll-padding) unchanged.

### Internal
- Virtual-list index → `scrollTop` math (`VirtualScroll.scrollToIndex`, start / center / end / nearest + clamp) is
  core's `getScrollTopForBox()` (core rc21, SPEC §12.15) instead of a private copy; the cached `scrollTop` sync and
  synchronous re-render stay.
- `@keenmate/web-components-devkit` ^1.0.0-rc10 → ^1.0.0-rc11: every example page now ends with the devkit
  footer (Keenmate | GitHub | devkit version), as the index did. No generated file changes.
- e2e regression test: Tab into a multiselect below the fold keeps the dropdown open while the browser
  scrolls the field into view (Firefox's 1px follow-up scroll used to close it — fixed in core rc21's
  scroll-close rule); a real page scroll afterwards still closes it.

## [3.0.0-rc02] - 2026-11-04 [PUBLISHED]

### Changed — BREAKING (core rc18)
- **Requires `@keenmate/web-components-core` `^1.0.0-rc18`.** What that changes on `<web-multiselect>`
  (core behaviour, no component code):
  - **Number attributes are strict:** `badge-height="24px"`, `virtual-scroll-item-height="1.5"`,
    `badge-tooltip-offset="1e1"` used to be read as 24 / 1 / 1; they now warn, fire `input-rejected`
    and keep the previous value. Pixel attributes take a bare integer (drop the unit).
  - **`el.x = undefined` resets an input to its default** (like removing its attribute) instead of
    being rejected with a warning; `el.label = ''`-style writes to a text input store the fallback.
  - **Enum attributes match case-insensitively** (`search-mode="NAVIGATE"` is `navigate`) and are trimmed.
  - **Page-wide motion is written to `<html data-motion>`**, not to each host left on `auto`, so a
    nearer `<section data-motion>` now wins over `window.components.motion`. A host gets
    `data-motion` only for its own `motion`.
  - **Log levels coalesce closest-first** (element → `window.components['web-multiselect'].logging`
    → `window.components.logging` → `warn`): `el.enableLogging('error')` makes that element quieter
    than its type, `el.disableLogging()` silences it, new `el.resetLogging()` clears it. Instance
    `debug` / `trace` lines print through `console.log` (Chrome hid `console.debug`).
  - **The page-wide loader hook is `window.components.renderLoadingCallback`** (was
    `renderLoaderCallback`), the same name as the instance property.
  - New **`input-rejected`** event (twin `onInputRejected`) for every refused attribute / property
    write; `setAttributes()` returns the rejections.
  - **The fullscreen sheet's body scroll lock pins `<body>`** (core `lockBodyScroll()`:
    `position: fixed` at minus the scroll offset + `overflow: hidden`, padded by the scrollbar
    width) instead of only `overflow: hidden`, which iOS Safari ignored for touch scrolling. The
    page doesn't jump (the scroll position is restored instantly on close) and desktop content
    doesn't shift sideways. It sits alongside the sheet's own `overflow-x` clamp on `<html>`.
  - **Assigning a non-function to an `on*` handler** (`el.onChange = 'x'`, an object) warns and
    keeps the previous handler; it used to clear it silently. `null` / `undefined` still clear it.
- **The default loader is `<span class="ms__loader">`** (core rc18; was `.ms-loader`). Page CSS that
  styled `.ms-loader` stops matching: rename it to `.ms__loader`. The `--ms-loader-*` tokens and the
  `ms-loader-spin` keyframes keep their names.
- **The dropdown's loading-state container is `.ms__loading`** (was `.ms__loader`, which is now the
  spinner itself; keeping both would have given the spinner the container's flex, min-height and
  padding). `.ms__loading-text` is unchanged. Page CSS or `custom-styles` that targeted the old
  container class must rename it.

### Removed — BREAKING
- **`search-input-mode` / `searchInputMode` and the `SearchInputMode` type are gone.** `readonly`
  only repeated `enable-search="false"` (plus an untypeable search box in the fullscreen header),
  and `hidden` was the same with an invisible input — which in single-select also hid the selected
  label. Use **`enable-search="false"`**; add `labels='{"selectPlaceholder":""}'` for an empty field.
  The `.ms__input--hidden` class is removed; the attribute is now ignored.

### Changed
- **Arrow keys skip disabled options** (core review A-21, the same rule as core's menus and the
  MUI / Radix / React Aria defaults). ↑ / ↓, Home / End, Page Up / Page Down and Ctrl + ↑ / ↓ (navigate
  mode) never land on a disabled option, and neither does the auto-focus of the first search result,
  the first navigate-mode match or the selected option on open. Arrowing past the last enabled
  option stays on it; with every option disabled nothing is highlighted (Enter selects nothing).
  Previously the highlight stopped on a disabled row and its focus ring vanished under the disabled
  style. An option disabled in place (then `refresh()`) loses the highlight to its nearest enabled
  neighbour. A disabled row that matches the search no longer lights up on hover.
- **The dropdown is a node of core's overlay tree** (core rc18, SPEC §12.9). Opening a multiselect
  inside an open modal / popover / dropdown that is registered with core no longer dismisses that
  container, and closing the container closes the dropdown. Overlays the multiselect is not inside
  are still dismissed, as before.
- **Examples site on `@keenmate/web-components-devkit`** (^1.0.0-rc10, Vite 7). The shared
  stylesheet, chapter nav, copy-link buttons, controls persistence, analytics snippet and
  variable-manifest check now come from the devkit; pages are fragment pages
  (`<meta name="kmwc:title">`), the landing page is `renderExamplesIndex({ pages })`. New:
  light / dark / auto theme switch on every page, Ctrl/⌘+K chapter search, short chapter links
  (`examples-theming.html#th07`). The published bundle keeps its names (`multiselect.js`,
  `multiselect.umd.js` with the UMD global `MultiSelect`, `style.css`, `index.d.ts`).
- **Ports**: dev 12100, examples preview 12101, image 12110 (the components.json block; 12200 /
  12210 belonged to web-daterangepicker's block). The dev server is strict and won't hop ports.
- **Build config** from `package.json#kmwc` via `defineComponentConfig()` /
  `definePlaywrightConfig()`; Dockerfile, nginx.conf, Makefile, .dockerignore are generated by
  `kmwc sync` (repo-specific make targets in `Makefile.local`). The image builds the site with
  `npm run build:examples` (FlexSearch bundled; no vendored copy, no sed rewrites).
- **Package contents**: `files` ends with `!**/CLAUDE.md`, `!**/.claude`.
- **`window.components['web-multiselect'].config.repository`** is
  `https://github.com/keenmate/web-multiselect` (was `git+https://…/web-multiselect.git`) — the
  devkit normalizes it the same way for every component.

### Fixed
- **`enable-search="false"` makes the input natively read-only.** It used to be editable with a
  keydown filter that only ran while open: the caret was live and movable, Ctrl+C / Ctrl+A were
  swallowed (no copying the selected value), and while closed you could type over a single-select's
  shown label. Now there's no caret and no soft keyboard on phones, the shown value can be selected and
  copied, and Home / End always move through the list.
- **Escape with search off closes in one press.** Single-select shows the selected label in the
  input while open; Escape took it for a search term and erased it, and only a second press closed.
- **Fullscreen with search off: the close (✕) sat at the leading edge.** The search field was what
  pushed it to the end; with no field the ✕ now takes `margin-inline-start: auto`. It also sat
  ~1rem above centre (the top-anchored row was only as tall as the ✕); the header gets
  `.ms__fullscreen-header--no-search`, which centres the row.
- **Option tooltips stopped showing after the first pick with the dropdown open** (multi-select /
  `close-on-select="false"`) until a reopen. Every selection re-renders the badges, and their
  tooltip cleanup destroyed every tooltip that wasn't an action or popover one, option tooltips
  included. Main badge tooltips were keyed by the raw value, so the cleanup had to work by exclusion
  — and a value such as `option-0` or `action-1` took over that tooltip's id. Each tooltip owner now
  has its own prefix (`badge-`, `popover-`, `option-`, `action-`; a value follows a `text:` /
  `remove:` marker), and the badge cleanup removes only `badge-` tooltips.
- **The "+N more" remove tooltip follows `labels.removeHiddenItems`** (as its `aria-label` already
  did); it was hardcoded English ("Remove 2 hidden items").
- **`checkbox-align="top"` puts the checkbox on the first text line.** It aligned to the row's top
  edge plus a fixed 0.2 × `--ms-rem` nudge sized for a plain label, so a custom-rendered first row
  (bigger title, icon, pill) left the checkbox above the text. It now uses `align-items: first
  baseline` — the checkbox sits on the first line's baseline whatever that line holds. Plain labels
  move by under 1px. A host-level `--ms-checkbox-margin-top` is no longer overridden for top rows.
- **The fullscreen search clear uses the field-clear ✕.** `--ms-icon-search-clear` was a fixed
  magnifier-with-x that no theme could reach and that differed from the desktop clear; it now follows
  `--ms-icon-clear` (`--base-icon-clear` → `--base-icon-close`). Override `--ms-icon-search-clear` to
  give it its own glyph.
- **Example pages follow dark mode:** page CSS reads the kit's `--kmwc-*` tokens (incl. the option
  markup drawn by render callbacks); native controls are kit-styled. The theming page's theme
  gallery keeps its fixed colours on purpose.
- **`component-variables.manifest.json` lists nine public knobs** that were read but never listed:
  `--ms-font-family`, `--ms-option-color-focused-hover`, `--ms-option-color-matched-hover`,
  `--ms-option-color-selected-focused`, `--ms-option-title-color-hover`,
  `--ms-option-title-color-selected-hover`, `--ms-option-subtitle-color-hover`,
  `--ms-option-subtitle-color-selected`, `--ms-option-subtitle-color-selected-hover`.
- **Examples:** EV4b / EV4c are EV06 / EV07 (valid chapter codes); the logging page no longer needs
  a prior library build (`/dist/multiselect.js` import dropped).
- **Disabled / readonly badges no longer show a remove ✕:** a `disabled` or `readonly` control
  still drew the ✕ on every badge (and on the count / "+N more" badge), inviting a click that
  did nothing — removal was already blocked in JS. The ✕ is now hidden in both states, in the
  control and in the selected-items popover (the popover is a sibling of `.ms`, so it gets its
  own `ms__selected-popover--readonly` class). A disabled control's badges also dim with the
  field (`--ms-disabled-input-opacity`).
- **Search highlighting goes through core `highlightHtml()`** (core rc18 made `wrapRanges()` escape
  by default). Option labels are trusted HTML, as before, and the `<mark>` is now placed only in text
  runs, never inside a tag or an entity: a term like `amp` on `Tom &amp; Jerry` or `b` on
  `<b>Bold</b>` no longer breaks the markup. A match that crosses a tag (`Pra<b>ha</b>`) isn't
  highlighted.
- **`collapse-badges-below` reads the layout width** (`offsetWidth`), the same number core rc18's
  `sizeChanged()` reports, so a `transform: scale()` on the control or an ancestor no longer makes
  the first check and later resizes disagree.

### Fixed / Changed — core rc18 review (2026-11-06)
- **A quote in an option value broke selection and badge removal:** option values went into
  `data-value` (option rows, badges, the badge ✕, the `renderBadgeCallback` wrapper) and tree
  paths into `data-path` unescaped, so a value like `say "hi"` cut the attribute short — the row
  selected the wrong (truncated) value and its badge couldn't be removed. Both are now escaped
  (core `escapeHtml`); `dataset` still reads back the original string.
- **Security docs corrected:** the README claimed "option data (values, display values) is
  escaped". Only option values and tree paths are (they land in attributes); the display value,
  full title, `getBadgeDisplayCallback`, subtitle and icon are HTML by design — sanitize untrusted
  data first. The XSS notice now lists them.
- **Every warning goes through the loggers** (core SPEC §12.1): the object search value / object
  search term warnings (`MULTISELECT:DATA`), the positioning drift and fullscreen containing-block
  warnings (`MULTISELECT:UI`), the tree's invalid-path warning (`MULTISELECT:DATA`) and the dev-only
  `getCustomStylesCallback` variable lint (the element's own `UI` logger) used `console.warn`
  directly, so `disableLogging()` couldn't silence them. They now carry the logger prefix and the
  instance id instead of `[web-multiselect]` / `[@keenmate/web-multiselect]`.
- **New `resetLogging()` export** (next to `enableLogging` / `disableLogging`): clears the type's
  own levels so it follows the page level (`window.components.logging`), else `warn`.
  `setCategoryLevel(category, null)` clears one category. Both forward to core's bundle.
- **Logging docs follow core rc18's model:** the README (new "Logging" section),
  `ai/logging-debugging.txt` and the logging example page said "silence everything (production
  default)" and described a per-instance override on top of the type. The default is `warn`, and
  levels coalesce closest first: element (`el.enableLogging(level?)` / `el.disableLogging()` /
  `el.resetLogging()`) → type (`window.components['web-multiselect'].logging`, per category) →
  page (`window.components.logging`) → `warn`; a page call never overwrites a type level. The
  example page starts at the default instead of silencing the type, and has a Reset button.
- **`docs/api-reference.html`** lists the `input-rejected` event (detail `InputRejection`:
  `configKey`, `attribute?`, `value`, `reason?`, `kept`, `source`) and the core element API
  (`whenReady()`, `whenSettled()`, `flush()`, `batch()`, `enableLogging()` / `disableLogging()` /
  `resetLogging()`); `setAttributes()` is documented as returning the rejections.
- **Standalone engine panels mount in the top layer:** without a `container` (the element always
  passes its shadow root), the dropdown, hint, selected-items popover, tooltips, the full-label
  panel and `showMessage()` fell back to `document.body` — underneath (and inert behind) a modal
  `<dialog>` or an open popover the picker sits in. They now use core `findOverlayContainer()`
  (the nearest open modal dialog / `:popover-open` element, else `<body>`).
- **Docs:** `docs/theming.md` states the motion order (closest wins: OS reduced motion > the
  element's `motion` > the nearest `data-motion` section > the page's `<html data-motion>`).

### Internal
- **`@keenmate/base-css-variables` dev dependency `^2.0.0-rc08` → `^2.0.0`** (final; same contract as
  rc08, no token changes).
- **Tests (core rc18 review):** `e2e/badges.spec.ts` "escaping" — values with `"` `<` `'` `&`
  select, badge and remove (default ✕ and a `renderBadgeCallback` wrapper); an HTML display value
  renders as HTML. `e2e/search.spec.ts` "highlighting HTML labels" — `amp` on `Tom &amp; Jerry`,
  `b` on `<b>Bold</b>`. `test/unit/logger.test.ts` — `setCategoryLevel(cat, null)`, `resetLogging()`.
- **Tests:** `e2e/control-state.spec.ts` — disabled badges dim and lose the ✕ (back when
  re-enabled); readonly badges and the readonly popover have no ✕.
- **Examples:** BU01–BU03 have disabled rows (`disabled: true` on the option object); BU04
  adds `<option disabled>` to the declarative pickers and a `disabled` vs `readonly` row.
- **Example site:** the Dockerfile injects the analytics snippet only after a line that is
  just `<head>` — the text "<head>" in a tooltip and a script comment on
  `examples-action-buttons.html` also matched, and the snippet's HTML comment inside the
  page's module script aborted it (every AB picker rendered empty).
- **Core rc18 renames:** `anchor({ placedCallback, driftCallback })` → `onPlaced` / `onDrift`,
  `prepareSearchTerm({ objectTermCallback })` → `onObjectTerm`, `toEnum({ shouldNullOnInvalid })`
  → `isNullable` (`tab-behavior`). No consumer-facing change.
- **Tests:** `e2e/keyboard.spec.ts` "arrow keys skip disabled options" (fixture rows disabled at
  the start, in the middle and at the end of `test/keyboard.html`): ↑ / ↓ / Home / End / PageUp /
  PageDown landings, disabled first search result, a search matching only disabled rows, navigate
  Ctrl + ↑ / ↓, an all-disabled list, hover. `e2e/loader.spec.ts` asserts the spinner gets no
  container padding.
- **CEM:** the manifest config no longer excludes `src/index.ts` (core rc18's `blissAnalyzerConfig()`
  scans it); the regenerated manifest / web-types list `input-rejected` and `BlissElement`'s API
  (`release`, `destroy`, `whenReady`, `whenSettled`, `flush`, `setAttributes`, `batch`,
  `enableLogging`, `resetLogging`, `validity`, …). `InputRejection` is re-exported; `docs/usage.md`
  lists the `input-rejected` event.




## [3.0.0-rc01] - 2026-11-03 [PUBLISHED]

A major: callbacks, events and inputs below are breaking, so `^2.x` consumers must not
auto-pull it. (Folds in the unpublished 2.6.0-rc04 core-rc15 rebuild.)

### Changed — motion level and container scrolling (core rc17, base-css-variables rc08)

- **Requires `@keenmate/web-components-core` `^1.0.0-rc17`** (dev: `@keenmate/base-css-variables`
  `^2.0.0-rc08`).
- **New `motion` attribute / property** (from core, on every component): `none` | `snappy` |
  `smooth` | `auto` (default). Also `data-motion="…"` on any ancestor and
  `window.components.motion` page-wide. A level sets the `--base-duration-*` speeds and
  `--base-scroll-behavior`, which `--ms-transition-normal` / `--ms-scroll-behavior` read.
- **BREAKING — no reduced-motion block of its own:** the component's
  `@media (prefers-reduced-motion: reduce)` block is gone. Core now applies the OS setting on every
  page, with or without base-css-variables (`--base-duration-*: 0s`, `--base-scroll-behavior: auto`),
  and it beats every motion level. The loader no longer slows to 1.5s on its own: that comes from
  base-css-variables' `--base-loader-duration` (without it the loader keeps 0.8s).
- **The list scrolls, never the page:** keyboard moves, the open-time jump to the selected option
  and `scrollToIndex()` / `scrollToValue()` / `scrollToGroup()` scroll only the dropdown's own list
  (core `scrollIntoContainer()`), where `scrollIntoView()` also scrolled every scrollable ancestor,
  page included. With no scroller in the dropdown (the list fits) it falls back to the page.

### Changed — BREAKING (browser floor and disabled rows)

- **Browser floor raised to Chrome/Edge 119+, Firefox 128+, Safari 18+** — the standalone colour
  fallbacks (hover, tint, text-on-accent, surfaces) are derived with relative-colour syntax
  (`oklch(from …)` / `color(from …)`), the same floor as `@keenmate/base-css-variables` 2.x.
  Older browsers drop those declarations.
- **Disabled option rows get a tinted background standalone:** `--ms-option-disabled-bg` is
  `var(--ms-disabled-bg)` (was `transparent`). Set `--ms-option-disabled-bg: transparent` to keep
  the old look.

### Changed — BREAKING (presentation rename + responsive rules, core rc15, 2026-10-30)

- **`mobile-presentation` / `mobilePresentation` → `presentation`** (values unchanged:
  `auto` | `floating` | `fullscreen`). No alias — `mobile-presentation="fullscreen"` is now an
  unknown attribute; write `presentation="fullscreen"`. The core type is `Presentation` (was
  `MobilePresentation`); core's deprecated `resolveMobilePresentation()` is gone.
- **Breakpoint defaults follow the base tokens** (core rc15): the `mobile` width bucket ends at
  768px (was 640), `tablet` at 1024px, overridable page-wide with `--base-breakpoint-mobile` /
  `--base-breakpoint-tablet` or `configureBreakpoints()`. Device class (`classifyDevice`, the
  `auto` presentation) is unchanged.

### Added — responsive rules (core SPEC §6.7)

- Every `<web-multiselect>` takes partial configs per device class / window width page-wide
  (`window.components.responsive` / `.responsiveCallback`), per tag
  (`window.components['web-multiselect'].responsive` / `.responsiveCallback`) or per instance
  (`el.responsive` / JSON attribute `responsive`, `el.responsiveCallback`). Precedence: page rules
  < the element's own attributes / properties < the instance's rules. Overrides never reflect.
  A map has two explicit axes (core rc15): `{ device: { mobile|tablet|desktop: … }, breakpoint:
  { mobile|tablet|desktop: … } }` — `device` = device class by touch capability, `breakpoint` =
  window width; device wins on the same key. Own widths / combinations → `responsiveCallback`.
- Types `MultiSelectResponsiveMap` / `MultiSelectResponsiveCallback` (core generics over the new
  `MultiSelectElementConfig` = `MultiSelectConfig` + element-only inputs); core
  `ResponsiveMap` / `ResponsiveCallback` / `ResponsiveContext` / `Presentation` re-exported.
- `examples-action-buttons.html` "adaptive" section now uses a per-tag `responsiveCallback`
  (no app-side `observeViewport`); `examples-responsive.html` shows map + callback + an instance
  override.

### Changed (visual) — tree indent and scrolling follow the contract (base-css-variables rc06)

- **Tree indent:** the per-level step is `calc(var(--base-tree-indent, 1.6) * var(--ms-rem))` —
  **16px (was `1.25 × --ms-rem` = 12.5px)**, one step with both treeviews and the grid's tree
  column. The phone overlay's `--ms-fullscreen-tree-indent` uses the same multiplier on
  `--ms-fullscreen-rem` (was `1.2 ×`); the first-level `--ms-*-tree-base-indent` padding is unchanged.
- **New `--ms-scroll-behavior`** (`var(--base-scroll-behavior, smooth)`; `auto` under
  reduced motion and `motion="none"`): programmatic jumps in the floating dropdown (`scrollToIndex()` /
  `scrollToValue()` / `scrollToGroup()`) read it (was always `smooth`). **Keyboard scrolling
  (arrow keys, navigate-mode typing) is now always instant** (was `smooth`); the fullscreen sheet
  keeps its instant scroll.
- Manifest: `--ms-scroll-behavior`, `--base-scroll-behavior`, `--base-tree-indent`.

### Changed — shared loader (core SPEC §12.14, 2026-10-29)

- **Every loading state draws through core `renderLoader()`:** the async-search loader
  (context `search`) and the async add-new pending prompt (context `add-new`). Before, the
  search state rendered a `.pa-loader` that never drew inside the shadow root, and add-new
  had its own border spinner (`.ms__add-new-spinner`, `@keyframes ms-spin` — removed).
- **Accessible:** the loader slot (`.ms__loader-slot`) gets `role="status"` + `aria-label` =
  `labels.searching` / `labels.addNewPending` as plain text; the visible "Searching…" text
  is `aria-hidden`.
- **New tokens** `--ms-loader-icon` / `--ms-loader-rotate` / `--ms-loader-duration` /
  `--ms-loader-size`, chained to `--base-loader-*` (manifest updated); the default
  `.ms-loader` is a `currentColor` mask. It never stops; under reduced motion base-css-variables slows it to 1.5s.
- **New input `renderLoadingCallback`** (property, `on: 'update'`): draw the loader yourself —
  `ctx = { component, context, containerElement, element, label }`, optional cleanup return.
  Beats the page-wide `window.components.renderLoaderCallback`.
- **Dev dependency:** `@keenmate/base-css-variables` (the `--base-loader-*` tokens; rc06 at the time, now `^2.0.0-rc08`).
- **Tests:** `e2e/loader.spec.ts` (+ `test/loader.html`) — default loader with role/label,
  HTML label → plain aria-label, page hook replaces it + cleanup on remove, instance hook
  beats the page hook, add-new pending context.

### Changed — BREAKING (motion and disabled dimming from the contract, 2026-10-29)

- **BREAKING — one duration from the contract:** `--ms-transition-normal` is
  `var(--base-duration-normal, 0.15s)` and times every transition. `--ms-transition-fast` is
  removed (it was `150ms` — the same speed — and its uses read `--ms-transition-normal` now).
  Snapped: the dropdown / popover fades were `200ms`, now `0.15s` (the contract has no 0.2s
  speed; snappy wins).
- **Motion off:** `motion="none"` (see the motion level above), `--ms-transition-normal: 0s`, or
  `--base-duration-*: 0s` page-wide. Reduced motion zeroes the speeds (before: only the add-new
  spinner slowed down).
- **Disabled dimming:** `--ms-disabled-input-opacity` follows `--ms-disabled-opacity` (both
  read `--base-disabled-opacity`, 0.65 — no visual change); the fullscreen nav button reads
  `--ms-disabled-opacity` instead of the base token directly.
- **Tests:** `e2e/motion.spec.ts` — default 0.15s; 0s under reduced motion (with and without
  base-css-variables), with `motion="none"`, `--base-duration-normal: 0s` and
  `--ms-transition-normal: 0s`; the motion levels; a list jump that leaves the page still.

### Changed — BREAKING (suite-wide naming unification, 2026-10-27)

One vocabulary across the KeenMate components (rulebook D-NC-13..27). No aliases — rename on upgrade.

**Ready / defer / destroy now come from core `BlissElement`.**

| Old | New |
|---|---|
| `defer` attribute, `deferRender` property | `defer` attribute, `shouldDefer` property (core) |
| `el.ready()` | `el.release()` (removing `defer` still releases too) |
| `is-ready` host attribute, CSS `:host([defer]:not([is-ready]))` | `ready` host attribute + `:state(ready)` (core) |
| — | `el.whenReady(): Promise<void>` |
| `el.destroy()` (own) | core `el.destroy()`: the element stays inert afterwards (re-inserting it does not rebuild) |

**Inputs and attributes.** Config keys carry the suite prefixes (`is*Shown` / `is*Enabled` /
`should*` / `is*`), attributes are derived from them mechanically; limits are `max*Count`; one
`virtualScroll*` family; the form field is `name`.

| Old (property / attribute) | New (property / attribute) |
|---|---|
| `isMultipleEnabled` / `multiple` | `isMultiple` / `multiple` |
| `isCloseOnSelect` / `close-on-select` | `shouldCloseOnSelect` / `close-on-select` |
| `formFieldId` / `name` | `name` / `name` |
| `disabledMember` / `disabled-member` | `isDisabledMember` / `is-disabled-member` |
| `badgesMaxVisible` / `badges-max-visible` | `maxVisibleBadgeCount` / `max-visible-badge-count` |
| `optionHeight` / `option-height` | `virtualScrollItemHeight` / `virtual-scroll-item-height` |
| `virtualScrollBuffer` / `virtual-scroll-buffer` | `virtualScrollOverscan` / `virtual-scroll-overscan` |
| `shouldKeepSearchOnClose` / `should-keep-search-on-close` | `shouldKeepSearchOnClose` / `keep-search-on-close` |
| `isKeepOptionsOnSearch` / `keep-options-on-search` | `shouldKeepOptionsOnSearch` / `keep-options-on-search` |
| `isIconSlotReserved` / `reserve-icon-slot` | `shouldReserveIconSlot` / `reserve-icon-slot` |
| `isOptionTooltipFollowCursor` / `option-tooltip-follow-cursor` | `shouldOptionTooltipFollowCursor` / `option-tooltip-follow-cursor` |
| `isPruneMissingSelectionEnabled` / `prune-missing-selection` | `shouldPruneMissingSelection` / `prune-missing-selection` |
| `isPlacementLocked` / `lock-placement` | `shouldLockPlacement` / `lock-placement` |
| `fullscreenAutofocus` / `fullscreen-autofocus` | `shouldFullscreenAutofocus` / `fullscreen-autofocus` |
| `isActionsSticky` / `sticky-actions` | `isActionsSticky` / `actions-sticky` |
| `tab-behavior="select-highlighted"` | `tab-behavior="select-focused"` (focus = the keyboard cursor) |

**Selection and state.** `clearSelection()` on the controller (`el.controller`); real state is a
same-named property on the element AND the controller (no `get*()` duplicates).

| Old | New |
|---|---|
| `controller.clearAll()`, engine `clearAll()` | `controller.clearSelection()`, engine `clearSelection()` |
| action id `'clear-all'` (`actionButtons`, `action` event `detail.action`) | `'clear-selection'` |
| `SelectionSource` `'clear-all'` (before-callback `ctx.source`) | `'clear-selection'` |
| `labels.clearAll` (action button text) | `labels.clearSelection` (default still `Clear all`) |
| `labels.clearSelection` (inline ✕ aria-label) | `labels.clearAllSelections` (one key for both ✕ clear buttons) |
| `el.getSelected()`, `controller.getSelected()` | `el.selectedOptions`, `controller.selectedOptions` |
| `el.getValue()`, `controller.getValue()` | `el.selectedValue`, `controller.selectedValue` |
| `el.selectedItem` | `el.selectedOption`, `controller.selectedOption` |
| `controller.getOptions()` | `controller.options` |
| `el.searchText` | `el.searchTerm`, `controller.searchTerm` |

**Callback ctx nouns.** `item` is reserved for the action item (`/actions`); a per-option
ctx names the option `option`; no bare `index`; search text is `term`; every callback takes
one ctx.

| Old | New |
|---|---|
| per-option ctx `{ item }` (`getValueCallback`, `getDisplayValueCallback`, `getIconCallback`, `getIsDisabledCallback`, `getIsSelectableCallback({ item, node })`, all badge / render / tooltip callbacks, `renderSelectedContentCallback`, …) | `{ option }` (`ItemContext.option`) |
| `renderOptionContentCallback` / `getOptionTooltipCallback` ctx `index` | `optionIndex` |
| `searchCallback(term, signal, { searchTerm, entries })` | `searchCallback({ term, signal, entries })` — `term` is the `getSearchTermCallback` result for `target: 'callback'` when set, else the typed text (`MultiSelectSearchContext<T, TTerm>`) |
| `searchCallback` `entries[i].item` | `entries[i].data` (core `SearchEntry`; `item` is reserved for action items) |
| `selectedOrderCompareCallback(a, b)` | `selectedOrderCompareCallback({ a, b })` (`SelectedOrderCompareContext`) |
| `scrollToIndex()` / `scrollToValue()` / `scrollToGroup()` → `boolean` (element) / `void` (controller) | → `Promise<boolean>` (resolves once scrolled; `false` when closed / not in the visible list) |

**UI strings → `labels`** (rulebook D-NC-24). Every visible text and ARIA label is a key of
the one `labels` map — property (partial object) or JSON attribute
(`labels='{"noResults":"Nic","searchPlaceholder":"Hledat…"}'`); unset keys fall back to English.
The per-string inputs are removed:

| Old (attribute / property) | New `labels` key |
|---|---|
| `search-placeholder` / `searchPlaceholder` | `searchPlaceholder` (+ `filterPlaceholder` / `navigatePlaceholder` for the mode-aware default with `show-search-mode-toggle`) |
| `select-placeholder` / `selectPlaceholder` | `selectPlaceholder` |
| `no-data-placeholder` / `noDataPlaceholder` | `noDataPlaceholder` (see leftover decisions below) |
| `empty-message` / `emptyMessage` | `noData` (no options) / `noResults` (no matches; also the fullscreen counter) |
| `loading-message` / `loadingMessage` | `searching` |
| `search-hint` / `searchHint` | `searchHint` |
| `add-new-text` / `addNewText` | `addNew` (`{value}`) |
| `add-new-pending-text` / `addNewPendingText` | `addNewPending` (`{value}`) |
| `remove-button-tooltip-text` / `removeButtonTooltipText` (`{0}`) | `removeItem` (`{item}`) — one text for the × aria-label and its tooltip |
| `selected-popover-title` / `selectedPopoverTitle` | `selectedPopoverTitle` (`{count}`) |
| `labels.groupSelectedLabel` | `labels.groupSelected` |
| hard-coded `N selected` / `+N more` / `N of M` / `N matches` / `Switch to … mode` | `selectedCount`, `moreCount`, `matchPosition`, `matchCount` / `matchCountOne`, `switchToFilterMode` / `switchToNavigateMode` |

`labels` is now also an attribute (JSON). A `labels` change rebuilds the picker (the selection is kept).

### Changed — BREAKING (leftover decisions, 2026-10-28)

**Labels: empty states, searching, display fallback.**

| Old | New |
|---|---|
| `labels.empty` (one text for every empty dropdown) | `labels.noData` (`No data` — there are no options at all) and `labels.noResults` (`No results found` — options exist, the search matched nothing; also the fullscreen "no matches" counter) |
| `labels.noData` (closed-input placeholder for an empty list, default off) | `labels.noDataPlaceholder` |
| `labels.loading` (`Loading...`) | `labels.searching` (`Searching…`) — an async `searchCallback` search in flight |
| hard-coded `[N/A]` for an option without a display value | `labels.noDisplayValue` (default `[N/A]`); the value fallback stays `[N/A]` |
| defaults `Pick an option...` / `Search...` | `Pick an option…` / `Search…` (single `…` character) |

A label set to `''` is now deliberately empty (renders nothing) — `labels.selectPlaceholder: ''` no
longer falls back to the search placeholder. Unset keys still use the English default.

**Initial selection follows the native `defaultValue` / `value` pair.**

| Old | New |
|---|---|
| `initial-values` attribute / `initialValues` property | `value` attribute / `defaultValue` property — the initial selection and the `form.reset()` target (the live selection stays `selectedValue`) |
| `initial-values` always JSON-or-CSV | `value` is parsed per `value-format` — the grammar the control submits: `json` (default) / `array` → `["a","b"]` (bare `a,b` still accepted), `text` → `a,b` (split on `value-separator`) |

### Changed — BREAKING (form value model, 2026-10-28)

Rule shared by the form components: `el.value` is exactly what the form submits; the `value`
attribute is `defaultValue`. Priority: `getValueFormatCallback` > `value-separator` > `value-format`.

| Old | New |
|---|---|
| `value-format="csv"` | `value-format="text"` (`text \| json \| array`; default stays `json`) — the values joined by the NEW `value-separator` (default `,`) |
| no `value` property (only `selectedValue` / `defaultValue`) | NEW live `el.value` — get: the submitted value (`string` for `json` / `text` / `getValueFormatCallback`, `string[]` — one per `name[]` field — for `array`; works without `name`); set: the same form, parsed like the `value` attribute, applied silently (no select/deselect/change), the `value` attribute is not touched |
| `getValueFormatCallback` ignored by `value-format="array"` | the callback wins over every format: one field, also for `array` |
| `el.options` returned the assigned array | after the first build `el.options` returns the LIVE option list (same as `controller.options`: whatever source fed it, plus added-new options) via core `getLiveValue`; the assigned array before the build / while a write is pending |

### Added (form validity, 2026-10-28)

- A throwing `getValueFormatCallback` no longer propagates: the error is logged (`MULTISELECT:DATA`,
  error level), `''` is written into the hidden input (and returned by `el.value`), the host is
  marked invalid through core `setFormatError()` (`validity.customError`, `validationMessage` =
  the new `labels.valueFormatError`, default "The value could not be formatted.") so the form
  refuses to submit (`<form novalidate>` submits `''`), and the new **`value-format-error`** event
  fires with `{ error, value }` (+ `onValueFormatError` twin; `ValueFormatErrorEventDetail`). The
  next successful format clears the validity. `el.validity` / `validationMessage` / `willValidate` /
  `checkValidity()` / `reportValidity()` come from core.

### Fixed (form value model)

- An initial selection (`value` attribute / `defaultValue` / `<option selected>`) is now written to the
  hidden form input(s) on build — before, a form submitted nothing until the first interaction or
  options update.

### Added (naming unification)

- `getOptionByValue(value) → option | null` (element + controller): lookup by value (compared as
  strings); also finds a selected option no longer in `options`.

- `disabled` / `readonly` (`isDisabled` / `isReadonly`, reflected): disabled = no interaction,
  not focusable, not submitted (an ancestor `<fieldset disabled>` disables it too, via core);
  readonly = no selection change and no dropdown, but focusable and submitted.
- `isMessageShown` (element + controller), next to `showMessage()` / `hideMessage()`.
- `open` / `close` events (+ `onOpen` / `onClose` twins): the dropdown opened / closed, any
  reason. `detail` is the context (`controller`, `element`, presentation flags).

### Changed — BREAKING (interaction model, web-components-core rc15)

Callbacks, events and action buttons follow the shared KeenMate interaction model
(web-components-core `/actions`). No aliases — rename on upgrade.

**Every callback takes ONE `ctx` argument.** The option a per-option callback is about is
`ctx.option` (see the naming-unification ctx-noun table above). Every `ctx` (and every event detail) also carries `controller` (the public facade,
also `el.controller`), `element` (the host) — both non-enumerable, so `JSON.stringify` / logs /
LiveView `pushEvent` see only the data — and the presentation flags (`presentation`,
`isFullscreen`, `isModal`).

| Old | New |
|---|---|
| `getValueCallback(item)`, `getDisplayValueCallback(item)`, `getIconCallback(item)`, `getSubtitleCallback(item)`, `getGroupCallback(item)`, `getFullTitleCallback(item)`, `getSearchValueCallback(item)`, `getSelectedOrderCallback(item)`, `getPathCallback(item)` | same names, `(ctx)` → read `ctx.option` |
| `getDisabledCallback(item)` | `getIsDisabledCallback({ option })` |
| `getIsSelectableCallback(node)` | `getIsSelectableCallback({ option, node })` |
| `getBadgeDisplayCallback(item, ctx?)`, `getBadgeClassCallback`, `getSelectedItemClassCallback`, `getBadgeTooltipCallback`, `getRemoveButtonTooltipCallback` | `(ctx)` — `{ option, displayMode, isInPopover }` (always complete now; outside a render `displayMode` is the configured mode, `isInPopover` false) |
| `renderOptionContentCallback(item, ctx)`, `getOptionTooltipCallback(item, ctx?)` | `(ctx)` — `{ option, optionIndex, isSelected, … }` |
| `renderBadgeContentCallback(item, ctx)`, `renderBadgeCallback(item, ctx)`, `renderSelectedItemContentCallback(item, ctx)` | `(ctx)` — `{ option, displayMode, isInPopover }` |
| `renderSelectedContentCallback(item, ctx)` | `(ctx)` — `{ option }` |
| `renderGroupLabelContentCallback(groupName, ctx)` | `(ctx)` — `ctx.groupName` |
| `getCounterCallback(count, moreCount?)` | `getCounterCallback({ count, moreCount? })` |
| `getCountLabelCallback(selected, total)` | `getCountLabelCallback({ selectedCount, totalCount, groupName? })` |
| `getValueFormatCallback(values)` | `getValueFormatCallback({ selectedValues, selectedOptions })` |
| `getAddNewTextCallback(value)` | `getAddNewTextCallback({ value })` |
| `getSearchTermCallback(term, { target, behavior, match })` | `getSearchTermCallback({ term, target, behavior, match })` |
| `searchCallback(term, signal, { searchTerm, entries })` | `searchCallback({ term, signal, entries })` (`entries[i].data` is the option) |
| `customStylesCallback()` | `getCustomStylesCallback(ctx)` |
| `selectedOrderCompareCallback(a, b)` | `selectedOrderCompareCallback({ a, b })` (`SelectedOrderCompareContext`) — returns a sort number as before |

**Before-hooks — one contract:** `false` cancels, nothing continues, a value replaces; may be
async (except keydown); a throw cancels (logged).

| Old | New |
|---|---|
| `beforeSelectCallback(option, selectedOptions)` → `false` / a string (veto + toast) | `beforeSelectCallback({ option, selectedOptions, selectedValues, source })` → `false` vetoes. Explain a veto with `ctx.controller.showMessage(text, { type: 'warning' })`; a returned string no longer vetoes. May be async. |
| `beforeDeselectCallback(option, selectedOptions)` | `beforeDeselectCallback(ctx)` — same shape and contract |
| bulk gestures (Select-All, Clear-selection, group checkbox, tree-cascade toggle, inline ✕, count ×, "+N more" ×) bypassed the vetoes | each option goes through the veto (`ctx.source`: `select-all` / `clear-selection` / `group` / `clear` / `badge` / `option`); vetoed ones are skipped, the rest apply in ONE change. `setSelected()` and form reset stay veto-free. |
| `beforeSearchCallback(term)` → string / `null` | `beforeSearchCallback({ term })` → a string replaces the term, `false` skips the search (was `null`) |
| `addNewCallback(value)` → option / `null` cancels | `beforeAddCallback({ value })` → the option (appended + selected), `false` cancels (was `null`), nothing → only the `add` event fires (create it yourself) |
| `keydownCallback(ctx)` → `true` = handled | `beforeKeydownCallback(ctx)` → `false` suppresses the built-in handling (synchronous). `ctx.controller` is the one public controller (focus methods included); `ctx.selectedValues` holds the real values (was strings). |
| — | `beforeActionCallback(detail)` → `false` cancels an action item (its `onClick`, the `action` event and the built-in) |

**Action buttons** are core action items.

| Old | New |
|---|---|
| `{ action: 'custom', text, onClick }` | `{ id: 'export', text, onClick }` (`action` is only for built-ins; custom items are identified by `id`) |
| `onClick(multiselect, ctx)` | `onClick(detail)` — the `action` detail (ctx + `action`, `id`, `item`, `source`, `sourceEvent`, `triggerElement`, `dataset`) |
| `getTextCallback(ms, ctx)`, `getIsVisibleCallback`, `getIsDisabledCallback`, `getClassCallback`, `getTooltipCallback` | `(ctx)` — the ctx is the selection snapshot (`selectedValues`, `selectedOptions`, `options`, `selectedCount`, `optionCount`, `isOpen`, `searchTerm`) |
| `ctx.button` | gone — at activation the clicked item is `detail.item` |
| `onClick` only ran for `custom` buttons | runs for built-ins too, before the built-in |
| — | string shorthand: `actionButtons: ['select-all', 'clear-selection']` (default text from `labels.selectAll` / `labels.clearSelection`) |
| — | `icon`, `isDanger`, `isToggled` / `getIsToggledCallback` (toggle state ON → `aria-pressed`, `.ms__action-btn--toggled`; named `isToggled`, not `isActive`, per core), `getIconCallback` |
| button text inserted as HTML | text and icon are inserted as text |
| `data-button-index` on the button | `data-ms-item-index`; `data-action` = built-in name or `custom`, `data-id` = the item `id` |

**Events**

| Old | New |
|---|---|
| — | `action` event (+ `onAction`): every action button, built-in or custom, and every `data-action` element in rendered option content (`source: 'option'`, `detail.option`), badge content (`source: 'badge'`) or a `showMessage` element (`source: 'message'`). Order: `beforeActionCallback` → `onClick` → built-in → `action` — **a notification after the fact** (core #15): the event sees the state the built-in left, and the detail's selection snapshot (`selectedValues`, `selectedCount`, …) is re-read before it fires, so `select-all` reports the new selection. To prevent a built-in use `beforeActionCallback`. |
| `el.onSelect = (e) => e.detail.option` (all `on*` props got the CustomEvent) | `el.onSelect = (detail) => detail.option` — `onSelect`, `onDeselect`, `onChange`, `onAdd`, `onAction`, `onReady` receive the **detail** |
| `ready` detail `undefined` | `{ controller, element, presentation… }` |
| `MultiSelectEventDetail` (one catch-all type) | `SelectEventDetail`, `DeselectEventDetail`, `ChangeEventDetail`, `AddEventDetail`, `ReadyEventDetail`, `MultiSelectActionEventDetail` |
| events `composed: true` | `composed: false` (dispatched on the host and bubbling — listeners on the element or its ancestors are unaffected) |
| remove-hidden ("+N more" ×) fired one `change` per removed item | one `change` |

**Controller / API**

| Old | New |
|---|---|
| `MultiSelectKeyboardController` (keydown only) + `MultiSelectController` | one `MultiSelectController` — `el.controller` and `ctx.controller` everywhere; adds `isOpen`, `refresh()`, the focus methods, `selectValue` / `deselectValue` / `toggleFocused`; `scrollTo*` return `Promise<boolean>`; `setSearch` removed (use `search`) |
| `showMessage(content, { variant, duration })` | `showMessage(content, { type, autoHideMs, placement })`; `MessageVariant` → `MessageType` |
| `WebMultiSelect` export | `MultiSelectEngine` (standalone use only — drive the element through `el.controller`) |
| engine options `onAddNew({ value, option })`, `onSelect(option)`, `onDeselect(option)`, `onChange(options)` | `onAdd(detail)`, `onSelect(detail)`, `onDeselect(detail)`, `onChange(detail)`, `onAction(detail)` |
| `MultiSelectOptions` (legacy), `MultiSelectKeydownContext`, `ActionButton` | removed — `MultiSelectConfig`, `KeydownContext`, `MultiSelectActionItem` |

**Internal controls use `data-ms-action`** (`data-action` / `data-id` are reserved for action
items): the add-new prompt, `show-selected`, `clear-count`, `remove-hidden`. A
`renderBadgeCallback` remove control is now `data-ms-action="remove"` (or `.ms__badge-remove`).
CSS that targeted `.ms__badge[data-action="show-selected"]` → `[data-ms-action="show-selected"]`.

### Changed — BREAKING (member defaults for all data)

- **`value` / `label` / `group` / `icon` / `subtitle` / `disabled` are now the real member
  defaults** (`valueMember`, `displayValueMember`, `groupMember`, `iconMember`,
  `subtitleMember`, `isDisabledMember`), for every data source — not only declarative `<option>`
  children. `ms.options = [{ value: 1, label: 'Prague' }]` now works with no configuration
  (before, it rendered `[N/A]` and `selectedValue` returned `null`). Consequences: data that
  happens to carry a `group` / `icon` / `subtitle` / `disabled` field is now grouped / iconed /
  disabled by it — set the member to `null` (property) to opt out; removing a `*-member`
  attribute resets it to the default instead of clearing it.
- **A `get*Callback` now always overrides its member.** Previously the member won when the
  option had that property and the callback was only a fallback.
- Primitive option arrays (`['Prague', 'Brno']`, `[10, 20]`) work: each option is its own value
  and label (they rendered `[N/A]` before).

### Changed — BREAKING (form reset)

- **`form.reset()` restores the initial selection instead of clearing it.** The default is
  the `value` attribute / `defaultValue` property (was `initial-values`) or declarative
  `<option selected>` children, like a native `<select>`; with no initial values the selection is cleared as before. Selecting from
  JS never rewrites `value` / `defaultValue`, so it stays the reset default (same rule as
  web-daterangepicker's `value`). A reset no longer fires `deselect` / `change` (it is not a
  user action, and a native `<select>` doesn't fire them either).

### Removed — BREAKING

- **`show-debug-info` / `showDebugInfo`** (deprecated) and the in-component "Debug Info" panel
  are gone, with `.ms__debug-info` / `.ms__debug-stats`, `src/css/debug.css` and the
  `--ms-debug-*` variables. Use per-instance logging instead: `el.enableLogging()`, or the
  page-wide `window.components['web-multiselect'].logging`.

### Added

- `--ms-action-button-danger-color`, `--ms-action-button-toggled-color`,
  `--ms-action-button-icon-gap`; `.ms__action-btn--danger`, `.ms__action-btn--toggled`,
  `.ms__action-btn-icon`, `.ms__action-btn-label`.
- `labels.selectAll` / `labels.clearSelection` (default text of the built-in buttons).
- Exported types for every callback ctx: `MultiSelectContext`, `ItemContext`, `TreeNodeContext`,
  `CounterContext`, `CountLabelContext`, `ValueFormatContext`, `AddContext`,
  `BeforeSearchContext`, `SearchTermCallbackContext`, `MultiSelectSearchContext`,
  `BeforeSelectContext`, `BeforeDeselectContext`, `SelectedOrderCompareContext`, `SelectionSource`,
  `KeydownContext`, `MultiSelectAction`, `MultiSelectActionItem`, `MultiSelectActionEventDetail`,
  `OpenEventDetail`, `CloseEventDetail`, `ValueFormatErrorEventDetail`, `MessageType`, `MessageOptions`.

### Fixed

- **Stale hidden form inputs:** a picker rebuild (any reinit input — `labels`, `multiple`, `name`,
  `data-options`, …), a removal or `destroy()` left the previous `<input type="hidden">` fields in
  the light DOM, so the form submitted the old value next to the new one (and under the old `name`).
  `destroy()` now also clears a `value-format-error` validity.
- **Selection lost or resurrected on a rebuild:** a `value` assigned before the first build
  was reset by the next rebuild, and a selection the user had cleared came back as the default.
  A rebuild now keeps the live selection (an empty one included, and values whose option isn't
  loaded yet); only a changed `value` attribute (defaultValue) replaces it. Selected "add new"
  options stay selected when the option source is re-parsed.
- **DOM moves keep the picker:** moving the element (reorder, into a `<dialog>`, a portal)
  rebuilt it and reset the selection to the default. A move now only closes the dropdown; the
  picker is released when the element stays detached (core `removedCallback`), and re-attaching
  restores its selection. While detached, `value` / `selectedValue` / `selectedOptions` report
  the held state.
- **Loader stuck on:** clearing the search (Escape, `clearSearch()`, closing, "add new") or a
  `beforeSearchCallback` veto while an async `searchCallback` was in flight left "Searching…"
  up on every later open. Dropping the term now aborts the request (and a pending debounce).
- **A torn-down picker kept acting:** an async `before*Callback` / `beforeActionCallback` that
  resolved after a rebuild or `destroy()` still selected and fired `select` / `change` /
  `action`. It now does nothing. A teardown while open fires `close` (no unpaired `open`).
- `el.value = 'a,b'` / `setSelected([...])` on a single-select held several values.
- Enter on a pending "add new" prompt ran `beforeAddCallback` again and duplicated the option.
- `beforeAddCallback` returning `true` added an option `true`, and `beforeSearchCallback`
  returning `true` searched for `"true"`. `true` now means "go ahead" in both; a non-string
  term from `beforeSearchCallback` is ignored with a warning.
- A tree-cascade toggle with an async `beforeSelectCallback` / `beforeDeselectCallback` could
  flip the subtree back when clicked twice while the veto was pending.
- Changing `search-input-mode` live made a `readonly` control typeable.
- **`search-input-mode="hidden"` opened only from the chevron:** the input was hidden with
  `visibility: hidden`, which takes no clicks and no focus, so a click on the field did nothing
  and Tab skipped the control. The hidden input is now transparent (`.ms__input--hidden`) and
  read-only: a click on the field opens / closes the dropdown, and focus, arrows and Enter work.
- **The input's focus ring flashed on every option click:** pressing an option moved focus to
  its checkbox, so the wrapper's `:focus-within` ring dropped and came back; with single-select /
  `close-on-select` focus was lost for good (Tab restarted from the page). A press on an option
  no longer moves focus (as the fullscreen sheet already did); the input keeps it throughout.
- **Selected-items popover rows at 100+ selected matched no other badge:** in virtual-scroll mode
  the rows were a fixed `badge-height` of 36px (fullscreen: 36 × scale × 1.2), while every other
  badge is `--ms-badge-height` (27px; 4.2 × `--ms-rem` in the fullscreen sheet), and a theme's
  `--ms-badge-height` never reached them. **`badge-height` now has no default:** unset, the rows
  measure `--ms-badge-height` and the row gap `--ms-selected-popover-body-gap` in the popover
  itself; set it only to force a different height. A presentation switch (floating ⇄ fullscreen)
  while the popover is open rebuilds the virtual list, so the rows and the scroll area follow.
- **`scrollToIndex` / `scrollToValue` / `scrollToGroup` with `{ block: 'end' }` in virtual-scroll
  mode put the row at the top** (it fell through to `start`); it now lands at the bottom edge.
- A disabled control still ran consumer `data-action` triggers (rendered badges, messages).
- `badges-display-mode` changed while `collapse-badges-below` had collapsed the badges undid the
  collapse until the next resize; the new mode now lands when the box widens.
- `el.options = …` skipped the source precedence: with `<option>` children it showed the
  assigned list until the next rebuild switched back; `el.options = []` blanked out a
  `data-options` list. It now resolves exactly like a build (`<option>` > `options` >
  `data-options`).
- `form.reset()` while deferred or detached was ignored — a `value` assigned earlier was
  applied on release.
- `min-search-length` counts the term as typed on both paths (the built-in search trimmed it,
  the `searchCallback` path didn't): `" b"` passes a minimum of 2. Trimming is the term
  preparation's job (`getSearchTermCallback`); return `''` from it (or `false` from
  `beforeSearchCallback`) to refuse a term.
- Exported `ActionsLayout`, `ActionsPosition`, `ActionsAlign` and core's `LoaderRenderContext`
  (the `renderLoadingCallback` context).
- `data-action` markup inside rendered option content was hijacked as an action button
  (a `select-all` there ran Select-All, anything else did nothing); it now fires the `action`
  event and never toggles the row.
- The `actionButtons` description promised default Select-All / Clear buttons when unset; none
  render (and none did).
- `min-search-length` was ignored by the built-in (local) search: typing one character filtered
  the list (and highlighted matches) even with `min-search-length="2"`. Only the async
  `searchCallback` path honoured it. Below the threshold the term now counts as empty in both
  filter and navigate mode, flat and tree; changing the attribute live re-runs the typed term.
- Docs: the space reservation before upgrade (`web-multiselect:not(:defined)` in `style.css`) only
  works when `style.css` is linked in `<head>`; `docs/usage.md` said the JS import "includes
  styles". Usage docs now explain this and suggest `modulepreload`. The example pages now link
  the stylesheet, so they no longer jump on load.

### Changed — standalone colors follow the contract (no visible change with base-css-variables loaded)

Without `@keenmate/base-css-variables` on the page the component used hand-picked fallbacks
that had drifted from the contract: a sky accent with the old `#2563eb` (violet-blue) hover,
badge text in the raw accent (sky on its own tint ≈ 2.5:1), a blue-50 tint that ignored the
accent. Now inputs fall back to the contract's defaults and everything derived from them to the
contract's **formula on the `--ms-*` token**, so a standalone `--ms-accent-color` override
brings its hover, tint and text along.

- **Accent:** `--ms-accent-color` is blue `#3b82f6` again (2.6.0-rc03 had sky `#0ea5e9`; the
  contract's default since base-css-variables 2.0.0-rc05).
  `--ms-accent-color-hover` = accent 15% toward black (light) / white (dark);
  `--ms-accent-color-light` = accent 10% / 20%; `--ms-text-color-on-accent` = black or white
  by APCA (was always white). New `--ms-accent-text-color` (the accent as text: 45% toward
  black / 25% toward white) for badge text, the add-new row and the fullscreen info icon.
- **Surfaces / text:** new `--ms-main-bg` (`#ffffff` / dark `#1e293b`, was `#1a1a1a`),
  `--ms-elevated-bg`, `--ms-disabled-bg`, `--ms-shadow-color`; `--ms-text-color-1` is the
  contract's slate (`#334155` / `#f1f5f9`, was `#111827` / `#f5f5f5`); text levels 3 / 4,
  `--ms-border-color`, `--ms-primary-bg` (hover), tooltip and on-status-fill text are the
  contract formulas.
- **The field outline is its own token:** standalone `--ms-input-border-color` is the
  contract's control outline (text mixed 45% / 35% into the bg), no longer `--ms-border-color`
  (the divider) — as it already was with the contract loaded. **To recolor the field border,
  set `--ms-input-border-color`**; `--ms-border-color` recolors dividers and panel edges. The
  checkbox border follows the field outline (was a fixed `#8f8f8f`).
- **Scales:** standalone z-index = the contract's (dropdown 7500, popover 7600, tooltip 9000,
  were 9999 / 10000 / 10000); disabled opacity 0.65 everywhere (was 0.4 / 0.5 / 0.6); shadows
  use one shadow color (15% light / 40% dark; dropdown `0 8px 16px`); the info icon is the
  contract's glyph.

### Internal

- Depends on the published `@keenmate/web-components-core` (was the local `file:` link; rc15 at the time, now `^1.0.0-rc17`).
- **`npm run check:contract`** (in `build`): `@keenmate/base-css-variables` ^2.0.0-rc06 as a
  devDependency; `base-contract-check src` fails the build on unknown `--base-*` reads, input
  fallbacks that differ from the contract, and literal fallbacks for derived tokens. Deliberate
  differences (10px rem base, inherited font, option-title state colors) are in
  `contract-check.json`. e2e: the dark-mode contrast helper converts any computed color
  (`oklch(…)`, `color(srgb …)`) via canvas; border / custom-styles tests use
  `--ms-input-border-color`.
- **Built on `@keenmate/web-components-core` 1.0.0-rc15** — its naming-review renames:
  `shouldReflect` in the input table, `sizeChanged()` for the container-responsive badge
  collapse, `createPresentationContext()`, `OverlayHandle.destroy()`, and the positioning options
  `shouldFlip` / `shouldFollowCursor` / `shouldUseFixedContainingBlock` / `onBeforeCompute`;
  `getSearchTermCallback` is passed to core's `prepareSearchTerm` under its own name. No change
  to the element's attributes, properties or events.

## [2.6.0-rc03] - 2026-10-22 [PUBLISHED]

### Added

- **`tab-behavior` — Tab can select.** Tab (and Shift+Tab) with the dropdown open used to close it
  and move on, dropping the highlighted option: type `cesky kru`, Tab, and the field stayed empty.
  `tab-behavior` decides what Tab selects before focus moves on:
  `select-highlighted` (the highlighted option, including the first match highlighted while
  typing), `select-navigated` (only an option the user moved to with the arrows, PageUp/PageDown or
  Home/End; typing resets it), or `close` (nothing — the 2.5 behaviour). Unset: `select-highlighted`
  in single-select, `close` in multi-select. Tab only ever adds — an already-selected option stays
  selected, so it never un-picks in multi-select — and a `beforeSelectCallback` veto still applies.
  A Tab selection fires `select` / `change` and updates the form value like Enter does. New
  `TabBehavior` type export. Examples: DA05 cascade gets the controls and before/after fields to
  tab through.

- **Single-select opens at its value.** Opening a single-select (Tab, click) with no search term
  now puts the keyboard highlight on the selected option and scrolls it to the middle of the
  list, like a native `<select>`: with Item 30 of 50 selected, ArrowUp goes to 29 instead of
  starting from the top. The scroll is instant and moves only the list (not the page); virtual
  scrolling renders the row first. Typing still highlights the first match, and tabbing straight
  through changes nothing (the highlighted option is already selected). Multi-select is unchanged.

### Changed

- **Single-select clears its search when it closes.** `should-keep-search-on-close` is now
  tristate: unset keeps the search in multi-select (as before) but clears it in single-select,
  where the term is finished once a value is picked or focus leaves the field. Before, tabbing
  out of a single-select after typing `cesk` and coming back with Shift+Tab reopened it with
  `cesk` still in the box and the list still filtered. **Behaviour change:** set
  `should-keep-search-on-close="true"` to keep the old single-select behaviour.

- **The keyboard-focused option has a background fill again** — an exception to the shared
  item-state contract. 2.6.0-rc01 switched focus to `--base-focused-bg` (transparent) with a 1px
  inset ring, as in the tree components. In a combobox the focused option is what Enter / Tab
  will pick, and with a single result (type `globex`) its ring sits on the panel border, so
  nothing looked highlighted. `--ms-option-bg-focused` now uses the hover fill
  (`--ms-option-bg-hover`) under the ring and no longer reads `--base-focused-bg`; override
  `--ms-option-bg-focused` to change it.

### Internal

- **Search primitives come from `@keenmate/web-components-core/search`** (core `1.0.0-rc14`), the
  module the 2.6.0-rc02 search model moved into so other Keenmate components (web-treeview next)
  match and highlight the same way. `src/search.ts` is gone; term preparation (incl. keep-last-valid
  regex), matching and the highlight index mapping now call core. No API or behaviour change:
  `normalizeSearchText` and the search types (`SearchBehavior`, `SearchMatch`,
  `SearchTermContext`, `PreparedSearchTerm`, `SearchEntry`, `SearchCallbackContext`) are
  re-exported from core under the same names; the e2e suite passed unchanged and the bundle size
  is flat.

## [2.6.0-rc02] - 2026-10-22 [PUBLISHED]

### Changed

- **Selected options read `--base-selected-*`** (was `--base-highlighted-*`), following
  `@keenmate/base-css-variables` 2.0.0-rc03, which renamed the item state: *selected* = the
  click / Ctrl / Shift-click set, *checked* = the checkbox. `--ms-option-bg-selected`,
  `-bg-selected-hover`, `-color-selected`, `-title-color-selected` and `-outline-selected` now
  read `--base-selected-bg` / `-bg-hover` / `-text-color` / `-outline`; the `--ms-*` names and
  the defaults are unchanged. A theme that set `--base-highlighted-*` must rename it.

- **Placeholder and hint fall back to text step 3** (`--ms-text-color-3`, was `-4`), following
  `@keenmate/base-css-variables` 2.0.0-rc03, which moved `--base-input-placeholder-color` to
  `--base-text-color-3`: the faint step was too light to read (about 2:1). With the contract loaded
  the placeholder simply follows the token; `--ms-hint-color` now uses step 3 like the contract's
  hints.

- **Dark / light from the page works in Firefox and Safari.** The component no longer uses
  `:host-context()` (Firefox doesn't support it, Safari only partly). It reads the
  `data-context-theme` attribute that `@keenmate/web-components-core` 1.0.0-rc13 sets on the host:
  the page's theme (`data-theme`, `data-bs-theme`, `.dark` / `.light` on `<html>` or `<body>`) is
  detected once and shared by every Keenmate component. A per-instance `data-theme` still wins.
  **Behaviour change:** a theme signal on a wrapper `<div>` (not `<html>` / `<body>`) is no longer
  picked up on its own — add `theme-source="closest"` (nearest ancestor with a signal) or
  `theme-source="<selector>"` to the element. Core dependency bumped to `1.0.0-rc13`.

- **Primary used as text reads `--base-primary-text-color`** (base-css-variables 2.0.0-rc03): the
  badge text (`--ms-badge-text-color`), the "add new" row (`--ms-add-new-color`) and the fullscreen
  info icon (`--ms-fullscreen-info-color`). The raw primary on its own 10% tint was about 2.6:1;
  the contract's primary foreground is darker in light mode and lighter in dark mode, ≥ 4.5:1.
  Standalone (no contract) they still fall back to `--ms-accent-color`.

- **Disabled opacity follows `--base-disabled-opacity`** (0.65 in the contract):
  `--ms-disabled-opacity` (was 0.5), `--ms-disabled-input-opacity` (was 0.6) and the disabled
  fullscreen pager buttons (was 0.4) — one fade for every disabled control on the page. The old
  values stay as the standalone fallbacks, so disabled items are slightly less faded with the
  contract loaded.

- **Standalone fallbacks match the 2.0.0-rc03 contract defaults:** accent `#3b82f6` → `#0ea5e9`
  (`--base-primary-color`), error message `#ef4444` → `#dc2626` (`--base-danger-color`), success
  message text white → black (white on `#10b981` was about 2.5:1). No change with the contract
  loaded.

- **Popover header and disabled-selected tint use `--ms-accent-color-light`**
  (`--base-primary-bg-subtle`) instead of their own 10% `color-mix`, so they get the contract's
  dark-mode tint (20%) too.

- **Docs: override `--ms-accent-color` together with `--ms-text-color-on-accent`.** The text on
  accent fills (checkbox tick, counter, badge ×) comes from `--base-on-primary-text-color`, which
  is picked for the *base* primary, not for a custom accent. The header example in `variables.css`
  and `docs/theming.md` now pairs emerald with black text.

### Added

- **Theme API re-exported:** `setThemeMode('light' | 'dark' | 'auto')`, `getThemeMode()`,
  `getThemeContext()`, `observeThemeContext()` and their types, from the core. `setThemeMode`
  forces every Keenmate component on the page at once.

- **`search-behavior` / `searchBehavior`: accent-insensitive search, on by default.** Controls
  how local search compares the typed term with each option:
  - `normalized` (new default) ignores case and diacritics: `ces` finds `Český`, `muller` finds
    `Müller`, `lodz` finds `Łódź`.
  - `case-insensitive` ignores case only. This is the previous behavior: set it to keep
    accent-sensitive matching.
  - `exact` is case- and diacritic-sensitive.

  In every mode text is Unicode-normalized (NFC), so a composed `č` and a decomposed `c` +
  combining caron match each other. The `<mark>` highlight follows the same rules, so `ces`
  highlights `Čes` in `Český`. Internal search only: no effect on `searchCallback` or `regex`
  matching. Changing it re-runs the current search in place, for a page-level switch.

- **`search-match` / `searchMatch`: where internal search looks for the term.** `contains`
  (default, as before), `equals` (the whole value, for codes: `haxkl324` finds `HAxKL324` but not
  `HAxKL3245`), `starts-with` / `ends-with` (the whole value), `word-starts-with` /
  `word-ends-with` (any word, so `kru` finds `Český Krumlov`), or `regex`. A regex is tested
  against the raw search value without normalization, so case and accents are up to the pattern.
  A typed pattern that doesn't compile keeps the last valid result. Live, like `search-behavior`.

- **`getSearchTermCallback(term, context)`: prepare the term yourself.** Runs after
  `beforeSearchCallback`, with `context.target` set to `'internal'` or `'callback'`. For internal
  search, return a string (used as-is) or a `RegExp`, e.g. so `ha-324/56` finds `HA 324-56`. For
  `searchCallback`, return anything (objects too); it arrives as `context.searchTerm`.

- **`searchCallback` gets a third `context` argument** with `searchTerm` (the prepared term) and
  `entries`: every option paired with its raw search value, which may now be an object, e.g.
  `{ title, zip }` from `getSearchValueCallback`, so your own search can match a zip code. `entries`
  is built on first access, and it's the same array until the options change, so a search engine
  can key its index on it. The callback may also return results synchronously. Existing
  `(term, signal)` callbacks are unaffected.

- **`normalizeSearchText(text, behavior?)` exported**: the standard normalization, for custom
  search.

- **Search values are prepared once per option.** The search value (`searchValueMember` /
  `getSearchValueCallback`, else the display value) and its normalized form are cached per option
  on first use. A keystroke is one lookup per option. Before, every keystroke re-read and
  lowercased every option's value. Replacing `options`, `refresh()`, or changing a member /
  callback that feeds the value re-prepares.

### Fixed

- **`mobile-presentation="fullscreen"` closed itself on open in Firefox and Safari.** The
  dropdown opens on the input's `mousedown`, and the guard that keeps the follow-up `click`
  from counting as an outside-click was cleared by a zero-delay timer. Firefox and WebKit run
  that timer before the `click` (as does any real press held longer than a tick), so the sheet,
  which appears under the pointer, closed at once. The guard now lasts for the whole opening
  gesture: the gesture's `click` consumes it, and the next `pointerdown` clears it if no click
  arrives.

- **The per-group count chip no longer looks squashed.** It had no vertical padding (so the
  row height wouldn't change when it appears), so the `[N]` brackets touched its top and
  bottom edges. Most visible in the phone overlay. The chip now has
  `0.2 × --ms-rem` of vertical padding, cancelled by an equal negative margin, so it extends
  into the header's padding without changing the row height. To leave room for it,
  `--ms-group-label-padding` grows from `0.4` to `0.6 × --ms-rem` vertically, so every group
  header is about 4px taller (about 5px in the overlay). The chip also stops inheriting the
  header's uppercase and letter-spacing, which pushed the count off-centre.

- **Flat-list search trims the term**, as tree search already did. `york ` (trailing space) no
  longer misses `New York`, and a whitespace-only term shows every option instead of filtering
  on spaces.

### Internal

- **e2e runs on Firefox and WebKit too.** New Playwright projects: `firefox`, `webkit`
  (desktop) and `mobile-webkit` (iPhone 14). Three specs that clicked a badge hidden under an
  open popover or dropdown (only Chromium's hit-test let those clicks through) now close the
  panel first, as a user would. The ancestor dark-mode specs now pass in all three engines
  (theme context, above); a new spec covers page detection from `<html class="dark">`.

## [2.6.0-rc01] - 2026-10-20 [PUBLISHED]

### Changed

- **Reads `@keenmate/base-css-variables` 2.0.** `--base-primary-color[-hover|-active]` and
  `--base-primary-bg-subtle[-hover]` (were `--base-accent-color*` / `-color-light[-hover]`),
  `--base-on-<role>-text-color` (was `--base-text-color-on-accent` / `--base-text-on-<role>`),
  `--base-input-text-color` (was `--base-input-color`), `--base-input-icon-color` /
  `-icon-bg-hover` (were `--base-input-clear-*`), `--base-tooltip-text-color` (the
  `--base-tooltip-color` duplicate is gone), and the item-state names below. The component's
  own `--ms-accent-*` tokens keep their names.
- **Message backgrounds read `--base-<role>-color`** instead of `--base-<role>-bg` (removed in
  2.0; it was a copy of `-color`).
- **Tooltip background reads `--base-tooltip-bg` directly** (the `--base-inverse-bg` step is
  removed in 2.0). No visual change.
- **Option selected / focused states read the shared item-state tokens**, so a selected or
  keyboard-focused option looks identical to a highlighted / focused row in the Keenmate tree
  components on the same page. Each read keeps an inline fallback.
  - Selected: `--ms-option-bg-selected` → `var(--base-highlighted-bg, <10% accent>)`;
    new `--ms-option-bg-selected-hover` (`--base-highlighted-bg-hover`),
    `--ms-option-color-selected` (`--base-highlighted-text-color`, default `currentColor`)
    and `--ms-option-outline-selected` (`--base-highlighted-outline`, default `none`,
    drawn as an inset outline like the focus outline).
  - Focused: `--ms-option-bg-focused` → `var(--base-focused-bg, transparent)`,
    `--ms-option-color-focused` → `var(--base-focused-text-color, currentColor)`,
    `--ms-option-outline-focused` → `var(--base-focused-outline, 1px solid …)`.
  - **The focus outline is 1px (was 2px)**; `--ms-option-focus-outline-offset` is
    `calc(-1 * var(--base-outline-width, 1px))` (was `-2px`), so it stays inset at any width.
  - **A keyboard-focused option no longer gets the grey `--ms-primary-bg` background** — the
    outline alone marks focus. Focused + hover shows the normal hover fill.
  - Selected + focused shows the selected tint plus the focus outline
    (`--ms-option-bg-selected-focused` → `var(--ms-option-bg-selected)`; was a 15% accent mix).
  - The search-match state (8% tint + 3px leading bar) and plain hover (`--base-hover-bg`) are
    unchanged.
- **Controls take the control outline, not the divider** (base-css-variables 2.0.0-rc02 made it
  stronger): new `--ms-input-border-color` (`--base-input-border-color`) drives the input
  fallback, the Select All / Clear All action buttons and the count pill (were
  `--ms-border-color`, which nearly vanished in some themes).
- **Focus halo:** the focused input and the fullscreen search show
  `--ms-input-box-shadow-focus` (`--base-input-box-shadow-focus`, the soft ring pure-admin's
  inputs use). Before, only the border changed.
- **Panels share the dropdown surface:** the sticky actions bar and the floating hint read
  `--ms-dropdown-bg` (were `--base-main-bg`, a different strip when a theme retargets
  `--base-dropdown-bg`); the selected-items popover reads `--base-dropdown-border` and the
  dropdown shadow (was its own two-layer shadow). The unreachable `--base-elevated-bg` step in
  the dropdown / popover background fallback is gone.
- **Placeholder no longer fades twice:** `--ms-placeholder-opacity` defaults to 1, because
  `--ms-input-placeholder-color` is already the faint text level (`--base-text-color-4`).
- **Disabled checkbox background** reads `--ms-input-bg-disabled` (`--base-input-bg-disabled`;
  was the hover overlay).
- **Every border width follows `--base-border-width`** through the new `--ms-border-width`
  (hint, dropdown and popover borders, separators, checkbox, badge counter, message).
- **Shadows share one tone with pure-admin: `--base-shadow-color`.** Hint, message, tooltip,
  selected-items popover and the dropdown fallback keep their sizes but take their colour from
  `--base-shadow-color` (falls back to the previous black when the base layer is absent). The
  tooltip shadow reads `--base-shadow-md`.
- `--ms-icon-info` reads `--base-icon-info`, `--ms-icon-add-new` reads `--base-icon-add` (the
  non-existent `--base-icon-plus` step is gone), the debug panel uses `--base-font-family-mono`,
  and the remaining hard-coded `ease` transitions use `--ms-easing-snappy`.
- **Item-state text colors reach the option title:** new `--ms-option-title-color-focused` /
  `-selected` read `--base-focused-text-color` / `--base-highlighted-text-color` (the title has
  its own color, so those tokens only recolored the row before). Default unchanged.
- **Icons inside the input share `--base-input-icon-color`:** the chevron
  (`--ms-toggle-icon-color`) and the fullscreen search clear / mode toggle (were the undeclared
  `--ms-text-muted-color`, i.e. full text color).
- **Stacking follows `--base-z-*`:** `--ms-z-index-dropdown` / `-popover` / `--ms-tooltip-z-index`
  read `--base-z-dropdown` / `-popover` / `-tooltip` (pure-admin: 7500 / 7600 / 9000), so page
  toasts and tooltips stack the same way around the component; the phone sheet sits one step
  above tooltips. Standalone values are unchanged (9999 / 10000 / 10001).
- **Tree indent scales with `--ms-rem`** (`0.75` / `1.25 × --ms-rem`; was real `rem`, which
  ignored `--base-rem`). Same 7.5 / 12.5px on a 10px root.
- The `defer` placeholder reserves `--ms-input-height` (was a fixed 3.5, short of a 3.8 theme).
- **`--ms-fullscreen-rem` is `calc(1.2 * var(--ms-rem))`** (was a fixed `12px`), so the phone
  view is always the larger one — with `--base-rem: 1rem` on a 16px page the 12px sheet was
  smaller than the floating dropdown.

### Removed

- **44 variables nothing read** (no CSS rule, no other variable in use and no script referenced
  them, so setting them never had an effect): `--ms-input-border-width`, `--ms-input-text`,
  `--ms-dropdown-box-shadow-semantic`, `--ms-accent-color-active`,
  `--ms-accent-color-light-hover`, `--ms-text-color-2`, `--ms-text-primary`,
  `--ms-primary-bg-hover`, `--ms-border`, `--ms-option-color`, `--ms-toggle-color`,
  `--ms-transform-rotate-180`, `--ms-badge-bg` / `-bg-hover` / `-bg-active`, `--ms-badge-gap` (the
  gap is `--ms-badges-gap`), `--ms-badge-counter-bg`, `--ms-badge-counter-border-radius`,
  `--ms-more-badge-bg` / `-hover-bg` / `-active-bg` (the "+X more" badge is the counter variant),
  `--ms-counter-bg` / `-bg-hover` / `-color` (the in-input counter is `--ms-counter-badge-*`),
  `--ms-action-btn-bg` / `-bg-hover` / `-color` / `-border-color-hover` (the buttons read
  `--ms-action-button-*`), `--ms-loading-text-color` (`--ms-loading-color`), `--ms-tooltip-color`
  (`--ms-tooltip-text-color`), `--ms-checkbox-checkmark-thickness`, and the never-applied
  `--ms-font-size-*`, `--ms-font-weight-*`, `--ms-line-height-tight` and `--ms-spacing-*` scales
  (font sizes and weights read `--base-*` directly). With them the manifest drops seven
  `--base-*` tokens that only fed them. Also second copies of 22 color tokens declared twice in
  `variables.css` (same values).

### Fixed

- **Declarative `<option>` children rendered every option as "[N/A]"** (regressed in 2.5.0).
  Since the core null-clear contract, unset inputs reach the config as `null`, but the
  declarative `value` / `label` / `group` / `icon` / `subtitle` / `disabled` member defaults
  only applied to `undefined`, so they were never set. They now apply to `null` too.
  New e2e coverage (`test/declarative.html`).
- **Warning / error / success messages were unreadable under the base theme.** Their text
  read `--base-<role>-color` — the same vivid color as the message background — so with
  `@keenmate/base-css-variables` loaded the text matched its background. Text now reads
  `--base-on-<role>-text-color` (readable text on the role fill).
- **A disabled checked / indeterminate checkbox lost its mark:** the disabled background
  replaced the accent fill, leaving a white tick on near-white. It now keeps the fill and mark
  (dimmed), like pure-admin's checkbox; only an empty box takes the disabled surface.
- **A disabled field no longer shows the accent hover border.**
- **Fullscreen virtual rows were 12× too tall with `--base-rem` set.** `fullscreenScale()`
  `parseFloat`-ed `--ms-rem`, which is `1rem` under base-css-variables (→ 1), so virtual
  option rows became 600px and popover badges were inflated the same way. Both sizes are now
  measured as lengths.
- **`search-mode="navigate"` + virtual scrolling now scrolls to the first match
  when it sits below the fold** (tree and flat lists). The deferred virtual-scroll
  `setItems()` reset the scroll position to 0 a frame after the search had already
  scrolled to the match, so the focused row was never rendered. The scroll to the
  focused row is now re-applied after the reset.
- **Docs brought in line with the source** (the shipped `docs/*.md`, `THEMING.md`, README).
  `badges-display-mode` is `badges` (the docs said `pills`, which the attribute rejects); the
  `actionButtons` "Invert" example threw (it now uses the `ActionContext` argument). The API
  reference gains ~30 missing attributes, ~15 property-only inputs/callbacks, the `labels`
  map, the `add` event, `selectedValues` on `select`/`deselect`, and the `refresh` / `search`
  / `scrollTo*` / `showMessage` / `whenSettled` / `batch` methods. The accessibility guide
  now reads the remove-button name from `labels.removeItem`, documents Enter as a toggle and
  the real keyboard / ARIA behaviour, and drops two false form-integration claims. The
  theming docs drop removed and never-declared variables, fix tooltip / checkbox defaults,
  and name `@keenmate/base-css-variables` 2.0 as the token layer. The
  `keep-options-on-search` description (IDE hover help) now matches its behaviour.

## [2.5.0] - 2026-10-12 [PUBLISHED]

### Added

- **`reserve-icon-slot` attribute / `isIconSlotReserved` property — a fixed-width
  icon gutter on every option row.** By default the icon slot (`.ms__option-icon`)
  is rendered only on rows that actually have an icon, so a list mixing icon and
  icon-less rows gets ragged label starts. Turn `reserve-icon-slot` on and every
  row reserves the slot — an empty placeholder (`.ms__option-icon--empty`) on
  icon-less rows — so all labels share one start column. Off by default (behavior
  unchanged); option-level, so it works identically on a flat list and in tree
  mode (where the depth indent already offsets each row). The slot reuses the
  existing `--ms-option-icon-size` box and `--ms-option-content-gap`. Applies in
  place (`on: 'update'`).

### Changed

- **Bumped `@keenmate/web-components-core` to `1.0.0-rc12` and adopted its
  canonical null-clear engine-config contract.** `#assembleConfig()` now calls
  `this.engineConfig(NON_PICKER_KEYS)` and the in-place `update()` path forwards a
  cleared nullable input to the picker as a present `null` (the clear signal),
  replacing the two hand-rolled `null → undefined`/absent conversions. This is a
  consistency change, not a bugfix: the picker engine merges via
  `Object.assign` + constructor default-spread and reads every nullable field
  falsily (`||` / `?? default`), so `null` and `undefined` resolve identically —
  behavior is unchanged, verified by the full suite plus a new set→clear gate.

### Fixed

- **External-search demo (ES01) no longer fails to load on the static site.**
  `examples-flex-indexer.js` imports FlexSearch as a bare specifier (`from
  'flexsearch'`), which `vite dev` resolves from `node_modules` but a static
  browser cannot — the deployed page reported *"Failed to resolve module
  specifier flexsearch"* / *"Failed to fetch dynamically imported module …
  examples-flex-indexer.js"* and the demo showed "⚠ Demo failed to load". The
  Docker serve stage now vendors the self-contained FlexSearch ESM bundle and
  rewrites the import to it, mirroring the existing `/src/index.ts` →
  `/dist/multiselect.js` rewrite. Served from `/lib` — **not** `/vendor`, which
  `nginx.conf` drops as scanner-probe traffic (`444`, surfaced by the edge proxy
  as a `502`). Demo-site only; the published npm package is unaffected.
- **Builder playground no longer breaks on the static site.** Its property tooltips
  dropped the `@floating-ui/dom` bare import (unresolvable without a bundler/import
  map, same class as above) in favour of hand-rolled `getBoundingClientRect`
  positioning. Demo-site only.

### Internal

- **Test coverage.** New `reserve-icon-slot` unit (`test/unit/reserve-icon-slot.test.ts`)
  and e2e (`e2e/tree-layout.spec.ts` — real-browser label-column alignment) specs; a
  `null-clear` e2e gate (`e2e/null-clear.spec.ts`) asserting set→clear resets to default
  on both the update and reinit paths; and `{count}`-interpolation coverage for the
  `labels` map (`groupSelectedLabel` / `removeHiddenItems` / `andMore`) via a new
  `test/labels.html` fixture.
- **Docs & demos.** Dedicated `reserve-icon-slot` demos in `examples-basic.html` (BU02)
  and `examples-tree.html` (TR04 “Node icons”), plus a Builder property-grid row; the
  `--ms-option-icon-size` / `--ms-option-content-gap` variables added to the
  `examples-theming.html` reference table.

## [2.5.0-rc01] - 2026-10-08 [PUBLISHED]

### Added

- **`labels` property — an i18n map for the component's ARIA labels and short UI
  strings.** Previously those strings were hardcoded English — mostly
  screen-reader labels a non-English user would still hear in English. Pass a
  partial `MultiSelectLabels` map (property-only); any unset key falls back to
  its English default, and the `{item}` / `{count}` placeholders are
  interpolated. Covers `close`, `clearSelection`, `clearAllSelections`,
  `clearSearch`, `showFullLabel`, `removeItem`, `removeHiddenItems`,
  `groupSelectedLabel`, `andMore`, `prevMatch`, and `nextMatch`. `MultiSelectLabels`
  is exported from the package entry.
- **`selected-popover-title` attribute / `selectedPopoverTitle` property —
  translatable header for the selected-items popover.** The header was a
  hardcoded "Selected Items (N)"; it's now configurable, with a `{count}`
  placeholder so translators control both the wording and the count placement.
  Default: `Selected Items ({count})`.

### Internal

- **Builder playground (`examples-builder.html`) + index card.** A live
  `<web-multiselect>` driven by a Visual-Studio-style grouped property grid
  (every attribute, with Floating-UI info tooltips explaining each), a
  paste-your-own JSON data box, and a generated-markup readout. Attribute-only
  controls that need a JS companion (`allow-add-new` → `addNewCallback`,
  `selected-order="custom"` → `selectedOrderCompareCallback`) wire a demo
  callback and flag the dependency in the generated markup.
- New e2e specs: `labels`, `selected-popover-title`, `builder`.

## [2.4.0] - 2026-10-08 [PUBLISHED]

### Added

- **`refresh()` method (element + core).** Re-renders the picker from the
  *current* option set without re-ingesting it — the companion to assigning
  `options`. Use it when the option *objects* were mutated in place (e.g.
  `option.disabled = true`) or when external state a render callback reads
  (`getDisabledCallback`, an i18n label map, `renderOptionContentCallback`)
  changed, so there is no new array to assign. It re-projects filtered/tree from
  `allOptions` (honouring the current search term; it does not re-fire an async
  `searchCallback`), reconciles the selection, and repaints — silently (no
  `select`/`deselect`/`change`).
- **`prune-missing-selection` attribute / `isPruneMissingSelectionEnabled`
  property.** When the option set is replaced and a selected value no longer has
  a matching option, drop it. Default off: selections are kept even if their
  option leaves the list — the safe default for search/paged lists where an item
  can drop out of the current page yet stay a valid pick. Turn it on when a list
  replacement means the domain changed (e.g. an item was deleted server-side)
  and a value with no matching option should stop being reported by
  `getValue()`. The prune is silent.

### Changed

- **Assigning `options` now updates the list in place instead of rebuilding the
  picker.** The `options` property is routed `on: 'update'` (was `on: 'reinit'`),
  so it flows through the core's in-place `updateOptions()` path rather than a
  destroy + re-init. An open dropdown stays open and the selection, scroll
  offset, and search term survive — so handing a fresh-but-equivalent array on
  every parent re-render (React/Vue/Lit/LiveView) is cheap and no longer closes
  the dropdown after each pick. Replacing a 5000-item list is now an O(n)
  in-place update (measured ~2 ms) rather than a full teardown with a
  Floating-UI re-anchor and a fresh `VirtualScroll`. Setting `options` to `null`
  now clears the list to empty in place.

## [2.3.0] - 2026-10-07 [PUBLISHED]

### Added

- **`--ms-checkbox-scale` — option-checkbox box scale wired to the shared
  `--base-checkbox-scale` contract.** `--ms-checkbox-scale` now defaults to
  `var(--base-checkbox-scale, 1)`, so a single theme-level knob sizes the
  checkbox consistently across every Keenmate component and PureAdmin rather
  than each component inventing its own. Set `--base-checkbox-scale` once on an
  ancestor to scale them all, or override `--ms-checkbox-scale` per instance.
- **`--ms-checkbox-border-width-scaled`** — the checkbox border width multiplied
  by the scale, reused by every checkbox border shorthand (default / checked /
  disabled) so the border stays proportional when the box is scaled.

### Changed

- **The option checkbox is now sized via `calc`, not a CSS `transform`.** The box
  width/height, border width, and corner radius are each multiplied by
  `--ms-checkbox-scale` through `calc`, and the box uses `box-sizing: border-box`
  so the declared size is the rendered outer size. Previously a `transform: scale()`
  promoted the box to its own compositing layer, which pixel-snapped the masked
  `::after` check/dash off-centre (inconsistently, row to row); sizing the box
  directly keeps the glyph crisp and centred at any scale. Default rendering
  (`scale: 1`) is unchanged.

### Internal

- e2e coverage for checkbox scale: baseline box geometry plus a `scale: 2`
  assertion that box/border/radius grow proportionally and the box carries no
  `transform` (regression guard for the compositing-layer bug above).

## [2.2.0] - 2026-09-30 [PUBLISHED]

_First stable of the 2.2 line — includes everything from 2.2.0-rc01 and 2.2.0-rc02
(below), plus the callback-context standardization landed for the final release._

### Added

- **Standardized callback context — a typed second argument across the action-button
  and display `get*` callbacks.** Two convergence steps toward one consistent contract,
  both fully additive (every existing one-argument callback keeps working):
  - The display "get" siblings now receive the **same render context their `render*`
    twin already gets**: `getBadgeDisplayCallback` / `getBadgeClassCallback` /
    `getBadgeTooltipCallback` / `getRemoveButtonTooltipCallback` get a
    `BadgeContentRenderContext`; `getSelectedItemClassCallback` gets one too (with
    `isInPopover`); `getOptionTooltipCallback` gets an `OptionContentRenderContext`
    (recomputed at the attach site from the same expressions `renderOption` uses).
  - The **action-button callbacks** get a typed context instead of the untyped picker
    instance: a new `ActionContext<T>` (extends `PresentationContext`; carries component
    state, the host element, and a controller) is passed as the additive second argument
    to `getIsVisible` / `getIsDisabled` / `getText` / `getClass` / `getTooltip` and to
    the `onClick` handler — built once and reused. It's backed by a new shared
    `MultiSelectController<T>` imperative facade (`MultiSelectKeyboardController` now
    extends it; `setSearch` kept as a deprecated alias of `search`). `ActionContext`,
    `MultiSelectController`, `MultiSelectKeyboardController`, and `ActionButton` are now
    exported from the package entry.

### Internal — examples

- **`examples-tooltips.html` and `examples-action-buttons.html` rebuilt as controls-driven
  chapters.** Both pages now follow the same one-picker-per-chapter + `.controls` panel
  pattern as basic/tree/theming/data-api/responsive, persisted via `examples-controls-store`.
  Tooltips collapsed from 8 static sections into TT01 Option Tooltips / TT02 Independent
  Styling / TT03 Badge Tooltips / TT04 Summary; action-buttons from 14 into AB01–AB07
  (Built-in & Static, Dynamic Callbacks, Custom Actions, Icon Buttons, Positioning/Rows/Align,
  Device-Adaptive, Summary). Examples are dev-only; not in the published package.

## [2.2.0-rc02] - 2026-09-28 [PUBLISHED]

### Added

- **`custom-styles` attribute — a declarative, no-JavaScript alternative to `customStylesCallback`.**
  Set raw CSS directly on the element (`<web-multiselect custom-styles=".ms__badge { font-weight: bold; }">`)
  and it's injected verbatim — selectors and all — into the same replaceable style slot at the top of the
  shadow root that the callback uses. This lets consumers who can't reach into script (static HTML,
  server-rendered markup, no-build pages) style shadow-DOM internals and their own custom-rendered
  content. `customStylesCallback` still wins when both are set (the attribute is the static fallback);
  the value is reactive (changing/removing the attribute re-applies or clears the slot) and flows through
  the same dev-mode `--ms-*` lint. Exposed as the `customStyles` property too. Covered by
  `e2e/custom-styles.spec.ts` (injection, callback precedence, runtime set/clear, property), and
  demonstrated no-JS on the Custom Rendering page (**CR09**) and in the Basic Usage declarative card.

- **BU04 · Declarative Usage (No JavaScript) — new Basic Usage example.** A pure-HTML card on
  `examples-basic.html` (placed right after BU03 Groups; the former Scroll-to/Search cards shift to
  BU05/BU06) showing the component parse inline `<option>` / `<optgroup>` children from the light DOM
  (single-select via `multiple="false"`, icons via `data-icon`, subtitles via `data-subtitle`, groups
  via `<optgroup label>`, pre-selection via `selected`) with zero script — the member defaults
  (`DECLARATIVE_MEMBER_DEFAULTS`) wire `data-*` up automatically. One picker also carries a
  `custom-styles` attribute (pill-shaped badges) to show styling stays script-free too. Ports the
  equivalent example from the Elixir wrapper's demo site. Demo-only.

### Changed

- **BU03 (Groups) demo — more legible custom group labels, presentation-aware.** The
  `renderGroupLabelContentCallback` example dropped the `opacity:.65; font-weight:400` fade on the
  `— N remaining` / `— all selected` suffix, so the whole header renders at the group name's full
  weight/color and is easier to scan (the emoji prefix stays). It now also branches on the render
  context's `isFullscreen` to render a notch smaller (`font-size:0.8em`) in the phone fullscreen
  overlay — where the base rem scales up for touch — keeping `NAME — N remaining` on one line. A
  live demonstration that a custom header can adapt to the presentation via `GroupLabelRenderContext`
  (which extends `PresentationContext`), reactively (the callback is re-invoked when the presentation
  changes). Demo-only; no component behavior change.

### Fixed

- **Per-group count chip now scales with the header in the phone fullscreen overlay.**
  The chip pinned `--ms-counter-font-size` (baked at `:host` against the base `--ms-rem`,
  so it doesn't scale), while the fullscreen overlay re-declares a larger
  `--ms-group-label-font-size` and the row inherits a taller line-height — leaving the
  count as small text in an oversized, distorted box. The chip now *inherits* the
  group-label font-size (colours / weight / radius still borrow the in-input counter),
  so it scales with the header in the overlay and its box height matches the header text
  line, preserving the no-layout-shift behaviour.

- **Single-select no longer keeps a stale multi-selection when seeded with more than one value.**
  `parseInitialSelection()` added *every* seeded value to `selectedValues` unconditionally, so a
  single-select (`multiple="false"`) could hold — and highlight — several rows at once. This surfaced
  two ways: a declarative `initial-values="a,b,c"` on a single-select, and (more visibly) flipping
  `multiple` from `true`→`false` at runtime while items were selected — the reinit preserves the live
  selection and reseeds it into the fresh single-select picker, leaving the extra options rendered with
  the selected highlight even though only one is really the value. The picker now trims the seed to the
  first value when `isMultipleEnabled` is false, so exactly one row stays selected.

- **Async `searchCallback` dropdown no longer overflows the viewport when it opens near the bottom
  of the screen.** With an async search that seeds no options, the panel is anchored while it's still
  empty / showing the loader — short, so it fits below the input and (with the default `lock-placement`)
  freezes its placement to `bottom`. When the results resolved, the panel grew to full height but stayed
  pinned below the input, running off the bottom edge instead of flipping above into the free space —
  `renderDropdown()` rewrote the list but never re-anchored. `performAsyncSearch()` now calls a new
  `repositionDropdown()` after the results (and the keep-options error) render, which tears down and
  recreates the Floating-UI anchor so core's flip-on-first-compute re-evaluates against the panel's real
  height, then re-freezes. Scoped to the async path only, so `lock-placement` is unaffected for the
  common case (locally-filtered dropdowns open already-populated and never take this path).

## [2.2.0-rc01] - 2026-09-26 [PUBLISHED]

### Added

- **`selected-order` — configurable ordering of the SELECTED items in the display.** Controls
  the sequence in which chosen items appear in badges, in partial mode (i.e. which items sit
  behind the "+N more" badge), and in the selected-items popover: `as-selected` (default, the
  order picked), `label-asc` / `label-desc` (by badge label, locale-aware), `member` (by the new
  `selected-order-member` property — or `getSelectedOrderCallback` — with numeric keys sorted
  numerically), and `custom` (via `selectedOrderCompareCallback((a,b)=>number)`). **Display only:**
  `getValue()`, the form output, and `getSelected()` always keep as-selected (insertion) order,
  and the options dropdown is never reordered. Because the ordering is applied in one shared place,
  the partial-mode "+N more" split — and its X button — always act on the items sorted *after* the
  visible slice.

- **`getCountLabelCallback` — one formatter for the in-input counter *and* the group count.**
  A new callback `(selected, total) => string` formats the small count chip in both places, so
  they always read the same way. Default is `[selected]` (e.g. `[3]`) — the in-input counter's
  historical format, now shared by the per-group chip too (previously the group chip was a bare
  `3`). Pass `` (s, t) => `${s}/${t}` `` for an "x / y of total" style — `total` is the whole
  option list for the in-input counter and the group's member count for a group header.

- **Per-group selected count in group headers + selection context for custom labels.**
  Every group header now shows a **count of that group's selected members** — in *any* grouped
  list, not just cascade (a `.ms__group-count` chip, hidden at zero, right-aligned via the
  `.ms__group-label--has-count` flex modifier, with a rem-scaled `min-width` so single digits stay
  balanced). The chip reuses the in-input count badge's look and `--ms-counter-*` variables rather
  than inventing its own, so it matches the counter and themes with it. And
  `renderGroupLabelContentCallback` now receives a **second argument** — a
  `GroupLabelRenderContext` with `{ groupName, members, selectedMembers, selectedCount,
  memberCount, selectableCount, checkState }` plus the shared presentation fields
  (`presentation` / `isFullscreen` / `isModal`, so it extends `PresentationContext` like the
  option/badge render contexts) — so a custom header can render its own count/logic
  (the built-in count is drawn only for the default, no-callback header). The second arg is
  additive; existing one-argument callbacks keep working. The context render-type interfaces
  (`GroupLabelRenderContext`, `OptionContentRenderContext`, `BadgeContentRenderContext`,
  `SelectedContentRenderContext`) are now exported from the package entry.

- **All render callbacks now receive a context that carries the presentation.** Previously only
  `renderOptionContentCallback` / `renderBadgeContentCallback` / `renderBadgeCallback` got the
  shared `PresentationContext` (`presentation` / `isFullscreen` / `isModal`); the selected-item
  and group callbacks got only the item/name. Now `renderSelectedItemContentCallback` (2nd arg: a
  `BadgeContentRenderContext`, `isInPopover=true`), `renderSelectedContentCallback` (2nd arg: a
  `SelectedContentRenderContext`), and `renderGroupLabelContentCallback` (above) all receive a
  context too — so any custom renderer can branch on `isFullscreen` to render leaner in the phone
  overlay. All additive: existing one-argument callbacks are unaffected.

- **`group-select-mode="cascade"` — select-all-per-group in flat grouped lists.** A new
  attribute puts a **tristate checkbox** on each group header in a flat (non-tree),
  multi-select, grouped list: clicking it checks/unchecks all of that group's currently
  visible members, and a partially-selected group reads indeterminate. The group name
  itself is never a selected value — `getValue()` / badges / form carry member values only,
  and a header toggle fires a single `change`. Default is `none` (headers stay inert, as
  before). No effect in tree mode (use `checkbox-mode`) or single-select. Honors disabled
  members (excluded from the check-all) and coexists with `renderGroupLabelContentCallback`.

### Changed

- **Tree `checkbox-mode` now defaults to `cascade` (was `independent`).** In a
  multi-select tree, checking a branch now checks its whole subtree and branches show a
  tristate box — what most tree-select UIs do, and what people expect when a tree shows
  checkboxes. Previously each node toggled on its own. **This is a behavior change for
  existing tree consumers**: the emitted selection (`getValue()` / badges / form /
  `change`) now follows `cascade-select-policy` (default `rolled-up`: a fully-selected
  subtree collapses to its root value). To keep the old behavior, set
  `checkbox-mode="independent"` explicitly. No effect on flat lists or single-select —
  cascade only ever activates in tree + multiple (there is no subtree to cascade into
  otherwise).

- **Renamed the internal `data-ready` attribute to `data-placeholder-ready`.** The
  component sets this on the host one frame after upgrade; the only rule that reads it
  fades the search-input placeholder in (`:host([data-placeholder-ready]) .ms__input::placeholder`).
  The old name read as a synonym of the `is-ready` build/defer gate (2.1.0) despite doing an
  unrelated, placeholder-only job — the new name says exactly what it governs. Behaviour is
  unchanged. Only relevant if you targeted the undocumented `[data-ready]` attribute in your own
  CSS (you almost certainly didn't) — retarget it to `[data-placeholder-ready]`. `is-ready` /
  `isReady` / the `ready` event are untouched.

### Fixed

- **Changing an attribute no longer wipes the current selection.** `badges-display-mode`
  and `badges-position` were `reinit`-on-change (a full picker rebuild) even though they're
  purely cosmetic — they're now applied in place (`update`), so the selection (and the DOM)
  survives. And for changes that genuinely rebuild (e.g. `search-input-mode`, `search-mode`),
  the rebuild now **preserves the user's runtime selection** instead of re-seeding from the
  original `initial-values`. An explicit `initial-values` change still wins, and a
  first-build/empty selection still falls back to the configured initial values (declarative
  `initial-values` keeps working when options arrive later).

- **`search-input-mode="hidden"` no longer collapses the input row.** The hidden search
  field was removed with `display: none`, which dropped its `flex: 1` spacer so the trailing
  toggle/counter jumped to the leading edge of the control. It's now hidden with
  `visibility: hidden`, keeping the field's flex box — the toggle stays at the trailing edge
  and the control keeps its normal width.

- **The "+N more" badge's X now removes the hidden items (it silently opened the popover).**
  In partial mode the "+N more" pill carries `data-action="show-selected"` and its X
  (`.ms__badge-remove`, `data-action="remove-hidden"`) is a descendant — but the click handler
  matched `show-selected` before the remove button, so a `closest()` walk from the X hit the
  parent and opened the selected-items popover instead of removing. The remove-button branch now
  runs first (as `clear-count` already did), so the X removes exactly the items behind "+N more"
  while a click on the pill body still opens the popover.

### Internal — examples

- **`examples-basic.html` rebuilt as controls-driven cards.** The 11 static BU cards collapsed
  into ~5 live examples, each one picker plus a `.controls` switch panel — Selection & input
  (multiple / clear / search-input-mode / close-on-select / dir), Content & display (icons /
  subtitles / badges-display-mode / badges-position / `badges-max-visible` shown only in
  partial mode / all five `selected-order` modes incl. a `custom` comparator), Groups
  (group-select-mode with the per-group selected count; custom labels demo the
  `renderGroupLabelContentCallback` context by drawing their own `selected/selectable` count),
  the Scroll-to API, and Search.
- **New `examples-controls-store.js` helper — `persistControls(namespace)`.** Persists the
  control switches on a controls-driven example page to `localStorage` and restores them on
  reload (re-applying to the pickers). Wired into `examples-basic`, `-data-api`, `-responsive`,
  `-theming`, and `-tree`. (Examples are dev-only; not in the published package.)

## [2.1.0] - 2026-09-21 [PUBLISHED]

### Added

- **`defer` render gate — flash-free deferred initialization.** A new boolean attribute
  `defer` holds the very first render: while it's present the element builds **no** shadow
  content on upgrade (it only reserves space), so a consumer can wire options, callbacks
  (e.g. `customStylesCallback`) and event listeners *before* anything paints, then release
  the gate with `el.ready()` (or by removing the `defer` attribute, for server-driven
  frameworks like LiveView). The release builds the picker **once**, with everything already
  in place — closing the upgrade-then-restyle flash that otherwise shows default badge styles
  for a beat before a post-upgrade `customStylesCallback` (or shared-stylesheet adoption) lands.
  The gate is latched (once released it never re-closes) and pairs with an element-owned
  `is-ready` reflected attribute (CSS hook: `:host([defer]:not([is-ready]))`), an `el.isReady`
  getter, and a once-per-lifetime `ready` event fired right after the first build. Elements
  without `defer` are unchanged — they build immediately and fire `ready` synchronously on
  upgrade.

### Fixed

- **External control re-driving an open dropdown no longer closes it.** Clicking an
  *external* (consumer-owned) button to re-drive the already-open panel — a repeat
  `open()`/`toggle()`, or a `scrollToIndex()` / `scrollToValue()` / `scrollToGroup()`
  command — let that same click bubble to the component's document-level outside-click
  listener and immediately close the panel (the "every second click closes it" / "0 rows
  → 11 rows" alternation). `open()` already armed a one-tick outside-click guard, but it
  early-returned when already open (so the guard never armed) and the `scrollTo*` methods
  never armed it at all. The guard is now centralized in `armClickGuard()` and armed by
  `open()` before its already-open early-return and by every public `scrollTo*` entry
  point. One-shot opens, keyboard/typing opens, and server-driven commands are unchanged
  (no trailing click arrives before the guard clears next tick). Consumers that added a
  `stopPropagation()` workaround on their external controls can drop it.

- **Example pages — demo action buttons no longer sit flush against content.** The
  form-integration demo's `<form>` panel and its `.form-actions` footer, plus the spacing for
  trailing demo action buttons (`.demo-area > button`, e.g. "Show Selected Data"), moved from
  page-local `<style>` blocks into `examples-shared.css`. The styling is now shared (and reusable
  by embedders that consume the sheet) and the buttons keep a consistent gap from the field/output
  above instead of butting up against it. Demo pages only.

## [2.0.1] - 2026-09-20 [PUBLISHED]

### Internal

- **Build-time variable-manifest validator.** New `scripts/check-variable-manifest.mjs`
  (wired into `build` via the `check:vars` step) diffs the `--ms-*` *declared* and `--base-*`
  *consumed* in `src/css/**` against `component-variables.manifest.json`, and **fails the build**
  on dead entries or missing `--base-*` coverage — closing the silent-drift gap behind the IDE
  autocomplete (`vscode.css-custom-data.json` / `web-types.json`) and theme-designer, which are
  generated from that manifest. `check:vars:strict` additionally enforces full `--ms-*` coverage
  (118 declared component vars are currently undocumented — reconciliation pending).

### Fixed

- **Single-select no longer deselects on re-click.** Clicking (or pressing Enter on) the
  already-selected option in a single-select (`multiple="false"`) silently emptied the control —
  surprising because a single-select row has no checkbox to signal "you're un-picking this". A
  re-click is now a no-op confirm that just closes the dropdown; the value stays put. Clearing is
  the ✕ (`show-clear`) button's job, as intended. Multi-select toggle-off and single-select
  replacement (picking a different option) are unchanged.

- **Checkbox checkmark sizing.** The selected-row checkmark masked its glyph at `contain`
  (≈100% of the box), which assumed every glyph carried its own viewBox padding — so a theme
  swapping `--base-icon-check` for an edge-to-edge glyph (e.g. a star) rendered it oversized, and
  it diverged from pure-admin's `.pa-checkbox`. It now reads `var(--base-icon-check-size, 68%)` —
  the same knob `.pa-checkbox` uses — so the mark renders identically in both and a theme can
  rescale it once for every component. The indeterminate dash inherits the mask box. The default
  Lucide check shrinks ≈100% → 68% to match (intended). Token registered in the variable manifest.

- **Variable-manifest drift.** Removed 24 inert entries the manifest still advertised — the
  commented-out `--ms-input-size-*` / `--base-input-size-*-height` size-preset surface, plus the
  five positioning vars dropped in the rc11 field-shell rework — and added the missing
  `--base-icon-plus` / `--base-icon-add` glyphs. The shipped autocomplete no longer offers
  non-functional knobs and now covers the "add new" prompt icons.

## [2.0.0] - 2026-09-14 [PUBLISHED]

### Added

- **Scroll-to imperative API — `scrollToIndex` / `scrollToValue` / `scrollToGroup` (+ `clearSearch`).**
  New public methods on the element and picker to bring an option or group into view, e.g. an
  "open + jump" gesture: `el.open(); el.scrollToGroup('backend')`. They resolve within the current
  `filteredOptions` and return `false` when the target isn't visible (filtered out by search, a
  collapsed tree branch, or `scrollToGroup` in tree mode). Mode-aware: virtual scroll uses the
  fixed-height index math (the row need not be rendered — works even right after `open()`, via an
  internal one-frame deferral); standard/floating and fullscreen use `scrollIntoView` with the
  keyboard-safe `center` block on the mobile sheet (`opts.block` overrides). `scrollToGroup` centers
  the group header in standard rendering (new `data-group` anchor on `.ms__group-label`) and falls
  back to the group's first option in virtual mode (which renders no headers). `clearSearch()` is now
  public too — a composable building block to reveal a filtered-out option before scrolling to it
  (`el.clearSearch(); el.scrollToValue(v)`) without a bespoke `reveal` flag. A **`searchText`**
  getter (element + picker) reads the current search box text and a **`search(term)`** method sets it
  programmatically — filtering exactly as if typed (runs `beforeSearchCallback` / `minSearchLength` /
  async `searchCallback`), without opening the dropdown (demo: `examples-basic.html` §BU06, "Drive it from code"). The
  query's behavior follows `searchMode` (filter / navigate) and `searchCallback` — no separate
  "filter" method, since the mode already governs that. Virtual
  `scrollToIndex` was also made **deterministic** (aligns to `start` by default, clamps, refreshes
  the viewport height and renders synchronously) — it previously did a nearest-edge scroll that
  landed the target at the bottom / inconsistently. Demos: `examples-basic.html` (BU06b — grouped +
  virtual), `examples-virtual-scrolling.html` (VS03 — 15,000 rows), `examples-tree.html` (TR09b —
  ISCO tree); each logs where the scroll landed.
- **"Add new" creation mode — turn the picker into an inline creation tool.** With
  `allow-add-new` (`isAddNewAllowed`) on, a search that yields no matches now shows a clickable
  **"Add new …"** prompt in the empty dropdown instead of the plain `emptyMessage`; choosing it
  (click or <kbd>Enter</kbd>) commits the creation. The prompt label is configurable statically via
  `add-new-text` / `addNewText` (the `{value}` placeholder is replaced with the HTML-escaped typed
  text; default `Add "{value}"`) or dynamically via `getAddNewTextCallback`. A new bubbling **`add`
  CustomEvent** (with the `onAdd` handler-property twin, and the `onAddNew` config callback) fires on
  creation — `detail.value` is the typed text and `detail.option` is the materialized item when
  `addNewCallback` produced one. Creation now works **with or without** `addNewCallback`: supply the
  callback to auto-create + select the option, or omit it and handle creation yourself off the `add`
  event. `addNewCallback` is **async and cancelable** — return `null`/`undefined` (checked with
  `== null`, so falsy-but-valid primitive options `0`/`false`/`""` still create) to abort creation
  (no add, no select, no `add` event, search left intact) after an async validation / confirm dialog
  / server round-trip; the returned option may be a **rich object** that flows through the same
  `get*` / `render*` callbacks as any other option. New CSS: `.ms__add-new` row (+ `.ms__add-new-icon`
  / `.ms__add-new-text`, and `.ms__add-new--focused` for arrow-key focus), the `--ms-add-new-*`
  variables, and an `--ms-icon-add-new` plus glyph chained to the `--base-icon-plus` →
  `--base-icon-add` contract. While an async `addNewCallback` is in flight the prompt shows a
  **pending state** (self-contained spinner + `addNewPendingText` / `add-new-pending-text`, default
  `Adding "{value}"…`) instead of freezing. The empty-state prompt is keyboard-navigable (arrow to
  focus, Enter to commit). Demos: `examples-events-callbacks.html` (EV4b basics + cancel, EV4c async
  + rich option).
- **Checkbox check/dash + the filter funnel now chain to the shared `--base-icon-*` contract.**
  Three base tokens (`--base-icon-check`, `--base-icon-indeterminate`, `--base-icon-filter`) are
  consumed via `--ms-icon-check` / `--ms-icon-indeterminate` / `--ms-icon-filter`
  (`var(--base-icon-X, <inline Lucide fallback>)`), so a theme reskins the checkmark, the tri-state
  dash and the search-mode funnel across every Keenmate component from one place. New manifest
  entries for all three base tokens + the three `--ms-icon-*` vars.

### Changed

- **The checkbox checkmark and indeterminate dash are now mask glyphs, not CSS-border shapes.**
  `.ms__checkbox::after` (checked) and `.ms__checkbox--indeterminate::after` (partial) previously
  drew the check with rotated borders and the dash with a `border-bottom`; they now render
  `--ms-icon-check` / `--ms-icon-indeterminate` as a `currentColor` mask tinted by
  `--ms-checkbox-checkmark-color`. This makes both themeable via the base contract and matches the
  disclosure-glyph approach. `--ms-checkbox-checkmark-thickness` no longer affects the glyph (stroke
  width is baked into the SVG) — kept as a no-op for back-compat.
- **`--ms-rem` now bridges to the shared `--base-rem` knob.** The global sizing unit was hard-coded
  to `10px`, so the component sat off the single scaling knob every other Keenmate component reads.
  It now resolves `--ms-rem: var(--base-rem, 10px)` — a theme that sets `--base-rem` rescales the
  whole component from one variable, and the `10px` fallback keeps the default (and per-instance
  `--ms-rem` overrides) working unchanged when no base layer is loaded.

### Fixed

- **Count-chip clear ✕ and popover close ✕ vanished on hover.** Both `.ms__count-clear` and
  `.ms__selected-popover-close` derived their hover *background* and their glyph *color* from the
  same `--ms-accent-color` — an accent-coloured ✕ sitting on an accent-tinted background is the same
  hue, so the glyph melted into its own hover state (fully invisible on near-white accents such as
  the Minimal theme's dark mode, low-contrast blue-on-blue everywhere else). Both now fill with a
  solid accent background and flip the glyph to `--ms-text-color-on-accent` on hover, mirroring
  `.ms__badge-remove`. Relies on the theme's accent / on-accent contrast contract (a theme with a
  light accent must set a dark `--base-text-color-on-accent`).
- **Badge-remove ✕ was clipped / off-center and too small for filled custom glyphs.** The remove
  button carried the UA `<button>` inline padding, which shrank its content box below the icon width
  (clipping and off-centering the masked glyph), and its icon size (`1.0×rem`) was tuned for the
  default stroke `x` — so a filled custom `--base-icon-remove` (e.g. the square-x from a theme)
  rendered too small inside the mask box. The button now zeroes its padding (a fixed-size centered
  flex box, like `.ms__toggle` / `.ms__input-clear` / `.ms__count-clear`) and the icon size is
  bumped to `1.4×rem` to match the input-clear / count-clear ✕ glyphs.

- **`component-variables.manifest.json` undercounted its `--base-*` surface.** The manifest listed
  51 `baseVariables` while the CSS actually reads 67, so theme-designer (which parses this manifest
  to build its editor) was working from an incomplete token set. Added the 16 missing entries —
  `base-rem`, `base-ease-standard`, `base-checkbox-border-color`, `base-input-clear-color`,
  `base-input-clear-bg-hover`, the five `base-icon-*` glyphs (chevron, clear, remove, close, search),
  and the eight status tokens (`base-{danger,warning,success}-{bg,color}`). Manifest and CSS now
  match exactly at 67, with no stale (listed-but-unused) entries.

## [2.0.0-rc12] - 2026-09-10 [PUBLISHED]

### Added

- **`overlay-group` — scope the "one overlay open at a time" coordination.** The dropdown now joins a
  cross-component single-active-overlay group (core `registerOverlay`): opening it dismisses every other
  participating overlay — other multiselects, datepickers, or any external popover that dispatches the
  `km-overlay-activated` document event — and it closes itself when another overlay in its group opens.
  The new `overlay-group` attribute/property scopes this to a named group; overlays sharing a group
  coordinate, different groups are independent, and unset means the default (ungrouped) group in which
  every ungrouped overlay coordinates. Outside-click dismissal is unchanged and always on — this only
  governs the open-broadcast. Fixes the old behaviour where two multiselects could sit open at once.
  Targeted by `e2e/single-active.spec.ts` (fixture `test/single-active.html`).

- **`--ms-toggle-rotate-closed` / `--ms-toggle-rotate-open` — themeable toggle-chevron rotation.**
  The toggle rotates the *directional* `--base-icon-chevron` into place (defaults `90deg` closed →
  down, `-90deg` open → up). A theme that supplies a **pre-oriented** chevron glyph (one that already
  points down) can now opt out of the orientation: set both to `0deg` for a static glyph, or
  `0deg` / `180deg` for a down-glyph that flips up on open — without touching the base contract. See
  the Material Design card in `examples-theming.html`, which pairs a down-caret glyph with the
  `0deg` / `180deg` opt-out.

- **`--ms-fullscreen-nav-btn-icon` — dedicated glyph for the fullscreen match-navigator pager.**
  The pager's prev/next (`^` / `⌄`) buttons previously masked the shared `--ms-icon-chevron`, so a
  theme that repointed `--base-icon-chevron` at a pre-oriented toggle glyph would leak it into the
  pager (which rotates its source ±90° and expects a right-pointing chevron). The pager now reads its
  own token, defaulting to `--ms-icon-chevron` — so nothing changes by default, but a theme can
  diverge the pager glyph independently. The Material card demonstrates the pairing.

### Fixed

- **Dropdown / selected-items popover rendered 2px wider than the input.** Both panels take their
  width from `--ms-input-current-width` — the input wrapper's `offsetWidth`, a **border-box**
  measurement — but were themselves `content-box`, so each added its own 1px border *on top*, making
  the panel overhang the input it's anchored to. Both now use `box-sizing: border-box`, so their
  outer width matches the input exactly.

### Changed

- **Icon glyphs now flow from the shared `--base-icon-*` contract.** The four `--ms-icon-*` glyphs
  that have a shared counterpart are wired through the `@keenmate/base-css-variables` layer so a
  single `--base-icon-*` override re-skins the affordance across every Keenmate component at once —
  matching how the ~95 other `--ms-*` tokens already fall back to `--base-*`:
  - **Toggle + pager → `--base-icon-chevron`.** `--ms-icon-chevron` (the dropdown toggle and the
    fullscreen pager nav) now flows from the base chevron — a Lucide angle that fills its viewBox, so
    it keeps the previous optical size. It points **right** at rest; the toggle rotates it 90° to
    point down (closed) / -90° to point up (open), and the pager rotates it -90° (prev/up) / 90°
    (next/down) — replacing the old up-chevron + `scaleY(-1)` flip. (An earlier iteration used the
    solid `--base-icon-caret-down`, but that glyph is a small custom triangle that rendered visibly
    smaller than the rest of the Lucide-based set.)
  - **Field-clear → `--base-icon-clear`.** `--ms-icon-clear` (the input clear ✕ and count-display
    clear) prefers `--base-icon-clear`, so a theme can diverge field-clear from close/remove; it still
    falls back to the remove glyph by default.
  - **Badge remove → `--base-icon-remove` → `--base-icon-close`.** `--ms-icon-remove` (badge ×,
    fullscreen/popover close ✕) now follows the base remove/close glyph.
  - **Search → `--base-icon-search`.** `--ms-icon-search` (fullscreen search-mode toggle) follows the
    base search glyph.

  Each keeps its existing inline Lucide SVG as the standalone fallback, so default appearance is
  unchanged when no base layer is loaded. `--ms-icon-search-clear` (the distinct Lucide `search-x`)
  stays local — it has no `--base-icon-*` counterpart.

- **More tokens flow from `--base-*` (theming + dark-mode fidelity).** A follow-up audit wired five
  more `--ms-*` tokens that hardcoded a value where a dedicated `--base-*` counterpart exists:
  - `--ms-input-bg-disabled` → `--base-input-bg-disabled` (now `light-dark()`-aware — the flat gray
    no longer stays light on dark themes).
  - `--ms-dropdown-box-shadow` → `--base-dropdown-box-shadow` (now `light-dark()`-aware — deepens on
    dark themes).
  - `--ms-input-clear-color` → `--base-input-clear-color`, `--ms-input-clear-bg-hover` →
    `--base-input-clear-bg-hover` (dedicated field-clear knobs).
  - `--ms-easing-snappy` → `--base-ease-standard` (exact-match cubic-bezier).

  All keep their prior value as the standalone fallback. **Deliberately left local:** the transition
  *durations* (the `--ms` 150/200ms scale doesn't align with `--base-duration-*`, so wiring would
  silently retime animations) and the z-index scale (the multiselect keeps a deliberate high stack —
  dropdown 9999, fullscreen 10001+ — that must sit above app chrome, independent of `--base-z-*`).

## [2.0.0-rc11] - 2026-09-08 [PUBLISHED]

### Added

- **Imperative open/close API — `open()`, `close()`, `toggle()`, `isOpen`.** The element (and the
  underlying `WebMultiSelect`) now expose a programmatic API to drive the dropdown: `open()`, `close()`,
  `toggle()`, plus an `isOpen` property whose getter reports the state and whose setter opens/closes it.
  Each element method flushes pending property writes first (same contract as `getSelected()` /
  `setSelected()`), so `el.options = data; el.open()` works with no `await`. Mirrors the calendar
  open/close API in web-daterangepicker. Calling `open()` from a consumer's **own** click handler now
  opens and *stays* open — the method arms the same one-tick guard the internal pointer path uses, so the
  trailing document click is no longer misread as an outside-click that re-closes it. New demo:
  `examples-data-api.html` §API07.

- **`show-clear` — inline clear (✕) button in the input.** A new opt-in attribute/property (off by
  default) that renders a small ✕ inside the input, just left of the toggle chevron. It appears only
  while something is selected and the control is enabled; clicking it wipes the whole selection and any
  search text, fires a single `change`, and refocuses the input. Rendered as a themeable CSS mask icon
  (`--ms-input-clear-*`, including `--ms-input-clear-border-radius` which follows `--ms-border-radius`).
  New demo: `examples-basic.html` §BU01b.

### Changed

- **Input decorations now use a flex "field shell" instead of absolute overlays.** `.ms__input-wrapper`
  is now the bordered field (border, background, radius, and the focus ring via `:focus-within`); the
  `<input>` is a transparent `flex: 1; min-width: 0` child, and the `[N]` counter, the ✕ clear, and the
  chevron are real flex siblings in the trailing row. They space themselves (`--ms-input-gap`) and never
  collide — previously each was absolutely pinned by a hard-coded `inset-inline-end`, so `show-counter` +
  `show-clear` overlapped. Long typed text / single-select labels now clip inside the input's own box and
  can never slide under the icons. RTL falls out of the flex direction (no inset mirroring needed). The
  chevron, now a real box rather than a click-through overlay, drives open/close itself. **Removed
  now-obsolete internal theming vars:** `--ms-input-padding`, `--ms-input-padding-right`,
  `--ms-toggle-right`, `--ms-counter-offset`, `--ms-input-clear-inset`, `--ms-input-clear-gutter`,
  `--ms-transform-center-y` (positioning is no longer manual). Field padding is `--ms-input-padding-h`;
  inter-item spacing is the new `--ms-input-gap`.

- **The selected-items popover now defaults to the field width, matching the dropdown.**
  `--ms-selected-popover-width` previously defaulted to a fixed `32rem` independent of the control;
  it now defaults to `var(--ms-input-current-width)`, so both floating panels line up under the field.
  Set `selected-popover-width` (or the CSS var) to a fixed length for the old behavior.

- **Toggle chevron is now a Lucide mask icon instead of the `▼` text character.** The dropdown indicator
  renders the shared `--ms-icon-chevron` glyph via a CSS mask (consistent with the ✕ / count-clear /
  badge-remove icons) rather than a Unicode arrow, so it no longer depends on font rendering and themes
  uniformly through `--ms-toggle-icon-color` / `--ms-toggle-icon-size`. It points down when closed and
  rotates to point up when open, as before. Purely visual — no API or markup change (still `.ms__toggle`).

## [2.0.0-rc10] - 2026-08-28 [PUBLISHED]

### Added

- **`collapse-badges-below` — container-responsive badge collapse.** A new opt-in attribute/property
  (off by default) that makes the control react to its **own border box** rather than the window. Set it
  to a pixel width and the control watches its box via the core `resized` lifecycle hook (rc09; backed by
  a single shared page-wide `ResizeObserver`) and collapses `badges-display-mode` to `count` ("N selected")
  while the box is narrower than that — so a picker in a narrow column/sidebar never overflows with pills,
  even on a wide monitor where a viewport check would read "desktop". Widening back past the threshold
  restores the configured badges mode. The override is applied to the live picker only, never written back
  to `badges-display-mode`, so custom modes (`compact`, `partial`, …) are restored exactly; it is
  re-asserted after a structural rebuild, and the hook is throttled (~30ms, leading + trailing) so a
  drag-resize reflows a bounded number of times. This is a distinct axis from `mobile-presentation`
  (device → floating vs. fullscreen) and composes with it. New demo: `examples-responsive.html`.

- **Device-detection helpers re-exported from the package entry.** `observeEnvironment`,
  `classifyDevice`, `getEnvironment`, `observeViewport`, `configureBreakpoints` and
  `TABLET_MIN_SHORT_SIDE` (plus the `EnvironmentSnapshot` / `DeviceClass` / … types) are now re-exported
  from `@keenmate/web-multiselect` — the same device signal the component reacts to internally
  (`environmentChanged`). Consumers get it from one import and one dependency, so per-device
  configuration is a plain pattern (no component flags): react to the event and assign a different
  `actionButtons` set on mobile vs. desktop. Demonstrated in `examples-action-buttons.html` §10, which
  previously squeezed 12 buttons into a single unreadable row on phones.

- **`renderBadgeCallback` — own the whole badge, not just its content.** A new render callback
  (property-only, main badges area) that returns the *entire* badge markup — so a selected item can be
  a full card, not just the built-in pill. Complements `renderBadgeContentCallback` (which only fills
  the pill). The component wraps the returned HTML/element in a `.ms__badge.ms__badge--custom` element
  carrying `data-value` (the `--custom` modifier drops the pill's fixed height / overflow / radius so a
  card lays out freely), and **delegates removal** to any element inside with `data-action="remove"`
  (or the built-in `.ms__badge-remove`) — value resolved from the wrapper, so no event wiring. Returns
  to the default pill for an item when the callback yields null/empty; `getBadgeClassCallback` classes
  still land on the wrapper. New demo on the Custom Rendering page: an icon-pack picker where each
  selection becomes a card with its own big Remove button.

- **`enable-selected-popover` — opt out of the selected-items popover.** A new boolean
  attribute/property (default `true`, so nothing changes by default) that makes the popover inert. It is
  meant for the "own the whole selection UI" pattern: when you suppress the built-in badges
  (`badges-display-mode="none"`) and keep only the in-field `[N]` counter (`show-counter="true"`) while
  rendering your own selection list from the `change` event, the popover that used to open on clicking the
  counter (or the count / compact / "+X more" badge) is pointless. Setting it to `false` gates
  `showPopover()` at the source — every trigger (badge click, in-input counter click, "+X more",
  keyboard) becomes a no-op — and the host gets a `ms--no-selected-popover` class that drops the pointer
  cursor from those affordances so they no longer advertise as openable. New demo on the Custom Rendering
  page: a playlist builder that owns its selection panel entirely (layout, running total duration, remove
  / clear-all) and routes removal back through `setSelected(..., { notify: true })`.

- **Fullscreen overlay now warns when an ancestor mis-anchors it.** The phone overlay is a
  `position: fixed`, full-viewport sheet — but a `transform` / `perspective` / `filter` /
  `backdrop-filter` / qualifying `will-change` on any ancestor of the host establishes a fixed-positioning
  containing block, so the browser anchors the sheet to that ancestor's box instead of the viewport and it
  stops covering the screen (offset / clipped / mis-sized). The floating dropdown already surfaced this via
  drift detection (`warnDrift`); the fullscreen path had no equivalent and failed silently. It now checks
  core's shared containing-block heuristic (`getFixedPositionOffsetParent`) when the sheet opens and, if
  the true offset parent is an element rather than the viewport, emits a once-per-instance `console.warn`
  naming the culprit element + its containing-block CSS and the consumer-side fix (move the component out
  of that subtree, or drop the property). Note the asymmetry: an ancestor `transform` is harmless for the
  floating dropdown but breaks the fullscreen sheet, because the sheet needs the viewport as its containing
  block. `contain` / `container-type` don't break the sheet (browsers don't honour them for fixed
  positioning). Documented on the Positioning Edge Cases page (new **PO05** card).

### Changed

- **Example pages: coded sections + a split of the "Data & API" kitchen sink.** Every example section now
  carries a short code (page-prefix + ordinal, e.g. `DA01`, `API03`) in its heading, mirroring the
  showcase example index, and the decorative emoji were dropped from headings. `examples-classic.html` was
  renamed to `examples-data-api.html` and trimmed to genuine data/API content: **DA01–05** (custom
  objects, `[key,value]` tuples, member/getter callbacks, async search, cascading reactive options) and
  **API01–05** (form integration JSON/CSV/array, public API methods, event handling). Its basic and
  cross-cutting demos moved to a new **`examples-basic.html`** ("Basic Usage", **BU01–08**): basic
  multi/single select, keyboard-only navigation, rich content, search hint, declarative `<option>`
  markup, filter-vs-navigate search modes, and RTL. Sections that duplicated dedicated pages (display
  modes, badge tooltips/positioning, custom action buttons, custom badge display, keyboard hook) were
  removed from the page in favour of their home pages. `index.html` and the docs links were updated.

- **Coded section headings across every example page + filename alignment.** The code scheme was rolled
  out to all remaining pages (each `<h2>` is now `PREFIX## · Title`, emoji stripped): `AB` action-buttons,
  `EV` events-callbacks, `LG` logging, `VS` virtual-scrolling, `PO` positioning, `RS` responsive,
  `ES` external-search, `CR` custom-rendering, `TH` theming, `TT` tooltips, `TR` tree. Three files were
  renamed to match their titles — `examples-performance.html` → `examples-virtual-scrolling.html`,
  `examples-search-index.html` → `examples-external-search.html`, `examples-templating.html` →
  `examples-custom-rendering.html` — and the logging page got a real heading ("Logging & Diagnostics")
  in place of its emoji-only title. `index.html` and `docs/` links were repointed.

### Fixed

- **Dropdown corners: a focused/selected first or last row no longer pokes a square corner past the
  rounded panel.** The panel clips with `overflow: hidden` + `border-radius`, but a row's focus
  `outline` (and background) traces the row's OWN box and follows the row's own `border-radius`, not an
  ancestor's clip — so the top/bottom rows' square corners showed through the rounded panel corner
  (the classic rounded-parent + bordered-child artifact). Two-part fix: (1) the inner content wrapper
  (`.ms__dropdown-inner`) is rounded to a new `--ms-dropdown-inner-border-radius` (panel radius −
  border width, clamped at 0) so the background clips *inside* the 1px border; (2) `applyEdgeOptionRadii()`
  rounds the outer corners of the actual top and bottom rows on every render. It works in **DOM order**,
  so grouped lists round the top `.ms__group-label` (not the first option beneath it) and the last
  option; uses **logical** corners (`border-start-*` / `border-end-*`) so it mirrors in RTL; keeps the
  inline-**end** corners square when a space-taking scrollbar occupies that gutter; and stays correct
  under virtual scrolling (rows render in index order, DOM order == visual order) and while scrolling.
  The fullscreen sheet forces the radius to 0 (stays square); the whole thing is theme-driven via
  `--ms-dropdown-inner-border-radius` / `--ms-dropdown-border-radius`.

### Internal

- **Bumped `@keenmate/web-components-core` to `1.0.0-rc09`** for the new `resized` / `viewportChanged`
  size-reactivity hooks. `environmentChanged` is unaffected here — presentation resolution keys off the
  discrete device classification, which still fires on breakpoint/orientation flips.

- **Deduped render-callback normalization in the core class.** Extracted two private helpers in
  `multiselect.ts` — `toHtml()` (coerce a `string | HTMLElement | null` callback result to an HTML
  string) and `classSuffix()` (normalize a `string | string[] | null` class-callback result to a
  filtered space-joined string) — and routed the option / badge / popover content callbacks and the
  action-button class callback through them, removing five inline HTML coercions and three class
  normalizations. Also folded the duplicated `badges-display-mode` override push in `web-component.ts`
  into one `#pushBadgesMode()`, tidied `applyEdgeOptionRadii()` (one row query instead of three), and
  added an `isOpen()` reader in the example chapter-nav. No behavior change.

- **Repointed e2e specs orphaned by the example-page renames.** `search-index.spec.ts` →
  `external-search.spec.ts` (targets `examples-external-search.html`), and `sync-imperative.spec.ts`
  now targets `examples-data-api.html`. The synchronous `options`-then-`setSelected` regression guard
  lost its `#partial-mode` / `#compact-mode` fixture in the classic→data-api split, so it was re-added
  as the page's "API06 · Synchronous options + setSelected" demo. Full suite green (259 passing).

## [2.0.0-rc09] - 2026-08-26 [PUBLISHED]

### Changed

- **Close/remove `×` icon is now true Lucide `x`.** `--ms-icon-remove` (the badge remove `×`
  and the fullscreen/popover close `✕`) was a hand-drawn X — two crossing lines in one path at
  stroke-width `2.5`. Swapped to Lucide's exact `x` (two paths, stroke-width `2`, round joins) so
  the whole icon set is Lucide-consistent (matching `search-x`, the magnifier, and the funnel).
  Purely cosmetic — a hair thinner; still themeable via `--ms-icon-remove`.

### Fixed

- **Fullscreen close (`✕`) button dropped onto a second line on narrower phones.** The overlay
  header is `flex-wrap: wrap` (so the navigate-mode match-nav row can drop below), and flex decides
  which items share a line from each item's flex-basis *before* flex-shrink is applied. The leading
  search wrapper used `flex: 1 1 auto`, so its hypothetical size was its full content width (toggle +
  input + placeholder + clear gutter); once that plus the gap plus the close button overflowed the
  line by even a sub-pixel, the close wrapped to its own row — even though the wrapper was fully
  shrinkable and could have made room. That's why it reproduced only on *some* (narrower) phones.
  Changed to `flex: 1 1 0` so the wrapper's hypothetical size is 0 and never forces the close to
  wrap; flex-grow still fills the bar. Same fix applied to the selected-items popover header.

- **Fullscreen search-mode toggle (magnifier/funnel) and the close (`✕`) weren't visually
  symmetric across the bar.** The close is pulled toward the trailing edge by
  `--ms-fullscreen-close-edge-nudge`; the leading mode toggle had no matching inset and used a
  smaller default gap, so the two glyphs sat at different distances from their respective edges. The
  toggle now takes a mirrored `margin-inline-start` — `(close-size − toggle-size)/2 − edge-nudge` —
  that lands its drawn glyph centre the same distance from the leading edge as the close's is from
  the trailing edge (the size term compensates for the toggle being a smaller chip), and
  `--ms-fullscreen-mode-toggle-gap` now defaults to `--ms-fullscreen-header-gap` so the
  toggle↔field and field↔close spacings match. Measured glyph centres now both land 26.4px from
  their edges.

- **Fullscreen action buttons (Select All / Clear All) started ~0.4rem further out than the rest of
  the content.** The actions row inherited `--ms-actions-padding: 0.8rem` (uniform), while the header
  search field and the option rows use a 1.2rem horizontal gutter (`--ms-fullscreen-header-padding-h`
  / `--ms-option-padding-h`), so the buttons' outer edges didn't line up with the search field or the
  option checkboxes. The overlay now sets `--ms-actions-padding: 0.8rem 1.2rem` — horizontal matches
  the shared gutter, vertical keeps the row's own rhythm — so everything aligns on one vertical edge.

## [2.0.0-rc08] - 2026-08-25 [PUBLISHED]

### Added

- **`keydownCallback` — a consumer keyboard hook.** A new property-only callback (config
  `keydownCallback`, set via `el.keydownCallback = …`) that runs on **every** keydown, before all
  built-in handling, with a `MultiSelectKeydownContext`: the raw `event`, `key`, `isOpen`,
  `presentation`, `searchTerm`, `focusedIndex` / `focusedOption`, `filteredOptions`, `selectedValues`,
  and a `controller` — an imperative facade (`MultiSelectKeyboardController`) mirroring the built-in
  actions (`focusNext/Previous/First/Last`, `focusPageUp/Down`, `focusNextMatch/PreviousMatch`,
  `focusIndex`, `toggleFocused`, `toggleValue`, `selectValue`, `deselectValue`, `open`, `close`,
  `setSearch`, `clearSearch`). Return
  `true` to mark the key fully handled — the component runs none of its own logic for it (you own
  `preventDefault`); return `false`/`undefined` to fall through to the defaults. Use it to remap keys
  (Vim `j`/`k`), add shortcuts (Ctrl+A → select all), or suppress a default — the veto-hook shape KM
  components share (cf. svelte-treeview's `onTreeKeydown`). Reactive; no reinit.

### Fixed

- **`Home` / `End` in the search box stole the text caret to jump the list.** Both keys were
  intercepted unconditionally (`preventDefault` + focus first/last), so pressing `Home` to move the
  caret to the start of the search text jumped list focus instead — breaking normal text-field muscle
  memory. They're now **caret-aware**: in an editable search field the key moves the caret first, and
  only navigates the list when the caret is already at that end (or the box is empty / has no editable
  caret); an active text selection is left to the browser. So `Home` moves the caret to the start, and
  a second `Home` (already there) jumps to the first option. Empty-box `Home`/`End` navigation is
  unchanged.

## [2.0.0-rc07] - 2026-08-25 [PUBLISHED]

### Added

- **Render callbacks know the panel presentation — responsive custom rendering.** The
  `renderOptionContentCallback` context (`OptionContentRenderContext`) — and the badge context
  (`BadgeContentRenderContext`) — now extend the shared `PresentationContext` from
  `@keenmate/web-components-core`, so they carry `presentation` (`'floating' | 'modal' |
  'fullscreen'` — this component only ever emits `floating`/`fullscreen`), `isFullscreen`, and
  `isModal`, resolved from the same device/viewport classification that drives the overlay. A single
  callback can now render rich rows on the anchored desktop dropdown (price, popularity, thumbnails)
  and a leaner variant in the phone fullscreen sheet where there's less room — no `matchMedia`/resize
  wiring in the host page. It's reactive: swapping presentation (rotate/resize across the phone
  boundary, or a live `mobile-presentation` change) re-renders and re-invokes the callback with the
  new value. The flags are built via core's new `presentationContext()` helper (added there so every
  KM component surfaces the same shape).

- **`show-search-mode-toggle` — flip filter ↔ navigate from inside the fullscreen overlay.**
  A new opt-in boolean attribute (config `isSearchModeToggleShown`, default `false`) that adds
  a clickable mode toggle at the leading edge of the phone fullscreen sheet's search field:
  `[toggle][search input …clear][✕ close]`. Its icon reflects the current mode (a magnifier for
  `navigate`, a funnel for `filter`, via the new `--ms-icon-search` / `--ms-icon-filter` mask
  glyphs), and tapping it flips `searchMode` **in place** — the `search-mode` *attribute* is
  reinit-on-change (it rebuilds and closes the sheet), so the toggle instead mutates the live
  config, adds or removes the navigate-mode match navigator to match, and re-projects the current
  search term under the new mode (filter narrows the list / navigate keeps it whole and highlights),
  all without tearing the open overlay down; focus stays on the search field. Fullscreen-only —
  the affordance is where touch users can't reach the desktop `Ctrl`+`Arrow` match-stepping — and a
  no-op in the floating presentation or when search is disabled/hidden. Fully themeable via the
  `--ms-fullscreen-mode-toggle-*` variables. `aria-pressed` reflects navigate; the label announces
  the target mode.

  When the toggle is enabled and no explicit `search-placeholder` is set, the placeholder becomes
  **mode-aware** and switches with the toggle — `Search…` in navigate, `Filter…` in filter — so the
  field labels the current behavior. An explicit `search-placeholder` always wins and stays fixed;
  without the toggle the default is unchanged (`Search...`). To enable this, the `search-placeholder`
  attribute's default is no longer baked in — it resolves to `Search...` (or the mode-aware pair) at
  render time, so the documented default is unchanged for existing consumers.

### Changed

- **Default border colour bumped for visibility.** `--ms-border-color`'s fallbacks were very
  low-contrast — `#e5e7eb` on white and `#3a3a3a` on near-black — so the 1px input/panel edge
  nearly vanished, especially on phones. Now `light-dark(#cbd5e1, #52525b)`: a clearly-visible
  (still soft) gray on each side. Drives `--ms-border` / `--ms-input-border` and every border that
  inherits it. Consumers who set `--base-border-color` (or `--ms-*` border overrides) are unaffected.

- **Requires `@keenmate/web-components-core` `1.0.0-rc08`** (was `rc07`) — for the shared
  `presentationContext()` / `PresentationContext` used by the responsive-rendering context above.

### Fixed

- **Switching search mode (or clearing the box) auto-focused the first row on an empty search.**
  `handleSearch('')` — which the search-mode toggle and a cleared field both trigger — took the
  empty-search branch and set `focusedIndex = 0`, highlighting the first row as if it were picked.
  A fresh `open()` leaves nothing focused (`-1`); auto-focusing the top row is only meaningful once
  the user types (so Enter selects the top result). The empty-search branches (flat + tree, both
  modes) now leave `focusedIndex = -1`, so an empty box never highlights a row; typing still
  auto-focuses the first result.

- **Fullscreen match-navigator buttons flashed a pale chip on dark/custom themes.** The prev/next
  step buttons' hover default was `--ms-fullscreen-nav-btn-bg-hover: var(--ms-accent-color-light)`,
  a fixed `light-dark()` pair that resolves to its **light** branch (`#eff6ff`) on any theme that sets
  dark `--base-*` colors but not `color-scheme` (e.g. the neon example) — a near-white circle that
  clashed with the panel, and on touch it lingered because `:hover` sticks after a tap. The default is
  now a translucent accent tint (`color-mix(in srgb, var(--ms-accent-color) 22%, transparent)`),
  matching the resting `--ms-option-bg-matched` treatment, so it darkens/lightens against whatever
  background. Still overridable via `--ms-fullscreen-nav-btn-bg-hover`.

- **Fullscreen search field jumped up when the navigate-mode "N of M" nav row appeared.** The header
  is a `flex-wrap` bar with a `min-height`; in the single-row (search-only) state that min-height slack
  was split above/below the field by `align-items: center`, but as soon as the nav row wrapped in, the
  freed slack collapsed and the search field snapped up a few px. The header now top-anchors its wrapped
  lines (`align-content: flex-start`) and the first-row search wrapper carries the bar's min-height, so
  the search field keeps a constant top padding and the nav row simply extends the header downward.

- **Option checkbox sat ~1px below the label's center line.** The checkbox carried a
  default `--ms-checkbox-margin-top` of `0.2 * --ms-rem`, but rows center their contents
  with `align-items: center` — an asymmetric top margin therefore *decentered* the
  checkbox, pushing its box below the label's optical center. The offset scaled with
  `--ms-rem`, so it was most visible in the fullscreen overlay (where `--ms-rem` is the
  larger `--ms-fullscreen-rem` and labels are big) — e.g. on a fullscreen tree the
  checkbox read as low against each node label. The top nudge only makes sense when the
  checkbox aligns to the *top* of a wrapping label, so the default is now `0` (center/bottom
  alignment stays perfectly centered) and the `0.2 * --ms-rem` nudge is scoped to
  `[data-checkbox-align="top"]`. Themeable via `--ms-checkbox-margin-top` as before.

## [2.0.0-rc06] - 2026-08-22 [PUBLISHED]

### Added

- **`search-mode="navigate"` now works on trees.** Navigate mode (keep the whole list
  visible, jump focus between matches rather than filtering the list down) previously had
  no effect on tree data: the tree search path short-circuited — calling `rebuildTreeVisible()`
  (which collapses the hierarchy to matches + ancestors, i.e. filter behavior) and clearing
  `matchingIndices` — **before** ever reaching the filter/navigate switch, so any `search-mode`
  set on a tree was silently ignored and always filtered. Tree search now honors the mode:
  in navigate mode the always-expanded tree stays fully visible, matching rows get the
  `.ms__option--matched` highlight (and the render-context `isMatched` flag, previously
  hard-coded `false` for tree nodes), focus jumps to the first match, and the match set drives
  the same navigation affordances as flat lists — `Ctrl`+`ArrowUp`/`ArrowDown` on desktop and
  the fullscreen `N of M` match navigator (count + prev/next) on touch, which now appears for
  trees too. Filter mode (the default) is unchanged. Local search only — async `searchCallback`
  results remain filter-style for both flat and tree data, as before.

### Fixed

- **Fullscreen sheet slipped under the system bar on host pages with horizontal overflow.**
  A page that overflows horizontally (e.g. an unbreakable-wide token in a heading) makes the
  mobile browser **shrink-to-fit** — it zooms the page out so the overflow fits, which desyncs
  the visual viewport from the layout viewport (measured ~0.956 scale for 21px of overflow).
  The fullscreen dropdown / selected-items popover are `position: fixed` (anchored to the
  *layout* viewport), so under that zoom they no longer sit flush against the physical screen
  and the top edge slid under the status/nav bar — read as "the bar covers the sheet." This was
  misdiagnosed as a safe-area problem, but `env(safe-area-inset-*)` is `0` in that state (the
  rc05 landscape fix, correctly, did nothing here). Opening a fullscreen sheet now clamps
  `overflow-x: hidden` on `<html>` (restored on close), which collapses the page's horizontal
  overflow so the browser drops the shrink-to-fit zoom and the sheet sits flush — independent of
  what the host page does. Only `<html>` is touched, so it doesn't conflict with core's
  `lockBodyScroll()` (which owns `<body>`). No-op on pages that don't overflow.

- **Matched option's leading accent bar shifted the checkbox/label ~3px inward.** In
  `search-mode="navigate"` (and anywhere a row gets `.ms__option--matched`), the current
  match's leading-edge accent bar was a real `border-inline-start` on the row. Because the
  border only existed in the matched state, the checkbox and label *jumped ~3px* (the bar
  width) toward the inline end the moment a row became the current match — visible as
  content "walking" sideways while stepping between search results. The bar is now painted
  as an out-of-flow `::before` overlay (absolutely positioned at the leading edge) instead
  of a row border, so it never participates in the row's box model and content stays put.
  It still uses the same `--ms-option-border-matched` shorthand and flips in RTL via the
  logical `inset-inline-start` / `border-inline-start`. Covers selected+matched too.

- **Fullscreen selected-items popover had no Back-gesture guard — it navigated the page
  away.** The options dropdown, when opened as a phone fullscreen sheet, pushes a history
  entry so the Android Back gesture/button *closes the sheet* instead of leaving the page.
  The **selected-items popover** also goes fullscreen on phones but skipped that guard
  entirely: opening it pushed nothing, so a Back gesture fell straight through to a real
  `history(-1)` and navigated away from the page (losing the selection UI and any unsaved
  state). `showPopover()` now calls `pushOverlayHistory()` in its fullscreen branch (and
  `hideSelectedPopover()` consumes the entry via `popOverlayHistory()`), and the shared
  `popstate` handler now closes whichever overlay is open — the dropdown (`isOpen`) or the
  popover (`showSelectedPopover`). Floating (non-fullscreen) popovers are unaffected (no
  entry pushed). Covered by new e2e specs in `e2e/search.spec.ts` (fixture picker
  `popover-fs`).

## [2.0.0-rc05] - 2026-08-22 [PUBLISHED]

### Fixed

- **Full-screen overlays clipped under the landscape system bars / display cutout.**
  Rotating a phone to landscape with the full-screen dropdown (or the selected-items
  popover) open pushed the search field and option rows **under the side navigation
  bar and the camera cutout** — the field looked "too wide for the screen" and each
  row's leading edge was hidden. Cause: the sheets are `width: 100vw` (the full
  *physical* width) with no safe-area handling, so their content ran beneath the
  landscape insets. The sheets now set `box-sizing: border-box` and inset their content
  box by `env(safe-area-inset-{top,right,bottom,left})` — the background stays
  edge-to-edge (full-bleed, no corner gaps) while the header · list · actions column is
  pulled into the visible region. The fullscreen toast also lifts above the bottom
  safe area. `env()` is `0` unless the page opts into edge-to-edge, so this is a no-op
  on non-cutout / letterboxed pages — a fix where needed, never a regression.
  - **Consumer note:** for the insets to be non-zero the host page must set
    `<meta name="viewport" content="… viewport-fit=cover">` (the mobile examples/tests
    now do). This is a page-level responsibility the component can't self-serve.
  - Aligns with BlissFramework `responsive-overlay.md` constraint #4 (four-edge
    safe-area) / anti-pattern #7 (landscape side-bar clip); the auto-check C-RO-9 now
    flags a full-screen sheet that lacks left/right insets.

## [2.0.0-rc04] - 2026-08-20 [PUBLISHED]

### Added

- **Clear-search button in the fullscreen search box.** The phone fullscreen
  overlay's search field now carries an inline clear affordance at its trailing edge
  that empties the term in one tap, shown only while the field has text. On touch
  there's no keyboard Escape to reset a search, so this is the on-screen way to start
  over; clearing restores the full list and returns focus to the field so typing can
  continue. Its glyph is a **Lucide `search-x`** (a magnifier with an ✕), chosen so it
  doesn't read as a second close button next to the overlay's ✕ — themeable via the
  new `--ms-icon-search-clear` icon variable. Editable search only (a `readonly` field
  has nothing to clear). Sizing/placement via the `--ms-fullscreen-search-clear-*`
  variables. No effect in the floating presentation (which keeps its existing input
  affordances).
- **Soft-keyboard dismissal in the fullscreen search.** Once the header search was
  focused the on-screen keyboard used to stay up with no way to close it (the
  select-focus guard that stops the keyboard *popping* on tap also stopped it ever
  *leaving* the field). It now blurs the search — tucking the keyboard away — on the
  three "done typing" gestures: **scrolling** the options list (a real drag; a
  programmatic scroll-to-match never triggers it, so typing isn't interrupted),
  **tapping an option**, and pressing the **Enter/Search** key. Fullscreen only; the
  floating panel keeps its input focused for continued keyboard use.

- **Themeable fullscreen close (✕) button — border / background / radius.** The close
  glyph is now a fixed-size *chip* that new CSS variables can turn into a bordered
  button (like a command-palette close): `--ms-fullscreen-close-bg`,
  `--ms-fullscreen-close-border`, and `--ms-fullscreen-close-border-radius` (defaults —
  `transparent` / `none` / `50%` — keep the current bare round ✕). The chip is
  `box-sizing: border-box`, so a border doesn't grow it, and the enlarged corner tap
  target (below) stays larger than the chip regardless of styling. Applies to the
  selected-items popover close too (shared button).

### Fixed

- **Fullscreen close (✕) top-trailing corner is now tappable.** The overlay's close
  button was a small box centered in the header with padding around it, so taps in the
  surrounding top-trailing corner — the natural place to reach for a close — landed on
  dead space and did nothing. A transparent `::after` now extends the button's tap
  target up past the button and out to the sheet's trailing edge (reclaiming the header
  padding) so the corner dismisses the sheet; the extension is bounded below and toward
  the leading edge so it never covers the first option row or the search field. A small
  negative margin also slides the glyph closer to the edge. The visible chip stays
  `--ms-fullscreen-close-size`, so the header height doesn't grow. Tunable via
  `--ms-fullscreen-close-edge-nudge`. Applies to the selected-items popover's close too
  (shared button).

### Changed

- **Pin `@keenmate/web-components-core` at `1.0.0-rc07`** and migrate the mobile
  presentation resolver to its reworked, "universal" API. The element now calls
  `resolvePresentation(mode, env)` (backed by the shared `classifyDevice(env)`)
  instead of the now-deprecated `resolveMobilePresentation`. The behavior for this
  picker is unchanged from rc03 — fullscreen on a phone, floating on tablet/desktop
  (the default class→presentation map) — with one refinement: classification is now
  **capability-gated**, so a *narrowed desktop window* (fine pointer, hover) stays
  `desktop` → floating at any width and can no longer flip to the fullscreen sheet.
  The `modal` presentation tier that rc07 adds is not used here (multiselect renders
  only floating/fullscreen); a resolved `modal` degrades to fullscreen defensively.

### Internal

- **e2e coverage for device rotation and mobile presentation.** A new touch
  `mobile` Playwright project (Pixel 7 emulation → coarse pointer, no hover) drives
  `e2e/presentation.spec.ts`: opening as a fullscreen overlay on a phone, staying
  fullscreen across a portrait↔landscape rotation (viewport swap — the shorter side
  stays below the `sw600dp` line), live-swapping fullscreen↔floating when resized
  past the tablet boundary, and forced modes ignoring rotation. A companion
  `e2e/presentation-desktop.spec.ts` runs on the desktop project to pin the rc07
  capability gate (a shrunk non-touch window stays floating). Fixture:
  `test/presentation.html`.

## [2.0.0-rc03] - 2026-08-19 [PUBLISHED]

### Added

- **Runtime `dir` switching.** An app-wide RTL/LTR toggle now re-mirrors the live
  picker — including the dropdown/hint/popover that sit in the shadow root — without a
  rebuild. Most layout already followed the inherited `direction` (logical properties);
  a re-run of RTL detection fixes the parts pinned at build time (the `.ms--rtl`
  placement class and the panels' explicit `dir`). Built on core's new
  `directionChanged()` hook (core observes the global `dir` attribute); the component
  overrides it to call the picker's `refreshDirection()`. Requires
  `@keenmate/web-components-core` with the direction hook.
- **Fullscreen match navigator for `search-mode="navigate"`.** In navigate mode the
  list stays whole and typing jumps focus between matches; desktop steps through them
  with `Ctrl`+`ArrowUp`/`ArrowDown`, but touch has no such shortcut. The phone
  fullscreen overlay now shows a navigator under the search box — an `N of M` result
  count plus prev/next buttons that walk the matches (disabled when nothing matches,
  hidden until a term is entered). Themeable via `--ms-fullscreen-nav-*` variables and
  the `--ms-icon-chevron` glyph. No effect in filter mode (the list already narrows) or
  the floating presentation.
- **`fullscreen-autofocus` attribute** (default `false`). Controls whether the
  phone fullscreen overlay auto-focuses its search field on open — which pops the
  soft keyboard immediately. The new default opens the sheet with the **list
  visible and the keyboard closed**, so long lists browse cleanly and the bottom
  action row stays on screen; the keyboard appears only when the user taps the
  search. Set `fullscreen-autofocus="true"` to type-to-filter right away (the prior
  behavior). No effect in the floating presentation.
- **Mobile presentation — full-screen overlay on phones.** A new
  `mobile-presentation` attribute (`auto` | `floating` | `fullscreen`, default
  `auto`) controls how the open dropdown is presented on phones. In `auto` the
  dropdown keeps its floating panel on desktop and tablets but becomes a
  **full-screen overlay** — with its own search field + close (✕) button and
  page-scroll lock — on phones, where a floating panel anchored to an input
  thrashes the soft keyboard. A "phone" is a touch-primary device whose **shorter**
  viewport side is `< 600px` (the Material `sw600dp` boundary), so a **landscape
  phone** still gets the overlay while tablets never do. `floating` forces the
  anchored panel everywhere; `fullscreen` forces the overlay on any device (handy
  for previewing the mobile view on desktop). Driven reactively from core's
  device/viewport/orientation detection (`@keenmate/web-components-core` §12.9) via
  `BlissElement`'s new `environmentChanged` hook, so an orientation flip or resize
  re-resolves the presentation live. The **selected-items popover** (the "show
  selected" overlay) goes full-screen on phones too, sharing one header + close
  treatment with the dropdown so the two overlays look identical. The phone view is
  scaled up ~1.2× for comfortable touch targets (~44–48px rows) via a single
  `--ms-fullscreen-rem` knob (default `12px`) that overrides `--ms-rem` on the
  overlays — so rows, text, checkboxes, padding, header and search all grow together;
  raise it for chunkier targets. New `--ms-fullscreen-*` CSS variables theme the
  overlay and its header. Imperative
  `picker.setPresentation('floating' | 'fullscreen')` is available on the core class
  for advanced use.
- **Soft-keyboard fit in the fullscreen overlay.** When the on-screen keyboard
  opens over the fullscreen dropdown, the sheet now shrinks to sit **above** it
  instead of letting the keyboard cover the lower options. The overlay tracks
  `window.visualViewport` (its keyboard-adjusted height + scroll offset) and pins
  the panel to it, so the search header stays put and the options list reflows into
  the visible space, scrolling within it; when the keyboard dismisses, the sheet
  expands back to fill the viewport. No-op on browsers without `visualViewport`
  (the keyboard simply overlays the list, as before). Coalesced to one layout write
  per frame and torn down with the overlay.
- **Dropdown viewport-width safety (`anchor({ maxWidth })`).** The floating
  dropdown now also caps its width to the space available on its side of the
  viewport (core rc03), so a resized or wide-content panel can't overflow the
  viewport edge — complementing the existing author-set `dropdown-max-width`.
- **Tighter tree indent in the fullscreen overlay.** Deep tree nodes ate the
  horizontal room the enlarged phone labels need, so the fullscreen overlay now
  uses a smaller per-level indent (`--ms-fullscreen-tree-base-indent`, default
  `calc(0.7 × --ms-fullscreen-rem)` ≈ 8.4px; `--ms-fullscreen-tree-indent`, default
  `calc(1.2 × --ms-fullscreen-rem)` ≈ 14.4px/level) instead of the floating default
  (`0.75rem` / `1.25rem`). Sized in `--ms-fullscreen-rem` like the rest of the
  overlay, so it scales with the phone view. Floating presentation is unchanged;
  override either variable to taste.
- **Tap-to-reveal for clipped labels in fullscreen.** When an option's label is
  truncated in the phone overlay, a circled-"ⓘ" info affordance appears at the row's
  trailing edge; tapping it reveals the full label. This is the touch-friendly
  counterpart to the hover option tooltip, which never fires on touch — the very
  devices that get the fullscreen overlay. The icon shows **only** on rows whose
  title is actually clipped (measured per render, horizontal/ellipsis overflow), so
  short labels stay chrome-free. New `--ms-fullscreen-info-*` variables (size, icon
  size, color, hover) and a `--ms-icon-info` glyph theme it; the reveal reuses the
  existing option-tooltip styling and dismisses on scroll / re-render / close.
- **`showMessage()` — surface a message on top of the component.** A transient toast
  (`picker.showMessage(content, opts)` / `element.showMessage(...)`, with
  `hideMessage()`) rendered above the panel. Placement follows what's actually on screen:
  pinned over the sheet **only while a fullscreen overlay is open**, otherwise anchored
  beneath the control — so a message fired while the panel is closed reads as belonging
  to the component instead of a detached bottom toast (note: on phones `presentationMode`
  is `fullscreen` even when closed, hence the open-state check). It exists because the
  fullscreen overlay covers the whole page, so page-level feedback is otherwise hidden
  behind it. `content` is a string or an `HTMLElement`; `opts` is
  `{ variant?: 'info' | 'warning' | 'error' | 'success', duration?: number, placement?: Placement }`
  (`duration: 0` = sticky until tapped/replaced/closed, default `3000`; `placement` sets
  where it anchors to the control in the floating case, default `'bottom'`, ignored when
  a fullscreen overlay is open). Tap to dismiss; one
  shows at a time; and it's cleared on any panel state change (open/close dropdown or
  popover) so a control-anchored toast can't linger over a sheet that opens after it.
  **`beforeSelectCallback` / `beforeDeselectCallback` may now return a
  string** — `return false` still vetoes silently (unchanged), `return 'reason'` vetoes
  *and* shows the reason as a warning toast. New `--ms-message-*` variables (surface,
  per-variant `bg`/`color`, padding, radius, font, shadow, max-width, fullscreen offset,
  z-index) theme it.
- **Bigger, dropdown-like selected rows in the fullscreen popover.** The selected-item
  badges kept base-size text/padding inside the enlarged sheet (their `--ms-badge-*`
  vars are baked against the base `--ms-rem`), so they read as cramped. In the
  fullscreen popover those vars are now re-declared against `--ms-fullscreen-rem` and
  the row height is taller, so a selected item is a comfortable touch target.
- **Action buttons scale in the fullscreen overlay.** The Select-All / Clear-All /
  custom action row's sizing vars were likewise baked at the base size; they're now
  rebased against `--ms-fullscreen-rem` in the overlay (bigger font + padding), so the
  buttons match the enlarged phone view.

### Changed

- **RTL rebuilt on CSS logical properties.** The component now mirrors for
  right-to-left via logical properties (`margin-inline-*`, `inset-inline-*`,
  `border-*-start/end`, `text-align: start/end`, logical border-radius) driven by an
  inherited `direction`, instead of a large set of `.ms--rtl` physical-property
  overrides. This fixes RTL where it silently didn't work before: the dropdown, hint,
  and selected-popover are appended to the shadow root (not under the `.ms--rtl`
  element), so the old `.ms--rtl .ms__dropdown …` overrides never matched — the panel,
  its options/checkboxes/matched-accent, **and the new fullscreen overlay chrome**
  (header, close, match navigator, tree indent) were effectively LTR-only. The panels
  now also carry an explicit `dir` so mirroring is deterministic however RTL was
  detected. `rtl.css` shrank to just the `badges-position` / count-display placement
  (a deliberate physical-side choice mirrored in JS). New e2e assertions check the
  rendered geometry (toggle side, checkbox side, badge order, fullscreen close side),
  not just that the class is applied.
- **Pinned `@keenmate/web-components-core` to `1.0.0-rc06`** (from `1.0.0-rc02`).
  The intervening releases add everything this version builds on: rc04 the
  environment-detection module + `environmentChanged` hook that power touch
  presentation (and **vendors `loglevel` out of core**, so the component no longer
  pulls it transitively); rc05 the overlay/fullscreen primitives
  (`resolveMobilePresentation`, `lockBodyScroll`, `observeKeyboardInset`); and rc06
  the `directionChanged()` hook + `isRTL` getter behind runtime `dir` switching. rc03
  contributed the `anchor({ maxWidth })` option adopted above. No API changes to the
  logging shim.

### Fixed

- **Back gesture / button now closes the fullscreen sheet instead of leaving the page.**
  Opening the phone overlay pushes a same-URL history entry and listens for `popstate`, so
  the natural "swipe back to dismiss" pops that entry and closes the sheet rather than
  navigating the page back. A programmatic close (✕, selection, Escape) consumes the entry
  (`history.back()`), leaving the history stack as it was found; teardown detaches the
  listener without navigating. Floating/desktop is unaffected.
- **Navigate-mode match scrolled behind the soft keyboard in the fullscreen sheet.**
  Typing in `search-mode="navigate"` jumps focus to the match, and the scroll-into-view
  used `block: 'nearest'`, which bottom-aligns a below-the-fold match to the scroller's
  bottom edge — where the soft keyboard sits, so the list "jumped" on every keystroke but
  the match landed hidden. In the fullscreen sheet it now centres the match in the visible
  area (comfortably above the keys) and scrolls instantly (a smooth animation started on
  one keystroke was torn down by the next re-render, never settling). Floating/desktop
  keeps the minimal `nearest` + smooth behavior.
- **Soft keyboard popped on every option tap in the fullscreen sheet.** Selecting an
  option called `this.input.focus()` to keep desktop arrow-key navigation working — but
  in the fullscreen overlay that input is the control field hidden *behind* the sheet, so
  focusing it raised the soft keyboard on each tap, and the keyboard-inset observer then
  shrank the sheet (the visible "blink" / shrink-on-select, and the browser chrome
  flicker). The refocus is now floating-only. A fullscreen `mousedown` guard on option
  rows also stops a tap from moving focus at all, so a keyboard-off browse stays
  keyboard-off and an in-progress search keeps its keyboard. No change on desktop.
- **Soft keyboard / focus handling on fullscreen open.** Tapping the control gave
  the underlying `<input>` native focus, which both popped the keyboard when it
  should stay down AND, with `fullscreen-autofocus="true"`, stole focus back from the
  sheet's own search (caret ended up in the hidden input — keyboard up but the visible
  search unfocused). The opening tap no longer focuses the underlying input in
  fullscreen: keyboard-off leaves nothing focused (keyboard stays down), and autofocus
  focuses the sheet search cleanly (caret in the visible field).
- **Fullscreen sheet ignored the soft-keyboard reflow.** The overlay was pinned
  with `inset: 0` (top *and* bottom), so a fixed box ignored the `height`
  `observeKeyboardInset()` wrote — the keyboard covered the lower list and the
  bottom action buttons. The sheet is now pinned by `top`/`left` + `height`, so it
  shrinks above the keyboard as intended, and the action row is pinned
  (`flex: 0 0 auto`) so it stays reachable above the keys while only the list scrolls.
- **Last item cut off in the non-virtual fullscreen list.** Two nested scrollers
  (the inner container *and* the options list) could trap the final row partially
  visible and unreachable. The options list is now the sole scroller in the sheet,
  with bottom breathing room so the last row always clears the edge. (Virtual lists
  were unaffected.)
- **List jumped to the top when selecting an item.** A selection re-render rebuilt
  the list via `innerHTML`, resetting scroll. The scroll offset is now preserved
  across a selection toggle (search/filter re-renders still reset to the top, as
  intended).
- **Full-label reveal flashed at 0,0 on first tap.** The fullscreen truncated-label
  reveal (`ⓘ`) was made visible before floating-ui positioned it, so it painted one
  frame at the origin. It now positions first and fades in at the anchor.
- **Fullscreen virtual list only filled half the sheet.** The virtual options
  scroll container is built once (its `VirtualScroll` persists across open/close),
  so a container first created in floating mode kept its fixed `height`/`max-height`
  (e.g. `400px`) even after switching to fullscreen — leaving the list capped at
  ~400px with empty space below. Sizing is now re-applied on **every** render
  (`applyVirtualOptionsSizing`): fullscreen drops the fixed height and flex-fills the
  panel's column (`flex: 1 1 0; min-height: 0`); floating restores the fixed
  `max-height` scroll box. The scaled row height (`--ms-option-height` +
  `VirtualScroll.setItemHeight`) is refreshed the same way, so a reused scroller
  picks up the ~1.2× fullscreen rows instead of staying at the floating height.
- **Resizing back under 600px re-scaled but didn't re-enter fullscreen.** Dragging
  the viewport floating → fullscreen (e.g. 800px → 565px) applied the fullscreen
  scaling but left the panel anchored where it last floated. floating-ui writes
  `position`/`left`/`top`/`max-width` as **inline** styles, which outrank the
  `.ms__dropdown--fullscreen` stylesheet rule (`position: fixed; inset: 0; width:
  100vw`); only the CSS-custom-property scaling switched over. Entering fullscreen
  now clears that inline geometry first (dropdown and selected-items popover), so a
  live resize across the phone boundary snaps fully into — and out of — the overlay.
- **Truncated-label info affordance appeared one frame late (or never).** The virtual
  scroller fired `onVisibleRangeChange` **before** writing the new rows into the DOM,
  so the per-render passes that read those rows (clipped-label detection, per-row
  hover tooltips) measured the *previous* frame — and nothing at all on the first
  render, so the ⓘ never showed. The callback now fires **after** `viewport.innerHTML`
  is set. Also fixes a latent one-frame staleness in the hover option tooltips.
- **Label-reveal tooltip rendered behind the fullscreen overlay.** The reveal is
  triggered from inside the overlay (z-index `10001`) but the option tooltip sits at
  `10000`, so it was occluded. A `.ms__option-tooltip--fullscreen` modifier
  (`--ms-z-index-fullscreen-tooltip`, `10002`) lifts it above the overlay.
- **Sticky hover / tap-highlight left rows looking selected on touch.** On touch,
  `:hover` persists after a tap until the next tap elsewhere, so a tapped row — or a
  tap on its ⓘ — stayed highlighted as if selected; the browser's tap-highlight added
  a light-blue flash on top. Option and action-button hover rules are now gated behind
  `@media (hover: hover)` (mouse/trackpad only, never touch), and
  `-webkit-tap-highlight-color` is cleared on rows and buttons. Selection state is now
  the only row feedback on touch; desktop hover is unchanged.
- **Label reveal flashed and vanished (~200ms).** The full-label reveal used the hover
  `createTooltip`, whose synthetic `mouseleave` (from the tap itself, under touch
  emulation) scheduled a hide right after it showed. It's now a manually-controlled
  `createPopover` — no hover listeners — that stays until explicitly dismissed (second
  tap on the ⓘ, another tap in the sheet, scroll, re-render, or close).
- **Selected-popover rows shrank as you selected more.** The popover body is a flex
  column and the badges had the default `flex-shrink: 1` with `min-height: fit-content`,
  so once the list overflowed the sheet the rows compressed toward one line instead of
  staying fixed and scrolling. Badges are now `flex-shrink: 0`, so each keeps its height
  and the body scrolls.
- **Short non-virtual list left a gap above bottom actions in fullscreen.** Only the
  *virtual* options container was flex-filled in the overlay, so a small (non-virtual)
  list sat content-height at the top and a bottom actions row floated mid-sheet with
  empty space beneath. The flex-fill rule now covers all `.ms__options` (virtual,
  non-virtual, fixed-height), so the list fills between the header and the actions row
  and scrolls internally.

### Docs

- **New "Mobile & Fullscreen" examples page** (`examples-mobile.html`, linked from the
  index). The phone-only demos now live in one place: `mobile-presentation` (floating vs
  fullscreen), the soft-keyboard policy (`fullscreen-autofocus`), and the navigate-mode
  match navigator — each with a "Preview as fullscreen" toggle so the overlay is
  inspectable on desktop. Moved out of the Events page (which keeps `showMessage`, with a
  cross-link) and upgraded to the shared `.card` styling.
- **FlexSearch examples made resilient** (`examples-search-index.html`). The two demos
  are now wired independently, each in its own `try/catch`, with the search helper loaded
  via a catchable dynamic import and a visible on-page error note on failure — so one
  broken demo (a module that won't resolve, a blocked/404 data fetch) can no longer abort
  the whole script and silently blank both pickers.
- **Example-page CSS consolidated into `examples-shared.css`.** The demo pages had drifted
  into many overlapping/duplicated inline `<style>` rules; these are now shared primitives,
  with page `<style>` blocks holding only genuinely page-specific styling. Deduplicated
  `.demo-area` / `.demo-label` / `.badge` / dark `.output`, and factored reusable patterns:
  `.card-grid` (auto-fit grid tuned by `--grid-min` / `--grid-gap`), `.log-panel`
  (+`--dark`, for the monospace console boxes, height via `--log-max-height`), `.demo-card`
  (surface via `--demo-card-bg` / `--demo-card-border`, standardized inner typography),
  `.reference-table` (with an `is-highlight` row), `.subsection`, `.toggle-label` (sharing a
  base with `.controls label`), and `.muted` / `.mt-1` utilities. Removed ~90 lines of
  duplicated CSS and dozens of inline `style="…"` attributes (e.g. a ~30-cell hand-styled
  table in the theming page). No effect on the published component — examples only.

## [2.0.0-rc02] - 2026-08-03

### Fixed

- **Form association in host frameworks (`el.form`).** rc01 hardened the internal
  `ElementInternals` handle to a true `#private` field, which silently broke any
  consumer that read the element's associated `<form>` — notably Phoenix
  LiveView's `phx-change` delegation, which resolves the parent form via
  `event.target.form` and drops the change when it is `undefined`. Fixed upstream
  in core (`@keenmate/web-components-core`): `BlissElement` now exposes a public
  `el.form` getter (backed by a lazily-attached, memoized `ElementInternals`), so
  `el.form` / `event.target.form` resolve like a native form control. The element
  no longer attaches internals itself — core owns the single attach. Requires
  `@keenmate/web-components-core` ≥ 1.0.0-rc02 (the `el.form` getter); the
  dependency is pinned to `1.0.0-rc02`.

### Docs

- **README "Editor IntelliSense" section.** Documents the editor metadata the
  package already ships — JetBrains `web-types.json` (auto-discovered via the
  `web-types` field) and the VS Code `vscode.html-custom-data.json` /
  `vscode.css-custom-data.json` files covering attributes, events, and all 324
  `--ms-*` CSS variables — plus the one-time `.vscode/settings.json`
  `html.customData` / `css.customData` pointer VS Code needs, since (unlike
  JetBrains) it doesn't auto-discover custom-data from a dependency. Mirrors the
  section added to `web-daterangepicker`.

## [2.0.0-rc01] - 2026-08-03 [PUBLISHED]

The **core adoption** major: `<web-multiselect>` is now built on
[`@keenmate/web-components-core`](../web-components-core) (`BlissElement`). The
dropdown engine (`multiselect.ts`), CSS, tree, and virtual scroll are unchanged;
the custom-element plumbing that wrapped them is replaced by the shared core.

### Added

- **`data-options-format` — JSON / CSV / plain option data in HTML.** The
  `data-options` attribute now supports three formats, selected by the new
  `data-options-format` attribute (default `json`): `json` (a JSON array of
  objects or `[value, label]` tuples), `csv` (first row is a header; each row
  becomes an object keyed by the header cells — map columns via `*-member`), and
  `plain` (bare values → `value=label` tuples, no member config). The `csv` and
  `plain` delimiters are configurable via `data-options-splitter` (field/cell,
  default `,`) and `data-options-row-splitter` (row/record, default newline) —
  both honour `\t` `\n` `\r` escapes so a tab (TSV) or custom separator is
  expressible in an attribute. Parsing is a pure, unit-tested `parseOptionsData()`
  (also exported); all of these are reactive inputs, so changing *any* of them
  re-renders. Precedence is unchanged: declarative `<option>` children > the
  `.options` property > `data-options`.

- **Dev-mode lint for `customStylesCallback`.** When the callback sets a `--ms-*`
  variable that no web-multiselect style reads (a misspelled/renamed variable
  that silently does nothing — e.g. `--ms-badge-text-background` instead of
  `--ms-badge-text-bg`), the element now `console.warn`s once with the closest
  real variable names. Guarded by `import.meta.env.DEV`, so it is stripped from
  the production build and never fires for shipped consumers. The pure lint logic
  now lives in core (`lintCssVars` / `extractConsumedCssVars`, SPEC §12.8); the
  element keeps only the dev gate, per-instance de-dup, and the message.

- **IDE autocomplete for the `--ms-*` theming variables.** The 324 component CSS
  variables from `component-variables.manifest.json` are now emitted as
  `cssProperties` in the manifest and flow into both editor-integration outputs:
  `vscode.css-custom-data.json` (previously an empty stub — now shipped in the
  package) and `web-types.json`. Consumers get name + description completion for
  every `--ms-*` variable in `.css` files (VS Code via `css.customData`, JetBrains
  via web-types), matching the tag/attribute completion that already worked. Core's
  `cssVariablesFromManifestPlugin()` (from `@keenmate/web-components-core/cem`) reads
  the manifest — the single source of truth — so the variable API isn't
  hand-duplicated as JSDoc.

### Changed

- **Element built on `BlissElement`.** The hand-coded custom-element plumbing —
  `ATTRIBUTE_TABLE`, `observedAttributes`, `attributeChangedCallback`,
  `parseAttrValue`, and the ~40 property/callback getters/setters — is replaced by
  a single core input table (`static inputs`) + event table (`static events`).
  Core owns attribute parsing, validation, reactivity coalescing, reflection, and
  the managed `on<Name>` handler properties. Reactivity is now declared per input
  (`on: 'reinit' | 'update'`) instead of discovered at runtime.
- **Logging runs on the core logging module.** `logger.ts` is now a thin shim over
  core's `createLoggers('MULTISELECT', …)`; the vendored `loglevel` +
  `loglevel-plugin-prefix` copies under `src/vendor/` are gone. The category
  loggers (`MULTISELECT:INIT/DATA/UI/INTERACTION`) and the control functions
  (`enableLogging` / `disableLogging` / `setLogLevel` / `setCategoryLevel`) keep
  their names.
- **Global registration via `registerComponent()`.** The hand-rolled
  `window.components['web-multiselect'] = { … }` block collapses to one core call;
  `getInstances()` is now wired to the live-instance registry `BlissElement`
  maintains automatically (add on connect / remove on disconnect).
- **CEM manifest from the input table.** `custom-elements-manifest.config.mjs` now
  extends core's `blissAnalyzerConfig()` (its `blissInputsPlugin()` reads the
  `static inputs`/`static events` tables); the homegrown
  `cem/attribute-table-plugin.mjs` (which read the old `ATTRIBUTE_TABLE`) is
  removed. The VS Code / JetBrains editor-integration generators still run.
- **Positioning runs on the core positioning module.** The dropdown, search hint,
  selected-items popover, and all tooltips are positioned via core `anchor()` /
  `createTooltip()` instead of a private `@floating-ui/dom` wrapper + the local
  `tooltip.ts` (removed). The bespoke behaviours are preserved through core's
  hooks: the narrowed shadow-DOM fixed-position containing-block heuristic + drift
  diagnostics via `anchor`'s `platform` escape hatch, the themeable
  `--ms-dropdown-width` (published before measuring) via `beforeCompute`, the
  flip-once-then-pin dropdown via `lockPlacement: 'freeze'`, the no-flip hint via
  `flip: false`, and the badge-remove-dismisses-parent tooltip via `onBeforeShow`.
  Tooltips stay inside the shadow root (scoped styling) via `createTooltip`'s
  `ShadowRoot` container. (Core grew these capabilities to absorb the picker
  without regressing — see the core CHANGELOG.)
- **Containing-block drift diagnostic runs on core.** The fixed-positioning
  offset-parent heuristic and the drift self-check (measure + name-the-culprit)
  moved into core `/positioning` (`getFixedPositionOffsetParent` /
  `detectFixedDrift`), shared across portaled components. No consumer-facing
  change — the warning message and once-per-instance behaviour are identical; the
  element keeps only the branded message wiring.
- **No direct `@floating-ui/dom` dependency.** The package no longer pins
  `@floating-ui/dom` itself; the base `platform` object needed for the custom-
  platform escape hatch is now imported from `@keenmate/web-components-core/positioning`
  (which re-exports it), and `Placement` comes from core too. Core owns the single
  pinned floating-ui version — no more risk of the component drifting to a
  different one.

### Breaking

- **`onSelect` / `onDeselect` / `onChange` are now event-handler properties.**
  They install real listeners (like `el.onclick`) and receive the `CustomEvent`,
  so read `e.detail.option` / `e.detail.selectedOptions` / `e.detail.selectedValues`
  — not a bare argument. Equivalent to `addEventListener('select', …)`. The
  bubbling/composed `select` / `deselect` / `change` events are unchanged.
- **`setAttributes()` takes typed property values by `configKey`, not attribute
  strings.** `el.setAttributes({ searchPlaceholder: 'Search…' })` (a batched
  property assignment, coalesced into one update). To batch attribute **strings**,
  use `el.batch(() => { el.setAttribute('search-placeholder', 'Search…'); … })`.
- **Property writes are asynchronous (coalesced).** Setting a property (e.g.
  `el.options = […]`) applies on a microtask, not synchronously. Await
  `el.whenSettled()` before reading back rendered **DOM** state. `setAttributes()`
  and `batch()` still flush synchronously, and the imperative methods
  (`getSelected` / `setSelected` / `getValue` / `selectedValue` / `selectedItem`)
  flush any pending write internally — so `el.options = data; el.setSelected(sel)`
  works with no `await` in between (see Fixed).
- **Tooltips mount on show.** Core tooltips are added to the DOM when shown and
  removed when hidden (the old ones were always present, toggled by a class) —
  query a tooltip element after triggering hover/focus.

### Fixed

- **Dropdown/popover no longer render off-screen when the trigger's own cell (or
  the trigger) establishes a fixed containing block.** The custom positioning
  platform resolved the offset parent from the *reference* (`this.input`) instead
  of the *floating* panel. The panel is portaled to `document.body`, so when an
  ancestor of the host establishes a fixed CB (e.g. `transform`) the input
  resolved to that ancestor while the body-portaled panel is viewport-anchored —
  and floating-ui then computed ancestor-relative coordinates that placed the
  panel off-screen. Now resolves from the panel (core's `fixedContainingBlock`),
  agreeing with the browser in both the portaled and in-shadow-tree cases.

### Changed (positioning internals)

- **Dropdown/popover positioning now uses core `anchor()`'s first-class
  `fixedContainingBlock` + `onDrift` options** instead of a hand-built custom
  platform and a local `verifyPanelLanded`/`detectFixedDrift` wiring. Behaviour is
  identical (same narrowed fixed-CB heuristic, same once-per-instance branded
  drift warning); the boilerplate — the spread platform, the `resolvedOffsetParent`
  side-channel, and the `platform`/`getFixedPositionOffsetParent`/`detectFixedDrift`
  imports — is gone. No consumer-facing change.

### Fixed

- **Option tooltips no longer trail the row when the list scrolls.** A shown
  option tooltip's floating-ui `autoUpdate` kept chasing its anchor row as the
  list scrolled — most visible under virtual scroll, where the row also recycles
  — so the tooltip slid to the viewport edge before the next render cleared it.
  Dropdown scroll now dismisses option tooltips immediately (a capturing scroll
  listener → `hide()`, which ignores the hide delay); a fresh hover re-shows them.
- **`el.options = data; el.setSelected(sel)` works synchronously again.** After
  the move to coalesced (microtask) property writes, a `setSelected` on the very
  next line ran against the picker's *previous* options: the requested count and
  the found options diverged, and compact/partial badge rendering dereferenced a
  missing option (`Cannot read properties of undefined (reading 'label')`),
  throwing and aborting the caller's init script — which is why demo pickers set
  up this way (e.g. the "Partial Mode" example on `examples-classic.html`) showed
  no options. The imperative methods now `flush()` any pending input write before
  touching the picker (via new core `BlissElement.flush()`), restoring the
  intuitive ordering without an intervening `await`.
- **Live `checkbox-mode` / `cascade-select-policy` switch keeps re-projecting the
  current selection** (the rc08 behaviour): these inputs are `on: 'update'`, so a
  live change patches the picker in place rather than rebuilding it.
- **`data-options` is now a proper reactive, validated input.** It was hand-parsed
  once at build time (`JSON.parse` outside the input table) — so it lived outside
  `observedAttributes`, never reacted to changes, and wasn't shape-validated. It is
  now the `options` input's attribute (converter core `toObjectArray`, `on: 'reinit'`):
  changing or removing `data-options` re-renders, invalid/non-array JSON falls back
  to an empty list instead of passing through unchecked, and declarative `<option>`
  children still win. Format is unchanged — a JSON array of option objects (JSON
  only; option objects have no CSV form, unlike `initial-values`).
- **No more false-positive positioning drift warning.** The `verifyPanelLanded`
  self-check compared Floating UI's written `left`/`top` against a *viewport*
  rect. When an ancestor the heuristic recognizes (`transform`/`filter`/…) anchors
  the panel, those coordinates are relative to that ancestor's padding box — so a
  correctly-placed dropdown was reported as having "drifted" by exactly the
  ancestor's offset, telling consumers to fix working CSS. The expectation is now
  translated into viewport space before comparing.

### Docs

- Corrected stale v1 API in `docs/*` and the runnable examples: `onSearch` →
  `searchCallback` (with the `(searchTerm, signal)` signature), the `on*`
  handler signatures (now `(e: CustomEvent) => void` — read `e.detail.*`), and
  `setAttributes()` (typed property values by `configKey`/attribute, not raw
  attribute strings). Added a note on the async property-write model
  (`await whenSettled()` before reading rendered DOM).

## [1.12.0-rc08] - 2026-07-19 [PUBLISHED]

### Added

- **Tree metadata in the option render callback.** `renderOptionContentCallback(item, ctx)` now carries tree context when rendering a tree row: `isTreeNode`, `isBranch`, `isLeaf`, `childCount` (direct children), `level` (1-based), `depth` (0-based, matches `--ms-tree-depth`), `path`, `isSelectable`, and `isIndeterminate` (cascade tristate). Flat options get `isTreeNode: false`; all fields are optional, so existing callbacks are untouched. Makes it a one-liner to render a child-count badge on branches or branch/leaf-specific markup without re-deriving the hierarchy. Demoed as section 12 ("Custom Node Rendering") on `examples-tree.html`; browser coverage in `e2e/tree-cascade.spec.ts` with fixtures in `test/tree.html`.
- **Independently sizable panels via CSS variables.** The options dropdown and the selected-items popover each have their own width, decoupled from the input: `--ms-dropdown-width` (defaults to the live input width) and `--ms-selected-popover-width` (intrinsic `32rem`), alongside the existing `--ms-options-max-height` / `--ms-selected-popover-max-height`. The CSS variables are the source of truth — set them at app/theme level (`web-multiselect { --ms-dropdown-width: 60rem }`) — and the new `dropdown-width` / `selected-popover-width` attributes are sugar that write those variables inline on the element (local override). No inline width is force-synced anymore; JS only publishes the live input width as `--ms-input-current-width` for the dropdown default. Demoed as section 14 ("Independent Panel Widths"); browser coverage in `e2e/positioning.spec.ts` (attribute, theme-level var, default-fallback, and both panel max-heights).
- **Counter chip tooltip.** The `[N]` counter (`show-counter`) now has a native `title` listing the picked items (capped, newline-separated), so hovering it previews the selection.
- **Richer tree demo data** on `examples-tree.html` — a 4-root, up-to-4-level catalogue (Fruit / Vegetables / Dairy / Grains, ~51 nodes) so cascade rollup, partial branches, and deep collapse are all exercisable.
- **`make kill-port`** — frees the Vite dev-server ports (12200–12205); mirrors the `svelte-fluentui` netstat/taskkill mechanism.

### Changed

- **The counter counts the rolled-up cover, not the emit policy.** In cascade mode the `[N]` counter previously showed the emitted value count, which balloons under `cascade-select-policy="leaves"` / `"all"` (one branch click can emit five-plus values) — confusing next to a couple of rolled-up badges. It now always counts the rolled-up minimal cover (the branches a person actually picked), regardless of the active policy; under the default `rolled-up` policy this is unchanged. Backed by a `counterSelection()` helper; coverage across all three policies in `e2e/tree-cascade.spec.ts`.
- **Selected-items popover honours `--ms-selected-popover-width`.** The popover width variable (`32rem`) was previously overridden by an inline width-sync to the input, leaving it dead. The popover now renders at its intended `32rem` default (override via the variable or the `selected-popover-width` attribute; set it to `var(--ms-input-current-width)` to track the input as before).
- **Input size-variant classes commented out.** The unused `.ms__input--xs/sm/lg/xl` preset classes and their `--ms-input-size-*` variable chain are commented out (kept, not deleted, for a possible future `size` attribute). Nothing toggled them, so this only drops dead CSS (compiled `style.css` shrank ~2.3 kB). Size via `--ms-rem` (global) or the individual `--ms-input-*` vars (targeted), as before.

### Fixed

- **Badge hover no longer washes to white.** `--ms-badge-bg-hover` fell back to the white input background, so a light-blue badge went white on hover (reading as "background lost"). It now deepens the accent tint (dark-mode aware) via `--ms-accent-color-light-hover`.
- **Live `checkbox-mode` / `cascade-select-policy` switch re-projects the selection.** Changing either after init goes through `updateOptions` (not `buildTree`); it now rebuilds the cascade index and silently re-projects the current selection so badges, form value, and checkboxes reflect the new mode/policy. Coverage in `e2e/tree-cascade.spec.ts`.

## [1.12.0-rc07] - 2026-07-07 [PUBLISHED]

### Added

- **`setSelected(values, { notify: true })` — programmatic selection can now announce itself.** `setSelected()` stays **silent by default** (restoring saved state, cascade/dependent resets, and server-authoritative corrections must not fire events — otherwise they trip "the user changed it" handlers or bounce in a feedback loop). The new `{ notify: true }` option fires a **single aggregate `change`** (no per-item `select`/`deselect` flood) for the case where a programmatic change *is* a deliberate user gesture — e.g. a custom action button that sets the selection and should reach the same listeners a manual pick does. Threaded through the web component's `setSelected` too.
- **Action buttons now demonstrated with tree mode** — new section 11 ("Action Buttons") on `examples-tree.html`: the built-in `select-all` / `clear-all` plus a custom `onClick(ms) => ms.setSelected(['fruit'], { notify: true })` action on a cascade tree (so the custom action emits a `change`). No code change to the buttons themselves — they already rendered independently of the tree — but the Select All behaviour was fixed for cascade (see below).

### Fixed

- **Option rows no longer text-select on click-drag.** Clicking a row — or dragging the mouse across the dropdown — highlighted the option labels as if they were selectable text, which reads as broken for what is a pure selection gesture (most visible on tree rows). Added `user-select: none` (+ `-webkit-user-select`) to `.ms__option`, so flat and tree options can't be text-selected. Purely presentational; no API change.
- **Cascade Select All now honours the value policy.** The built-in `select-all` action added every selectable node's value directly, bypassing the cascade projection — so with `checkbox-mode="cascade"` + `cascade-select-policy="rolled-up"` it emitted *every* node instead of the rolled-up roots (unlike clicking a node, which rolls up). `selectAll()` is now cascade-aware: it fills the checked-atom set from the visible nodes and projects through the active policy, so Select All emits the same shape a click would (a shared `commitCascadeAtoms` helper backs both paths). Clear All was already correct. New `e2e/tree-cascade.spec.ts` case + `test/unit/cascade.test.ts` coverage.

## [1.12.0-rc06] - 2026-07-06 [PUBLISHED]

_First unreleased RC after the published `rc05`; bundles all of the following._

### Added

- **Adjustable option row height and long-title handling** (CSS variables — applies to every `.ms__option`, flat *and* tree). No new attributes; mirrors how `@keenmate/web-treeview` / `svelte-treeview` expose a label hook + spacing tokens rather than a bespoke subsystem.
  - `--ms-option-min-height` (default `auto`) — set a length for a consistent minimum row height (non-virtual rows). Rows still grow if content is taller. Virtual-scroll rows keep using the fixed `--ms-option-height`.
  - `--ms-option-title-white-space` / `--ms-option-title-overflow` / `--ms-option-title-text-overflow` (defaults `normal` / `visible` / `clip` → **wrap**, unchanged). Flip all three to `nowrap` / `hidden` / `ellipsis` to truncate long titles to one line. `.ms__option-title` is the label hook (the analog of `.wtv__node-label` / `.stv__node-label`); its flex ancestors already set `min-width: 0`, so ellipsis works with no extra CSS. Pairs with `enable-option-tooltips` to reveal the full text on hover.
  - New fixtures in `test/tree.html`; browser spec `e2e/tree-layout.spec.ts`.
- **Real-data tree demo — full ISCO-08 occupation classification** on `examples-tree.html` (section 9). All 619 groups (10 major → 43 sub-major → 130 minor → 436 unit) fetched from `examples-data/isco08.json`; the ISCO code doubles as the materialized path (`2211` → `2.22.221.2211`), only unit groups (leaves) are selectable, long titles truncate with a tooltip, and virtual scroll carries the 600+ rows. A custom `getBadgeDisplayCallback` renders just the leaf title on the badge — prefixed `.. /` when the node has ancestors — while `getBadgeTooltipCallback` puts the full breadcrumb in the badge tooltip. A `getSearchValueCallback` widens the built-in filter beyond the title to also match the **ISCO code and full breadcrumb** (so `2211` or `health` both resolve, matches keeping their ancestors). Exercises tree mode + selectability + custom badge/tooltip/search + row-height/truncation together at scale. Browser spec `e2e/tree-isco.spec.ts`. (Source: ISCO-08 © International Labour Organization, demo data.)

- **External search (`searchCallback`) now composes with tree mode.** Previously the async-search path set the flat `filteredOptions` but not the parallel `treeNodes`, so an externalized search over a tree rendered blank/mis-indexed. It now rebuilds the hierarchy from the returned matches, **keeping their ancestors** — the async analogue of the built-in matches-plus-ancestors behaviour (`rebuildTreeVisibleFromMatches`). Also made the below-min-length / error fallbacks tree-aware. Unit spec `test/unit/tree-async-search.test.ts`.
- **New example — externalized search with FlexSearch** (`examples-search-index.html`, linked from the hub). Shows delegating the *whole* search to your own engine via `searchCallback`: fuzzy / partial-token / **accent-insensitive** / ranked matching over a flat list, and over the full ISCO-08 **tree** (fuzzy text over title/breadcrumb, plus an **exact/prefix code** lookup so `2211` resolves to its node and `72` to the whole subtree; matches keep ancestors). Backed by a small batched `FlexIndexer` (`examples-flex-indexer.js`, a trimmed port of web-treeview's `requestIdleCallback` indexer). **FlexSearch is a dev/consumer dependency only — never in the shipped library bundle.** Browser spec `e2e/search-index.spec.ts`.
- **Per-node selectability in tree mode** (`is-selectable-member` / `getIsSelectableCallback`), mirroring `@keenmate/web-treeview`. Mark a tree node non-selectable via a data flag (`is-selectable-member`, also `el.isSelectableMember`) or a predicate (`el.getIsSelectableCallback`). The predicate receives the **built** `LTreeNode`, so it can read the derived `node.hasChildren` — making the common "leaves only" rule a one-liner: `el.getIsSelectableCallback = (node) => !node.hasChildren`.
  - A non-selectable node is **distinct from a disabled one**: it renders *normally* (no grey/`--disabled` styling) but drops its checkbox, is **skipped by keyboard focus** (Arrow/Home/End/PageUp/PageDown scan past it), and cannot be toggled by click/Enter or picked by **Select All**. Use it for structural branch rows, not for "unavailable" options (that's still `disabled-member`).
  - New theming hook `.ms__option--tree-unselectable` (plus `data-selectable="false"` on the row); ships with only `cursor: default` + no hover highlight so branches read as structure while staying visually normal.
  - Selectability is computed after the whole tree is built (so `hasChildren` is accurate) and stored on the node (`LTreeNode.isSelectable`, default `true`). New config keys `isSelectableMember` / `getIsSelectableCallback`; new attribute `is-selectable-member`.
  - New unit spec `test/unit/tree-selectable.test.ts`; `test/unit/ltree.test.ts` extended; new browser spec `e2e/tree-selectable.spec.ts` (fixtures added to `test/tree.html`). Demoed as section 6 ("Selectable Leaves Only") on `examples-tree.html`.

- **Tree of options.** Options can now render as a hierarchy. Give each option a materialized dot-path (e.g. `"1"`, `"1.1"`, `"1.1.1"`) and set `path-member` (or `el.getPathCallback`); the component derives parent/level from the path and renders the options depth-first, indented by depth. Tree mode auto-enables when a path source is present.
  - The hierarchy model is a trimmed lift of `@keenmate/web-treeview`'s `ltree` (`src/tree/`), reused so ordering matches the treeview.
  - **Always fully expanded** — there is no collapse/chevron. Reach for `@keenmate/web-treeview` when you need expand/collapse.
  - Separate render path (`renderTreeNode`): a tree row carries the same selection/checkbox/icon/subtitle content as a normal option, plus depth indentation (via the inline `--ms-tree-depth` custom property → `src/css/tree.css`; tune with `--ms-tree-indent`) and `--tree-branch` / `--tree-leaf` theming hooks. Every node (branch or leaf) is a normal, selectable option.
  - Search filters the hierarchy to **matches plus their ancestors**, so indentation stays coherent.
  - New attributes: `path-member`, `parent-path-member`, `level-member`, `has-children-member`, `tree-path-separator` (default `.`). New config keys: `isTreeEnabled`, `pathMember`, `getPathCallback`, `parentPathMember`, `levelMember`, `hasChildrenMember`, `treePathSeparator`. The member attributes are also settable as JS properties (`el.pathMember = 'path'`, etc.), each reflecting to its attribute.
  - New example page `examples-tree.html` (basic tree, single-select/checkboxes, ancestor-preserving search, custom separator, full breadcrumb on badges, indentation styling), linked from the index hub. New test fixture `test/tree.html`; unit specs `test/unit/ltree.test.ts` and `test/unit/tree.test.ts`.
- **Badge full title.** New `full-title-member` (or `el.getFullTitleCallback`) reads a fully-qualified label that ships with the data — e.g. a breadcrumb like `"Fruit / Pome fruit / Apple"`; it is never computed by the component. Turn on `show-badge-full-title` (`el.isBadgeFullTitleShown`) and badges render that full title instead of the display value, falling back to the display value for options without one. An explicit `getBadgeDisplayCallback` still wins. Pairs naturally with tree mode (show the full path in the badge). Unit spec `test/unit/full-title.test.ts`.
- **Cascade checkbox mode + a cascade value policy** for tree mode (`checkbox-mode` / `el.checkboxMode`, `cascade-select-policy` / `el.cascadeSelectPolicy`). Two orthogonal knobs — the second is the piece `@keenmate/web-treeview` is missing:
  - **`checkbox-mode`** `independent` (default) | `cascade` — the *interaction*. In `cascade`, checking a node toggles its **whole subtree** and a partially-selected branch shows a **tristate** (dash) box. Tree + multiple only; `independent` is the previous behaviour (nothing changes unless you opt in). Tristate renders from a CSS modifier class `.ms__checkbox--indeterminate` (the box is `appearance: none`, so no native `input.indeterminate` — string-render + virtual-scroll safe).
  - **`cascade-select-policy`** `rolled-up` (default) | `leaves` | `all` — *which values a cascade selection emits* (badges / form / `change`). `rolled-up` is the **minimal cover**: a fully-selected subtree collapses to its root ("complete node"), while a partially-selected branch emits its individually-checked descendants — and rolls to the nearest **selectable** descendant when the complete node itself is non-selectable (e.g. a leaves-only tree). `leaves` emits only the checked leaves; `all` emits every fully-checked node (branches + leaves), matching web-treeview.
  - Canonical state is the set of checked leaf-level **atoms**; the emitted `selectedValues` is a pure projection, so badges/form/events are untouched and every policy round-trips. The logic lives in a standalone, side-effect-free `src/tree/cascade.ts`. New unit spec `test/unit/cascade.test.ts` (12); browser spec `e2e/tree-cascade.spec.ts` (7, fixtures in `test/tree.html`). Demoed as section 10 ("Cascade Checkboxes & Value Policy") on `examples-tree.html`.

### Changed

- **Examples hub version badge is now sourced from `package.json`** instead of a hardcoded string, so it never drifts from the real package version (`index.html` imports the version via vite's JSON named exports).
- **More pronounced option checkboxes.** The unchecked box now draws its border from a **dedicated mid-grey token** (`--ms-checkbox-border-color`, default `#8f8f8f`) instead of the faint generic `--ms-border`, so it reads as a real, clickable control, and the checkmark stroke is a touch bolder. New/reworked tokens: `--ms-checkbox-border-width` (1px), `--ms-checkbox-border-color` (`--base-checkbox-border-color`, `#8f8f8f`), `--ms-checkbox-checkmark-thickness` (2.5px); `--ms-checkbox-border` / `--ms-checkbox-checked-border` recompose from the width token. Fully themeable — override any of these to restyle. Browser spec `e2e/checkbox.spec.ts`.

### Fixed

- **Row height jumped as filtering crossed the virtual-scroll threshold.** With `enable-virtual-scroll` + a custom `option-height`, a broad search (≥ threshold rows) rendered virtualized fixed-height rows while a narrower search (< threshold) fell back to natural content height — so the row height visibly changed (e.g. 32px → ~34px) as you typed. Non-virtual rendering now pins rows to the same `--ms-option-height` **when virtual scroll is enabled** (new `.ms__options--fixed-height` rule); plain non-virtual lists are unaffected. Regression in `e2e/tree-isco.spec.ts`.
- **Tree mode: clearing a search left the dropdown blank.** Pressing Escape to clear the search text (or closing and reopening after a search) reset the flat `filteredOptions` to all options but left the index-aligned `treeNodes` stale — so with virtual scroll the list reserved full height yet rendered **zero rows** (`treeNodes[index]` was `undefined`). Both the Escape-clear and `close()` paths now route through a tree-aware `resetVisibleToAll()` that rebuilds `treeNodes` from the full tree. Regression covered in `e2e/tree-isco.spec.ts`.

## [1.12.0-rc05] - 2026-06-30 [PUBLISHED]

### Added

- **Hover tooltips on dropdown options.** Opt in with the `enable-option-tooltips` attribute (or `el.enableOptionTooltips = true`). Each option row gets a hover tooltip built from the same `Tooltip` engine already used by badge and action-button tooltips, including Floating-UI positioning, show/hide delays, and virtual-scroll recycling support (tooltips re-attach as rows scroll into view). Default content is the option's display value, plus its subtitle on a second line when present; override per option with `getOptionTooltipCallback` (returns a `string` or `HTMLElement`).
- **Option tooltips are independently configurable** (not just shared with badge tooltips):
  - `option-tooltip-placement` (default `top-start`) — anchored to the row's **start edge** so the tooltip no longer centers in the middle of a full-width row. Use `left`/`right` for the start/end **side** of a narrow control.
  - `option-tooltip-follow-cursor` (default `false`) — anchors the tooltip to the mouse pointer and follows it across the row; ideal for very wide rows where a row-anchored tooltip would sit far from the cursor. Implemented in the shared `Tooltip` class via a Floating-UI virtual element driven by `mousemove`.
  - `option-tooltip-delay` / `option-tooltip-offset` — fall back to the `badge-tooltip-*` values, then the base defaults (100 ms / 8 px).
  - **Independent styling:** option tooltips render with the `.ms__option-tooltip` class and read `--ms-option-tooltip-*` variables (`-bg`, `-text-color`, `-padding`, `-border-radius`, `-font-size`, `-max-width`, `-shadow`, `-z-index`), each defaulting to the shared `--ms-tooltip-*` surface — so they look identical until you override one, and can be targeted separately in custom CSS.
- **New example page `examples-tooltips.html`** demonstrating default/custom option tooltips, virtual-scroll support, the full-width placement/follow-cursor fixes, narrow-control side placement, independent `--ms-option-tooltip-*` styling, and badge tooltips. Linked from the index hub.
- **Action-button positioning, rows, and alignment.**
  - `actions-position` (`top` default | `bottom`) — render the action-buttons block as a sticky footer at the bottom of the dropdown instead of the top. Sticky now pins to the matching edge (`top: 0` / `bottom: 0`).
  - `ActionButton.row` (1-based, default `1`) — arrange buttons across multiple stacked rows. **Row 1 sits at the panel's outer edge and higher rows stack inward toward the options list**, so with `actions-position="top"` row 1 is the topmost line and with `actions-position="bottom"` row 1 is the bottommost line (CSS `column-reverse` for the bottom case).
  - `actions-align` (`stretch` default | `left` | `right` | `center` | `space-between`) — horizontal arrangement of buttons within a row. `stretch` keeps the previous full-width behavior; the others size buttons to content and distribute them.
  - Internally `.ms__actions` is now a vertical stack of `.ms__actions-row` lines. Backward-compatible: no `row` set → a single row (today's behavior); `actions-align` defaults to `stretch`.
  - Demonstrated by a new section in `examples-action-buttons.html`.
- **Built-in actions auto-manage their disabled state.** The `select-all` action is now disabled by default once it would add nothing (every selectable option already selected), and `clear-all` is disabled while nothing is selected. This applies **only** when the consumer hasn't set an explicit static `isDisabled` or a `getIsDisabledCallback` — precedence is dynamic callback › static `isDisabled` › built-in default — so existing custom configs are unaffected.
- **`beforeSelectCallback` / `beforeDeselectCallback` interceptors** — veto a selection or deselection before it happens. Each receives `(option, selectedOptions)` (the option being toggled and the current selection *before* the change) and returns `false` to block, or `true`/`undefined` to allow. Silent by design — a blocked action mutates no state and fires no `select`/`deselect`/`change` event. The deselect veto covers **every interactive removal path**: the dropdown option toggle, a badge's remove (×) button, the selected-items popover's remove button, and the "remove hidden" badge (evaluated per item). Programmatic `setSelected()` and the Select-All / Clear-All action buttons intentionally bypass the veto. Example — block selecting `item1` while `item2` is selected: `el.beforeSelectCallback = (opt, sel) => !(opt.value === 'item1' && sel.some(o => o.value === 'item2'))`. In single-select mode a blocked pick leaves the previous value untouched and keeps the dropdown open.

### Changed

- **Fire-and-forget notifications renamed from `*Callback` to `on*` — breaking, no alias.** The BlissFramework naming guideline now draws the callback/event line by *whether the component consumes the return value*: return used → callback (`get*Callback` / `before*Callback`), return ignored → event (`on*`). The four notifications whose return value is discarded are therefore events, not callbacks, and are renamed: config `selectCallback` → `onSelect`, `deselectCallback` → `onDeselect`, `changeCallback` → `onChange`; and `ActionButton.onClick` (which had briefly been renamed to `clickCallback`) stays `onClick`. Each of `onSelect`/`onDeselect`/`onChange` still mirrors its bubbling `select`/`deselect`/`change` `CustomEvent` (the DOM event names are unchanged). Removed outright, no deprecated aliases — clean slate. Migration: rename the config keys / element properties (`el.selectCallback` → `el.onSelect`, etc.); `addEventListener('select' | 'deselect' | 'change', …)` is unaffected.
- **`ActionButton` predicate callbacks renamed to the `get*Callback` shape — breaking, no alias.** `isVisibleCallback` → `getIsVisibleCallback`, `isDisabledCallback` → `getIsDisabledCallback` (their return value *is* consumed, so they stay callbacks, matching the sibling `getTextCallback` / `getClassCallback` / `getTooltipCallback`). Static `isVisible` / `isDisabled` booleans are unchanged. Migration: rename the two keys in any `actionButtons` config.

### Fixed

- **Single-select dropdown no longer reopens with a stale search filter under an empty input box.** In single-select mode the input is dual-purpose — it shows the selected label while closed and acts as the search box while open. On open it was blanked unconditionally (`multiselect.ts`), ignoring `shouldKeepSearchOnClose` (default `true`, which `close()` honors for `searchTerm`/`filteredOptions`). So after searching e.g. `"java"` and picking a result, reopening showed an empty input while the list was still filtered to the two `"java"` matches — the box and the list silently disagreed. `open()` now mirrors `searchTerm` into the box (`this.input.value = this.searchTerm`) instead of clearing it, so the visible input and the filtered list always stay in sync: with `should-keep-search-on-close` (default) the box shows the kept term and the matching results; with it `false`, both reset to empty/full.
- **Dropdown no longer changes height when swapping between the empty "No data" state and the async loading state.** Both now share a `min-height` via the new `--ms-state-min-height` themable variable, so the panel keeps a stable footprint instead of resizing as an async search replaces the empty block with the spinner.

### Internal

- **Interactive select/deselect consolidated into single funnels.** All user-initiated mutations now route through `interactiveSelect()` / `interactiveDeselect()`, which own both the `before*Callback` veto and the state change; the low-level `selectOption()` / `deselectOption()` primitives are reserved for programmatic/bulk paths (`setSelected`, `clearAll`). This removed the duplicated toggle branches and made it structurally impossible for a removal affordance (dropdown, badge ×, popover ×, remove-hidden) to skip the veto — the drift that had let the badge × bypass `beforeDeselectCallback`.
- **New example page `examples-events-callbacks.html`** demonstrating the DOM events, the `on*` property twin, and the `beforeSelect`/`beforeDeselect` interceptors with live veto demos. Linked from the index hub.

## [1.12.0-rc04] - 2026-06-24 [PUBLISHED]

Placeholder ergonomics for pickers and cascade multiselects, plus a batch attribute setter. All additive and backward compatible — except the search-disabled default placeholder wording (see Changed).

### Added

- **`select-placeholder` attribute / `selectPlaceholder` config** — placeholder shown when the input isn't a usable search box (`enable-search="false"`, or `search-input-mode="readonly"` / `"hidden"`). Defaults to `"Pick an option..."` so a non-searchable picker no longer mislabels itself `"Search..."`.
- **`no-data-placeholder` attribute / `noDataPlaceholder` config** — opt-in placeholder shown when the option list is empty, so users see there's nothing to choose without opening the dropdown. Aimed at cascade multiselects (a child whose parent isn't resolved yet). Unset by default, so async-loaded selects don't flash an empty-state message before their data arrives. Takes priority over both other placeholders when the list is empty.
- **`setAttributes(attrs)` method** on the element — applies several attributes in a single in-place update (one re-render instead of one per attribute, or a single reinit at most if a change is structural). Keys are kebab-case attribute names, exactly like `setAttribute`; `null`/`undefined`/`false` removes the attribute, `true` sets it to `""`. Useful for i18n language switches that update multiple placeholder strings at once.
- **`search-debounce` attribute / `searchDebounce` config** — debounce delay in milliseconds before the async `searchCallback` is invoked, so a burst of keystrokes collapses into a single request instead of one per character. Each keystroke resets the timer. Applies to the async `searchCallback` path only — local in-memory filtering stays instant. Defaults to `0` (no debounce, unchanged behavior). The existing stale-result guard (apply results only if the term still matches) remains as a second line of defense against out-of-order responses.
- **`searchCallback` now receives an `AbortSignal`; in-flight requests are cancelled.** The callback signature is now `(searchTerm, signal) => Promise<options[]>`. When a newer search supersedes an in-flight one — or the term drops below `min-search-length`, or the component is destroyed — the previous request's signal is aborted; wire it into `fetch(url, { signal })` to actually cancel the network call. Backward compatible: the second argument is optional and existing callbacks that ignore it keep working (their stale results are still discarded). Aborted/superseded responses never overwrite the live filtered options.

### Changed

- **Search-disabled default placeholder is now `"Pick an option..."` instead of `"Search..."`** (behavior change). Only affects instances with search disabled (`enable-search="false"` / `readonly` / `hidden`) that didn't set a custom placeholder. To restore the old text, set `select-placeholder="Search..."`. Placeholder resolution is also re-evaluated on live updates now, so changing the placeholder attributes, the search mode, or the option list (e.g. a cascade clearing/filling) updates the visible placeholder on the fly.

### Internal

- Added `test/unit/placeholder.test.ts` + `test/unit/set-attributes.test.ts` (Vitest + happy-dom, 19 specs) covering placeholder resolution priority, live updates, and `setAttributes` batching/DOM reflection. Introduces a unit-test layer (`npm run test:unit`) alongside the existing Playwright e2e suite; `npm test` now runs both.
- Added `e2e/placeholder.spec.ts` (10 specs) + `test/placeholder.html` fixture: pins the search / select / no-data placeholder behavior, live i18n updates, cascade empty/refill, and `setAttributes` end-to-end in the browser.
- Added `test/unit/search-debounce.test.ts` (4 specs, fake timers) + `e2e/search-debounce.spec.ts` (3 specs) + `test/search-debounce.html` fixture: verify the async callback collapses keystroke bursts into one call, timer-reset behavior, and that local filtering is unaffected.
- Added `test/unit/search-abort.test.ts` (5 specs) + `e2e/search-abort.spec.ts` (3 specs) + `test/search-abort.html` fixture: verify the `AbortSignal` is passed, that a newer search / sub-min-length / destroy aborts the previous request, and that aborted results never clobber the live options.
- `examples-new-api.html` §8 (Async Search) now demonstrates cancellation and debouncing: an adjustable "simulated API delay" slider on the product search plus a live request log that shows requests firing, completing, and being cancelled when superseded; the GitHub-users search forwards the `AbortSignal` into its real `fetch`; and a dedicated **Debounced Search** demo with a `search-debounce` slider and a keystrokes-vs-API-calls counter that makes the coalescing obvious (e.g. 5 keystrokes → 1 call).

## [1.12.0-rc03] - 2026-06-18 [PUBLISHED]

Third release candidate addressing two real user-impact bugs surfaced during integration. Both fixes are minimal and additive; the bubbling/composition change is technically a behavior change that delegated form-level listeners may notice (see migration note).

### Fixed

- **Declarative `<option>` / `<optgroup>` children now render correctly.** Previously the light-DOM parser produced option objects with `{value, label, group}` keys, but `initializePicker` never wired the corresponding `valueMember` / `displayValueMember` / `groupMember` config, so every row fell through to the picker's `[N/A]` fallback (`multiselect.ts:200,210`). When declarative children are detected, the element now auto-defaults those member properties (plus `iconMember`/`subtitleMember`/`disabledMember`) — only when the consumer hasn't already configured them via attribute, property, or `get*Callback`, so all existing override paths still win.
- **`docs/*.md` now shipped in the published tarball.** The slim README links to `./docs/usage.md`, `theming.md`, `examples.md`, and `accessibility.md`, but those files weren't in `package.json`'s `files` array so consumers reading them from `node_modules` got 404s. Explicit per-file listing avoids dragging in the unrelated `docs/api-reference.html`.
- **Events now reach framework-delegated listeners.** `select`, `deselect`, and `change` events were dispatched as plain `new CustomEvent(name, { detail })` — neither bubbling nor composed. Svelte 5 routes `change` through document-level event delegation (`$.delegate(['change'])`), so the events never reached the handler when consumers used the Svelte 5 `onchange={fn}` callback-prop syntax. Same class of bug affects React's `onChange` and any framework that delegates event routing. Events are now dispatched with `bubbles: true, composed: true`, so framework delegation works out of the box.

### Changed

- **`select` / `deselect` / `change` events bubble and cross shadow DOM boundaries (behavior change).** Consumers who delegate `change` listeners at the form or container level will now also receive our event with `e.target.tagName === 'WEB-MULTISELECT'`. Filter on target if your form-state library extracts state from every `change`. `stopPropagation()` in an ancestor handler will now suppress our event from reaching framework delegation roots — use sparingly. `preventDefault()` remains a no-op (events fire post-commit; nothing to cancel).

### Internal

- Reorganized `ai/events-callbacks.txt` and `ai/selection-modes.txt` to reflect verified event semantics: callbacks fire post-commit (not pre-, cannot cancel); single-mode replacement fires no `deselect` for the displaced item; `setSelected()` is silent; `clearAll()` fires events; native-`change`/`select` name collisions and filter patterns; bubbling + composed flags documented.
- Added `e2e/single-select-events.spec.ts` (4 specs) + `test/single-select-events.html` fixture: pins single-select event semantics (initial pick, replacement-without-deselect, toggle-off) plus an ancestor-listener test that verifies `bubbles: true` / `composed: true` on all three event types. The bubbling test prevents future regressions on the dispatch flags from going unnoticed in CI.
- Added `svelte-test/` standalone Svelte 5 + Vite + Playwright sandbox reproducing the framework-delegation issue with both the legacy `on:change` directive and the Svelte 5 `onchange` callback-prop syntax. Documents the diagnostic path; not wired into the main CI run.

## [1.12.0-rc02] - 2026-06-16 [PUBLISHED]

Follow-up release-candidate addressing validation findings from the BlissFramework guideline checks. User-visible changes: badge tooltips now theme correctly when portaled (real bug fix), and the FOUC-prevention rule actually matches the component's tag. Docs structurally split into a slim README + `docs/` directory.

### Fixed

- **Badge tooltips now inherit `--ms-tooltip-*` and `data-theme` overrides.** Previously `spawnTooltip` appended the tooltip element to `document.body`, so it lived outside the shadow scope and didn't see the host's CSS variables or per-instance dark-mode flip. The tooltip now appends to the host's shadow root (Floating UI's `position: fixed` already escapes overflow containers), so dark-mode contrast holds and overrides like `<web-multiselect data-theme="dark">` propagate to badge tooltips. Resolves C-CS-10.
- **FOUC-prevention rule now actually matches.** `src/css/base.css` declared `multi-select:not(:defined) { ... }`, a leftover from a pre-rename version. The component registers as `web-multiselect`, so the rule never matched and both the pre-upgrade flash and the post-upgrade layout shift it was meant to prevent still happened. Renamed to `web-multiselect:not(:defined)`. Resolves C-TC-15.

### Added

- **Explicit `display: block` on `:host`** — custom elements default to `display: inline`, which is wrong for this block-level component. While the wrapper-host pattern compensated for chrome, hosts placed in inline contexts saw incorrect layout. Resolves C-TC-7.
- **`docs/usage.md`** — full API reference: declarative + programmatic usage, ~45-row attributes table, properties / methods / events, option structure.
- **`docs/theming.md`** — `--ms-rem` sizing, Theme Designer integration, complete `--ms-*` variable catalog (50+ entries across 11 categories), dark-mode signals, cascade layers, wrapper-host pattern, unlayered-reset footgun warning.
- **`docs/examples.md`** — full cookbook: rich content, groups, async / hybrid search, virtual scroll, search modes, display modes, badge positioning + tooltips, i18n, RTL, custom rendering (with XSS notice), flexible data handling, form integration.
- **`docs/accessibility.md`** — keyboard shortcuts, ARIA labels actually shipped, focus behavior, known gaps.
- **BlissFramework attribution** in README (`## Built with BlissFramework` section linking to `blissframework.dev`). Resolves C-RS-14.

### Changed

- **README slimmed from 2009 → ~120 lines** following BlissFramework readme-structure triad (D-RS-6 = A). The full reference content moved into the four `docs/` files above; the README is now a landing page with tagline, headline features, what's new, demos & docs index, install, quick start, browser support, dev, license. Resolves C-RS-2, C-RS-3, C-RS-5 through C-RS-8, C-RS-10 through C-RS-13.

### Internal

- Widened `TooltipOptions.container` to `HTMLElement | ShadowRoot` so the tooltip portal can target either — backward compatible with `document.body` and the existing `options.container` opt-out.
- Cosmetic: dropped a duplicate `display: block` declaration in `:host` (introduced when adding the explicit display intent above).

## [1.12.0-rc01] - 2026-06-10 [PUBLISHED]

This release aligns the component with the BlissFramework web-component guidelines (CSS structure, cascade layers, BEM naming, theming-variable hygiene). User-visible changes are limited to one BEM class rename; the rest is internal refactor and improved consumer override surface.

### Added

- **Dark-mode framework class + per-instance selectors** — new `dark-mode.css` partial (under `@layer overrides`) honors `:host-context([data-bs-theme="dark"])` (Bootstrap 5.3+), `:host-context(.dark)` (Tailwind), `:host-context([data-theme="dark"])` (custom apps), and `:host([data-theme="dark"])` per-instance. Symmetric `light` selectors let consumers force one widget back to light on a dark page. Precedence: per-instance > framework ancestor > page `color-scheme`. Implementation: each block sets `color-scheme: dark`/`light` on the host (not `--base-*`), so the `light-dark()` fallbacks in `variables.css` resolve to the correct branch while any consumer `--base-*` overrides on `:root` or an ancestor flow through unchanged — consumer theming stays the source of truth.
- **`test/dark-mode-signals.html` + 6 new e2e specs** — light-page fixture mounting one multiselect per signal (data-theme per-instance + 3 framework class signals + precedence test). Specs assert each picker renders dark by checking input-background luminance is below 0.2, plus a WCAG-AA contrast check on the per-instance dark hover. Brings dark-mode spec count from 5 to 11.
- **CSS cascade layers (`@layer variables, component, overrides`)** — `main.css` now declares the layer order and every internal `@import` is bound to its layer. Consumers can override any component rule with an unlayered rule (no `!important` required) or by declaring their own `@layer overrides` block that lands after the component's. The override contract is documented in the README.
- **Debug-panel theming variables** — 11 new `--ms-debug-*` variables (`--ms-debug-bg`, `--ms-debug-border-color`, `--ms-debug-text-color`, `--ms-debug-border-radius`, `--ms-debug-summary-color`, `--ms-debug-summary-bg-hover`, `--ms-debug-summary-outline-color`, `--ms-debug-summary-border-radius`, `--ms-debug-stats-bg`, `--ms-debug-stats-border-radius`, `--ms-debug-bullet-color`) on `:host`. Previously the debug panel had hardcoded hex literals and read `--base-border-radius-*` directly in rules; both are now routed through the standard `--ms-*` two-layer pattern.
- **`"./manifest"` short-import in package.json exports** — consumers can now `import manifest from '@keenmate/web-multiselect/manifest'` to read the variable manifest (still also reachable via the full filename for backward compatibility).
- **`test/AUDIT.md`** — living document tracking compliance against BlissFramework guideline checklists (`css-structure.checks.md`, `base-variables.checks.md`, `color-scheme.checks.md`).

### Changed

- **CSS file structure aligned with BlissFramework canonical Tier 1+2+3** — every Tier 1 (skeleton) and Tier 2 (canonical concerns) file now exists, and feature files are single-purpose:
  - Tier 2 `controls.css` carries input chrome (`.ms__input`, `.ms__toggle`, `.ms__counter`, `.ms__actions`, `.ms__action-btn`).
  - Tier 2 `floating.css` carries every Floating-UI-anchored panel (`.ms__hint`, `.ms__dropdown`, `.ms__badge-tooltip`, `.ms__selected-popover`).
  - Tier 2 `states.css` carries block-level state modifiers (`.ms--disabled`, `.ms--no-checkboxes`).
  - Tier 2 `animations.css` exists as an intentional stub (component has no `@keyframes`).
  - Tier 3 `badges.css` and `count-display.css` replace the old mixed-bag `badges-display.css`.
  - Removed: `input-dropdown.css`, `tooltips-popover.css`, `modifiers.css`, `badges-display.css` (content moved into the files above).
  Only affects consumers who deep-imported specific source files; the published `dist/style.css` bundle is unchanged.
- **CSS filenames lose underscore prefix** — `_variables.css` → `variables.css`, `_base.css` → `base.css`, `_options.css` → `options.css`, `_rtl.css` → `rtl.css`, `_debug.css` → `debug.css`. Underscore prefix is a SASS partial convention; these are plain CSS modules. Only affects consumers who deep-imported a specific source file via `@keenmate/web-multiselect/src/css/*` — the published `dist/style.css` bundle is unaffected.
- **BEM-aligned class names** — `.ms-wrapper` → `.ms__wrapper`, `.ms-wrapper--inline` → `.ms__wrapper--inline`, `.ms-debug-info` → `.ms__debug-info`, `.ms-debug-stats` → `.ms__debug-stats`. Brings them in line with the `.ms__*` BEM convention used elsewhere in the component. **Breaking** for anyone who styled these classes externally — see migration note below.

### Internal

- Updated `component-variables.manifest.json` with the 11 new `--ms-debug-*` entries under category `debug`.
- e2e suite updated to use the renamed BEM classes; all 126 tests pass.
- Resolves audit items C-CSS-1, C-CSS-2, C-CSS-3, C-CSS-7, C-CSS-8, C-CSS-9, C-CSS-10, C-BV-1, C-BV-5, C-BV-9, C-CS-3, C-CS-4, C-CS-5, C-CS-6, C-CS-8 from the BlissFramework guideline checklists.

### Migration notes

| What you wrote | What to write now |
|---|---|
| `web-multiselect .ms-wrapper { ... }` | `web-multiselect .ms__wrapper { ... }` |
| `web-multiselect .ms-wrapper--inline` | `web-multiselect .ms__wrapper--inline` |
| `web-multiselect .ms-debug-info` | `web-multiselect .ms__debug-info` |
| `web-multiselect .ms-debug-stats` | `web-multiselect .ms__debug-stats` |
| `import '@keenmate/web-multiselect/src/css/_variables.css'` | `import '@keenmate/web-multiselect/src/css/variables.css'` |
| `import '@keenmate/web-multiselect/src/css/_input-dropdown.css'` | split — see `controls.css` (input/toggle/counter/actions) + `floating.css` (dropdown/hint) |
| `import '@keenmate/web-multiselect/src/css/_tooltips-popover.css'` | `import '@keenmate/web-multiselect/src/css/floating.css'` |
| `import '@keenmate/web-multiselect/src/css/_badges-display.css'` | split — see `badges.css` + `count-display.css` |
| `import '@keenmate/web-multiselect/src/css/_modifiers.css'` | `import '@keenmate/web-multiselect/src/css/states.css'` |
| (any other underscore-prefixed deep import) | drop the underscore |

The wrapper class is internal layout chrome and rarely styled externally; the debug-* classes are dev-only.

## [1.11.0] - PUBLISHED - 2026-06-09

This release strengthens dropdown positioning across containing-block edge cases, adopts OS-aware light/dark defaults via the CSS `light-dark()` function, and realigns the `--base-*` theming hooks with the cleaner taxonomy used across other Keenmate components.

### Added

- **`light-dark()` defaults across the color palette** — Every `--base-*` fallback that previously held a hardcoded light color now resolves via `light-dark(<light>, <dark>)`. When the consumer's page declares `color-scheme: dark` anywhere in the ancestor chain (`:root`, `body`, etc.), the multiselect picks up readable dark defaults automatically — no need to enumerate ~15 variable overrides. Affected variables: `--ms-text-color-1..4`, `--ms-accent-color-light(-hover)`, `--ms-border-color`, `--ms-input-bg`, `--ms-hint-bg`, `--ms-dropdown-bg`, `--ms-actions-bg`, `--ms-tooltip-bg`, `--ms-tooltip-text-color`, `--ms-selected-popover-bg`.
- **Drift-detection warning for positioning edge cases** — Every dropdown position pass verifies the panel landed where the library told the browser to put it. If it drifts (e.g. an ancestor establishes a fixed-positioning containing block via a CSS property the library's heuristic doesn't recognize), a `console.warn` fires once per multiselect instance naming the likely culprit element and its responsible CSS, plus an actionable fix: replace `contain:` / `container-type:` on the ancestor with `transform: translateZ(0)`, or move the trigger out of that subtree.
- **`examples-positioning.html`** — new demo page walking through baseline / transformed-ancestor / container-type-ancestor scenarios and an interactive toggle to trigger the drift warning.
- **`test/dark-mode.html` + `e2e/dark-mode.spec.ts`** — fixture and 4-spec contrast suite. Verifies option hover, keyboard-focused, and selected states all maintain WCAG-AA contrast (≥ 3:1) on a dark page across three configurations: fully-themed, minimal-override, and pure OS-color-scheme inheritance with zero overrides.

### Changed

- **`--base-*` theming taxonomy aligned with cross-component naming.** The multiselect now reads the more specific hover/active/elevated/inverse vars instead of the legacy `--base-primary-bg*`. Consumer-side migration table:

  | Read until 1.10.x | Now (1.11.0) |
  |---|---|
  | `--base-primary-bg` | `--base-hover-bg` |
  | `--base-primary-bg-hover` | `--base-active-bg` |
  | `--base-dropdown-bg` | `--base-dropdown-bg` → `--base-elevated-bg` (chain) |
  | `--base-tooltip-bg` | `--base-tooltip-bg` → `--base-inverse-bg` (chain) |

  Consumers overriding `--base-primary-bg` or `--base-primary-bg-hover` on a `<web-multiselect>` should switch to `--base-hover-bg` / `--base-active-bg`. `--base-dropdown-bg` and `--base-tooltip-bg` continue to work as primary overrides; the new chain only adds a second-tier fallback. All seven theme demos in `examples-theming.html`, the theming e2e fixture, and `test/COVERAGE.md` are updated to match.
- **`--ms-primary-bg` hover color now stays visible on dark themes without extra overrides.** It used to fall back to a flat `var(--base-main-bg, #f3f4f6)`, which made the hover state collapse onto the panel background on dark themes (illegible). Now mixes 8% of `--ms-text-color-1` into `--base-main-bg`, so the hover is always a visible step toward the text — darker on light themes, lighter on dark. `--ms-primary-bg-hover` uses the same pattern with 14%.

### Fixed

- **Dropdown opened shifted away from its input when content was wider than the input.** The dropdown's `width` was being clamped to `input.offsetWidth` *after* `computePosition` had already run, so Floating UI's `shift({ padding: 8 })` middleware measured the panel at its (wider) natural content width and pushed it left to keep the panel in the viewport. The subsequent width clamp then left the dropdown stranded to the left of the input — most visible when the input sat near the right edge of the viewport, but any input narrower than the longest option label would drift. The width / min-width / max-width inline styles are now applied to the panel *before* `computePosition` runs in `anchorFloatingPanel`, so `shift` measures the final clamped size and only adjusts when actually necessary. The same helper drives the selected-items popover, so that's fixed too.
- **Dropdown positioned to the side of its input when an ancestor used `container-type` (or `contain:`)** — separate from the width-clamp issue above. Floating UI's default `getOffsetParent` walks up to a `container-type: inline-size` ancestor (per spec it establishes a containing block for fixed-positioned descendants), but in some shadow-DOM layouts the browser does *not* actually anchor the fixed panel there, leaving Floating UI's coordinates offset by the wrapper's viewport-x. The library now installs a custom `getOffsetParent` that only walks up through properties the browser reliably honors for fixed positioning (`transform`, `perspective`, `filter`, `backdrop-filter`, qualifying `will-change`), ignoring `container-type` and `contain`. Most visible in apps built on pure-admin's `.pa-layout__main` wrapper.
- **`:host { color-scheme: light dark }` overrode the consumer's `color-scheme: dark`.** The multiselect previously declared `color-scheme: light dark` on `:host` so its OWN `light-dark()` defaults would resolve when no consumer override existed. But that declaration also blocked an outer `body { color-scheme: dark }` from inheriting into the shadow root, so the multiselect always resolved to light defaults even when the page was dark. The declaration is removed; `color-scheme` now inherits normally from the consumer's page.

### Internal

- **Custom `getOffsetParent` helper + drift detector** in `multiselect.ts` — `getFixedPositionOffsetParent`, `findDriftCulprit`, `listContainingBlockProps`. The drift detector measures `panelRect.x - input.x` (and y) after every position pass and warns when |drift| ≥ 1px.
- **Manifest updated** — `component-variables.manifest.json` now lists `--base-active-bg`, `--base-elevated-bg`, `--base-inverse-bg` as consumed base variables, with updated descriptions for `--base-hover-bg`, `--base-dropdown-bg`, and `--base-tooltip-bg` to reflect the new cascade roles.

## [1.10.0] - PUBLISHED - 2026-05-24

This release fixes five bugs surfaced while building the e2e test suite (`test/COVERAGE.md`, ~110 specs across 19 fixture pages). Three of them are end-to-end broken features that the docs claim work; the other two are smaller. All have regression tests added.

### Added

- **`data-options` attribute on `<web-multiselect>`** - The inner picker already supported `data-options` on its container, but the host element never forwarded it, so options could only be supplied via `element.options = [...]` JavaScript assignment. The host attribute is now parsed at init when no JS-set options are present, enabling pure-HTML / server-rendered / SharePoint workbench usage where running an inline script per picker isn't practical. JS-property assignment continues to take precedence when both are present.
- **End-to-end test suite** - 114 Playwright specs across 19 fixture pages under `test/`, with a coverage tracker at `test/COVERAGE.md`. New `make` targets: `test-e2e`, `test-e2e-ui`, `test-e2e-headed`, `test-e2e-install`.
- **`THEMING.md` reference doc** - Top-level reference (~480 lines, 18 sections) cataloguing every theme-able component state — options, checkbox, input, toggle, counter, dropdown, action buttons, badges (incl. counter variant), count display, tooltip, selected popover, scrollbar, global — with the `.ms__*` classes and `--ms-*` CSS variables that style each. Companion piece to `component-variables.manifest.json` for theme authors who want a human-readable map of the styling surface.

### Fixed

- **Dropdown / hint / selected-popover clipped inside scrollable ancestors** - Reported by a SharePoint Framework workbench consumer whose web parts are wrapped in an `overflow-y: auto` canvas zone. Floating UI's `computePosition` was called without a `strategy`, defaulting to `'absolute'`, and the corresponding CSS rules used `position: absolute`. Absolute-positioned descendants are clipped by any ancestor with `overflow: hidden | auto | scroll`, regardless of whether that ancestor establishes a containing block. The dropdown, the floating search hint, and the selected-items popover all now use `strategy: 'fixed'` (with `position: fixed` written inline and as the CSS rule default), so they're positioned relative to the viewport and escape ancestor overflow. `autoUpdate` was already in place, so the panels still stay anchored to the trigger across scroll/resize. No behavior change for consumers whose multiselect lives in a non-scrolling parent. The in-flow `.ms__toggle` and `.ms__counter` icons (children of the input wrapper) deliberately remain `absolute`.
- **`initial-values` was a no-op when `options` arrived later** - `parseInitialSelection()` ran once at init and only populated the internal `selectedOptions` map for values it could resolve in `allOptions` at that moment. When options were set via `element.options =` after construction (or arrived from `searchCallback` / async fetch), the initial values were stuck in `selectedValues` but never resolved — `getValue()` (which reads from `selectedOptions`) returned `[]`, badges didn't render, and the popover header showed phantom counts whose body was empty. Reconciliation now runs both at init *and* every time `options` is replaced, so `<web-multiselect initial-values='["x"]'>` works regardless of when options arrive.
- **`form.reset()` did nothing** - The element wasn't form-associated, so the standard reset lifecycle never reached the picker. Hidden inputs got re-stamped from the picker's internal state on every render, undoing whatever the form thought it had cleared. The element now declares `static formAssociated = true`, attaches `ElementInternals`, and implements `formResetCallback()` to clear the selection — making the multiselect a first-class citizen of the form lifecycle (and unblocking proper constraint validation in future work).
- **Keyboard Enter bypassed disabled state on options** - The click handler at `multiselect.ts:1157` correctly checked `.ms__option--disabled` before calling `toggleOption`, but the Enter-key handler called `toggleOption` directly. Mouse users couldn't select disabled options; keyboard users could. The check now lives inside `toggleOption` itself, so both code paths (and any future entry points) are covered.
- **`searchHint` doc comment was wrong** - Said "shown above the input when focused" in `types.ts`; the code actually shows it only when the dropdown is open. Comment now matches behavior.
- **Keyboard navigation stopped working entirely after clicking any option** — two bugs stacked on top of each other in the option-click path, both visible as "the focus indicator stayed on the clicked option while the list scrolled, and pressing ArrowDown / ArrowUp / Enter did nothing visible." (1) **Search input lost focus on every option click** — each rendered option contains a real `<input type="checkbox">` (used for the checkmark), and clicking the row moves browser focus from the search input to the checkbox. The multiselect's `keydown` listener is bound to `this.input`, so once focus left, none of the arrow keys ever reached the handler. (2) **`focusedIndex` was never anchored to the click** — the click handler called `toggleOption` to flip selection state but never updated `focusedIndex`, so even if focus *had* stayed on the input, the next ArrowDown would have incremented from `-1` / `0` (jumping the list to the top) rather than from the clicked row. Click now both (a) sets `focusedIndex` to the clicked option's index in `filteredOptions` and (b) calls `this.input.focus()` after `toggleOption` to put focus back on the search input. Keyboard navigation from a mouse-anchored position now matches the keyboard-only path. Regression test added at `e2e/keyboard.spec.ts` ("click anchors keyboard focus") — no manual refocus, the test exercises the production behavior.
- **Count-clear and selected-popover close X rendered a circular hover backdrop** — `--ms-count-clear-border-radius` and `--ms-selected-popover-close-border-radius` defaulted to `50%`, the only two `50%` values in the entire component. Every other interactive element (`.ms__option`, `.ms__badge`, `.ms__badge-remove`, `.ms__counter-wrapper`, `.ms__action-btn`, `.ms__counter`) uses a rounded rectangle from the `--ms-border-radius-{sm|md|lg}` scale, so the two circles looked out-of-vocabulary. Both now default to `var(--ms-border-radius-sm)`. The 24px hit area and 14px centered X glyph are unchanged; the hover backdrop is now a small rounded square matching the rest of the component. Themes that explicitly want a circle can still set the variable back to `50%`.
- **Badge X, count-clear X, and selected-popover close X drifted off-center across fonts** - The three close/remove buttons rendered the `×` character (U+00D7) — two via CSS `content` on a `::before`, the popover-close as `&times;` text content directly in the button — so the X's optical position inside each button depended on the page's font metrics (typically a hair right and low in Inter/Roboto/Arial). All three (`.ms__badge-remove`, `.ms__count-clear`, `.ms__selected-popover-close`) now render the X as an SVG via `mask-image` + `background-color: currentColor` — pixel-perfect centering regardless of font, crisp at any zoom. Color theming still flows through the existing `--ms-badge-remove-color`, `--ms-badge-counter-remove-color`, `--ms-count-clear-color`, and `--ms-selected-popover-close-color` (incl. hover) variables via `currentColor`, so existing themes need no change. Three new vars (`--ms-badge-remove-icon-size`, `--ms-count-clear-icon-size`, `--ms-selected-popover-close-icon-size`) let theme authors resize the glyph; the previously-internal `--ms-icon-remove` and `--ms-icon-clear` are still present but now hold a CSS `url(...)` pointing to a mask SVG instead of the `"×"` character.

### Internal

- **`reconcileSelectedOptions()` helper** in `multiselect.ts` - factored out of `parseInitialSelection`; idempotent; safe to call after any `options` mutation. Walks `selectedValues`, looks up each unresolved entry in `allOptions`, and populates `selectedOptions`.
- **`clearAll()` is now public** on the core `WebMultiSelect` class - previously private but conceptually a public operation. Used by the new `formResetCallback`; still drives the built-in Clear All action button.

## [1.9.0] - PUBLISHED - 2026-04-26

This release reworks substantial chunks of the internals (attribute pipeline, tooltip system, data extraction, render paths) without breaking the public API. The user-visible wins are: live attribute changes no longer tear down the dropdown, theming hooks that were previously dead now actually work, and a long list of bugs around custom action buttons, grouped options, badge interaction, and logging are fixed.

### Added

- **`WebMultiSelect.updateOptions(partial)`** - New public method on the core class. Merges a partial config into the live picker without tearing down the DOM, applies cheap structural toggles (no-checkboxes class, badges-position class, input mode, hint text), and re-renders. Returns `false` only for changes that genuinely require a rebuild (currently just adding/removing the `searchHint` element). Used internally by `attributeChangedCallback` and all callback property setters.
- **`Tooltip` class** - New `src/tooltip.ts` exporting a reusable `Tooltip` class (Floating-UI positioning + paired show/hide timeouts + proper cleanup). Replaces three separate per-tooltip-type implementations inside the multiselect.
- **`--base-primary-bg` theming variable** - `--ms-primary-bg` now reads `--base-primary-bg` first, then falls back to `--base-main-bg`, then a hardcoded default. Theme authors who reach for the natural name `--base-primary-bg` get the expected behavior automatically. Both names continue to work.
- **9 previously-dead per-component override hooks now wired** - `--ms-hint-border-color`, `--ms-dropdown-border-color`, `--ms-actions-border-color`, `--ms-group-border-color`, `--ms-badge-counter-border-color`, `--ms-selected-popover-border-color`, `--ms-selected-popover-header-border-color`, `--ms-option-outline-color-focused`, and `--ms-option-border-matched-color`. They were declared but no rule actually read them, so overriding them did nothing. Now wired through their `*-border` shorthand declarations. Each falls back to `--ms-border-color` as before, so there's no visual change unless the consumer overrides one of the per-component hooks.
- **`setCategoryLevel` accepts bare logger names** - In addition to the full `MULTISELECT:UI` form, you can now pass the bare suffix (`'UI'`, `'INIT'`, `'DATA'`, `'INTERACTION'`) and it's normalized to the prefixed form.

### Changed (behavior, not API)

- **Attribute changes no longer rebuild the DOM** - Previously, `attributeChangedCallback` did `picker.destroy() + initializePicker()` for every observed attribute change. Selection state, scroll position, focused index, virtual-scroll buffer, and tooltip handles all rebuilt every time `placeholder`, `max-height`, etc. changed. Now `updateOptions(partial)` merges into the live options and re-renders in place. The full reinit path is reserved for attributes that genuinely require it (currently only adding/removing `searchHint`).
- **Callback property assignment no longer rebuilds the DOM** - All 24 callback / data setters on the web component (`getValueCallback`, `renderBadgeContentCallback`, `actionButtons`, `options`, `searchCallback`, etc.) used to call `reinitialize()` on assignment. They now route through `updatePicker(partial)` for the same in-place update path.
- **`selectAll` / `clearAll` now fire per-item callbacks** - Previously only `changeCallback` fired for bulk operations, so consumers wiring per-item analytics or side effects via `selectCallback` silently missed Select All / Clear All. Now `selectCallback` fires for each newly-added option (skipping items already selected), and `deselectCallback` fires for each removed option. `changeCallback` still fires once at the end and is skipped entirely if nothing changed.
- **Logging — module init no longer clobbers persisted user level** - Switched from `log.setLevel('silent')` (which writes silent to localStorage on every page load) to `setDefaultLevel('silent')` (only takes effect when nothing is persisted). A user who explicitly sets a level keeps it across reloads.

### Fixed

- **Custom action button tooltips never attached** - The lookup in `attachActionButtonTooltips` compared `dataset.customAction === dataset.action`, but `customAction` is never set on the rendered button. The `'custom'` branch always evaluated `undefined === 'custom'` → false, so no custom action button ever received a tooltip.
- **Custom action button click dispatch was fragile** - `handleDropdownClick` matched custom buttons by `btn.text === actionBtn.textContent?.trim()`, which broke for two custom buttons with the same text and for buttons whose text comes from `getTextCallback` instead of static `text`.
  - Fix for both: each rendered action button now carries a stable `data-button-index` attribute used for both tooltip attachment and click routing.
- **CSS variable typo silently ignored `badgeHeight` in virtual popover** - Inline style wrote `--ml-badge-height-virtual` but the CSS rule reads `--ms-badge-height-virtual`. Configured `badgeHeight` was never applied in the virtual-scrolled selected-items popover; it always used the 36px fallback.
- **`VirtualScroll.setItems` reset condition used `&&` where the comment said "OR"** - When a search returned a fresh array with the same length as the current one (very common — same item count for a different search term), `itemsChanged` was `false` and the scroll position wasn't reset. Changed to `||`.
- **`selectAll` / `clearAll` skipped per-item `selectCallback` / `deselectCallback`** - Only `changeCallback` fired for bulk operations, so consumers wiring per-item analytics or side effects via `selectCallback` silently missed Select All / Clear All. Now the per-item callbacks fire for items whose state actually changed (skipping items already selected on Select All; firing for the actual previous selection on Clear All). `changeCallback` still fires once at the end and is skipped entirely if nothing changed.
- **Popover virtual-scroll threshold was hardcoded** - The selected-items popover used `const threshold = 100` literally instead of reading `options.virtualScrollThreshold`, so tuning that option had no effect on the popover. Now both dropdown and popover honor the same threshold.
- **Three attributes were read but not observed** - `checkbox-align`, `badge-tooltip-delay`, and `badge-tooltip-offset` were parsed in `initializePicker` but missing from `observedAttributes`, so changing them at runtime did nothing. Now observed and live-updatable.
- **Grouped options highlighted multiple items at once on keyboard navigation** - Each option's `data-index` was computed from its position within its group rather than its global position in `filteredOptions`. With `focusedIndex === 1`, the second item of *every* group lit up. Now the global index is passed into `renderOption`, so only the actually-focused option highlights.
- **Compact-mode badge missing pointer cursor** - The `JavaScript (+2 more)` badge in compact mode is fully clickable to open the selected-items popover, but only `.ms__badge--counter` and `.ms__badge--more` had `cursor: pointer`. Added a generic `.ms__badge[data-action="show-selected"]` rule that covers all popover-opening badge variants.
- **Faint colored sliver next to badge X button on click** - After clicking the X to remove an item, sibling badges' X buttons retained `:focus`, and the focus `box-shadow` was clipped on the right by the badge container's `overflow: hidden` while remaining visible on the left edge as a thin band of color. Switched the focus ring from `:focus` to `:focus-visible` so mouse clicks no longer leave a focus ring (keyboard navigation still gets one).
- **Logging — runtime level changes didn't propagate** - The vendored loglevel only updates the logger you call `setLevel` on; named child loggers (`MULTISELECT:UI`, `:DATA`, etc.) keep their initial level. After clicking "Set INFO level" at runtime, child loggers stayed silent and no logs appeared until the page was reloaded. `enableLogging`, `disableLogging`, and `setLogLevel` now call `log.rebuild()` to propagate the new level to every named child.
- **Logging — colored prefix rendered as literal `%c[...]%c` text** - The previous setup wrapped the prefix-plugin's output with a separate color-injecting wrapper. The wrapper inspected `args[0]` for `%c` codes *before* the prefix wrapper had added them, so the conditional CSS-injection branch was never taken and console.info received the raw `%c`-laced string with no CSS args. Replaced the two-layer setup with a single combined factory that emits prefix and CSS args in one call.
- **Logging — module init clobbered persisted user level on every page load** - `log.setLevel('silent')` at module init would overwrite a previously-persisted user choice. Switched to `setDefaultLevel('silent')`, which only takes effect when nothing is persisted.
- **Logging — category buttons used wrong logger names** - The example called `setCategoryLevel('INIT', ...)` but the real loggers are named `MULTISELECT:INIT`. `setCategoryLevel` now normalizes bare names (`'UI'`, `'INIT'`, `'DATA'`, `'INTERACTION'`) to the prefixed form, so existing example code works as intended.
- **Theming — `--base-primary-bg` was a silent no-op** - The neon theme example set `--base-primary-bg` to drive option hover color, but `--ms-primary-bg` only fell back to `--base-main-bg`. `--ms-primary-bg` now reads `--base-primary-bg` first, then `--base-main-bg`, then a hardcoded default — both names work.
- **CSS — duplicate variable declarations** - The "INDIVIDUAL OPTIONS" and "INDIVIDUAL BADGES" blocks in `_variables.css` redeclared `--ms-option-bg*` and `--ms-badge-bg*` variables (already declared in the SEMANTIC VARIABLES block). Removed the duplicates and added a comment pointing readers to the canonical declarations.
- **CSS — self-referential variable** - `--ms-badge-bg-hover: var(--ms-badge-bg-hover)` was a remnant of the duplicate block; the canonical declaration in the semantic block resolves correctly to `var(--base-hover-bg, var(--ms-input-bg))`.
- **Tooltip handle leak** - Action-button tooltip IDs were generated with `Date.now()`, so every dropdown render produced a fresh ID and the previous tooltip's Floating-UI cleanup was orphaned in the tracking map. Now keyed by `data-button-index` so re-renders cleanly replace the previous handle.
- **Popover badge tooltips clobbered main badge tooltips** - Both used the option `value` as the map key, so opening the popover overwrote main-container tooltips' tracked handles and they leaked Floating-UI cleanups on close. Popover tooltips now use a `popover-` prefix and are torn down explicitly in `hideSelectedPopover`.
- **Per-frame `getComputedStyle` in tooltip positioning** - Position-update callbacks were calling `getComputedStyle(tooltip)` six times per frame to log diagnostic values, forcing layout flushes during `autoUpdate`. The diagnostic log was a leftover from a debugging session — removed.
- **Noisy emoji-prefixed logging in production paths** - `renderBadges`, `close`, and `toggleOption` had `info`/`warn` calls with emoji prefixes (✅ ❌ 🧹 🔒 🔍 📞) and a trailing `uiLogger.trace()` stack-dump in `close`. Removed — they were leftovers from a one-off debugging session that flooded any consumer enabling reasonable production logging.

### Internal

- **Single attribute table** - `web-component.ts` now has one `ATTRIBUTE_TABLE` that drives `observedAttributes`, the initial parse in `initializePicker`, and `attributeChangedCallback`. Eliminates the previous dual hand-coded mappings that were the source of the missing-`observedAttributes` bugs above.
- **Tooltip class consolidation** - Three previous tooltip implementations (badge text, badge-remove button, action button) — each ~80 lines with their own state maps and lifecycle — collapsed into the single `Tooltip` class in `src/tooltip.ts`.
- **Render-path dedup** - Replaced 7 near-identical `getItem*` data-extraction methods with one `extractField<R>(item, opts)` helper; collapsed three near-identical badge HTML render sites into one `renderBadgeHTML(option, ctx)`; collapsed action-button HTML duplicated between normal/virtual render paths into `renderActionsHTML()`; collapsed six focus methods (`focusNext`/`Previous`/`First`/`Last`/`PageUp`/`PageDown`) into thin wrappers over `focusBy(compute)`; collapsed dropdown/popover positioning into one `anchorFloatingPanel` helper. Selection state-change paths (`selectOption`/`deselectOption`/`selectAll`/`clearAll`) all delegate to one `commit({ added?, removed? })`. Three identical `selectedValues` IIFEs in the web-component event chain became one `collectSelectedValues()` helper.
- **Net code change** - `multiselect.ts` 2567 → 2207 lines (−360). New `tooltip.ts` 158 lines. `web-component.ts` 1011 → 1113 (+102 for the attribute table + helpers). TS total 4519 → 4415 net (−104, with significantly cleaner separation of concerns). UMD bundle 136.71 → 134.67 kB.

### Documentation & Examples

- **Navigate Mode** - Example now shows the `Ctrl/Cmd + ↓ / ↑` shortcut via the built-in `search-hint` attribute and lists all keyboard shortcuts below the example. README's Keyboard Shortcuts section now also includes Page Up/Down, Home/End, and the Enter behavior with `allow-add-new`.
- **Event Handling** - Example now logs the actual `selectedValues` and `selectedLabels` from the event detail instead of just the count.
- **Logging** - Example category buttons now actually work (they were calling `setCategoryLevel('INIT', ...)` against loggers actually named `MULTISELECT:INIT`).
- **Neon theme** - Example now properly tints option hover with the punk-magenta accent.
- **`CLAUDE.md`** - Updated to reflect the actual CSS architecture (was describing a removed SCSS layout). Removed false claims about `$ms-*` SCSS variables and Sass preprocessing.
- **`code-analysis.md`** - Added: documents the multi-phase refactor with rationale, decisions, and remaining items for future maintainers.

## [1.8.6] - PUBLISHED - 2026-02-01

### Fixed

- **TypeScript Declaration Bundling** - Fixed consuming projects seeing ~896 type errors ("implicit any") from untyped JS dist file
  - Root cause: `tsc` generated 6 individual `.d.ts` files mirroring source structure, but Vite bundles JS into a single `multiselect.js` — the mismatch caused consuming TypeScript projects to fail resolving types
  - Additionally, `index.d.ts` contained `import './css/main.css'` which doesn't exist in `dist/`, further breaking type resolution
  - Solution: Added `vite-plugin-dts` with `rollupTypes: true` to generate a single bundled `index.d.ts` with all types inlined and CSS imports stripped
  - Removed standalone `tsc` step from build script (now handled by vite-plugin-dts during Vite build)
  - Consuming projects now properly resolve all types regardless of their `moduleResolution` setting

## [1.8.5] - 2026-01-22

### Added

- **Inline Badge Vertical Alignment** - New `--ms-inline-align` CSS variable for controlling vertical alignment when using left/right badge positions
  - `center` (default) - Badges vertically centered with input
  - `flex-start` - Badges aligned to top of input
  - `flex-end` - Badges aligned to bottom of input
  - Example: `<web-multiselect badges-position="right" style="--ms-inline-align: flex-start;">`

### Fixed

- **RTL Inline Badge Margins** - Fixed badges touching input in RTL mode with left/right positioning
  - Root cause: Margins for inline badge positions were not RTL-aware
  - In RTL mode, flex layout reverses visually but CSS `margin-left`/`margin-right` weren't swapped
  - Added RTL overrides for `.ms__badges--left`, `.ms__badges--right`, `.ms__count-display--left`, `.ms__count-display--right`
  - Badges now have proper spacing from input in all RTL + inline position combinations

## [1.8.4] - 2026-01-22

### Added

- **Escape Key Behavior** - Pressing Escape now has priority-based behavior
  - First priority: closes Selected Items popover (if open)
  - Second priority: clears search text and resets filtered options (if search has text)
  - Third priority: closes dropdown
  - Standard UX pattern for quick dismissal without multiple clicks

### Fixed

- **RTL Input Padding** - Fixed missing padding on right side of input text/placeholder in RTL mode
  - Root cause: `_rtl.css` referenced `var(--ms-input-padding-h)` which didn't exist in `_variables.css`
  - Added missing `--ms-input-padding-h: calc(1.2 * var(--ms-rem))` variable to match horizontal component of `--ms-input-padding`

- **Document Event Listener Cleanup** - Fixed memory leak where document-level event listeners were not removed on component destroy
  - `click` handler for outside-click detection now properly removed
  - `keydown` handler for Escape key now properly removed
  - Prevents accumulating listeners when components are dynamically created/destroyed

### Documentation

- **HTML Injection (XSS) Notice** - Added comprehensive table in README documenting which callbacks allow raw HTML injection
  - Lists all callbacks that use innerHTML (not XSS-safe by design for full developer control)
  - Lists all safe callbacks (output escaped or used as data)
  - Advises sanitizing user-generated content

## [1.8.3] - 2026-01-21

### Added

- **Image/File Picker Example** - New example (#6) in `examples-templating.html` demonstrating:
  - Thumbnail images with custom option rendering
  - File metadata display (filename, dimensions, file size)
  - `renderSelectedItemContentCallback` for rich content in Selected Items popover
  - `badges-threshold="2"` with count mode showing "+N more"

### Fixed

- **Example Callback Names** - Fixed incorrect callback names in examples
  - `renderSelectionBadgeContentCallback` → `renderSelectedItemContentCallback`
  - `getSelectionBadgeClassCallback` → `getSelectedItemClassCallback`
  - Affected examples: Image/File Picker (#6), Priority Badges (#12)

### Changed

- **Example Files CSS Cleanup** - Removed redundant CSS from individual example files that duplicated styles in `examples-shared.css`
  - `examples-new-api.html` - Removed duplicate button, code, grid styles
  - `examples-action-buttons.html` - Removed duplicate code override
  - `examples-logging.html` - Removed button styles, updated to use shared `.note` class
  - `examples-base-variables.html` - Simplified button styling, uses shared `.btn-outline`
  - `examples-performance.html` - Replaced custom tips styling with shared `.note.warning`
  - `examples-sizes.html` - Replaced custom `.code-example` with shared `.code-block`

- **Theme Examples Styling** - Added padding and border-radius to `.theme-card` in `examples-theming.html` for better visual presentation

## [1.8.2] - 2026-01-03

### Added

- **Package Export**: Added `component-variables.manifest.json` to package exports for theme-designer integration

## [1.8.1] - 2026-01-03

### Added

- **Disabled Option Background** - New `--ms-option-disabled-bg` CSS variable for disabled option backgrounds
  - References `var(--base-disabled-bg, transparent)` from theme-designer
  - Provides subtle background tint for disabled options when theme-designer is used
  - Applied to `.ms__option--disabled` and `.ms__option--disabled:hover`

## [1.8.0] - 2025-12-30

### Changed

- **BREAKING: CSS Variable Naming Consolidation** - Renamed `background` → `bg` for shorter, consistent variable names
  - **`--base-*` variables (theme-designer integration):**
    - `--base-input-background` → `--base-input-bg`
    - `--base-input-background-disabled` → `--base-input-bg-disabled`
    - `--base-dropdown-background` → `--base-dropdown-bg`
    - `--base-actions-background` → `--base-actions-bg`
    - `--base-hint-background` → `--base-hint-bg`
    - `--base-tooltip-background` → `--base-tooltip-bg`
    - `--base-popover-background` → `--base-popover-bg`
    - `--base-badge-background-hover` → `--base-badge-bg-hover`
  - **`--ms-*` variables (component-specific):**
    - All `--ms-*-background*` variables renamed to `--ms-*-bg*` (35+ variables)
    - Includes: input, dropdown, actions, hint, tooltip, option, badge, popover, counter, etc.
  - **Migration:** Find and replace `background` → `bg` in your CSS variable overrides
  - Updated `examples-theming.html` with new variable names

- **BREAKING: Text Color Variable Rename** - Added `-color` suffix for consistency
  - `--base-text-on-accent` → `--base-text-color-on-accent`
  - `--ms-text-on-accent` → `--ms-text-color-on-accent`
  - **Migration:** Find and replace in your stylesheets

## [1.7.0] - 2025-12-28

### Added

- **Generic Border Variable** - New `--ms-border` variable for consistent border theming
  - Inherits from `--base-border` (theme-designer integration)
  - Pattern: `--ms-border: var(--base-border, 1px solid var(--ms-border-color))`
  - Aligns with web-daterangepicker v1.9.0 border variable pattern

- **Dropdown Inner Wrapper** - New `.ms__dropdown-inner` element for proper scrollbar clipping
  - Scrollbar no longer overlaps rounded corners in any theme
  - Outer `.ms__dropdown` clips content with `overflow: hidden` and `border-radius`
  - Inner `.ms__dropdown-inner` handles scrolling with `overflow-y: auto`
  - Cross-browser solution (Chrome, Firefox, Safari, Edge)

### Changed

- **Border Variables Refactor** - Component borders now inherit from `--ms-border`
  - Updated variables to use `var(--ms-border)` instead of hardcoded `1px solid var(--ms-border-color)`:
    - `--ms-hint-border`
    - `--ms-actions-border-bottom`
    - `--ms-action-btn-border`
    - `--ms-group-border-top`
    - `--ms-checkbox-border`
    - `--ms-checkbox-disabled-border`
    - `--ms-badge-counter-border`
    - `--ms-counter-wrapper-border`
    - `--ms-selected-popover-border`
    - `--ms-selected-popover-header-border-bottom`
  - Setting `--base-border` in theme-designer now cascades to all component borders
  - Individual border variables can still be overridden for component-specific styling

## [1.6.1] - 2025-12-13

### Fixed

- **Complete Theming Variable Cascade** - All hardcoded colors now respect `--base-*` variables
  - Setting `--base-*` variables from theme-designer properly cascades throughout the component
  - Dark themes, custom accent colors, and other theming scenarios now work correctly

- **Accent Color Theming** - Fixed hardcoded accent colors (`#3b82f6`, `#2563eb`)
  - Checkboxes, badges, counters, focus rings, hover states now use `var(--ms-accent-color)`
  - RGBA values converted to `color-mix(in srgb, var(--ms-accent-color) X%, transparent)`

- **Badge Hover Theming** - Badge hover backgrounds now respect themes
  - Was hardcoded to `#ffffff`, now uses `var(--base-badge-background-hover, var(--ms-input-background))`

- **Checkbox Theming** - Checkboxes now inherit theme colors
  - Background uses `var(--ms-input-background)` instead of `#ffffff`
  - Border uses `var(--ms-border-color)` instead of `#d1d5db`
  - Disabled state uses `var(--ms-primary-bg)` instead of `#e5e7eb`

- **Badge Counter Theming** - Badge counter variant now uses semantic variables
  - Text background, remove button colors now flow from `--ms-text-color-*` and `--ms-primary-bg`

- **Scrollbar Theming** - Scrollbar thumb now uses `var(--ms-border-color)`

- **Checkbox Checkmark Position** - Adjusted checkmark position from `top: 45%` to `top: 40%` for better visual alignment

### Removed

- **Redundant `-bg` Alias Variables** - Cleaned up duplicate variables for simpler architecture
  - Removed: `--ms-input-bg`, `--ms-hint-bg`, `--ms-dropdown-bg`, `--ms-actions-bg`, `--ms-tooltip-bg`, `--ms-selected-popover-bg`
  - Use the `-background` semantic variables directly (e.g., `--ms-dropdown-background`)

### Added

- **Accent Color Light Variants** - New CSS variables for light accent backgrounds
  - `--ms-accent-color-light: var(--base-accent-color-light, #eff6ff);`
  - `--ms-accent-color-light-hover: var(--base-accent-color-light-hover, #e0f2fe);`

### Changed

- **Theming Examples Updated** - `examples-theming.html` now demonstrates proper `--base-*` variable usage
  - All 7 themes (Dark, Neon, Audi, Rounded, Sharp, Material, Glass) use `--base-*` variables
  - Shows how themes can be defined with minimal component-specific overrides

## [1.6.0] - 2025-12-10

### Added

- **Preserve Search on Close** - New `shouldKeepSearchOnClose` option (default: `true`)
  - Search text and filtered results are preserved when dropdown closes
  - Re-opening dropdown shows the same filtered view
  - Set `should-keep-search-on-close="false"` or `shouldKeepSearchOnClose: false` for old behavior

- **Border Radius Theme Integration** - Integrated `--base-border-radius-*` variables from theme-designer
  - `--ms-border-radius-sm`: 4px - checkboxes, badges, counters, tags
  - `--ms-border-radius-md`: 6px - inputs, buttons (default)
  - `--ms-border-radius-lg`: 8px - dropdowns, popovers, hints
  - `--ms-border-radius`: backward compat alias → md
  - Pattern: `calc(var(--base-border-radius-sm, 0.4) * var(--ms-rem))`

- **Input Border Color Theme Integration** - Integrated `--base-input-border-color-*` variables from theme-designer
  - `--ms-input-border-color`: normal state → `var(--base-input-border-color, var(--ms-border-color))`
  - `--ms-input-border-color-hover`: hover state → `var(--base-input-border-color-hover, var(--ms-accent-color))`
  - `--ms-input-border-color-focus`: focus state → `var(--base-input-border-color-focus, var(--ms-accent-color))`

- **Remove Button Tooltip Customization** - New options to customize remove button tooltip text
  - `getRemoveButtonTooltipCallback`: Callback to generate custom tooltip text per item
  - `removeButtonTooltipText`: Format string with `{0}` placeholder (e.g., "Delete {0}")
  - `remove-button-tooltip-text` HTML attribute
  - Default remains "Remove {itemName}"

- **Input Size Variants** - Added five input size variants (xs, sm, md, lg, xl) with theme-designer integration
  - `--ms-input-size-xs-height`: `calc(var(--base-input-size-xs-height, 3.1) * var(--ms-rem))` (31px)
  - `--ms-input-size-sm-height`: `calc(var(--base-input-size-sm-height, 3.3) * var(--ms-rem))` (33px)
  - `--ms-input-size-md-height`: `calc(var(--base-input-size-md-height, 3.5) * var(--ms-rem))` (35px)
  - `--ms-input-size-lg-height`: `calc(var(--base-input-size-lg-height, 3.8) * var(--ms-rem))` (38px)
  - `--ms-input-size-xl-height`: `calc(var(--base-input-size-xl-height, 4.1) * var(--ms-rem))` (41px)
  - Each size also includes `-font`, `-padding-v`, `-padding-h` variables
  - Heights reference `--base-input-size-*-height` from theme-designer for consistent sizing across all Keenmate components

### Changed

- **Default Input Height** - `--ms-input-height` now references `--base-input-size-md-height` for theme-designer consistency

- **BREAKING: Migrated from SCSS to Pure CSS** - Complete removal of SCSS dependency
  - All 11 SCSS files converted to pure CSS in `src/css/` folder
  - Removed `sass-embedded` from devDependencies
  - Removed SCSS preprocessor configuration from `vite.config.ts`
  - Package exports changed: `./scss` → `./css`, `./src/scss/*` → `./src/css/*`
  - Files included: `src/css/` folder instead of `src/scss/`
  - **Migration**: If importing SCSS directly, update paths from `./scss/` to `./css/`

- **Simplified Variable Architecture** - Single source of truth for all styling
  - All SCSS `$variables` replaced with CSS custom property fallbacks
  - Pre-computed `color.mix()` values to static hex: `--ms-text-color-2: #353b47`, `--ms-text-color-4: #a0a3a9`
  - No more build-time vs runtime variable confusion
  - Theme-designer integration works correctly without SCSS interpolation overrides

- **Arrow Key Navigation** - Disabled wrap-around behavior on ArrowUp at first item
  - Previously: ArrowUp at first item jumped to last item
  - Now: ArrowUp at first item stays at first item (use Home/End to jump)

### Fixed

- **Tooltip Remains After Badge Removal** - Fixed tooltip staying visible when clicking remove button
  - Root cause: `showTimeout` and `hideTimeout` were local closure variables not cleared on cleanup
  - Added `badgeTooltipShowTimeouts` and `badgeTooltipHideTimeouts` Maps to track pending timeouts
  - `destroyAllBadgeTooltips()` now clears all pending timeouts before removing elements
  - `cleanupBadgeTooltip()` now clears specific timeouts for the tooltip being cleaned up

- **Badge Text Border Clipping** - Fixed top/bottom borders being hidden on `.ms__badge-text`
  - Root cause: `height: 100%` + border caused total height to exceed parent's fixed height with `overflow: hidden`
  - Added `box-sizing: border-box` to `.ms__badge-text` and `.ms__badge-remove`
  - Full border now visible on badge text and remove button

- **Text Color Levels Not Applying** - Fixed `--ms-text-color-1` through `--ms-text-color-4` not cascading to option titles/subtitles
  - Root cause: SCSS interpolation was overriding CSS variable fallback chains
  - Solution: Pure CSS removes the conflict entirely

- **Virtual Scroll Search Bug** - Fixed issue where searching for non-existent term broke subsequent searches
  - Root cause: When `filteredOptions.length === 0`, normal rendering was used (not virtual scroll), but `virtualScroll` instance wasn't destroyed
  - Clearing search caused virtual scroll to render to orphaned DOM elements
  - Added cleanup in `renderDropdown()` when transitioning from virtual scroll to normal rendering

- **Virtual Scroll Keyboard Navigation** - Fixed arrow key navigation not scrolling beyond visible area
  - `setItems()` no longer resets scroll position when items haven't changed (e.g., focus change)
  - `scrollToIndex()` now implements `scrollIntoView({ block: 'nearest' })` behavior - only scrolls if item is outside viewport

- **Checkbox Alignment Default** - Fixed `--ms-checkbox-align` fallback incorrectly set to `flex-start` instead of `center`
- **Options Padding Default** - Changed `--ms-options-padding` default from `calc(0.4 * var(--ms-rem)) 0` to `0`
- **Dropdown Border Cascading** - Fixed `--ms-dropdown-border` now uses `var(--base-dropdown-border, ...)` to respect theme-designer settings
- **Selected Option Title Color** - Added `--ms-option-title-color-selected` and `--ms-option-title-color-selected-hover` CSS rules so title text properly uses contrasted color (e.g., white) on selected accent background

### Removed

- **SCSS Files** - Deleted entire `src/scss/` folder (11 files, ~2,600 lines)
  - `_variables.scss`, `_css-variables.scss`, `_base.scss`, `_input-dropdown.scss`
  - `_options.scss`, `_badges-display.scss`, `_tooltips-popover.scss`
  - `_modifiers.scss`, `_rtl.scss`, `_debug.scss`, `main.scss`

- **Redundant Option Color Variables** - Removed container-level selected color variables in favor of element-specific ones
  - Removed: `--ms-option-color-selected`, `--ms-option-color-selected-hover`, `--ms-option-color-selected-focused`, `--ms-option-color-selected-matched`, `--ms-option-color-disabled-selected`
  - Color inheritance for selected options now handled by `--ms-option-title-color-selected` and `--ms-option-subtitle-color-selected`

### Performance

- **Faster Builds** - 375ms vs 851ms (no SCSS compilation)
- **Smaller Bundle** - 165KB vs 171KB JS bundle

## [1.5.1] - 2025-12-08

### Fixed

- **Option Content Alignment** - Fixed `.ms__option-content` not centering icon and text vertically
  - Changed `align-items` from `flex-start` to `center`
  - This was accidentally reverted in 1.5.0 during debugging

## [1.5.0] - PUBLISHED - 2025-12-08

### Changed

- **BREAKING: Default Option Alignment Changed to Center** - Options now vertically center by default
  - Changed `--ms-checkbox-align` default from `flex-start` to `center`
  - Checkbox, icon, and text now align vertically centered by default
  - For top alignment (tall custom templates), use `checkbox-align="top"`
  - CSS variant `[data-checkbox-align="center"]` replaced with `[data-checkbox-align="top"]`

- **Faster Badge Tooltips** - Default tooltip delay reduced from 300ms to 100ms
  - Applies to both badge tooltips and "+X more" badge tooltips
  - Configurable via `badge-tooltip-delay` attribute

### Fixed

- **Virtual Scroll Option Height** - Fixed `option-height` attribute not applying in virtual scroll mode
  - CSS variable was using old prefix `--ml-option-height` instead of `--ms-option-height`
  - Custom `option-height` values now correctly apply to virtual scroll items

- **Badge Tooltips in Selected Popover** - Fixed tooltips not appearing on badges in the selected items popover
  - Tooltips now work in both standard popover (< 100 items) and virtual scroll popover (100+ items)
  - `attachBadgeTooltips()` now accepts optional container parameter

## [1.5.0-rc01] - RELEASED - 2025-12-08

### Changed

- **BREAKING: Simplified Sizing System** - Removed `input-size` attribute and `--ms-input-size-*` CSS variables
  - Removed `input-size` attribute (`xs`, `sm`, `md`, `lg`, `xl`)
  - Removed `--ms-input-size-{size}-font`, `--ms-input-size-{size}-padding-v`, `--ms-input-size-{size}-padding-h`, `--ms-input-size-{size}-height` variables
  - Removed `.ms--size-xs`, `.ms--size-sm`, `.ms--size-lg`, `.ms--size-xl` modifier classes
  - **Migration**: Use `--ms-rem` for global scaling instead (e.g., `--ms-rem: 8px` for compact, `--ms-rem: 12px` for large)

- **Typography Integration** - Font sizes now use unitless multipliers with `--base-*` fallbacks
  - Pattern: `calc(var(--base-font-size-sm, 1.4) * var(--ms-rem))`
  - Enables integration with theme-designer's typography variables
  - Affected variables: `--ms-input-font-size`, `--ms-option-title-font-size`, `--ms-badge-font-size`, etc.

- **SCSS Variable Prefix** - All SCSS variables now use `$ms-*` prefix (previously some used `$ml-*`)

### Added

- **`--ms-input-height`** - New CSS variable for input field height (previously only available via size variants)

### Fixed

- **Windows Build** - Fixed `npm run clean` failing on Windows due to rimraf glob pattern handling
  - Added `--glob` flag for `*.tgz` pattern

## [1.4.0] - 2025-11-30

### Added

- **Input Hover State** - New `--ms-input-border-color-hover` CSS variable for input border on hover
  - Hover state only applies when input is not focused and not disabled
  - Defaults to `--ms-text-secondary` (darker border on hover)

- **Badge Hover State** - New CSS variables for badge text styling on hover
  - `--ms-badge-text-background-hover` - Badge text background on hover
  - `--ms-badge-text-color-hover` - Badge text color on hover
  - Hover applies to `.ms__badge:hover .ms__badge-text`

- **Separate Badge Borders** - Badge text and remove button now have independent borders
  - `--ms-badge-text-border` - Border for the text/label part of the badge
  - `--ms-badge-remove-border` - Border for the remove (X) button part
  - Allows matching border color to each part's background for themed badges
  - Example: Light pink border on text part, dark red border on button part

### Fixed

- **CRITICAL: State-Specific Colors Not Applying** - Fixed `inherit` fallback bug causing state colors to be ignored
  - Root cause: Using `inherit` as CSS variable fallback causes element to inherit from parent's computed value, not the fallback chain
  - Affected 8 color variables: `--ms-option-color-focused-hover`, `--ms-option-color-matched-hover`, `--ms-option-color-selected-focused`, `--ms-option-color-selected-matched`, `--ms-option-color-disabled-selected`, `--ms-option-subtitle-color-hover`, `--ms-option-subtitle-color-selected`, `--ms-option-subtitle-color-selected-hover`
  - Solution: Changed to nested `var()` fallbacks (e.g., `var(--ms-option-color-selected, var(--ms-option-text-color, $ml-option-color))`)
  - State-specific colors now properly cascade: state color → parent state color → base color
  - Example: Setting `--ms-option-color-selected: #ffffff` now correctly applies to selected items

### Changed

- **BREAKING: Unified Theming Variable Rename** - Renamed `--ms-text-white` to `--ms-text-on-accent` for consistency with unified theming system across Keenmate components
  - This variable represents text color on accent-colored backgrounds (e.g., white text on blue buttons)
  - The new name better describes its purpose and matches the naming convention used in other Keenmate components (web-daterangepicker, etc.)
  - **Migration**: Find and replace `--ms-text-white` with `--ms-text-on-accent` in your stylesheets

- **Removed Redundant CSS Variables** - Removed 8 CSS custom properties that used `inherit` fallbacks
  - These variables are now optional overrides - if not set, they fall back through the CSS variable chain
  - Simplifies theming: set base color once, all states inherit automatically
  - Users can still override individual states when needed

- **Badge Border Structure** - Moved border from badge container to individual children
  - Removed `--ms-badge-border` (was on `.ms__badge` container)
  - Added `--ms-badge-text-border` (on `.ms__badge-text`)
  - `--ms-badge-remove-border` already existed (on `.ms__badge-remove`)
  - **Breaking**: If you were using `--ms-badge-border`, migrate to `--ms-badge-text-border` and `--ms-badge-remove-border`

## [1.3.0] - PUBLISHED - 2025-11-29

### Added

- **Custom Checkbox Styling** - Full control over checkbox appearance via CSS custom properties
  - `--ms-checkbox-bg` - Background color (default: `#ffffff`)
  - `--ms-checkbox-border` - Border style (default: `1px solid #d1d5db`)
  - `--ms-checkbox-border-radius` - Border radius
  - `--ms-checkbox-checked-bg` - Background when checked (default: accent color)
  - `--ms-checkbox-checked-border` - Border when checked
  - `--ms-checkbox-checkmark-color` - Checkmark color (default: `#ffffff`)
  - `--ms-checkbox-hover-border-color` - Border color on hover
  - `--ms-checkbox-disabled-bg` - Background when disabled
  - `--ms-checkbox-disabled-border` - Border when disabled
  - Custom checkbox implementation using CSS pseudo-elements for full styling control

- **Badge Border Styling** - New `--ms-badge-border` CSS variable for badge border customization
  - Default: `none` (no border)
  - Example: `--ms-badge-border: 1px solid #3b82f6;`

- **Scrollbar Theming** - Custom scrollbar styling for dropdown and popovers
  - `--ms-scrollbar-width` - Scrollbar width (default: `8px`)
  - `--ms-scrollbar-track-bg` - Track background color
  - `--ms-scrollbar-thumb-bg` - Thumb color
  - `--ms-scrollbar-thumb-bg-hover` - Thumb hover color
  - `--ms-scrollbar-thumb-border-radius` - Thumb border radius
  - Applied to `.ms__dropdown` and `.ms__selected-popover-body`

- **Option State Text Colors** - Complete color control for all option states
  - `--ms-option-color-hover` - Text color on hover
  - `--ms-option-color-focused` - Text color when focused (keyboard navigation)
  - `--ms-option-color-selected` - Text color when selected
  - `--ms-option-color-selected-hover` - Text color when hovering over selected option
  - `--ms-option-color-matched` - Text color for search matches (navigate mode)
  - Ensures proper contrast when background colors change (e.g., dark bg + white text)

- **Input Border Theming** - `--ms-input-border-style` now fully themeable
  - Full shorthand property: `1px solid #color`
  - Can be set per-theme for consistent styling

- **Toggle Icon Theming** - `--ms-toggle-icon-color` for dropdown arrow customization

- **10px-Based Sizing System** - Migrated to `--ms-rem` variable system for scalable sizing
  - New base variable `--ms-rem: 10px` enables proportional scaling across the component
  - All sizing values now use `calc(X * var(--ms-rem))` format internally
  - Input heights updated to Pure Admin standard: xs=31px, sm=33px, md=35px, lg=38px, xl=41px
  - Set `--ms-rem: 1rem` for Pure Admin integration (inherits from `html { font-size: 10px }`)
  - Set `--ms-rem: 12px` to scale all sizes up 20%
  - Maintains backward compatibility - default output unchanged (10px base = same pixel values)
  - Converted: padding, border-radius, font sizes, typography scale, input size variants, layout dimensions, checkbox sizing

### Fixed

- **Theme Examples** - Fixed all CSS variable prefixes from `--ml-*` to `--ms-*`
- **Badge Background Variable** - Fixed themes using wrong variable (`--ms-badge-bg` → `--ms-badge-text-bg`)
- **Selected Option Hover** - Fixed text becoming unreadable when hovering over selected options in themed modes (black-on-black in Sharp theme)
- **CSS Build Warning** - Fixed missing semicolon causing SCSS comments to leak into compiled CSS

### Changed

- **Default Checkbox Appearance** - More visible default styling with white background and darker border for better visibility
- **Theme Examples** - All 7 themes updated with comprehensive styling:
  - Dark Mode, Neon, Audi, Rounded, Sharp/Minimal, Material, Glass
  - Each theme now includes: input, dropdown, options, badges, checkboxes, scrollbar styling

## [1.2.0] - PUBLISHED - 2025-01-27

### Changed

- **10px-Based Sizing System** - Migrated to `--ms-rem` variable system for scalable sizing
  - New base variable `--ms-rem: 10px` enables proportional scaling across the component
  - All sizing values now use `calc(X * var(--ms-rem))` format internally
  - Input heights updated to Pure Admin standard: xs=31px, sm=33px, md=35px, lg=38px, xl=41px
  - Set `--ms-rem: 1rem` for Pure Admin integration (inherits from `html { font-size: 10px }`)
  - Set `--ms-rem: 12px` to scale all sizes up 20%
  - Maintains backward compatibility - default output unchanged (10px base = same pixel values)
  - Converted: padding, border-radius, font sizes, typography scale, input size variants, layout dimensions, checkbox sizing

## [1.2.0] - PUBLISHED - 2025-01-27

### Added

- **Input Size Attribute**: New `input-size` attribute for controlling input field dimensions
  - Supports 5-level scale: `xs`, `sm`, `md` (default), `lg`, `xl`
  - Consistent with web-daterangepicker sizing attributes
  - CSS classes: `.ms__input--xs`, `.ms__input--sm`, `.ms__input--lg`, `.ms__input--xl`
  - CSS variables for each size: `--ms-input-size-{size}-font`, `--ms-input-size-{size}-padding-v`, `--ms-input-size-{size}-padding-h`, `--ms-input-size-{size}-height`
  - JavaScript API: `element.inputSize = 'lg'`
  - Attribute change doesn't re-initialize picker (performance optimization)

## [1.1.0] - PUBLISHED - 2025-01-26

### Added
- **Standardized Checkbox Margins** - All 4 checkbox margins now controllable via CSS variables
  - Added `--ms-checkbox-margin-right`, `--ms-checkbox-margin-bottom`, `--ms-checkbox-margin-left` CSS variables
  - Complements existing `--ms-checkbox-margin-top` for complete margin control
  - Overrides browser default checkbox margins for consistent cross-browser appearance
  - All new margins default to `0` (horizontal/bottom spacing handled by flexbox gap)
  - Allows fine-tuned checkbox positioning for custom layouts
  - Defined in `src/scss/_variables.scss`, `src/scss/_css-variables.scss`, and `src/scss/_options.scss`
- **Custom Group Label Rendering** - New `renderGroupLabelContentCallback` for customizing group headers
  - Signature: `renderGroupLabelContentCallback(groupName: string) => string | HTMLElement`
  - Keeps standard `.ms__group-label` wrapper, replaces content inside
  - Supports HTML strings and HTMLElement returns
  - Use cases: capitalize group names, add icons/emojis, HTML formatting, i18n translation
  - Example in `examples-classic.html` showing uppercase + emoji formatting
  - Follows same naming convention as web-daterangepicker (`render*ContentCallback` = content only)
- **Initial Options + Async Search Example** - Added comprehensive example in `examples-classic.html`
  - Demonstrates "favorites + full search" pattern (show 5 most used items initially, search all on typing)
  - Security Groups example with 20 total items, showing 5 most used by default
  - Uses `keep-options-on-search="true"` + `min-search-length="2"` configuration
  - Simulated 400ms API delay for realistic async behavior
  - Perfect for enterprise scenarios: popular/recent items first, full database search on demand

### Fixed
- **Examples - Style Tag Rendering** - Fixed CSS appearing as plain text in `examples-templating.html`
  - Root cause: Premature `</style>` closing tag on line 14 left CSS rules (lines 15-156) outside style block
  - All page-specific CSS now properly enclosed in `<style>` tag
- **Examples - Priority Badge Styling** - Fixed priority-based badge colors not displaying in examples 2 and 11
  - Root cause: Using SCSS variable names (`--ml-badge-text-bg`) instead of CSS custom properties (`--ms-badge-text-background`)
  - SCSS variables compile to static values and cannot be overridden at runtime via `customStylesCallback`
  - Fixed in example 2 (Products): Budget/Mid-Range/Premium badges now show correct colors
  - Fixed in example 11 (Priority Badges): Urgent/Important/Normal/Low badges now show correct colors
  - Updated CSS variable names: `--ml-badge-text-bg` → `--ms-badge-text-background`, `--ml-badge-remove-bg` → `--ms-badge-remove-background`
- **Examples - Debug Logging** - Removed console.log statements from example 11 in `examples-templating.html`
  - Removed debug logging from `getBadgeClassCallback` and `getSelectionBadgeClassCallback`
  - Clean console output in production examples

- **CRITICAL: Single-Select Mode Event Values** - Fixed `selectedValues` splitting string values into individual characters
  - Root cause: `Array.from()` was being used on `getValue()` which returns a string in single-select mode
  - When selecting value `"acme"` in single-select, `selectedValues` was `["a", "c", "m", "e"]` instead of `["acme"]`
  - Impact: All single-select mode implementations (cascading selects, dropdowns with `multiple="false"`)
  - Fixed in: `src/web-component.ts` - All 3 event dispatches (`select`, `deselect`, `change`)
  - Solution: Properly wrap single values in array instead of treating string as iterable
  - Multi-select mode was not affected (already returns arrays)
- **Cascading Selects Example** - Fixed cascading dropdowns not working in `examples-new-api.html`
  - Root cause: Initialization code was outside `customElements.whenDefined()` block, running before components were ready
  - Moved all cascade initialization logic inside `whenDefined()` callback
  - HTML attributes now properly set: `value-member="value"` and `display-value-member="label"`
  - Organization → Business Unit → Department cascade now works correctly
- **Form Integration - Array Format** - Fixed array format only capturing last selected item in `examples-new-api.html`
  - Root cause: `Object.fromEntries(formData)` loses duplicate keys when multiple inputs share same name
  - Solution: Manual FormData iteration to properly handle array values (e.g., `tags[]`, `tags[]`, `tags[]`)
  - Array format now correctly captures all selected items, not just the last one
- **Debug Logging** - Removed all development console.log statements flooding browser console
  - Removed 24 debug statements from `src/multiselect.ts` (action button rendering logs)
  - Removed debug statements from `examples-new-api.html` (cascade debugging)
  - Production builds now have clean console output

### Changed
- **Examples - Improved Layouts** - Enhanced visual alignment in `examples-templating.html` custom rendering examples
  - Example 1 (Frameworks): Converted to CSS Grid layout with 3 columns (icon | content | stars)
    - Icon and star count span 2 rows and are vertically centered
    - Star counts always aligned in same column regardless of content length
  - Example 2 (Products): Changed `align-items: start` to `align-items: center` for vertically centered product icons
  - Example 3 (Articles): Converted to CSS Grid with 2 columns (icon | content), icon spans 3 rows and is vertically centered
  - Example 4 (Jobs): Converted to CSS Grid with 2 columns (icon | content), icon spans 3 rows and is vertically centered
  - Result: All option icons now properly centered in the middle of multi-line content
- **Showcase Property Names** - Corrected all property names in showcase examples to match actual API
  - **Display Modes page** (`display-modes/+page.svelte`):
    - `pills-display-mode` → `badges-display-mode` (all instances)
    - `pills-position` → `badges-position` (all instances)
    - `pills-threshold` → `badges-threshold` (all instances)
    - Updated documentation table to reflect correct property names
  - **Advanced Features page** (`advanced-features/+page.svelte`):
    - `pills-threshold` → `badges-threshold` (6 instances)
    - `pills-threshold-mode` → `badges-threshold-mode` (6 instances)
    - `pills-max-visible` → `badges-max-visible` (4 instances)
    - `enable-pill-tooltips` → `enable-badge-tooltips` (5 instances)
    - `pill-tooltip-placement` → `badge-tooltip-placement` (4 instances)
    - `getPillTooltipCallback` → `getBadgeTooltipCallback` (4 instances)
    - Updated all user-facing documentation text from "pill/pills" to "badge/badges" for consistency
  - Fixed duplicate variable binding in Compare section causing first example to have no data
  - Improved Compare section threshold: reduced from 4 to 2 items for easier demonstration
  - Impact: All previously broken examples (Count Mode Only, Compact Mode, None Mode) now work correctly

## [1.0.0] - PUBLISHED - 2025-11-20

### Changed
- **Window API Migration** - Switched to standard `window.components` pattern
  - Changed from `window.keenmate.multiselect` to `window.components['web-multiselect']`
  - Added `logging` object with all logging methods (enableLogging, disableLogging, setLogLevel, setCategoryLevel)
  - Added `getCategories()` method to list available logging categories
  - Migration: Replace `window.keenmate.multiselect` with `window.components['web-multiselect']`
  - This is a **breaking change** for code using the global window API

- **Logging System Refactored** - Simplified to match standard pattern from svelte-spa-router
  - Category names now hierarchical: `MULTISELECT:INIT`, `MULTISELECT:DATA`, `MULTISELECT:UI`, `MULTISELECT:INTERACTION`
  - `setCategoryLevel()` now accepts any string (not hardcoded enum) for dynamic category control
  - Simplified internal implementation - removed unnecessary complexity
  - Migration: Update category names: `'UI'` → `'MULTISELECT:UI'`, `'DATA'` → `'MULTISELECT:DATA'`, etc.
  - This is a **breaking change** - existing `setCategoryLevel()` calls must use new category names

- **Class Renaming** - Renamed base class for better branding alignment
  - Renamed `PureMultiSelect` to `WebMultiSelect` to align with package name `@keenmate/web-multiselect`
  - Updated all imports, exports, and documentation
  - Migration: Replace `import { PureMultiSelect }` with `import { WebMultiSelect }`
  - This is a **breaking change** - existing code using `PureMultiSelect` must be updated

### Added
- **Custom Rendering Callbacks** - Full control over how options, badges, and selected items are displayed
  - `renderOptionContentCallback(item, context)` - Customize dropdown option content with HTML or HTMLElement
    - Context provides: `{ index, isSelected, isFocused, isMatched, isDisabled }`
    - Replaces default icon + title + subtitle rendering while keeping wrapper structure
    - Virtual scroll compatible (content must fit within `optionHeight`)
  - `renderBadgeContentCallback(item, context)` - Customize badge (selected item) content with HTML or HTMLElement
    - Context provides: `{ displayMode, isInPopover }`
    - Can render different content based on where badge appears (main area vs popover)
    - Works across all display modes (pills, partial, compact) and popover
  - `renderSelectedContentCallback(item)` - Customize selected value text in single-select mode (plain text)
    - Determines what text shows in input field when closed
    - Separate from dropdown display text for maximum flexibility
  - All callbacks can return HTML strings (for performance) or HTMLElement objects (for convenience)
  - Maintains component structure and functionality (event handling, tooltips, remove buttons)
  - Falls back to existing callbacks (`getBadgeDisplayCallback`, `getDisplayValueCallback`) when not provided
  - Full TypeScript support with `OptionContentRenderContext` and `BadgeContentRenderContext` interfaces
- **Checkbox Control and Advanced Layouts** - Fine-grained control over checkbox appearance and positioning
  - `checkbox-align` attribute - Control checkbox vertical alignment: `'top'` (default), `'center'`, or `'bottom'`
    - Useful when custom content varies in height or uses multi-line layouts
    - CSS custom property: `--ml-checkbox-align` (flex-start, center, flex-end)
  - `--ml-checkbox-size` CSS variable - Control checkbox width/height (default: 16px)
  - `--ml-checkbox-scale` CSS variable - Scale checkbox larger/smaller while maintaining proportions (default: 1)
    - Example: `--ml-checkbox-scale: 1.5` for 50% larger checkbox
    - Scaled from top-left origin to prevent layout shifts
  - SCSS variables: `$ml-checkbox-size` and `$ml-checkbox-scale` for build-time customization
  - Works seamlessly with custom rendering callbacks for advanced layouts
  - Full support for CSS Grid and Flexbox layouts in custom option content
  - Added 3 advanced layout examples in `examples-templating.html`:
    - CSS Grid layout with center-aligned checkboxes
    - Flexbox multi-column layout with top-aligned checkboxes
    - Large checkbox scale (1.5×) demonstration
- **Custom Badge CSS Classes** - Add semantic styling to badges based on item data
  - `getBadgeClassCallback(item)` - Return custom CSS class(es) to apply to badges
    - Returns string (single class) or array of strings (multiple classes)
    - Classes added to badge's base `.ml__badge` element
    - Enables semantic color-coding (priority levels, status, categories, etc.)
  - Works across all badge rendering locations (main area, partial mode, popover)
  - Style badges using CSS variables (e.g., `--ml-badge-text-bg`, `--ml-badge-text-color`, `--ml-badge-remove-bg`)
  - Example use case: Color-code tasks by priority (red for urgent, yellow for important, green for low)
  - Added priority-based badge styling example in `examples-templating.html`
- **Shadow DOM CSS Injection** - Solve Shadow DOM CSS isolation for custom styling
  - `customStylesCallback()` - Inject custom CSS directly into Shadow DOM
    - Returns CSS string (not HTML) with style rules
    - Styles injected on component initialization
    - Can be updated dynamically - new styles replace old ones
    - Required for styling custom classes from `getBadgeClassCallback` or custom rendering callbacks
  - Solves Shadow DOM barrier: page CSS cannot reach shadow elements
  - Pattern follows `web-daterangepicker` implementation for consistency across Keenmate components
  - Works with all custom classes (pills, options, any shadow DOM elements)
  - Example: Inject `.badge-urgent { --ml-badge-text-bg: #fee2e2; }` to style priority-based badges
- **Separate Callbacks for Badges vs. Selected Items Popover** - Dedicated callbacks for different rendering contexts
  - `renderSelectedItemContentCallback(item)` - Custom renderer for selected items in the popover
    - Separate from `renderBadgeContentCallback` which renders badges in main area
    - Enables different rendering: compact badges in main area, detailed content in popover
    - Falls back to `renderBadgeContentCallback` if not defined
  - `getSelectedItemClassCallback(item)` - Add custom CSS classes to selected items in popover
    - Separate from `getBadgeClassCallback` which adds classes to badges in main area
    - Returns string (single class) or array of strings (multiple classes)
    - Falls back to `getBadgeClassCallback` if not defined
  - Design rationale: Selection box popover has more space for grandiose/detailed styling
  - Users can assign the same function to both callbacks if identical rendering is desired
  - Updated Example #11 to demonstrate separate callbacks for compact badges vs. detailed popover items

## [1.0.0-rc11] - 2025-11-13

### Added
- **Unified BadgeCounter Styling** - Created `.ml__badge--indicator` modifier class for consistent gray styling across all informational badges
  - Applies to "+ X more" badges (partial mode), "X selected" badges (count mode), and compact mode display badges
  - Deep gray appearance (`$ml-color-neutral-base` background, `$ml-color-neutral-dark` remove button) to distinguish from blue data badges
  - New SCSS variables: `$ml-badge-counter-bg`, `$ml-badge-counter-text-bg`, `$ml-badge-counter-text-color`, `$ml-badge-counter-remove-bg`, `$ml-badge-counter-remove-color`, `$ml-badge-counter-remove-bg-hover`
  - New CSS custom properties for runtime customization: `--ml-badge-indicator-*`
  - Consistent badge structure (`.ml__badge > .ml__badge-text + .ml__badge-remove`) across all display modes

### Changed
- **Refactored Compact/Count Mode HTML Structure** - Migrated from custom `.ml__count-badge-wrapper` to standard `.ml__badge--indicator` structure
  - Compact mode now uses `.ml__badge.ml__badge--indicator` instead of `.ml__count-badge-wrapper > .ml__count-text + .ml__count-clear`
  - Count mode now uses `.ml__badge.ml__badge--indicator` instead of `.ml__count-badge-wrapper > .ml__count-text + .ml__count-clear`
  - Updated event handlers to use `data-action` attributes (`show-selected`, `clear-count`) instead of old CSS class selectors
  - Container class changed from `.ml__count-display` to `.ml__badges` for consistency
- **Simplified `.ml__badge--more` Styling** - Removed duplicate background/hover styles, now inherits from `.ml__badge--indicator`
  - `.ml__badge--more` now only adds `cursor: pointer`, all visual styling comes from `.ml__badge--indicator`

### Fixed
- **Visual Inconsistency Between Display Modes** - Indicator badges ("+3 more", "5 selected", etc.) now have consistent gray styling across all modes instead of varying appearances

## [1.0.0-rc10] - 2025-11-13

### Fixed
- **Build/Publish Scripts** - Fixed circular dependency causing infinite loop during npm publish
  - Removed `publish` and `publish:dry` scripts from package.json that conflicted with npm lifecycle hooks
  - Makefile now handles full build and publish workflow directly
  - `make publish-dry` and `make publish` now work correctly without looping

## [1.0.0-rc09] - 2025-11-13

### Added
- **Virtual Scrolling for Selected Items Popover** - Handle massive selections (15,000+ items) with instant performance
  - Automatically activates when 100+ items are selected
  - Requires count badge setup: `badges-threshold="4"` + `badges-threshold-mode="count"` + `show-count-badge="true"`
  - Click the count badge to open popover with virtual scrolling
  - New `badge-height` attribute (default: 36px) - configurable height for badges in virtual scroll mode
  - Consistent 4px gap between badges (matches standard mode)
  - Same VirtualScroll implementation as dropdown for consistency
  - Performance: Renders only ~20-30 visible badges instead of all 15,000
- **`badges-display-mode="none"`** - New minimal display mode showing no badges/count in input area
  - Perfect for extremely space-constrained layouts
  - Typically combined with `show-count-badge="true"` to show only `[X]` indicator
  - No callbacks invoked (no display to render)
  - Badges container is empty and hidden via CSS
- **Proper `badges-display-mode="compact"` Implementation** - Shows first selected item + count in a single removable badge
  - Format: `[JavaScript (+2 more) | x]`
  - Uses `getBadgeDisplayCallback` for first item text (respects badge callback)
  - Uses `getCounterCallback(count, remainingCount)` for count text
  - Single X button clears ALL selections
  - Entire badge clickable to show selected items popover
  - Automatically shows next item when selections change
- **Comprehensive Callback Behavior Documentation** - Added detailed showcase documentation
  - When `getBadgeDisplayCallback` is invoked for each display mode
  - When `getCounterCallback` is invoked with `moreCount` parameter vs without
  - Clarified that count badge `[X]` is independent and works with all modes
  - Added quick reference tables showing what's displayed and which callbacks are used

### Fixed
- **Popover Virtual Scroll Display Issues** - Fixed multiple CSS and layout problems
  - Fixed parent container using `display: flex` which constrained child scrolling
  - Fixed body container `display: flex` and `max-height` preventing wrapper expansion
  - Solution: Apply `display: block` and `max-height: none` on both parent and body in virtual mode
  - Removed `max-height` from inline styles to allow 540,000px wrapper height
  - Now matches dropdown pattern exactly: parent doesn't constrain, child handles scrolling
- **Consistent Badge Heights** - Badges now have same height (36px) and spacing (4px) in virtual mode
  - Initially had mismatch: standard mode 24px, virtual mode was inconsistent
  - Now uses configurable `badge-height` attribute with 36px default
  - Gap properly included in itemHeight calculation (36px badge + 4px gap = 40px total)
- **`badges-display-mode="compact"` Implementation** - Was previously identical to 'count' mode (now properly implemented)
  - Previously fell through to count mode rendering
  - Now shows first item + count in a single badge as intended

### Changed
- **Count Badge Independence** - Clarified that `show-count-badge="true"` works independently with ALL display modes
  - Can be combined with any mode: badges, count, compact, partial, or none
  - Not affected by any callbacks - always shows just the number `[X]`
- **Classic Examples Reorganization** - Reorganized "Display Modes" section in `examples-classic.html`
  - Split into 4 clear categories: Basic Modes, Mode + Badge Combinations, Threshold Auto-Switching, and i18n
  - Each mode shown exactly once with clear labels and descriptions
  - Added all 5 basic modes including new 'none' mode
  - Better organization for understanding display mode options

## [1.0.0-rc08] - 2025-11-12

### Added
- **Virtual Scrolling** - Efficient rendering for large datasets (1,000+ items)
  - Renders only visible items (~30) instead of entire dataset for instant performance
  - Auto-activates at 100+ items (configurable via `virtual-scroll-threshold`)
  - Opt-in feature via `enable-virtual-scroll="true"` attribute
  - Fixed item height (50px default, configurable via `option-height`)
  - Configurable buffer size for smooth scrolling (default: 10 items above/below viewport)
  - Performance improvements: 25× faster dropdown opening (750ms → 30ms), 13-33× faster search (200-500ms → 15ms)
  - Memory reduction: 99.8% less DOM (7.5 MB → 15 KB for 15,000 items)
  - Full keyboard navigation support (arrows, Page Up/Down, Home/End)
  - Full mouse wheel scrolling support
  - New dedicated VirtualScroll class in `src/virtual-scroll.ts`
  - New performance demo: `examples-performance.html` with 15,000 random options
  - Limitation: Groups disabled in virtual scroll mode (falls back to standard rendering)

### Fixed
- **Mouse Wheel Scrolling in Virtual Scroll** - Fixed wheel events not triggering scroll
  - Root cause: Dropdown's wheel event handler was calling `stopPropagation()` on all wheel events
  - Solution: Skip dropdown's wheel handler when virtual scroll is active
  - Mouse wheel now works smoothly alongside drag scrollbar and keyboard navigation

## [1.0.0-rc07] - 2025-11-12

### Documentation
- Updated README with hybrid search documentation and API reference
- Added `beforeSearchCallback` to Properties section
- Added `keep-options-on-search` to Attributes table
- Fixed import path for logging utilities - import from main package instead of `/logger` subpath

## [1.0.0-rc06] - 2025-11-11

### Added
- **Hybrid Static + Dynamic Search** - Display initial "popular" items while supporting async database search
  - New `isKeepOptionsOnSearch` option (default: `true`) - Keeps initial options visible when searchCallback is active
  - Shows initial options when dropdown opens, below min search length, or search is cleared
  - Perfect for showing top 10 popular items, then switching to full database search
  - Works seamlessly with existing `searchCallback` - no breaking changes
- **Search Pre-Processing** - New `beforeSearchCallback` to transform or block search requests
  - Transform search terms (e.g., accent removal: "café" → "cafe")
  - Validate/sanitize user input before calling API
  - Block search by returning `null` (useful for preventing searches below certain criteria)
  - Use cases: accent removal, trimming whitespace, blocking profanity, custom validation
- **Categorized Logging System** - Professional logging infrastructure using loglevel library
  - 4 log categories: INIT (initialization), DATA (async loading), UI (rendering), INTERACTION (user events)
  - Color-coded console output with millisecond-precision timestamps
  - Runtime enable/disable controls - silent by default for production
  - Category-specific filtering (e.g., debug only UI operations)
  - Exported utilities: `enableLogging()`, `setLogLevel()`, `setCategoryLevel()`, `disableLogging()`
  - New examples page: `examples-logging.html` with interactive logging demos
- **CSS Custom Properties at :host** - All 150+ SCSS variables now exposed as CSS custom properties
  - Inspectable in browser DevTools at the `:host` level
  - Easy runtime customization via JavaScript or CSS
  - Full Shadow DOM compatibility with proper inheritance
  - New file: `src/scss/_css-variables.scss` (360 lines)
  - Added "Inspecting Variables in DevTools" section to README

### Fixed
- **Badge Close Button Icon** - Fixed missing "×" symbol in badge remove buttons
  - Root cause: CSS `content` property requires quoted strings, SCSS interpolation was stripping quotes
  - Fixed `--ml-icon-remove` and `--ml-icon-clear` to preserve quotes: `"#{$variable}"`
  - Close buttons now display properly with visible "×" symbol

### Changed
- **Logging Implementation** - Migrated from inline custom logger to loglevel library (~1KB)
  - Vendored loglevel and loglevel-plugin-prefix for bundler compatibility
  - Converted UMD modules to pure ESM to work with Vite/Rollup tree-shaking
  - All ~45 log calls categorized and updated with structured logging
  - Backward compatible - logging is silent by default

### Documentation
- Added `LOGGING_MIGRATION.md` documenting the logging system migration
- Updated `README.md` with CSS variables inspection guide
- Added comprehensive examples in `examples-logging.html` demonstrating all logging features
- Added Example 3: Hybrid Search with accent removal demonstration

## [1.0.0-rc05] - 2025-11-10

### Added
- **Badge Display Customization** - New `getBadgeDisplayCallback` property to customize badge text independently from dropdown display
  - Allows showing different text in badges vs dropdown (e.g., "John Doe" in badge, "John Doe (john@example.com)" in dropdown)
  - Falls back to standard display value if not provided
  - Useful for showing concise text in badges while keeping detailed information in dropdown
  - Applied to all badge rendering locations: badges mode, partial mode, selected popover, and tooltips

### Fixed
- **RTL Detection in Shadow DOM** - Fixed RTL mode not being detected when using web components
  - Root cause: Shadow DOM prevents direct access to host element's `dir` attribute
  - Solution: Check `shadowRoot.host` element for `dir="rtl"` attribute
  - RTL styles now properly apply when `dir="rtl"` is set on `<multi-select>` element
- **Input Toggle Behavior** - Fixed dropdown not properly toggling when clicking input field
  - Added proper open/close toggle logic on mousedown event
  - Fixed issue where dropdown couldn't be reopened after first close (focus event conflict)
  - Dropdown now properly toggles: open → close → open → close indefinitely
- **Input Cursor** - Added `cursor: pointer` to input field for better UX indication
- **Left Badges Alignment** - Fixed left-positioned badges appearing at far left edge instead of close to input
  - Changed from `justify-content: flex-start` to `flex-end` so badges appear immediately before input

## [1.0.0-rc04] - 2025-11-09

### Added
- **RTL (Right-to-Left) Language Support** - Full support for Arabic, Hebrew, Persian, Urdu, and other RTL languages
  - Auto-detection from `dir="rtl"` attribute on component or any ancestor element
  - Complete UI mirroring: toggle icon, text alignment, badges, dropdown, badges
  - Logical position mirroring: `badges-position="left"` becomes physically right in RTL (and vice versa)
  - Badges remove buttons flip to left side in RTL mode
  - All text content properly right-aligned with correct text direction
  - New RTL showcase page in `/examples/rtl` with Arabic and Hebrew examples
  - New SCSS file `_rtl.scss` with comprehensive RTL styles

### Fixed
- **Badges Positioning** - Fixed `badges-position` attribute not working (pills were always below input)
  - Root cause: Missing `ml-wrapper` flex container in DOM structure
  - Added wrapper div with `ml-wrapper` class and `--inline` modifier for left/right positioning
  - Badges now correctly position based on `badges-position` attribute (top, bottom, left, right)
  - Fixed right-positioned badges alignment: changed from `flex-end` to `flex-start` so badges appear immediately after input instead of at far right edge
- **Badges Spacing** - Reduced left/right badges margin from 0.5rem to 0.25rem for better spacing next to input

## [1.0.0-rc03] - 2025-11-09

### Fixed
- **SSR Compatibility** - Fixed "HTMLElement is not defined" error in Server-Side Rendering environments
  - Added HTMLElement stub for safe module imports in Node.js SSR contexts (SvelteKit, Next.js, Nuxt, etc.)
  - Component remains client-side only but module can now be safely imported during SSR
  - Added browser environment checks around all `customElements` API calls
  - No special client-side wrappers or dynamic imports required

## [1.0.0-rc02] - Previous Release

### Added

#### Badge Tooltips
- **`enable-badge-tooltips` attribute** - Enable tooltips on selected item badges
- **`badge-tooltip-placement` attribute** - Control tooltip position ('top', 'bottom', 'left', 'right')
- **`badge-tooltip-delay` attribute** - Customize tooltip show delay (default: 300ms, previously 500ms)
- **`badge-tooltip-offset` attribute** - Control distance between badge and tooltip (default: 8px)
- **`getBadgeTooltipCallback` property** - Custom callback for tooltip content
- **Separate tooltips** for badge text vs remove button to prevent overlap
- **Floating UI integration** with `strategy: 'fixed'` for proper Shadow DOM positioning
- Tooltips automatically clean up on component updates

#### Display Mode Enhancements
- **Enhanced `getCounterCallback`** - Now supports optional `moreCount` parameter for i18n/pluralization
  - When `moreCount` is provided: Used for "+X more" badge in partial mode
  - When `moreCount` is undefined: Used for total count display in count mode
  - Enables unified i18n handling: `(count: number, moreCount?: number) => string`

#### Flexible Data Handling (Major Feature)
- **Generic Type Support**: Component now supports `WebMultiSelect<T>` and `MultiSelectElement<T>` for any data structure
- **Member/Callback Pattern** (following svelte-treeview):
  - `valueMember` / `getValueCallback` - Extract unique ID from items
  - `displayValueMember` / `getDisplayValueCallback` - Extract display text
  - `searchValueMember` / `getSearchValueCallback` - Extract searchable text
  - `iconMember` / `getIconCallback` - Extract icon/emoji
  - `subtitleMember` / `getSubtitleCallback` - Extract subtitle/description
  - `groupMember` / `getGroupCallback` - Extract group name
  - `disabledMember` / `getDisabledCallback` - Determine if item is disabled
- **Auto-detection** for `[key, value]` tuple arrays
- **7 extraction methods** in core class for data abstraction

#### Form Integration
- **`name` attribute** - HTML form field name/ID for hidden input generation
- **`formValueFormat` property** - Choose format: `'json'` (default), `'csv'`, or `'array'`
  - `json`: `["val1","val2","val3"]`
  - `csv`: `val1,val2,val3`
  - `array`: Multiple `<input name="field[]">` elements
- **`getFormValueCallback`** - Custom callback for form value formatting
- **Automatic hidden input management** - Updates on selection changes

#### New Public API
- **`selectedValue` property** - Get selected value(s) (mode-dependent: single value or array)
- **`selectedItem` property** - Get first selected item object
- **`getValue()` method** - Get form-ready value (mode-dependent return type)
- **Enhanced `setSelected()`** - Now accepts `(string | number)[]` for flexibility

#### SCSS Improvements
- **MIT License**: Added formal LICENSE file with copyright notice and terms
- **Component-Specific Semantic Variables**: Added 125+ SCSS semantic variables
  - Input component, toggle icon, count badge, hint, dropdown
  - Actions, buttons, options, groups, empty states
  - Badges, count display, badge elements, selected popover
- Comprehensive API documentation for all semantic variables

### Changed

#### Tooltip Improvements
- **Default tooltip delay reduced** from 500ms to 300ms for faster response
- **Tooltip attachment** now targets badge text element instead of entire badge to prevent overlap with remove button

#### Breaking Changes - Data Handling
- **Internal property names** now use `is` prefix for booleans:
  - `multiple` → `isMultipleEnabled`
  - `allowGroups` → `isGroupsAllowed`
  - `allowSelectAll` → `isSelectAllAllowed`
  - `showCheckboxes` → `isCheckboxesShown`
  - `closeOnSelect` → `isCloseOnSelect`
  - `lockPlacement` → `isPlacementLocked`
  - `enableSearch` → `isSearchEnabled`
  - `allowAddNew` → `isAddNewAllowed`
  - `showCountBadge` → `isCountBadgeShown`
  - `stickyActions` → `isActionsSticky`
  - `allowClearAll` → `isClearAllAllowed`
- **External API** (HTML attributes) still uses familiar names (`multiple`, `allow-groups`, etc.)
- **Event detail structure** updated:
  - `selectedValues` now returns `(string | number)[]` instead of `string[]`
  - Generic type `MultiSelectEventDetail<T>` for type safety

#### Breaking Changes - SCSS
- Refactored all component styles to use semantic variables
- All SCSS variables now consistently use `$ml-` prefix

### Fixed

#### Critical Bug Fixes
- **Selection with numeric values** - Fixed type mismatch bug where options with numeric IDs couldn't be selected
  - Root cause: HTML data attributes are strings, but Map keys were using original types (numbers)
  - Solution: Normalized all internal Map/Set keys to strings while preserving original types in public API
  - Affected: `selectOption()`, `deselectOption()`, `toggleOption()`, `renderOption()`, and all selection tracking
- **Form integration with Shadow DOM** - Fixed hidden inputs not being accessible to FormData
  - Root cause: Hidden inputs were created inside Shadow DOM where FormData cannot access them
  - Solution: Added `hostElement` config option to append hidden inputs to light DOM (web component host)
  - All form formats (json, csv, array) now work correctly with standard HTML forms
- **Option lookup in async search** - Fixed `opt.value` direct property access on generic type `T`
  - Changed to use `getItemValue(opt)` for proper value extraction

#### Example Files
- **New API Examples** (`examples-new-api.html`) - Created comprehensive examples showcasing:
  - Custom object structures with member properties
  - [key, value] tuple arrays with auto-detection
  - Callback patterns for complex logic
  - Form integration with all 3 formats (JSON, CSV, array)
  - Mode-dependent getValue() API
  - Async search with GitHub API (with graceful fallback to mock data)
  - Simulated product search with 300ms delay
  - Country search with flag emojis
- **Classic Examples** (`examples-classic.html`) - Fixed all examples showing `[N/A]`
  - Added missing `value-member`, `display-value-member`, `icon-member`, `subtitle-member` attributes
  - Added async search examples (GitHub users, products)
- **Landing Page** (`index.html`) - Created navigation page with cards linking to example sets
- **Error Display** - Async search examples now show user-friendly error messages in dropdown:
  - ⚠️ GitHub API Rate Limit - Showing Mock Data
  - ⚠️ Invalid API Response - Showing Mock Data
  - ⚠️ Network Error - Showing Mock Data
  - Error messages appear as disabled options at top of results

### Benefits
- **Framework Consistency**: Matches svelte-treeview patterns across Keenmate components
- **Maximum Flexibility**: Works with any data structure (custom objects, tuples, existing APIs)
- **Form Integration**: Seamless HTML form submission support
- **Type Safety**: Full TypeScript support with generics
- **No Conflicts**: All variables prefixed with `$ml-` to prevent framework collisions
- **Easy Customization**: Semantic variables like `$ml-action-btn-border: none;`
- **Mode-Aware API**: `getValue()` returns appropriate type based on single/multi-select mode

## [1.0.0-rc01] - Previous Release

Initial release candidate with core multiselect functionality.
