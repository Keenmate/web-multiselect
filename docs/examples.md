# Examples & cookbook

Working examples and recipes for `@keenmate/web-multiselect`. For the runnable demos, open any of the HTML files at the package root:

| File | What it shows |
|------|---------------|
| [`examples-basic.html`](../examples-basic.html) | Basic usage — declarative markup, single/multi, keyboard nav, search modes, RTL |
| [`examples-data-api.html`](../examples-data-api.html) | Data feeding (objects, tuples, callbacks, async, cascading) + public API, forms, events |
| [`examples-custom-rendering.html`](../examples-custom-rendering.html) | Custom rendering callbacks |
| [`examples-action-buttons.html`](../examples-action-buttons.html) | Select All / Clear All / custom actions |
| [`examples-localization.html`](../examples-localization.html) | Localization — `labels`, page dictionary, `translateCallback`, twins, `locale`, `shouldEscapeLabels` |
| [`examples-theming.html`](../examples-theming.html) | Full `--ms-*` theming surface |
| [`examples-positioning.html`](../examples-positioning.html) | Floating UI positioning edge cases |
| [`examples-virtual-scrolling.html`](../examples-virtual-scrolling.html) | Virtual scroll with 15,000 items |
| [`examples-logging.html`](../examples-logging.html) | Debug logging |

## Rich content with icons

Icons support multiple formats — emojis, SVG markup, Font Awesome, images, or any HTML:

```html
<web-multiselect id="frameworks"></web-multiselect>

<script type="module">
  const select = document.getElementById('frameworks');
  select.options = [
    {
      value: 'react',
      label: 'React',
      icon: '⚛️',  // Emoji
      subtitle: 'A JavaScript library for building user interfaces'
    },
    {
      value: 'vue',
      label: 'Vue.js',
      icon: '<svg viewBox="0 0 24 24"><path d="M2 3l10 18L22 3h-4l-6 10.5L6 3H2z"/></svg>',  // SVG
      subtitle: 'The Progressive JavaScript Framework'
    },
    {
      value: 'angular',
      label: 'Angular',
      icon: '<i class="fab fa-angular"></i>',  // Font icon — see Shadow DOM caveat below
      subtitle: 'Platform for building mobile and desktop apps'
    },
    {
      value: 'svelte',
      label: 'Svelte',
      icon: '<img src="svelte-logo.png" alt="Svelte" />',  // Image
      subtitle: 'Cybernetically enhanced web apps'
    }
  ];
</script>
```

### How an icon string is read

Option `icon` / `getIconCallback`, action-button `icon` and ms's own icons (below) go through core `renderIcon`
(one rule for every Keenmate component), first match wins:

1. markup (starts with `<`) → inserted as is;
2. this element's `icons` map (`el.icons[name]`), then the page-wide `window.components.icons`
   (`'web-multiselect.<name>'` before `'<name>'`) → the mapped value is read by the same rules;
3. a built-in name (`check`, `close`, `settings`, `delete`, `search`, … the `--base-icon-*` glyphs) → a masked
   glyph in `currentColor` — no hook sees it;
4. this element's `renderIconCallback(name, ctx)`, then the page-wide `window.components.renderIconCallback` →
   markup, or `null` / `undefined` = not mine (the next step decides);
5. ms's own glyphs (for ms's icon names);
6. class names (`fa-solid fa-flag`, `bi-gear`) → `<i class="ms__icon fa-solid fa-flag" aria-hidden="true">`;
7. anything else (an emoji) → text.

```javascript
// This picker maps its own names; ctx = { component, element, prefix: 'ms', option } (or `item` on an action button).
select.renderIconCallback = (name, ctx) => (name.startsWith('lucide-') ? lucideSvg(name.slice(7)) : null);
// Every component on the page (asked after the element's own hook):
window.components.renderIconCallback = (name) => (name === 'moon' ? moonSvg : null);
```

Changing `icons`, `window.components.icons` or `window.components.renderIconCallback` later repaints the icons
(selection, search and an open dropdown are kept). A class-list icon (step 6) needs the icon font's CSS inside the
shadow root — see below.

### ms's own icons (`icons`)

The glyphs web-multiselect draws itself have names; replace one like a label — per element with the `icons`
property / JSON attribute, or page-wide with `window.components.icons`:

| Name | Where |
|---|---|
| `toggle` | the dropdown chevron (rotated by `--ms-toggle-rotate-closed` / `-open`; a pre-oriented glyph sets both to `0deg`) |
| `clearSelection` | the inline clear ✕ in the field (`show-clear`) |
| `removeItem` | the ✕ on a badge (an item, the "+N more" badge, the count / compact badge) |
| `closePopover` | the ✕ of the selected-items popover (floating and as the phone sheet) |
| `close` | the ✕ of the phone full-screen dropdown sheet (core sheet header; built-in `close` glyph, `--ms-sheet-close-icon`) |
| `clearSearch` | the ✕ in the phone sheet's search field |
| `navigateMode` / `filterMode` | the phone sheet's search-mode toggle (shows the current mode) |
| `prevMatch` / `nextMatch` | the phone sheet's match navigator (rotated like the chevron) |
| `showFullLabel` | the ⓘ on a truncated phone-sheet row |
| `addNew` | the + on the "add new" row |

```html
<web-multiselect icons='{"toggle":"fa-solid fa-caret-down","removeItem":"close"}'></web-multiselect>
<script>
  // Every multiselect on the page (the tag-prefixed key wins over the plain one):
  window.components.icons = { 'web-multiselect.clearSelection': '<svg …>…</svg>' };
</script>
```

Unmapped, each is a glyph masked from its `--ms-icon-*` token (`--ms-icon-chevron`, `--ms-icon-clear`,
`--ms-icon-remove`, …), so re-skinning through the tokens keeps working. The slot sizes whatever replaces it (the
`--ms-*-icon-size` tokens). The checkbox mark (`--ms-icon-check` / `--ms-icon-indeterminate`) is part of the checkbox
drawing, not a named icon.

### Icons in Shadow DOM — SVG vs. font icons

The component renders in **Shadow DOM**, which changes how icons reach it. This applies anywhere you pass icon HTML: option `icon`, badge/option render callbacks, etc. (Action-button `text` is plain text; its `icon` follows the icon rule above.)

| Icon type | Works out of the box? | What's needed |
|---|---|---|
| Emoji (`⚛️`) | ✅ Yes | Nothing |
| Inline SVG (`<svg>…</svg>`) | ✅ Yes | Nothing — markup is self-contained |
| `<img src="…">` | ✅ Yes | Nothing |
| Font icons (Font Awesome, Material, Bootstrap Icons) | ⚠️ Partially | **Two** steps — see below |

