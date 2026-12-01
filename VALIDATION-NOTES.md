# Validation notes

Deliberate deviations from the web-components rulebook, so a validator run can skip them.

## C-BV-9 (`--base-*` read outside `variables.css`): `src/css/base.css`

`web-multiselect:not(:defined)` is a light-DOM rule (shipped in `dist/style.css`) that reserves the
control's height before the element upgrades. It lives outside the shadow root, where the `--ms-*`
variables (declared on `:host`) don't exist, so it reads `--base-input-size-md-height` / `--base-rem`
directly. Every other rule reads the `--ms-*` layer.

## C-CST-4 (Service files import each other): `src/tree/cascade.ts` → `src/tree/ltree.ts`

`src/tree/` is one module, the tree the hierarchical options live in: `ltree.ts` builds and holds it,
`cascade.ts` holds the selection rules that walk it (parent / child cascade). The only import between
them is `import type { LTree } from './ltree'`, the type of the tree parameter; it is erased at build
time, so there is no runtime dependency. The Logic class (`multiselect.ts`) creates the tree and passes
it to the cascade functions, so the coordination already runs through it, as the rule asks.

## C-NC-4 (void-returning `*Callback`): `formatValidityCallback` (engine option, internal)

An engine → element bridge, not part of the public API (`@internal`, kept out of the engine's public options by
`MultiSelectEngineOnlyKey`). It returns nothing, but the element relies on it to do a job: it sets or clears the
host's `customError` validity (core `setFormatError`) when the typed value can't be produced. Per the rule
(`*Callback` = the return is used OR the component relies on the job), it stays a `*Callback`, not an `on*` event.