**Font icons need two things, because they're font-based:**

1. **The `@font-face` must reach the document.** Chromium does **not** apply a `@font-face` declared *inside* a shadow root, so a shadow-only setup renders the glyphs as empty `□` boxes. An `@import` in the custom CSS (below) takes care of it: core also links each imported stylesheet once in the page `<head>` (shared by every instance, removed when the last one stops importing it). A page that already links the stylesheet itself keeps its own `<link>`; to turn the head link off, set `window.components.shouldHoistImports = false` (or per component type, `window.components['web-multiselect'].shouldHoistImports`).
2. **Inject the icon *class rules* into the Shadow DOM** via `customStyles` / `getCustomStylesCallback` — page CSS doesn't cross the shadow boundary, so `.fas` / `.fa-*::before` must be added inside the component.

```javascript
// The class rules inside the shadow root; core links the same stylesheet in <head> for the @font-face:
select.getCustomStylesCallback = () => `
  @import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css');
`;
// Every picker on the page at once (the page-wide layer):
window.components['web-multiselect'].customStyles =
  "@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css');";
// (Or, to avoid the async @import, inject only the few rules you use:
//   .fa-solid { font-family: "Font Awesome 6 Free"; font-weight: 900; }
//   .fa-check::before { content: "\f00c"; } … )
```

**Recommended: prefer inline SVG icons** (e.g. [Lucide](https://lucide.dev)) for option icons and render callbacks — they render natively in Shadow DOM with **zero** setup, and using `stroke="currentColor"` / `fill="currentColor"` makes them inherit the surrounding text color (dark mode included):

```javascript
const check = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
  style="vertical-align:-3px"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></svg>`;

select.getIconCallback = ({ option }) => option.isDone ? check : '';
```

**Action buttons are the exception:** their `text` and `icon` are inserted as **plain text**, not HTML. Use a glyph or emoji in the `icon` field:

```javascript
select.actionButtons = [
  { action: 'select-all', text: 'Select All', icon: '✓', tooltip: 'Select all' }
];
```

> See [`examples-action-buttons.html`](../examples-action-buttons.html) §AB04 for runnable icon-button demos (Unicode glyphs vs Font Awesome code points).

> ⚠️ **Security:** option `icon` and the render callbacks insert **raw HTML** (action button `text` / `icon` are plain text). Only pass icon markup you control — never untrusted/user-supplied strings. See the [HTML Injection (XSS) notice](#html-injection-xss-notice).

## Grouped options

```javascript
select.options = [
  { value: 'js', label: 'JavaScript', group: 'Frontend' },
  { value: 'ts', label: 'TypeScript', group: 'Frontend' },
  { value: 'python', label: 'Python', group: 'Backend' },
  { value: 'java', label: 'Java', group: 'Backend' }
];
```

## Async data loading

```html
<web-multiselect
  id="async-select"
  min-search-length="2"
  search-debounce="300" labels='{"messages.searching": "Searching…", "messages.noResults": "No products found"}'>
</web-multiselect>

<script type="module">
  const select = document.getElementById('async-select');

  // `signal` aborts when a newer search supersedes this one (or the element is destroyed).
  // Forward it to fetch so the stale request is actually cancelled.
  select.searchCallback = async ({ term, signal }) => {
    const response = await fetch(`/api/products?q=${encodeURIComponent(term)}`, { signal });
    const data = await response.json();
    return data.products;
  };
</script>
```

- `search-debounce="300"` waits 300ms after the last keystroke before calling the API, so a burst of typing makes one request instead of one per character.
- `ctx.signal` (an `AbortSignal`) is optional — callbacks that ignore it still work; their superseded results are discarded, just not network-cancelled.

## Hybrid static + dynamic search

Show popular items initially, then switch to full database search when the user types. Perfect for showing "Top 10" items while supporting comprehensive search:

```html
<web-multiselect
  id="hybrid-select"
  min-search-length="3"
  keep-options-on-search="true">
</web-multiselect>

<script type="module">
  const select = document.getElementById('hybrid-select');

  // Set initial popular items (shown when dropdown opens)
  select.options = [
    { id: 1, name: 'React' },
    { id: 2, name: 'Vue' },
    { id: 3, name: 'Angular' },
    { id: 4, name: 'Svelte' },
    { id: 5, name: 'Solid' }
  ];

  // Pre-process search terms (remove accents, validate, etc.)
  select.beforeSearchCallback = ({ term }) => {
    const normalized = term.normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (normalized.length < 2) return false; // skip the search
    return normalized;
  };

  // Search full database when user types 3+ characters
  select.searchCallback = async ({ term, signal }) => {
    const response = await fetch(`/api/frameworks/search?q=${encodeURIComponent(term)}`, { signal });
    return await response.json();
  };
</script>
```

**How it works:**
1. **Dropdown opens** → shows 5 popular frameworks.
2. **User types "rea"** → calls API, shows all matching results from database.
3. **User clears search** → shows 5 popular frameworks again.
4. **User types "café"** → `beforeSearchCallback` converts to "cafe", then searches.

**Key options:**
- `keep-options-on-search="true"` (default) — keep initial options visible when search is empty/short.
- `beforeSearchCallback` — transform search text (return a string) or skip the search by returning `false`.
- `min-search-length` — minimum characters before triggering search (shows initial options below this).

## Virtual scrolling for large datasets

Handle 10,000+ options with smooth 60fps performance by rendering only visible items:

```html
<web-multiselect
  id="large-dataset"
  enable-virtual-scroll="true"
  virtual-scroll-threshold="100"
  virtual-scroll-item-height="50"
  virtual-scroll-overscan="10"
  search-mode="filter"
  max-height="400px">
</web-multiselect>

<script type="module">
  import '@keenmate/web-multiselect';

  const select = document.getElementById('large-dataset');

  // Generate 15,000 options
  const largeDataset = Array.from({ length: 15000 }, (_, i) => ({
    value: i,
    label: `Item ${i.toString().padStart(5, '0')}`
  }));

  select.options = largeDataset;
</script>
```

**Performance comparison (15,000 items):**

| Metric | Without virtual scroll | With virtual scroll | Improvement |
|--------|------------------------|---------------------|-------------|
| Initial render | 750ms | 30ms | **25× faster** |
| Search keystroke | 200-500ms | 15ms | **13-33× faster** |
| DOM nodes | 15,000 | ~30 | **99.8% reduction** |
| Memory usage | ~7.5 MB | ~15 KB | **500× less** |

**Configuration:**

- `enable-virtual-scroll="true"` — opt-in to virtual scrolling (default: `false`).
- `virtual-scroll-threshold="100"` — auto-activate when this many items are present (default: `100`).
- `virtual-scroll-item-height="50"` — fixed height per option in pixels (default: `50px`).
- `virtual-scroll-overscan="10"` — extra items rendered above/below viewport for smooth scrolling (default: `10`).

**How it works:**

- Only renders ~30 visible items instead of all 15,000 DOM elements.
- Uses absolute positioning with calculated offsets.
- Maintains 10-item buffer zones above/below viewport for smooth scrolling.
- Automatically calculates visible range based on scroll position.
- Works seamlessly with search filtering and selection.

**Requirements / limitations:**

- All options must have the same fixed height (enforced via CSS).
- Groups (`<optgroup>`, `group-member`) work: each group header is a row of the list at the same fixed height; the keyboard skips header rows and `scrollToGroup()` lands on the header.
- Works with both filter and navigate search modes.

**Example with API data:**

```html
<web-multiselect
  id="products"
  enable-virtual-scroll="true"
  search-mode="filter"
  value-member="id"
  display-value-member="name"
  max-height="400px">
</web-multiselect>

<script type="module">
  const select = document.getElementById('products');

  const response = await fetch('/api/products');
  const products = await response.json();

  select.options = products; // Could be 10,000+ items
</script>
```

**Live demo:** [`examples-virtual-scrolling.html`](../examples-virtual-scrolling.html) — working demo with 15,000 randomly generated options.

## Search modes: filter vs navigate

Choose between two search behaviors:

**Filter mode** (default) — hide non-matching options as you type:

```html
<web-multiselect search-mode="filter" id="countries"></web-multiselect>
```

**Navigate mode** — keep all options visible, jump to matches:

```html
<web-multiselect search-mode="navigate" id="states"></web-multiselect>

<script>
  const select = document.getElementById('states');
  select.options = [/* ...50 US states... */];

  // User types "cal" → Jumps to "California", shows all states
  // Matching options are highlighted with left border
</script>
```

**When to use each mode:**

- **Filter mode** — large datasets where narrowing down is essential (product catalogs, user lists, search results).
- **Navigate mode** — quick selection from familiar lists (countries, states, keyboard shortcuts, known options).

**Key differences:**

- Filter mode hides non-matches, navigate mode highlights matches with a left border.
- Navigate mode keeps previous focus if no match is found (type "xyz" → stays on current option).
- Navigate mode only works with local data (automatically falls back to filter mode when using `searchCallback`).
- Both modes respect `beforeSearchCallback` for search term preprocessing (accent removal, validation).
- **Ctrl / ⌘ + ↑ / ↓** (⌘ on Apple, Ctrl elsewhere) jumps between matches only (navigate mode); regular arrows navigate through all items.

## Display modes

Perfect for different use cases and space constraints:

```html
<!-- Badges mode (default) - Show all selections as removable badges -->
<web-multiselect badges-display-mode="badges"></web-multiselect>

<!-- Count mode - Show "X selected" text with clear button -->
<web-multiselect badges-display-mode="count" show-counter="true"></web-multiselect>

<!-- Compact mode - Show first item + count in a single removable badge -->
<web-multiselect badges-display-mode="compact"></web-multiselect>
<!-- Example output: [JavaScript (+2 more) | x] -->

<!-- None mode - No display in badges area (minimal UI) -->
<web-multiselect badges-display-mode="none" show-counter="true"></web-multiselect>
<!-- Only shows [X] badge next to toggle icon -->

<!-- Auto-switch from badges to count at threshold -->
<web-multiselect
  badges-threshold="3"
  badges-threshold-mode="count"
  show-counter="true">
</web-multiselect>

<!-- Partial mode - Show limited badges + "+X more" badge -->
<web-multiselect
  badges-threshold="5"
  badges-threshold-mode="partial"
  max-visible-badge-count="3">
</web-multiselect>
```

**Display mode behavior:**

- **`badges`** (default) — individual removable badges for each selected item. Calls `getBadgeDisplayCallback` for each item.
- **`count`** — shows "X selected" text with clear button. Calls `getCounterCallback({ selectedCount, count })` (else `labels['labels.selectedCount']`, same ctx).
- **`compact`** — shows first item + count in single badge (e.g., "JavaScript (+2 more)"). Calls `getBadgeDisplayCallback({ option: firstItem, … })` and `getCounterCallback({ selectedCount, moreCount, count })` (`count` = `moreCount`).
- **`partial`** — shows first N badges + "+X more" badge. Calls `getBadgeDisplayCallback` for visible items and `getCounterCallback({ selectedCount, moreCount, count })` for badge (`count` = `moreCount`).
- **`none`** — no display in badges area. No callbacks invoked. Use with `show-counter="true"` for minimal UI.

**Badge styling:**

- **Data badges** (selected items like "JavaScript", "Python") — blue styling by default.
- **Badge counters** ("+3 more", "5 selected", compact mode display) — gray styling to distinguish from data.
- Both can be customized via CSS variables (see `--ms-badge-*` and `--ms-badge-counter-*` in [theming.md](./theming.md)).

**Counter (`show-counter="true"`)** — independent feature showing `[X]` next to toggle icon. Works with all display modes. Not affected by callbacks.

## Badge positioning

Control where selected item badges appear relative to the input:

```html
<!-- Badges below input (default) -->
<web-multiselect badges-position="bottom"></web-multiselect>

<!-- Badges above input -->
<web-multiselect badges-position="top"></web-multiselect>

<!-- Badges to the left of input -->
<web-multiselect badges-position="left"></web-multiselect>

<!-- Badges to the right of input -->
<web-multiselect badges-position="right"></web-multiselect>
```

**Inline vertical alignment:** For left/right positioning, control vertical alignment with `--ms-inline-align`:

```html
<!-- Center aligned (default) -->
<web-multiselect badges-position="right" style="--ms-inline-align: center;"></web-multiselect>

<!-- Top aligned -->
<web-multiselect badges-position="right" style="--ms-inline-align: flex-start;"></web-multiselect>

<!-- Bottom aligned -->
<web-multiselect badges-position="left" style="--ms-inline-align: flex-end;"></web-multiselect>
```

> **Note:** In RTL mode, left/right positions are automatically mirrored — `badges-position="left"` will appear on the physical right side in RTL languages.

## Badge tooltips

Enable tooltips on selected item badges with customizable placement and delay:

```html
<!-- Basic tooltips -->
<web-multiselect
  enable-badge-tooltips="true"
  badge-tooltip-placement="top">
</web-multiselect>

<!-- Fast tooltips with custom delay -->
<web-multiselect
  enable-badge-tooltips="true"
  badge-tooltip-delay="100">
</web-multiselect>

<script type="module">
  const select = document.querySelector('web-multiselect');

  // Custom tooltip content
  select.getBadgeTooltipCallback = ({ option }) => {
    return `${option.label} - ${option.subtitle}`;
  };
</script>
```

## Internationalization (i18n)

Customize counter text for proper pluralization and localization:

```html
<web-multiselect
  id="i18n-select"
  badges-threshold="5"
  badges-threshold-mode="partial"
  max-visible-badge-count="3">
</web-multiselect>

<script type="module">
  const select = document.getElementById('i18n-select');

  // Spanish pluralization example
  // ctx.count = the number the text's noun agrees with: the hidden items for "+X more", else the selection.
  // (The labels route — labels.moreCount / labels.selectedCount + a translateCallback reading params.ctx.count —
  // does the same without a callback.)
  select.getCounterCallback = ({ count, moreCount }) => {
    if (moreCount !== undefined) {
      // Partial mode: "+X more" badge (count === moreCount)
      return count === 1 ? '+1 más' : `+${count} más`;
    }
    // Count mode: total count
    return count === 1 ? '1 elemento seleccionado' : `${count} elementos seleccionados`;
  };
</script>
```

## Right-to-left (RTL) language support

Full RTL support for Arabic, Hebrew, Persian, Urdu, and other right-to-left languages with automatic detection and complete UI mirroring:

```html
<!-- Automatic RTL detection from dir attribute -->
<web-multiselect dir="rtl" labels='{"placeholders.search": "ابحث..."}'></web-multiselect>

<!-- RTL inherited from parent element -->
<div dir="rtl">
  <web-multiselect labels='{"placeholders.search": "חיפוש..."}'></web-multiselect>
</div>

<!-- RTL on page level -->
<html dir="rtl">
  <!-- All multi-selects will auto-detect RTL -->
</html>
```

**RTL features:**

- **Auto-detection** — detects `dir="rtl"` on component or any ancestor element.
- **Complete UI mirroring** — toggle icon, text alignment, badges, dropdown.
- **Logical positioning** — `badges-position="left"` becomes physically right in RTL.
- **Badge remove buttons** — flip to left side in RTL mode.
- **Text direction** — all text content properly right-aligned.
- **No configuration needed** — just set `dir="rtl"` attribute.

## Custom rendering

The component provides powerful custom rendering callbacks that allow you to fully customize how options, badges, and selected items are displayed while maintaining the component's structure and functionality.

Three display callbacks are available (two render markup, one returns text):

- **`renderOptionContentCallback`** — customize dropdown option content.
- **`renderBadgeContentCallback`** — customize badge (selected item) content.
- **`getSelectedDisplayCallback`** — the selected value text (single-select mode, plain text — it becomes the input value).

All callbacks can return either **HTML strings** or **HTMLElement** objects (except `getSelectedDisplayCallback`, which returns plain text).

### HTML injection (XSS) notice

The following callbacks allow **raw HTML injection** and are intentionally **NOT XSS-safe**. This gives developers full control over rendering but requires sanitizing untrusted data:

| Callback | Output used in | Risk level |
|----------|----------------|------------|
| `renderOptionContentCallback` | Dropdown options (innerHTML) | HTML injection |
| `renderBadgeContentCallback` | Badges (innerHTML) | HTML injection |
| `renderSelectedItemContentCallback` | Selected items popover (innerHTML) | HTML injection |
| `renderGroupLabelContentCallback` | Group headers (innerHTML) | HTML injection |
| `getIconCallback` | Option icons (innerHTML) | HTML injection |
| `getSubtitleCallback` | Option subtitles (innerHTML) | HTML injection |
| `getDisplayValueCallback` | Option titles, badges (innerHTML) | HTML injection |
| `getBadgeDisplayCallback` | Badge text (innerHTML) | HTML injection |
| `getFullTitleCallback` | Badge text with `isBadgeFullTitleShown` (innerHTML) | HTML injection |
| `getCounterCallback` | Count badges (innerHTML) | HTML injection |
| `getBadgeTooltipCallback` | Tooltips (innerHTML if HTMLElement) | HTML injection |
| `getCustomStylesCallback` | Style tag (textContent) | CSS injection |

**Safe callbacks** (output is escaped or used as data):

- `getValueCallback` (option values and tree paths are escaped into attributes), `getSearchValueCallback`, `getGroupCallback`, `getIsDisabledCallback`
- `getBadgeClassCallback`, `getSelectedItemClassCallback` (CSS class names only)
- `beforeSearchCallback`, `searchCallback`, `beforeAddCallback`
- `onSelect`, `onDeselect`, `onChange`
- `getRemoveButtonTooltipCallback` (used as title attribute)
- `getValueFormatCallback` (form value)

**If displaying user-generated content**, sanitize it before returning from these callbacks.

### Custom option rendering

Customize how options appear in the dropdown:

```html
<web-multiselect id="custom-options"></web-multiselect>

<script type="module">
  import '@keenmate/web-multiselect';

  const select = document.getElementById('custom-options');

  select.options = [
    { id: 1, name: 'React', stars: 220000, trending: true },
    { id: 2, name: 'Vue', stars: 207000, trending: false },
    { id: 3, name: 'Angular', stars: 94000, trending: false },
    { id: 4, name: 'Svelte', stars: 76000, trending: true }
  ];

  select.renderOptionContentCallback = ({ option }) => {
    // ctx provides: { option, optionIndex, isSelected, isFocused, isMatched, isOptionDisabled,
    //                 labels, isReadonly, isDisabled,
    //                 presentation, isFullscreen, controller, element, + tree fields }

    return `
      <div style="display: flex; align-items: center; gap: 0.5rem;">
        <strong>${option.name}</strong>
        <span style="color: #666; font-size: 0.875rem;">⭐ ${(option.stars / 1000).toFixed(0)}k</span>
        ${option.trending ? '<span style="background: #10b981; color: white; padding: 0.125rem 0.375rem; border-radius: 0.25rem; font-size: 0.75rem;">🔥 Trending</span>' : ''}
      </div>
    `;
  };
</script>
```

**Context object** (`OptionContentRenderContext` — the callback's single `ctx` argument):

- `option` — the option being rendered.
- `optionIndex: number` — index of the option in the filtered list.
- `isSelected: boolean` — whether the option is currently selected.
- `isFocused: boolean` — whether the option is currently focused (keyboard navigation).
- `isMatched: boolean` — whether the option matches the current search term (navigate mode only).
- `isOptionDisabled: boolean` — whether THIS option is disabled (`isDisabledMember` / `getIsDisabledCallback`).
- `labels` — the component's UI strings (core `createLabelsView`): `ctx.labels.text(key, params)` /
  `ctx.labels.html(key, params)`, the same chain the built-in texts use (instance `labels` → `translateCallback`s →
  page-wide labels → English).
- `isReadonly: boolean` — the component is read-only (`readonly`).
- `isDisabled: boolean` — the component's effective disabled state (`disabled`, or a disabled `<fieldset>`).
- `presentation: 'floating' | 'modal' | 'fullscreen'` — how the open panel is presented (this
  component only ever emits `floating` — the anchored desktop/tablet dropdown — or `fullscreen`,
  the phone overlay). Resolved from the device/viewport and **reactive**: rotating/resizing across
  the phone boundary re-renders and re-invokes the callback with the new value. (This is the shared
  `PresentationContext` shape from `@keenmate/web-components-core`.)
- `isFullscreen: boolean` — convenience for `presentation === 'fullscreen'`.
- `isModal: boolean` — convenience for `presentation === 'modal'` (always `false` here).
- Tree-mode rows also carry `isTreeNode / isBranch / isLeaf / childCount / level / depth / path /
  isSelectable / isIndeterminate`.

**Every render callback gets `labels` / `isReadonly` / `isDisabled`** (`MultiSelectRenderContext`): the option,
badge (`renderBadgeContentCallback`, `renderBadgeCallback`, `renderSelectedItemContentCallback`,
`getBadgeDisplayCallback`, the class callbacks), single-select (`getSelectedDisplayCallback`), group label,
tooltip (`getOptionTooltipCallback`, `getBadgeTooltipCallback`, `getRemoveButtonTooltipCallback`), counter
(`getCounterCallback`, `getCountLabelCallback`) and add-new (`getAddNewTextCallback`) callbacks. A change of
`labels`, `locale`, `translateCallback`, the page-wide `window.components.locale`, `readonly` or the effective disabled
state re-runs the rendered callbacks IN PLACE — the selection, the search, an open dropdown and its scroll are kept:

```javascript
select.renderOptionContentCallback = ({ option, labels, isReadonly, isDisabled }) =>
  `<span class="${isReadonly || isDisabled ? 'muted' : ''}">${option.name}</span>`
  + (option.isDraft ? ` <small>${labels.html('labels.addNew', { ctx: { value: option.name } })}</small>` : '');
// el.isReadonly = true / el.labels = {…} / window.components.locale = {…} → the rows re-render with the new values
```

**Responsive rendering** — render rich rows on desktop and a leaner variant on the phone, from
one callback (no `matchMedia` wiring; the component drives it):

```javascript
select.renderOptionContentCallback = ({ option, isFullscreen }) =>
  isFullscreen
    ? `<span>${option.name}</span>`                                  // lean on the phone sheet
    : `<div class="rich"><strong>${option.name}</strong>
         <small>${option.price} · ⭐${option.popularity}</small></div>`; // rich on desktop
```

### Custom badge rendering

Customize how selected items appear as badges:

```javascript
const select = document.querySelector('web-multiselect');

select.options = [
  { id: 1, name: 'John Doe', role: 'Admin', avatar: '👨‍💼' },
  { id: 2, name: 'Jane Smith', role: 'Developer', avatar: '👩‍💻' },
  { id: 3, name: 'Bob Johnson', role: 'Designer', avatar: '🎨' }
];

// Custom badge rendering in main badges area
select.renderBadgeContentCallback = ({ option }) => {
  return `${option.avatar} ${option.name}`;
};

// Custom rendering for selected items popover (separate callback)
select.renderSelectedItemContentCallback = ({ option }) => {
  return `
    <div style="display: flex; align-items: center; gap: 0.5rem;">
      <span>${option.avatar}</span>
      <div>
        <div><strong>${option.name}</strong></div>
        <div style="font-size: 0.75rem; color: #666;">${option.role}</div>
      </div>
    </div>
  `;
};
```

**Separate callbacks for badges vs. popover:**

- `renderBadgeContentCallback` — renders badges in the main badges area (compact display).
- `renderSelectedItemContentCallback` — renders items in the selected items popover (can be more detailed).
- If `renderSelectedItemContentCallback` is not defined, falls back to `renderBadgeContentCallback`.
- Users can assign the same function to both if identical rendering is desired.

**Context object** (`BadgeContentRenderContext` — the single `ctx` of `renderBadgeContentCallback`):

- `item` — the selected option.
- `displayMode: BadgesDisplayMode` — current badges display mode (`'badges'`, `'count'`, `'compact'`, `'partial'`, `'none'`).
- `isInPopover: boolean` — whether the badge is being rendered in the selected items popover (always false for this callback).

### Custom group label rendering

Customize how group headers are displayed using `renderGroupLabelContentCallback`:

```javascript
const select = document.querySelector('web-multiselect');

select.options = [
  { value: 'react', label: 'React', group: 'frontend' },
  { value: 'vue', label: 'Vue', group: 'frontend' },
  { value: 'nodejs', label: 'Node.js', group: 'backend' },
  { value: 'postgres', label: 'PostgreSQL', group: 'database' }
];

select.isGroupsAllowed = true;
select.groupMember = 'group';

select.renderGroupLabelContentCallback = ({ groupName }) => {
  const emojis = {
    'frontend': '🎨',
    'backend': '🔧',
    'database': '🗄️'
  };
  const emoji = emojis[groupName] || '📦';
  return `<strong>${emoji} ${groupName.toUpperCase()}</strong>`;
};
```

**Signature:** `(ctx: GroupLabelRenderContext) => string | HTMLElement` — `ctx.groupName`, plus `members`, `selectedMembers`, `selectedCount`, `memberCount`, `selectableCount`, `checkState`.

**Use cases:**

- Capitalize or format group names.
- Add icons, emojis, or badges to group headers.
- Apply HTML formatting (bold, colors, etc.).
- Internationalization (i18n) — translate group names.
- Add group-specific metadata or counts.

**Notes:**

- Keeps standard `.ms__group-label` wrapper for consistent styling.
- Can return HTML string or HTMLElement.
- The group name is `ctx.groupName`; the selection fields let a header show e.g. a "3 / 8" count.

### Custom badge styling with CSS classes

Add custom CSS classes to badges based on item data for semantic styling:

```javascript
const select = document.querySelector('web-multiselect');

select.options = [
  { id: 1, task: 'Fix security bug', priority: 'urgent' },
  { id: 2, task: 'Update docs', priority: 'normal' },
  { id: 3, task: 'Refactor code', priority: 'low' }
];

// Add CSS class based on priority
select.getBadgeClassCallback = ({ option }) => {
  return `badge-${option.priority}`; // Returns 'badge-urgent', 'badge-normal', etc.
};

// Can also return array of classes
select.getBadgeClassCallback = ({ option }) => {
  const classes = [`badge-${option.priority}`];
  if (option.urgent) classes.push('badge-blink');
  return classes;
};
```

Then style with CSS:

```css
.badge-urgent {
  --ms-badge-text-bg: #fee2e2;
  --ms-badge-text-color: #dc2626;
  --ms-badge-remove-bg: #dc2626;
}

.badge-normal {
  --ms-badge-text-bg: #dbeafe;
  --ms-badge-text-color: #2563eb;
  --ms-badge-remove-bg: #2563eb;
}

.badge-low {
  --ms-badge-text-bg: #d1fae5;
  --ms-badge-text-color: #059669;
  --ms-badge-remove-bg: #059669;
}
```

The callback:

- Takes one `ctx` (`{ option, displayMode, isInPopover }`).
- Returns a string (single class) or array of strings (multiple classes).
- Classes are added to the badge's base `.ms__badge` element.
- Works across all rendering locations (main badges, partial mode, popover).

**Separate class callbacks for badges vs. popover:**

Similar to rendering callbacks, you can use different class callbacks for badges and selected items:

```javascript
// Add classes to badges in main area
select.getBadgeClassCallback = ({ option }) => {
  return `badge-${option.priority}`;
};

// Add different/additional classes to selected items in popover
select.getSelectedItemClassCallback = ({ option }) => {
  return [`badge-${option.priority}`, 'badge-detailed'];
};
```

- `getBadgeClassCallback` — adds classes to badges in the main badges area.
- `getSelectedItemClassCallback` — adds classes to items in the selected items popover.
- If `getSelectedItemClassCallback` is not defined, falls back to `getBadgeClassCallback`.
- Users can assign the same function to both if identical styling is desired.

**Shadow DOM CSS injection:**

Since the component uses Shadow DOM, regular page CSS cannot style shadow elements. Use `getCustomStylesCallback` to inject CSS directly into the Shadow DOM:

```javascript
const select = document.querySelector('web-multiselect');

select.getBadgeClassCallback = ({ option }) => {
  return `badge-${option.priority}`;
};

select.getCustomStylesCallback = () => `
  .badge-urgent {
    --ms-badge-text-bg: #fee2e2;
    --ms-badge-text-color: #dc2626;
    --ms-badge-remove-bg: #dc2626;
  }

  .badge-normal {
    --ms-badge-text-bg: #dbeafe;
    --ms-badge-text-color: #2563eb;
    --ms-badge-remove-bg: #2563eb;
  }

  .badge-low {
    --ms-badge-text-bg: #d1fae5;
    --ms-badge-text-color: #059669;
    --ms-badge-remove-bg: #059669;
  }
`;
```

The `getCustomStylesCallback`:

- Returns a CSS string (not HTML).
- Styles are injected into the Shadow DOM on initialization.
- Can be updated dynamically — new styles replace old ones.
- Works with all custom classes (from `getBadgeClassCallback`, `renderOptionContentCallback`, etc.).

### Custom selected item rendering (single-select)

Customize the text shown in the input field when in single-select mode:

```javascript
const select = document.querySelector('web-multiselect[multiple="false"]');

select.options = [
  { id: 1, firstName: 'John', lastName: 'Doe', email: 'john@example.com' },
  { id: 2, firstName: 'Jane', lastName: 'Smith', email: 'jane@example.com' }
];

// Show just first name when closed
select.getSelectedDisplayCallback = ({ option }) => {
  return option.firstName; // Plain text (not HTML)
};

// While dropdown shows full details
select.getDisplayValueCallback = ({ option }) => {
  return `${option.firstName} ${option.lastName} (${option.email})`;
};
```

### Conditional rendering example

Use JavaScript logic for conditional rendering:

```javascript
select.renderOptionContentCallback = ({ option, isSelected, isFocused }) => {
  const classes = [];
  if (isSelected) classes.push('selected');
  if (isFocused) classes.push('focused');

  return `
    <div class="${classes.join(' ')}">
      ${option.isNew ? '<span class="badge-new">NEW</span>' : ''}
      <strong>${option.name}</strong>
      ${option.description ? `<p style="font-size: 0.875rem; color: #666;">${option.description}</p>` : ''}
      ${option.tags ? `<div class="tags">${option.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>` : ''}
    </div>
  `;
};
```

### Returning HTMLElement

You can also return DOM elements for more complex rendering:

```javascript
select.renderOptionContentCallback = ({ option }) => {
  const div = document.createElement('div');
  div.style.display = 'flex';
  div.style.alignItems = 'center';
  div.style.gap = '0.5rem';

  const img = document.createElement('img');
  img.src = option.avatarUrl;
  img.style.width = '32px';
  img.style.height = '32px';
  img.style.borderRadius = '50%';

  const span = document.createElement('span');
  span.textContent = option.name;

  div.appendChild(img);
  div.appendChild(span);

  return div; // Return HTMLElement instead of string
};
```

### Virtual scroll compatibility

When using `renderOptionContentCallback` with virtual scroll enabled:

> ⚠️ **Important:** Custom option content **must fit within** the configured `virtualScrollItemHeight` (default: 50px).

```html
<web-multiselect
  id="large-dataset"
  enable-virtual-scroll="true"
  virtual-scroll-item-height="60">
</web-multiselect>

<script type="module">
  const select = document.getElementById('large-dataset');

  select.renderOptionContentCallback = ({ option }) => {
    return `
      <div style="height: 60px; display: flex; align-items: center;">
        <strong>${option.name}</strong>
      </div>
    `;
  };
</script>
```

**Virtual scroll requirements:**

- Content height must be **fixed** and match `virtualScrollItemHeight`.
- Overflow will be clipped.
- Variable-height content only works in non-virtual mode.

### Callback priority

The component uses a fallback chain when callbacks are not provided:

**For options:**

1. `renderOptionContentCallback` (full HTML control)
2. Default: icon + `getDisplayValueCallback` + subtitle

**For badges:**

1. `renderBadgeContentCallback` (full HTML control)
2. `getBadgeDisplayCallback` (text only)
3. `getDisplayValueCallback` (text only)

**For selected item (single-select):**

1. `getSelectedDisplayCallback` (text only)
2. `getDisplayValueCallback` (text only)

### Checkbox control

Control checkbox appearance and alignment with CSS variables and attributes:

**Checkbox alignment (via attribute):**

```html
<web-multiselect checkbox-align="top"></web-multiselect>    <!-- Top aligned -->
<web-multiselect checkbox-align="center"></web-multiselect> <!-- Default (middle aligned) -->
<web-multiselect checkbox-align="bottom"></web-multiselect> <!-- Bottom aligned -->
```

**Checkbox size/scale (via CSS):**

```html
<style>
  /* Change checkbox size */
  web-multiselect {
    --ms-checkbox-size: 20px;  /* Width and height (default: 16px) */
  }

  /* Scale checkbox */
  web-multiselect {
    --ms-checkbox-scale: 1.5;  /* Scale multiplier (default: 1) */
  }

  /* Fine-tune checkbox positioning */
  web-multiselect {
    --ms-checkbox-margin-top: 0.5rem;    /* Top spacing (default: 0) */
    --ms-checkbox-margin-right: 0;       /* Right spacing (default: 0) */
    --ms-checkbox-margin-bottom: 0;      /* Bottom spacing (default: 0) */
    --ms-checkbox-margin-left: 0;        /* Left spacing (default: 0) */
  }
</style>
```

**CSS Grid/Flexbox in custom content:**

Custom rendering callbacks support full CSS layout control:

```javascript
// CSS Grid example
multiselect.renderOptionContentCallback = ({ option }) => {
  return `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
      <div><strong>Name:</strong> ${option.name}</div>
      <div><strong>Price:</strong> ${option.price}</div>
      <div><strong>Stock:</strong> ${option.stock}</div>
      <div><strong>Rating:</strong> ${option.rating}</div>
    </div>
  `;
};

// Flexbox example
multiselect.renderOptionContentCallback = ({ option }) => {
  return `
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <div style="display: flex; flex-direction: column;">
        <strong>${option.name}</strong>
        <span style="font-size: 0.875rem; color: #666;">${option.description}</span>
      </div>
      <div style="text-align: right;">
        <div>${option.price}</div>
        <div style="font-size: 0.875rem;">${option.stock} in stock</div>
      </div>
    </div>
  `;
};
```

**Available CSS variables:**

- `--ms-checkbox-size` — checkbox width/height (default: `16px`).
- `--ms-checkbox-scale` — scale multiplier (default: `1`).
- `--ms-checkbox-margin-top` — top margin (default: `0`). `checkbox-align="top"` puts the checkbox on the label's first text line (baseline), so it needs no nudge.
- `--ms-checkbox-margin-right` — right margin (default: `0`).
- `--ms-checkbox-margin-bottom` — bottom margin (default: `0`).
- `--ms-checkbox-margin-left` — left margin (default: `0`).
- `--ms-checkbox-align` — alignment value (default: `center`; `checkbox-align` sets it to `flex-start` / `flex-end`).
- `--ms-option-gap` — gap between checkbox and content (default: `calc(0.8 * var(--ms-rem))`).

> **Note:** Horizontal and bottom margins default to `0` since spacing is handled by flexbox gap. Override for custom layouts.

## Flexible data handling

The component supports **any data structure** through a member/callback pattern, allowing you to work with custom objects, tuple arrays, or existing API responses without transformation.

### Member properties (simple property names)

For objects with consistent property names, use member attributes:

```html
<web-multiselect
  id="products"
  value-member="productId"
  display-value-member="productName"
  icon-member="icon"
  subtitle-member="description"
  group-member="category">
</web-multiselect>

<script type="module">
  const select = document.getElementById('products');
  select.options = [
    {
      productId: 'p1',
      productName: 'Laptop',
      icon: '💻',
      description: 'High-performance laptop',
      category: 'Electronics'
    },
    {
      productId: 'p2',
      productName: 'Mouse',
      icon: '🖱️',
      description: 'Wireless mouse',
      category: 'Electronics'
    }
  ];
</script>
```

### Callback functions (complex logic)

For complex data extraction or conditional logic, use callbacks:

```javascript
const select = document.querySelector('web-multiselect');

// Custom value extraction
select.getValueCallback = ({ option }) => option.id || option.code || option.value;

// Combine multiple fields for display
select.getDisplayValueCallback = ({ option }) => {
  return `${option.firstName} ${option.lastName}`;
};

// Include multiple fields in search
select.getSearchValueCallback = ({ option }) => {
  return `${option.name} ${option.sku} ${option.tags.join(' ')}`;
};

// Conditional icons
select.getIconCallback = ({ option }) => {
  return option.inStock ? '✅' : '❌';
};

// Dynamic subtitles
select.getSubtitleCallback = ({ option }) => {
  return `$${option.price} - ${option.stock} in stock`;
};

// Disable based on conditions
select.getIsDisabledCallback = ({ option }) => {
  return option.stock === 0 || option.discontinued;
};

// Customize badge display (show different text in badges vs dropdown)
select.getBadgeDisplayCallback = ({ option }) => {
  return option.name;
};
```

### Tuple array auto-detection

The component automatically detects `[key, value]` tuple arrays:

```javascript
select.options = [
  ['js', 'JavaScript'],
  ['ts', 'TypeScript'],
  ['py', 'Python']
];
// First element becomes value, second becomes display text
```

### Priority order

When multiple extraction methods are defined, the component uses this priority:

1. **Callbacks** (highest) — `getValueCallback`, `getDisplayValueCallback`, etc.
2. **Member properties** — `valueMember`, `displayValueMember`, etc.
3. **Default properties** (lowest) — falls back to `value`, `label`, `name`, etc.

### TypeScript support

The component is fully typed with generics:

```typescript
import type { MultiSelectElement } from '@keenmate/web-multiselect';

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
}

const select = document.querySelector<MultiSelectElement<Product>>('web-multiselect');
select.options = [
  { id: 'p1', name: 'Laptop', price: 999, category: 'Electronics' }
];
```

## Form integration

The component seamlessly integrates with standard HTML forms by automatically creating hidden inputs in the light DOM (outside Shadow DOM) so FormData can access them.

### Basic form integration

```html
<form id="userForm" action="/submit" method="POST">
  <label>Select Skills:</label>
  <web-multiselect
    name="skills"
    value-format="json"
    multiple="true">
  </web-multiselect>

  <button type="submit">Submit</button>
</form>

<script type="module">
  import '@keenmate/web-multiselect';

  const form = document.getElementById('userForm');
  const select = form.querySelector('web-multiselect');

  select.options = [
    { value: 'js', label: 'JavaScript' },
    { value: 'ts', label: 'TypeScript' },
    { value: 'py', label: 'Python' }
  ];

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const skills = formData.get('skills');
    console.log('Selected skills:', skills);
    // Output: ["js","ts"] (JSON string)
  });
</script>
```

### Value formats

Choose how selected values are serialized in forms:

**JSON format** (default):

```html
<web-multiselect name="items" value-format="json"></web-multiselect>
<!-- FormData result: items = ["item1","item2","item3"] -->
```

**Text format** (joined by `value-separator`, default `,`):

```html
<web-multiselect name="items" value-format="text"></web-multiselect>
<!-- FormData result: items = "item1,item2,item3" -->

<web-multiselect name="items" value-format="text" value-separator="|"></web-multiselect>
<!-- FormData result: items = "item1|item2|item3" -->
```

**Array format** (multiple inputs):

```html
<web-multiselect name="items" value-format="array"></web-multiselect>
<!-- FormData result:
     items[] = "item1"
     items[] = "item2"
     items[] = "item3"
-->
```

`el.value` returns exactly what the form submits (a `string`, or `string[]` for `array`), and
assigning it takes the same form: `ms.value = 'item1|item2'`. The `value` attribute stays the
`defaultValue` (the `form.reset()` target).

### Custom value formatting

For advanced use cases, provide a custom formatting function:

```javascript
const select = document.querySelector('web-multiselect');

select.name = 'product_ids';
select.getValueFormatCallback = ({ selectedValues }) => {
  // Custom format: pipe-separated with prefix
  return selectedValues.map(v => `ID:${v}`).join('|');
};

// When submitted, FormData will have:
// product_ids = "ID:123|ID:456|ID:789"
```

### Using selectedValue for JavaScript submissions

For JavaScript-based form submissions (AJAX, fetch), use `selectedValue`:

```javascript
// Single-select mode
const select = document.querySelector('web-multiselect[multiple="false"]');
const selectedId = select.selectedValue;
// Returns: "js" or null

// Multi-select mode
const multiSelect = document.querySelector('web-multiselect[multiple="true"]');
const selectedIds = multiSelect.selectedValue;
// Returns: ["js", "ts", "py"] or []

// Submit with fetch
const response = await fetch('/api/update', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    skills: multiSelect.selectedValue
  })
});
```

### Working with numeric values

The component handles both string and numeric values correctly:

```javascript
select.options = [
  { value: 1, label: 'Option 1' },
  { value: 2, label: 'Option 2' },
  { value: 3, label: 'Option 3' }
];

// selectedValue preserves types
const values = select.selectedValue;
// Returns: [1, 2, 3] (numbers, not strings)

// FormData serialization
// JSON format: [1,2,3]
// CSV format: 1,2,3
// Array format: items[]=1, items[]=2, items[]=3
```

## Disabled options

```javascript
select.options = [
  { value: 'basic', label: 'Basic License', subtitle: 'Free forever' },
  { value: 'pro', label: 'Pro License', subtitle: 'Available for purchase' },
  {
    value: 'enterprise',
    label: 'Enterprise License',
    subtitle: 'Contact sales',
    disabled: true
  }
];
```

## Deferred initialization (`defer` / `release()`)

A custom element upgrades the moment its script loads: the browser builds its shadow DOM
and paints it with the component's **default** styles. If you then assign a
[`getCustomStylesCallback`](#custom-rendering) (or your framework adopts a shared stylesheet)
*after* upgrade, there's a visible beat where badges/options show unstyled before they
restyle — the classic custom-element flash. The same race bites any post-upgrade wiring
(options, event listeners) that you'd rather have in place before the first paint.

The `defer` attribute holds the first render until you say go:

- Add `defer` and the component builds **nothing** on upgrade — it only reserves space
  (via `:host([defer]:not([ready]))`, mirroring the pre-upgrade `:not(:defined)` window).
- Wire everything from JS — `options`, `getCustomStylesCallback`, listeners.
- Call `el.release()` (or remove the `defer` attribute) to build **once**, with all of it
  already applied. The gate is *latched* — once released it never re-closes.

```html
<web-multiselect id="skills" defer value-member="value" display-value-member="label"></web-multiselect>
```

```javascript
const el = document.getElementById('skills');

el.options = await loadSkills();
el.getCustomStylesCallback = () => `.ms__badge-text { background: var(--brand); color: #fff; }`;
el.addEventListener('change', (e) => console.log(e.detail.selectedValues));

el.release();          // builds once — the styled badges appear in one shot, no flash
el.isReady;          // → true
```

`ready` fires once, on the microtask after the first build (at upgrade for a normal,
non-deferred element; on release for a deferred one) — a listener added right after
`createElement` / the import still catches it:

```javascript
el.addEventListener('ready', () => {
  // the picker is live and painted — safe to read state, focus it, etc.
});
```

### Framework integration (Phoenix LiveView, etc.)

Server-rendered frameworks emit the `<web-multiselect>` tag in the initial HTML, then a
JS hook wires it up — exactly the ordering that flashes. Put `defer` in the dead-render
and release from the hook (or by patching the attribute off from the server):

```elixir
<web-multiselect defer phx-update="ignore" id="skills"
  phx-hook="MultiSelect" data-options={Jason.encode!(@skills)}></web-multiselect>
```

```javascript
// app.js
Hooks.MultiSelect = {
  mounted() {
    const el = this.el;
    el.options = JSON.parse(el.dataset.options);
    el.getCustomStylesCallback = () => `.ms__badge-text { background: var(--brand); color: #fff; }`;
    el.addEventListener('change', (e) => this.pushEvent('changed', e.detail));
    el.release();                // build once, flash-free
  },
};
```

> Removing the `defer` attribute has the same effect as `release()`, so a purely
> server-driven integration can release the gate by patching the attribute off — no
> client hook required. `ready` is reflected for CSS/debugging; don't set it yourself.
