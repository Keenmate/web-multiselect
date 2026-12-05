/**
 * Pure Admin - MultiSelect with Typeahead
 * Comprehensive multiselect component with rich content support and floating hints
 */

// Positioning runs entirely on the core /positioning module. The dropdown/popover
// use `anchor`'s first-class `shouldUseFixedContainingBlock` + `onPositionDrift` options — core owns
// the fixed-position containing-block heuristic and the drift measurement; this file
// keeps only the multiselect-branded warning copy (see warnDrift). No direct
// `@floating-ui/dom` dependency: core owns the one pinned version.
import { anchor, createTooltip, createPopover, findOverlayContainer, type PopoverCloseReason, type Placement, type TooltipHandle, type TooltipOptions, type PopoverHandle, type DriftReport, type AnchorOptions } from '@keenmate/web-components-core/positioning';
// Fullscreen-overlay primitives (SPEC §12.9) — shared with any component that swaps a
// floating panel for a full-viewport sheet on phones (daterangepicker's fullscreen calendar).
import { renderLoader, adoptStyles, SHEET_CHROME_CSS, startModalSession, createPresentationContext, withComponentContext, runBeforeCallbackEager, runBeforeCallbackSync, scrollIntoContainer, findScrollContainer, createFormInputs, formatFormValue, createAsyncRunner, createId, readCssLengthPx, readScrollBehavior, observeTextInput, isImeEnter, escapeHtml, renderIcon, renderSlotHtml, announce, animateOut, createSheetHeader, type AnimateOutHandle, type FormInputs, type PresentationContext, type BeforeCallbackResult, type ModalSession, type ModalDismissReason } from '@keenmate/web-components-core';
// Action items (SPEC §12.12): resolve / normalize / run — the one activation order for every component.
import { resolveActionItem, normalizeActionItems, readActionDataset, runAction, matchesShortcut, type ActionSource } from '@keenmate/web-components-core/actions';
import type { MultiSelectConfig, BadgesPosition, BadgesDisplayMode, SearchMode, TabBehavior, OpenTrigger, SearchEntry, SearchTermContext, OptionContentRenderContext, BadgeContentRenderContext, MultiSelectController, MultiSelectContext, ItemContext, MultiSelectSearchContext, MessageOptions, ActionContext, MultiSelectAction, MultiSelectActionItem, MultiSelectActionEventDetail, MultiSelectLabels, MultiSelectIconName, SelectionSource, DropdownCloseReason, MultiSelectScrollSource, MultiSelectScrollOptions, CounterContext, CountLabelContext, CounterTooltipContext, MatchCountContext, SelectionCountContext, PlaceholderContext, PlaceholderKey, LimitContext, MinSelectedContext, MaxSelectedContext, RemoveItemContext, AddContext, MultiSelectRenderContext } from './types';

/** English fallbacks for the i18n `labels` map (every UI string). `{ctx.<path>}` placeholders read the text
 *  spot's context (passed as `{ ctx }`, rulebook D-NC-24), interpolated by core `createLabels` (`this.labels`). Every key here is also optional on `MultiSelectLabels`. */
const DEFAULT_LABELS: Required<MultiSelectLabels> = {
    'placeholders.select': 'Pick an option…',
    'placeholders.search': 'Search…',
    'placeholders.filter': 'Filter…',
    'placeholders.navigate': 'Search…',
    'placeholders.noData': '',
    'messages.noData': 'No data',
    'messages.noResults': 'No results found',
    'messages.searching': 'Searching…',
    'messages.limitReached': 'Limit reached: {ctx.max}',
    'labels.noDisplayValue': '[N/A]',
    'labels.searchHint': '',
    'labels.addNew': 'Add "{ctx.value}"',
    'messages.addNewPending': 'Adding "{ctx.value}"…',
    'labels.selectedCount': '{ctx.count} selected',
    'labels.moreCount': '+{ctx.count} more',
    'headers.selectedPopover': 'Selected Items ({ctx.count})',
    'labels.matchPosition': '{ctx.position} of {ctx.total}',
    'labels.matchCount': 'Matches: {ctx.count}',
    'ariaLabels.close': 'Close',
    'ariaLabels.clearAllSelections': 'Clear all selections',
    'ariaLabels.clearSearch': 'Clear search',
    'ariaLabels.showFullLabel': 'Show full label',
    'ariaLabels.removeItem': 'Remove {ctx.displayValue}',
    'tooltips.removeItem': 'Remove {ctx.displayValue}',
    'ariaLabels.removeHiddenItems': 'Remove hidden items: {ctx.count}',
    'tooltips.removeHiddenItems': 'Remove hidden items: {ctx.count}',
    'ariaLabels.groupSelected': '{ctx.count} selected',
    'tooltips.andMore': '…and {ctx.count} more',
    'ariaLabels.prevMatch': 'Previous match',
    'ariaLabels.switchToFilterMode': 'Switch to filter mode',
    'tooltips.switchToFilterMode': 'Switch to filter mode',
    'ariaLabels.switchToNavigateMode': 'Switch to navigate mode',
    'tooltips.switchToNavigateMode': 'Switch to navigate mode',
    'ariaLabels.nextMatch': 'Next match',
    'buttons.selectAll': 'Select all',
    'buttons.clearSelection': 'Clear all',
    'errors.valueFormat': 'The value could not be formatted.',
    'errors.required': 'Select an item.',
    'errors.minSelected': 'Select at least {ctx.min}.',
    'errors.maxSelected': 'Select at most {ctx.max}.',
};

/** Where a badge is rendered — the render-only half of {@link BadgeContentRenderContext}. */
type BadgeRenderInfo = { displayMode: BadgesDisplayMode; isInPopover: boolean };

/** `x` → `fn(x)`, or `x.then(fn)` when `x` is a Promise: keeps a sync path sync. */
function then<A, B>(x: A | Promise<A>, fn: (a: A) => B): B | Promise<B> {
    return x instanceof Promise ? x.then(fn) : fn(x);
}
import { initLogger, dataLogger, uiLogger, interactionLogger } from './logger';
import {
    NO_SEARCH_TERM,
    createRegexCompiler,
    highlightHtml,
    matchesSearchTerm,
    normalizeSearchText,
    prepareSearchTerm,
    type ActiveSearchTerm,
} from '@keenmate/web-components-core/search';
import { VirtualScroll } from './virtual-scroll';
import { MS_ICONS } from './icons';
import { createLabels, createLabelsView, formatNumber, getCollator, type Labels, type LabelsView } from '@keenmate/web-components-core/locale';
import { createActiveDescendant, type ActiveDescendant } from '@keenmate/web-components-core/a11y';
import { createLTree, type LTree } from './tree/ltree';
import type { LTreeNode } from './utils/ltree-node';
import {
    buildCascadeIndex,
    nodeCheckState,
    expandToAtoms,
    toggleNodeCascade,
    computeSelection,
    type CascadeIndex,
    type CascadeSelectPolicy,
    type NodeCheckState
} from './tree/cascade';

/** Tracked-tooltip id of the field-text tooltip (the full text of a clipped field). */
const INPUT_TOOLTIP_ID = 'input-text';

/** A group header row of the grouped virtual list — its members are the option rows after it. */
class VirtualGroupRow<T> {
    constructor(readonly group: string, readonly members: T[]) {}
}

/** A row of the virtual options list: an option, or (grouped list) a group header. */
type VirtualRow<T> = T | VirtualGroupRow<T>;

/**
 * The dropdown engine behind `<web-multiselect>`. Internal — not part of the package exports;
 * consumers drive the element through `el.controller` (the public facade). Exported from this
 * module for the element and the unit tests, which build a bare engine without a host element.
 */
export class MultiSelectEngine<T = any> {
    private element: HTMLElement;
    private instanceId: string;
    private options: MultiSelectConfig<T>;

    // Backing field for the open state. Read/written internally via `this.#isOpen`
    // so the public `isOpen` accessor (get/set) can drive open()/close() without
    // recursing. See the imperative API at the bottom of the class.
    #isOpen = false;
    /** Set by destroy(): async continuations (before* hooks, actions) must not touch a torn-down engine. */
    #isDestroyed = false;
    /** The frame open() scheduled to reveal the selected option; an explicit `scrollTo*()` before it cancels it. */
    #openRevealFrame = 0;
    /** A render scheduled the virtual list's setItems() for the next frame (it resets the scroll to 0). */
    #isVirtualRenderPending = false;
    private selectedValues = new Set<string>();
    private selectedByValue = new Map<string, T>();
    private allOptions: T[] = [];
    private filteredOptions: T[] = [];
    // Tree mode: the hierarchy built from option paths, and the flat list of
    // nodes currently shown. `treeNodes` stays index-aligned with
    // `filteredOptions` so focus/keyboard/virtual-scroll keep working unchanged.
    private tree: LTree<T> | null = null;
    private treeNodes: LTreeNode<T>[] = [];
    // Cascade checkbox mode (tree + multiple + checkbox-mode="cascade"): the index
    // is rebuilt with the tree; `cascadeCheckedAtoms` is the derived set of checked
    // leaf-level atoms, refreshed from `selectedValues` before each render.
    private cascadeIndex: CascadeIndex<T> | null = null;
    private cascadeCheckedAtoms: Set<string> = new Set();
    private formInputs?: FormInputs;
    private focusedIndex = -1;
    /** True when the user moved `focusedIndex` (arrows, PageUp/Down, Home/End) rather than search
     *  auto-highlighting a match; `tab-behavior="select-navigated"` only commits then. */
    private isFocusNavigated = false;
    // This engine's own public facade (built once) — used when no element passes `options.controller`.
    private controller: MultiSelectController<T> | null = null;
    // > 0 while a controller selection method runs: a call from code still works on a disabled /
    // readonly control (core SPEC §6.4 — only the user's gestures are blocked). See asCodeCall().
    private codeCallDepth = 0;
    // Shared prototype of the per-option ctx (controller / element / presentation getters). See itemCtx().
    private itemCtxProto: object | null = null;
    // Normalized `actionButtons` (string shorthand expanded), cached per source array so an item keeps
    // its identity across renders (core's busy guard is keyed on it).
    private actionItemsSource: MultiSelectConfig<T>['actionButtons'] | null = null;
    private actionItemsCache: MultiSelectActionItem<T>[] = [];
    // Consumer `data-action` triggers (rendered content / message HTML) → their synthetic item, so
    // a trigger stays one item (busy guard) across clicks.
    private syntheticActionItems = new WeakMap<HTMLElement, MultiSelectActionItem<T>>();
    private matchingIndices: Set<number> = new Set();
    private typedTerm = '';
    /*
     * Search-value pipeline, cached per option (keyed by item identity) so a keystroke costs
     * one lookup per item — no member/callback call, no re-normalization:
     *   rawSearchValues      searchValueMember / getSearchValueCallback → display value (any type)
     *   preparedSearchValues raw string → normalizeSearchText per searchBehavior (internal search)
     *   searchEntries        { data, searchValue } list handed to searchCallback (built on demand)
     * Filled lazily; dropped by invalidateSearchValues() when the options or a pipeline input change.
     */
    private rawSearchValues = new Map<T, unknown>();
    private preparedSearchValues = new Map<T, string>();
    private searchEntries: ReadonlyArray<SearchEntry<T>> | null = null;
    /** Internal-search term for `activeTermFor` (the searchTerm it was prepared from); see currentSearchTerm(). */
    private activeTerm: ActiveSearchTerm = NO_SEARCH_TERM;
    private activeTermFor: string | null = null;
    /** search-match="regex": the last pattern that compiled, kept while the user types an invalid one. */
    /** Compiles typed `search-match="regex"` patterns, keeping this instance's last valid one. */
    private readonly searchRegex = createRegexCompiler();
    private hasWarnedObjectSearchValue = false;
    private hasWarnedObjectSearchTerm = false;
    /** Keyboard focus sits on the empty-state "add new" prompt (arrow-navigated). */
    private addNewFocused = false;
    /** An async beforeAddCallback is in flight — the prompt shows a spinner + pending text. */
    private addNewPending = false;
    private isLoading = false;
    /** remove() handles of the loaders drawn into the current dropdown render (SPEC §12.14). */
    private loaderRemovers: Array<() => void> = [];
    private showSelectedPopover = false;
    private selectedPopoverPlacement: Placement | null = null;
    private dropdownPlacement: Placement | null = null;
    private isRTL = false;
    private effectiveBadgesPosition: BadgesPosition = 'bottom';
    private justClosedViaClick = false;
    /** open() driven by a typed character (the fullscreen sheet keeps the typing in its own search). */
    private isOpeningByTyping = false;
    private positioningDriftWarned = false;
    // Core's containing-block check (an ancestor transform traps the fixed sheet) runs on the
    // first sheet of this instance only — once per instance, like positioningDriftWarned.
    private isSheetContainingBlockChecked = false;

    // How the open dropdown is presented. 'floating' anchors it to the input (the
    // default); 'fullscreen' renders it as a full-viewport overlay with its own
    // search header + close button — the phone pattern, driven from the element's
    // environmentChanged() hook via setPresentation(). See open()/enterFullscreen().
    private presentationMode: 'floating' | 'fullscreen' = 'floating';
    private fullscreenHeader: HTMLDivElement | null = null;
    private fullscreenSearchInput: HTMLInputElement | null = null;
    // Inline ✕ inside the fullscreen search box that clears the term. Shown only while
    // there's text; touch has no keyboard Escape, so this is the way to reset a search.
    private fullscreenSearchClear: HTMLButtonElement | null = null;
    // Leading mode toggle inside the fullscreen search box (opt-in via
    // isSearchModeToggleShown) that flips searchMode filter<->navigate live. Its icon
    // reflects the current mode; clicking re-projects the current term in place.
    private fullscreenModeToggle: HTMLButtonElement | null = null;
    // Navigate-mode match navigator shown under the fullscreen search box: a result
    // count ("3 of 12") plus prev/next buttons that step through matches. Touch has no
    // Ctrl / ⌘ + Arrow shortcut, so these buttons are the on-screen substitute. Only built in
    // searchMode 'navigate' (filter mode narrows the list, so it needs no jump UI).
    private fullscreenNav: HTMLDivElement | null = null;
    private fullscreenNavCount: HTMLElement | null = null;
    private fullscreenNavPrev: HTMLButtonElement | null = null;
    private fullscreenNavNext: HTMLButtonElement | null = null;
    // The open phone sheet's core modal session (null when none): inert page + Tab trap, Escape /
    // Back, scroll lock, keyboard inset. One at a time — the dropdown and the selected-items
    // popover are mutually exclusive. See startSheet() / endSheet().
    private sheetSession: ModalSession | null = null;
    /** The phone sheet animating out (core animateOut, `km-sheet--closing`): `complete` hides / tears it down. */
    private sheetExit: { handle: AnimateOutHandle; complete: () => void } | null = null;
    // The last interaction inside the open sheet was a press (not a key): its close leaves focus
    // alone instead of returning it to the control input (which would pop the soft keyboard).
    private isSheetPressUsed = false;
    // The open() in progress was started by a press (mousedown on the input / chevron): the
    // sheet swallows that tap's trailing click (core ghost-click guard, C-CA-23).
    private isOpeningByPress = false;

    // Floating UI cleanup functions
    /** The open dropdown as a core popover (kept mounted; anchored only while floating). Created per open. */
    private dropdownPopover: PopoverHandle | null = null;
    private hintCleanup: (() => void) | null = null;
    /** The open selected-items popover as a core popover (kept mounted; anchored only while floating). Created per open. */
    private selectedPopoverHandle: PopoverHandle | null = null;

    // All hover tooltips (badge text, badge-remove buttons, action buttons), keyed by id.
    private tooltips = new Map<string, TooltipHandle>();
    // Lazily created canvas for measuring the field placeholder (field-text tooltip clip check).
    private fieldMeasureCanvas?: HTMLCanvasElement;

    // Full-label reveal shown when a clipped row's info button is tapped (fullscreen
    // only). A manually-controlled popover — NOT a hover tooltip — so it stays put
    // until explicitly dismissed (a hover tooltip's synthetic mouseleave on touch
    // would flash it away). `labelRevealTrigger` tracks the button so a second tap
    // toggles it off. See toggleLabelReveal() / hideLabelReveal().
    private labelRevealTrigger: HTMLElement | null = null;
    private labelRevealPanel: HTMLDivElement | null = null;
    private labelRevealPopover: PopoverHandle | null = null;

    // Transient message ("toast") surface — see showMessage(). Rendered above the panel
    // so a veto reason (or any consumer feedback) is visible even in the fullscreen
    // overlay, where page-level UI is hidden behind the sheet.
    private messageEl: HTMLDivElement | null = null;
    private messageCleanup: (() => void) | null = null;
    private messageTimer: ReturnType<typeof setTimeout> | null = null;

    // Virtual scroll instance
    private virtualScroll: VirtualScroll<VirtualRow<T>> | null = null;
    /**
     * The virtual list's rows, built from `filteredOptions` (the same array → the same rows, so a
     * selection re-render keeps the scroll; a new list starts at the top). Grouped: a header row
     * before each group's members, in the standard render's order; otherwise the options themselves.
     */
    #virtualRows: VirtualRow<T>[] = [];
    #virtualRowsFor: T[] | null = null;
    /** Grouped rows only (else `null`: row = option index): option index → row, row → option index (-1 = header). */
    #virtualRowOfIndex: number[] | null = null;
    #virtualIndexOfRow: number[] | null = null;
    private optionsContainer: HTMLDivElement | null = null;
    private selectedPopoverVirtualScroll: VirtualScroll<T> | null = null;
    private selectedPopoverContainer: HTMLDivElement | null = null;

    // DOM elements
    private input!: HTMLInputElement;
    // The field shell (border/background) wrapping the input + trailing decorations.
    // Floating panels anchor to this (not the narrower flex <input>) so they align to
    // and match the full field width.
    private inputWrapper!: HTMLDivElement;
    private dropdown!: HTMLDivElement;
    private dropdownInner!: HTMLDivElement;
    private badgesContainer!: HTMLDivElement;
    private counter!: HTMLSpanElement;
    // Inline ✕ inside the input that wipes the whole selection (opt-in via isClearShown).
    // Always in the DOM; updateClearButton() toggles its display by selection/enabled state.
    private clearButton!: HTMLButtonElement;
    /** The chevron (`toggle` icon) beside the input; hidden under `open-trigger="manual"` (it couldn't open there). */
    private chevron?: HTMLSpanElement;
    private hint?: HTMLDivElement;
    private selectedPopover!: HTMLDivElement;

    // Document-level event handlers (stored for cleanup)

    // Cross-component "one overlay open at a time" coordination (core). activate() on
    // open() dismisses every OTHER participating overlay (multiselects, datepickers, …);
    // our onDismiss closes this dropdown when another opens. Torn down in destroy().

    // ========================================================================
    // DATA EXTRACTION METHODS (following svelte-treeview pattern)
    // ========================================================================

    /**
     * Generic field extractor with the precedence:
     *   tuple short-circuit -> callback -> primitive self -> member property -> fallback
     *
     * The callback wins over the member: every member has a built-in default (`value`, `label`,
     * `group`, …) so the member is always "set" — a `get*Callback` is the explicit override.
     *
     * Primitive items (string / number / boolean): the value and display fields (`tupleIndex` set)
     * are the item itself; every other field falls back.
     *
     * Tuple handling:
     *   - `tupleIndex` (0 | 1): for `[key, value]` items, return that slot.
     *   - `tupleSkip: true`: for any tuple, skip directly to fallback (used for icon/subtitle/group/disabled —
     *     fields that don't make sense on a 2-element array).
     *   - neither: tuples flow through the member/callback/fallback chain as if they were objects.
     *
     * `transform` is applied to tuple-slot and member-property reads (not to callback returns or the fallback),
     * so e.g. you can pass `String` to coerce numeric members to strings while letting a typed callback return its
     * own type unchanged.
     */
    private extractField<R>(item: T, opts: {
        member?: string;
        callback?: (ctx: ItemContext<T>) => R;
        tupleIndex?: 0 | 1;
        tupleSkip?: boolean;
        transform?: (raw: any) => R;
        fallback: R | (() => R);
    }): R {
        const isTuple = Array.isArray(item) && item.length === 2;

        if (isTuple) {
            if (opts.tupleSkip) {
                // skip member/callback for tuples — go straight to fallback
                return typeof opts.fallback === 'function' ? (opts.fallback as () => R)() : opts.fallback;
            }
            if (opts.tupleIndex !== undefined) {
                const raw = (item as any)[opts.tupleIndex];
                return opts.transform ? opts.transform(raw) : raw;
            }
        }

        if (opts.callback) {
            return opts.callback(this.itemCtx(item));
        }

        if (item === null || (typeof item !== 'object' && typeof item !== 'function')) {
            if (opts.tupleIndex !== undefined && item != null) {
                return opts.transform ? opts.transform(item) : (item as unknown as R);
            }
            return typeof opts.fallback === 'function' ? (opts.fallback as () => R)() : opts.fallback;
        }

        if (opts.member && (item as any)[opts.member] !== undefined) {
            const raw = (item as any)[opts.member];
            return opts.transform ? opts.transform(raw) : raw;
        }

        return typeof opts.fallback === 'function' ? (opts.fallback as () => R)() : opts.fallback;
    }

    private getItemValue(item: T): string | number {
        return this.extractField<string | number>(item, {
            tupleIndex: 0,
            member: this.options.valueMember,
            callback: this.options.getValueCallback,
            fallback: '[N/A]'
        });
    }

    private getItemDisplayValue(item: T): string {
        return this.extractField<string>(item, {
            tupleIndex: 1,
            member: this.options.displayValueMember,
            callback: this.options.getDisplayValueCallback,
            transform: String,
            fallback: () => this.labels.text('labels.noDisplayValue')
        });
    }

    /**
     * Badge display falls back to the regular display value rather than '[N/A]', so consumers can override badge
     * text independently. Doesn't fit the extractField shape (no tuple/member layer of its own).
     */
    private getItemBadgeDisplayValue(item: T, info?: BadgeRenderInfo): string {
        if (this.options.getBadgeDisplayCallback) return this.options.getBadgeDisplayCallback(this.badgeCtx(item, info));
        if (this.options.isBadgeFullTitleShown) {
            const fullTitle = this.getItemFullTitle(item);
            if (fullTitle) return fullTitle;
        }
        return this.getItemDisplayValue(item);
    }

    /**
     * Full title — a fully-qualified label supplied with the data (never computed here). Used by
     * badges when `isBadgeFullTitleShown` is on. Returns undefined when the option has none.
     */
    private getItemFullTitle(item: T): string | undefined {
        return this.extractField<string | undefined>(item, {
            tupleSkip: true,
            member: this.options.fullTitleMember,
            callback: this.options.getFullTitleCallback,
            transform: String,
            fallback: undefined
        });
    }

    /** Raw search value (member / callback / display-value fallback), computed once per item. */
    private getRawSearchValue(item: T): unknown {
        if (this.rawSearchValues.has(item)) return this.rawSearchValues.get(item);
        const raw = this.extractField<unknown>(item, {
            member: this.options.searchValueMember,
            callback: this.options.getSearchValueCallback,
            // Keep objects (they're for searchCallback); stringify scalars.
            transform: (v) => (v !== null && typeof v === 'object') ? v : String(v),
            fallback: () => this.getItemDisplayValue(item)
        });
        this.rawSearchValues.set(item, raw);
        return raw;
    }

    /**
     * The string internal search works on. An object search value is meant for a custom
     * `searchCallback`, so internal search falls back to the display value (warning once).
     */
    private getSearchString(item: T): string {
        const raw = this.getRawSearchValue(item);
        if (typeof raw === 'string') return raw;
        if (raw !== null && typeof raw === 'object') {
            if (!this.hasWarnedObjectSearchValue) {
                this.hasWarnedObjectSearchValue = true;
                dataLogger.warn(`[${this.instanceId}] getSearchValueCallback returned an object: internal search needs a string, so it falls back to the display value. Object search values are for a custom searchCallback (context.entries).`);
            }
            return this.getItemDisplayValue(item);
        }
        return raw == null ? '' : String(raw);
    }

    /** Search string normalized per `searchBehavior`, computed once per item. */
    private getPreparedSearchValue(item: T): string {
        let prepared = this.preparedSearchValues.get(item);
        if (prepared === undefined) {
            prepared = normalizeSearchText(this.getSearchString(item), this.options.searchBehavior || 'normalized');
            this.preparedSearchValues.set(item, prepared);
        }
        return prepared;
    }

    /** Drop every cached search value (options replaced/mutated, or a pipeline input changed). */
    private invalidateSearchValues(): void {
        this.rawSearchValues.clear();
        this.preparedSearchValues.clear();
        this.searchEntries = null;
    }

    /** `{ data, searchValue }` for every option — searchCallback's `context.entries`. */
    private getSearchEntries(): ReadonlyArray<SearchEntry<T>> {
        if (!this.searchEntries) {
            this.searchEntries = Object.freeze(this.allOptions.map(data => Object.freeze({
                data,
                searchValue: this.getRawSearchValue(data)
            })));
        }
        return this.searchEntries;
    }

    private searchTermContext(term: string, target: SearchTermContext['target']): SearchTermContext {
        return {
            term,
            target,
            behavior: this.options.searchBehavior || 'normalized',
            match: this.options.searchMatch || 'contains'
        };
    }

    /**
     * Prepare a term for internal matching: `getSearchTermCallback` when set (and `useCallback`),
     * else trim + normalizeSearchText — or compile it as a pattern for search-match="regex".
     * `useCallback` is false on the searchCallback path, where this only drives highlighting.
     */
    private prepareSearchTerm(term: string, useCallback: boolean): ActiveSearchTerm {
        // Below min-search-length there is no term: no filtering, no navigate jumps, no highlight.
        // Measured on the text as typed (same gate as the searchCallback path) — whitespace can
        // be meaningful (" b" for a code); trimming is the term preparation's call, not the gate's.
        if (term.length < (this.options.minSearchLength || 0)) return NO_SEARCH_TERM;
        const callback = useCallback ? this.options.getSearchTermCallback : null;
        return prepareSearchTerm(term, {
            behavior: this.options.searchBehavior || 'normalized',
            match: this.options.searchMatch || 'contains',
            regex: this.searchRegex,
            getSearchTermCallback: callback ? (t) => callback(this.ctx(this.searchTermContext(t, 'internal'))) : undefined,
            objectTermCallback: () => {
                if (this.hasWarnedObjectSearchTerm) return;
                this.hasWarnedObjectSearchTerm = true;
                dataLogger.warn(`[${this.instanceId}] getSearchTermCallback returned an object for internal search (target "internal"): return a string or RegExp. Objects are for a custom searchCallback.`);
            },
        });
    }

    /**
     * The prepared term for the current `searchTerm`. handleSearch sets it (with the
     * beforeSearchCallback result); any other change of searchTerm (clearing, closing)
     * re-derives it here, so the tree rebuild and highlighting never read a stale term.
     */
    private currentSearchTerm(): ActiveSearchTerm {
        if (this.activeTermFor !== this.typedTerm) {
            this.activeTerm = this.prepareSearchTerm(this.typedTerm, !this.options.searchCallback);
            this.activeTermFor = this.typedTerm;
        }
        return this.activeTerm;
    }

    /** Whether an option matches the prepared internal-search term (values computed lazily, cached per item). */
    private matchesSearchTerm(item: T, term: ActiveSearchTerm): boolean {
        return matchesSearchTerm(term, this.options.searchMatch || 'contains',
            () => this.getPreparedSearchValue(item), () => this.getSearchString(item));
    }

    /** Sort key for `selectedOrder === 'member'` (member/callback pattern). */
    private getItemSortKey(item: T): string | number {
        return this.extractField<string | number>(item, {
            tupleSkip: true,
            member: this.options.selectedOrderMember,
            callback: this.options.getSelectedOrderCallback,
            fallback: ''
        });
    }

    /**
     * Selected options in the order they should be DISPLAYED (badges / partial "+N more" / popover).
     * Never mutates state — always returns a fresh array. Display concern only: selectedValue/form
     * output/selectedOptions keep as-selected (insertion) order. See `selectedOrder`.
     */
    /** Text comparer for every sort (selected order, tree siblings): core `getCollator` — the
     *  `locale` input → page-wide → browser, numeric-aware ("item 2" before "item 10"). */
    private textCompare(): (a: string, b: string) => number {
        return getCollator(this.options.locale, { numeric: true }, this.hostEl()).compare;
    }

    private getOrderedSelectedOptions(): T[] {
        const items = Array.from(this.selectedByValue.values());
        const mode = this.options.selectedOrder ?? 'as-selected';
        if (mode === 'as-selected' || items.length < 2) return items;

        const sorted = items.slice();
        const compare = this.textCompare();
        switch (mode) {
            case 'label-asc':
                sorted.sort((a, b) => compare(this.getItemBadgeDisplayValue(a), this.getItemBadgeDisplayValue(b)));
                break;
            case 'label-desc':
                sorted.sort((a, b) => compare(this.getItemBadgeDisplayValue(b), this.getItemBadgeDisplayValue(a)));
                break;
            case 'member':
                sorted.sort((a, b) => {
                    const ka = this.getItemSortKey(a);
                    const kb = this.getItemSortKey(b);
                    if (typeof ka === 'number' && typeof kb === 'number') return ka - kb;
                    return compare(String(ka), String(kb));
                });
                break;
            case 'custom':
                if (this.options.selectedOrderCompareCallback) {
                    const compare = this.options.selectedOrderCompareCallback;
                    sorted.sort((a, b) => compare(this.ctx({ a, b })));
                }
                break;
        }
        return sorted;
    }

    private getItemIcon(item: T): string | undefined {
        return this.extractField<string | undefined>(item, {
            tupleSkip: true,
            member: this.options.iconMember,
            callback: this.options.getIconCallback,
            transform: String,
            fallback: undefined
        });
    }

    private getItemSubtitle(item: T): string | undefined {
        return this.extractField<string | undefined>(item, {
            tupleSkip: true,
            member: this.options.subtitleMember,
            callback: this.options.getSubtitleCallback,
            transform: String,
            fallback: undefined
        });
    }

    private getItemGroup(item: T): string | undefined {
        return this.extractField<string | undefined>(item, {
            tupleSkip: true,
            member: this.options.groupMember,
            callback: this.options.getGroupCallback,
            transform: String,
            fallback: undefined
        });
    }

    private getItemDisabled(item: T): boolean {
        return this.extractField<boolean>(item, {
            tupleSkip: true,
            member: this.options.isDisabledMember,
            callback: this.options.getIsDisabledCallback,
            transform: Boolean,
            fallback: false
        });
    }

    /**
     * Tree mode: whether the visible node at `index` may be selected. Non-selectable
     * nodes (see `isSelectableMember`/`getIsSelectableCallback`) still render — just
     * without a checkbox — but are skipped by focus and cannot be toggled. Always
     * true outside tree mode. `treeNodes` is index-aligned with `filteredOptions`.
     */
    private isIndexSelectable(index: number): boolean {
        if (!this.isTreeMode()) return true;
        const node = this.treeNodes[index];
        return node ? node.isSelectable !== false : true;
    }

    /** The active pick limit — a positive `maxSelectedCount` in multiple mode — or null. */
    private selectionLimit(): number | null {
        const max = this.options.maxSelectedCount;
        return this.options.isMultiple && typeof max === 'number' && max > 0 ? max : null;
    }

    /** The active minimum — a positive `minSelectedCount` in multiple mode — or null. */
    private selectionMinimum(): number | null {
        const min = this.options.minSelectedCount;
        return this.options.isMultiple && typeof min === 'number' && min > 0 ? min : null;
    }

    /** Picks still missing to reach the minimum (0 once met), or null without one. */
    private missingPicks(): number | null {
        const min = this.selectionMinimum();
        return min === null ? null : Math.max(0, min - this.selectedValues.size);
    }

    /** Picks left under the limit (0 at / over it — a programmatic value is not truncated), or null without one. */
    private remainingPicks(): number | null {
        const max = this.selectionLimit();
        return max === null ? null : Math.max(0, max - this.selectedValues.size);
    }

    /** True when the limit is set and reached: the user can't add another option. */
    private isAtSelectionLimit(): boolean {
        return this.remainingPicks() === 0;
    }

    /** `options` capped to the picks left under the limit (display order kept); all of them without a limit. */
    private capToLimit(options: T[]): T[] {
        const remaining = this.remainingPicks();
        return remaining === null || options.length <= remaining ? options : options.slice(0, remaining);
    }

    /**
     * Whether the keyboard highlight may land on the visible row at `index`: the option isn't
     * disabled and (tree mode) the node is selectable. Arrow keys, Home/End, PageUp/PageDown,
     * Ctrl / ⌘ + arrow match jumps and every auto-focus (first search result, the selected row on
     * open) skip rows that fail this, so a disabled row is never the active one (core review
     * A-21, like core `/menu`).
     */
    private isIndexFocusable(index: number): boolean {
        const option = this.filteredOptions[index];
        if (option === undefined) return false;
        return !this.getItemDisabled(option) && this.isIndexSelectable(index);
    }

    /** The first focusable visible row, or -1 when there is none (every row disabled). */
    private firstFocusableIndex(): number {
        const total = this.filteredOptions.length;
        for (let i = 0; i < total; i++) if (this.isIndexFocusable(i)) return i;
        return -1;
    }

    /**
     * Keep the highlight valid after the list changed under it (options swapped, `refresh()`):
     * clamp it into range, then move it off a row that is no longer focusable (an option that
     * became disabled) to the nearest focusable one, preferring upwards; none: -1.
     */
    private clampFocusedIndex(): void {
        if (this.focusedIndex < 0) return;
        const total = this.filteredOptions.length;
        if (this.focusedIndex >= total) this.focusedIndex = total - 1;
        if (this.focusedIndex >= 0 && !this.isIndexFocusable(this.focusedIndex)) {
            this.focusedIndex = this.resolveFocusableIndex(this.focusedIndex, -1, total);
        }
    }

    /** Whether an option may be selected. Always true outside tree mode. */
    private isOptionSelectable(option: T): boolean {
        if (!this.isTreeMode()) return true;
        const index = this.filteredOptions.indexOf(option);
        if (index >= 0) return this.isIndexSelectable(index);
        // Option identity may not match (rebuilt list): fall back to a value match.
        const value = String(this.getItemValue(option));
        const node = this.treeNodes.find(n => String(this.getItemValue(n.data as T)) === value);
        return node ? node.isSelectable !== false : true;
    }

    constructor(element: HTMLElement, options: Partial<MultiSelectConfig<T>> = {}) {
        this.element = element;
        this.instanceId = createId('MS');

        // Engine defaults come from config only: the element passes every input (its input
        // table's defaults included) through getEngineConfig() — no second default table here.
        this.options = { options: [], ...options };

        this.init();
    }

    private init(): void {
        this.parseOptions();
        this.buildHTML();
        this.attachEvents();
        this.parseInitialSelection();
        // Submit the initial selection (`value` attribute / defaultValue) without waiting
        // for the first interaction.
        this.updateHiddenInput();
        this.reconcileInteractionState();

        initLogger.debug(`Initialized [${this.instanceId}] with options:`, {
            placeholder: this.getPlaceholderText(),
            totalOptions: this.allOptions.length,
            shouldCloseOnSelect: this.options.shouldCloseOnSelect
        });
    }

    private parseOptions(): void {
        if (this.options.options) this.allOptions = this.options.options;

        this.filteredOptions = [...this.allOptions];

        if (this.isTreeMode()) {
            this.buildTree();
        }
    }

    // ========================================================================
    // TREE MODE
    // ========================================================================

    /** Whether options should be rendered as an (always-expanded) tree. */
    private isTreeMode(): boolean {
        if (this.options.isTreeEnabled === false) return false;
        return !!(this.options.isTreeEnabled || this.options.pathMember || this.options.getPathCallback);
    }

    /** (Re)build the ltree from `allOptions` and derive the visible flat list. */
    private buildTree(): void {
        this.tree = createLTree<T>({
            idMember: this.options.valueMember,
            pathMember: this.options.pathMember,
            getPathCallback: this.options.getPathCallback
                ? (item: T) => this.options.getPathCallback!(this.itemCtx(item))
                : undefined,
            parentPathMember: this.options.parentPathMember,
            levelMember: this.options.levelMember,
            hasChildrenMember: this.options.hasChildrenMember,
            getParentPathCallback: this.options.getParentPathCallback
                ? (item: T) => this.options.getParentPathCallback!(this.itemCtx(item))
                : undefined,
            getLevelCallback: this.options.getLevelCallback
                ? (item: T) => this.options.getLevelCallback!(this.itemCtx(item))
                : undefined,
            getHasChildrenCallback: this.options.getHasChildrenCallback
                ? (item: T) => this.options.getHasChildrenCallback!(this.itemCtx(item))
                : undefined,
            isSelectableMember: this.options.isSelectableMember,
            getIsSelectableCallback: this.options.getIsSelectableCallback
                ? (node: LTreeNode<T>) => this.options.getIsSelectableCallback!(Object.assign(this.itemCtx(node.data as T), { node }))
                : undefined,
            treePathSeparator: this.options.treePathSeparator,
            treeId: this.instanceId,
            getDisplayValueCallback: (node) => this.getItemDisplayValue(node.data as T),
            compare: this.textCompare()
        });
        this.tree.insertArray(this.allOptions);
        this.cascadeIndex = this.isCascadeMode()
            ? buildCascadeIndex(this.tree, (d) => String(this.getItemValue(d)))
            : null;
        this.rebuildTreeVisible();
    }

    /**
     * Whether cascade checkbox mode is active: a multi-select tree with
     * `checkbox-mode` NOT set to `independent`. Checking a node then toggles its
     * whole subtree and branches show a tristate box. Cascade is the DEFAULT
     * (unset → cascade); opt out per-instance with `checkbox-mode="independent"`.
     * Only ever active in tree + multiple — no subtree to cascade otherwise.
     */
    private isCascadeMode(): boolean {
        return this.isTreeMode()
            && this.options.isMultiple !== false
            && this.options.checkboxMode !== 'independent';
    }

    private cascadePolicy(): CascadeSelectPolicy {
        return this.options.cascadeSelectPolicy ?? 'rolled-up';
    }

    /** Refresh the derived checked-atom set from the emitted `selectedValues`. */
    private refreshCascadeAtoms(): void {
        if (this.isCascadeMode() && this.cascadeIndex) {
            this.cascadeCheckedAtoms = expandToAtoms(this.cascadeIndex, this.selectedValues);
        }
    }

    /**
     * Toggle a tree node in cascade mode: flip its whole subtree, re-project the
     * checked atoms to emitted values under the active policy, and commit the diff
     * so badges / form / change events reflect the policy (rolled-up branches, etc.).
     */
    /**
     * Cascade mode + a pick limit: whether checking `node`'s subtree would project to more emitted
     * values than the limit allows (and more than today — a toggle that doesn't grow the list passes).
     */
    private cascadeToggleExceedsLimit(node: LTreeNode<T>): boolean {
        const max = this.selectionLimit();
        if (max === null || !this.cascadeIndex) return false;
        const index = this.cascadeIndex;
        const { checkedAtoms } = toggleNodeCascade(index, node, expandToAtoms(index, this.selectedValues));
        const size = this.computeCascadeValues(checkedAtoms).length;
        return size > max && size > this.selectedValues.size;
    }

    /** The emitted values of a checked-atom set under the active policy. */
    private computeCascadeValues(checkedAtoms: Set<string>): string[] {
        return computeSelection(this.cascadeIndex!, checkedAtoms, this.cascadePolicy(), (d) => String(this.getItemValue(d)));
    }

    private toggleTreeCascade(node: LTreeNode<T>): void {
        const index = this.cascadeIndex!;
        const before = expandToAtoms(index, this.selectedValues);
        const { checkedAtoms } = toggleNodeCascade(index, node, before);
        this.commitCascadeAtoms(checkedAtoms);
    }

    /**
     * Given a checked-atom set, project it to emitted values under the active
     * policy, diff it against the current selection, and commit. Shared by every
     * cascade entry point (node toggle, Select All) so they all emit the same
     * policy-projected shape (e.g. a full subtree rolls up to one value).
     */
    private commitCascadeAtoms(checkedAtoms: Set<string>): void {
        const index = this.cascadeIndex!;
        const emitted = computeSelection(
            index,
            checkedAtoms,
            this.cascadePolicy(),
            (d) => String(this.getItemValue(d))
        );

        const newSet = new Set(emitted);
        const added: T[] = [];
        const removed: T[] = [];
        for (const [val, opt] of this.selectedByValue) {
            if (!newSet.has(val)) removed.push(opt);
        }
        const newOptions = new Map<string, T>();
        for (const val of emitted) {
            const resolved = index.nodeByValue.get(val)?.data as T | undefined;
            const opt = resolved ?? this.selectedByValue.get(val);
            if (opt === undefined) continue;
            newOptions.set(val, opt);
            if (!this.selectedValues.has(val)) added.push(opt);
        }

        this.selectedValues = newSet;
        this.selectedByValue = newOptions;
        this.cascadeCheckedAtoms = checkedAtoms;
        this.commit({ added, removed });
    }

    /**
     * The "meaningful selection" list used by the counter chip — the rolled-up
     * minimal cover, regardless of the active emit policy. In cascade mode
     * `leaves`/`all` emit many values for a single branch pick, which made the
     * counter read e.g. `[5]` for what a person experiences as two selections.
     * The counter should count the branches actually chosen, and stay stable when
     * the policy knob flips. Outside cascade this is just the selected options.
     */
    private counterSelection(): T[] {
        if (this.isCascadeMode() && this.cascadeIndex) {
            const emitted = computeSelection(
                this.cascadeIndex,
                this.cascadeCheckedAtoms,
                'rolled-up',
                (d) => String(this.getItemValue(d))
            );
            const out: T[] = [];
            for (const val of emitted) {
                const node = this.cascadeIndex.nodeByValue.get(val);
                const opt = (node?.data as T | undefined) ?? this.selectedByValue.get(val);
                if (opt !== undefined) out.push(opt);
            }
            return out;
        }
        return Array.from(this.selectedByValue.values());
    }

    /** Native `title` for the counter chip: the picked items, capped so it can't grow unbounded. */
    private buildCounterTooltip(items: T[]): string {
        const MAX = 12;
        const labels = items.slice(0, MAX).map(o => this.getItemBadgeDisplayValue(o));
        if (items.length > MAX) {
            const remainingCount = items.length - MAX;
            const ctx: CounterTooltipContext<T> = this.ctx({ shownCount: MAX, totalCount: items.length, remainingCount, count: remainingCount });
            labels.push(this.labels.text('tooltips.andMore', { ctx }));
        }
        return labels.join('\n');
    }

    /**
     * Derive `treeNodes` + `filteredOptions` from the full tree, applying the
     * current search term. Matching nodes keep all their ancestors visible so
     * indentation stays coherent (the tree is always fully expanded).
     */
    private rebuildTreeVisible(): void {
        if (!this.tree) {
            this.treeNodes = [];
            return;
        }

        const all = this.tree.flatNodes;
        const term = this.options.isSearchEnabled ? this.currentSearchTerm() : NO_SEARCH_TERM;

        let nodes: LTreeNode<T>[];
        if (term.kind === 'none') {
            nodes = all;
        } else {
            const sep = this.tree.treePathSeparator;
            const required = new Set<string>();
            for (const node of all) {
                if (this.matchesSearchTerm(node.data as T, term)) {
                    // Keep this node and every ancestor on its path.
                    const segments = node.path.split(sep);
                    for (let i = 1; i <= segments.length; i++) {
                        required.add(segments.slice(0, i).join(sep));
                    }
                }
            }
            nodes = all.filter(node => required.has(node.path));
        }

        this.treeNodes = nodes;
        this.filteredOptions = nodes.map(node => node.data as T);
    }

    /**
     * Reset the visible list to "everything". **Tree-aware**: in tree mode it
     * rebuilds `treeNodes` (kept index-aligned with `filteredOptions`) from the
     * full tree, so the two never drift. A raw `filteredOptions = [...allOptions]`
     * would leave `treeNodes` stale after clearing a search — the virtual list
     * then reserves height for every option but renders blank rows because
     * `treeNodes[index]` is undefined. Always use this to clear the visible list.
     */
    private resetVisibleToAll(): void {
        if (this.isTreeMode()) {
            this.rebuildTreeVisible();
        } else {
            this.filteredOptions = [...this.allOptions];
        }
    }

    /**
     * Tree mode: derive the visible list from an **external** set of matched
     * options — e.g. the results returned by `searchCallback` — keeping each
     * match's ancestors so indentation stays coherent. This is the async-search
     * analogue of `rebuildTreeVisible`: the matching is done by the caller (their
     * own index/engine) instead of a local substring test, but ancestor
     * preservation and `treeNodes`/`filteredOptions` index-alignment still happen
     * here. Pass all options to show the whole tree.
     */
    private rebuildTreeVisibleFromMatches(matches: T[]): void {
        if (!this.tree) {
            this.treeNodes = [];
            this.filteredOptions = [];
            return;
        }
        const all = this.tree.flatNodes;
        const sep = this.tree.treePathSeparator;
        const matchedValues = new Set((matches || []).map(m => String(this.getItemValue(m))));

        const required = new Set<string>();
        for (const node of all) {
            if (matchedValues.has(String(this.getItemValue(node.data as T)))) {
                const segments = node.path.split(sep);
                for (let i = 1; i <= segments.length; i++) {
                    required.add(segments.slice(0, i).join(sep));
                }
            }
        }

        const nodes = all.filter(node => required.has(node.path));
        this.treeNodes = nodes;
        this.filteredOptions = nodes.map(node => node.data as T);
    }

    /**
     * Tree + `search-mode="navigate"`: keep the ENTIRE tree visible (the tree is always
     * fully expanded, so `flatNodes` is the whole thing) and record which visible rows
     * match the term in `matchingIndices` — the flat-list navigate behavior, but over
     * `treeNodes`. Filter mode collapses the hierarchy to matches + ancestors; navigate
     * mode instead leaves the structure intact so the user can jump between matches
     * (Ctrl / ⌘ + Arrow on desktop, the fullscreen navigator on touch). Returns the index of
     * the first match, or -1 (no term / no matches), so the caller can set focus.
     */
    private rebuildTreeVisibleForNavigate(): number {
        this.matchingIndices.clear();
        if (!this.tree) {
            this.treeNodes = [];
            this.filteredOptions = [];
            return -1;
        }
        const all = this.tree.flatNodes;
        this.treeNodes = all;
        this.filteredOptions = all.map(node => node.data as T);

        const term = this.currentSearchTerm();
        if (term.kind === 'none') return -1;

        let firstMatchIndex = -1;
        all.forEach((node, index) => {
            if (this.matchesSearchTerm(node.data as T, term)) {
                this.matchingIndices.add(index);
                if (firstMatchIndex === -1 && this.isIndexFocusable(index)) firstMatchIndex = index;
            }
        });
        return firstMatchIndex;
    }

    /**
     * (Re)compute `isRTL` and derive the direction-mirrored badges position. Pure state — callers
     * apply the DOM effects (class toggle, panel `dir`, badge re-render). The element passes core's
     * `isRtl` (the effective CSS `direction`, so a nested `dir="ltr"` inside an RTL page and a CSS
     * `direction` rule count); a bare engine (unit tests) reads the computed direction of its host.
     */
    private detectRTL(): void {
        if (this.options.isRtl) {
            this.isRTL = this.options.isRtl();
        } else {
            const rootNode = this.element.getRootNode();
            const hostElement = rootNode instanceof ShadowRoot ? (rootNode.host as HTMLElement) : this.element;
            this.isRTL = typeof getComputedStyle === 'function' && getComputedStyle(hostElement).direction === 'rtl';
        }
        initLogger.debug(`[${this.instanceId}] RTL:`, this.isRTL);

        // Mirror badgesPosition (left<->right) in RTL — a logical placement choice.
        this.effectiveBadgesPosition = this.options.badgesPosition || 'bottom';
        if (this.isRTL) {
            if (this.effectiveBadgesPosition === 'left') this.effectiveBadgesPosition = 'right';
            else if (this.effectiveBadgesPosition === 'right') this.effectiveBadgesPosition = 'left';
        }
    }

    /**
     * Re-read `dir` and re-apply RTL mirroring live. The web-component calls this when
     * its `dir` attribute changes at runtime (e.g. an app-wide language/direction
     * switch). Most layout follows the inherited CSS `direction` automatically (the
     * component is authored with logical properties); this fixes the parts pinned at
     * build time — the `.ms--rtl` class (badges/count-display placement) and the
     * explicit `dir` on the shadow-root-appended panels (which don't sit under the
     * `.ms--rtl` element, so they'd otherwise keep a stale build-time direction).
     */
    public refreshDirection(): void {
        if (!this.element) return;
        const before = this.isRTL;
        this.detectRTL();

        this.element.classList.toggle('ms--rtl', this.isRTL);

        // Set `dir` explicitly on the panels: 'rtl' to mirror, 'ltr' to OVERRIDE a
        // stale build-time 'rtl' when switching back (they're outside .ms--rtl and
        // wouldn't otherwise re-inherit deterministically).
        const dir = this.isRTL ? 'rtl' : 'ltr';
        if (this.dropdown) this.dropdown.dir = dir;
        if (this.hint) this.hint.dir = dir;
        if (this.selectedPopover) this.selectedPopover.dir = dir;

        // Badge/count placement is class-level (mirrored position class), so re-render.
        if (before !== this.isRTL) this.renderBadges();
    }

    private buildHTML(): void {
        // Get container for dropdown/hint/popover (Shadow DOM; a bare engine: the nearest open
        // modal <dialog> / popover around the element — core findOverlayContainer — else body)
        const container = this.options.container || findOverlayContainer(this.element);

        // Detect RTL from the host's `dir` (or an RTL ancestor) and derive the
        // direction-mirrored badges position. Extracted so a runtime `dir` change
        // can re-run it (see refreshDirection()).
        this.detectRTL();

        // Add classes to the element
        this.element.classList.add('ms');

        if (this.isRTL) {
            this.element.classList.add('ms--rtl');
            initLogger.debug(`[${this.instanceId}] Added ms--rtl class to element`);
        }

        if (!this.options.isCheckboxesShown || !this.options.isMultiple) {
            this.element.classList.add('ms--no-checkboxes');
        }

        if (!this.options.isSelectedPopoverEnabled) {
            this.element.classList.add('ms--no-selected-popover');
        }

        // Create input wrapper (the field shell — floating panels anchor to this)
        const inputWrapper = document.createElement('div');
        inputWrapper.className = 'ms__input-wrapper';
        this.inputWrapper = inputWrapper;

        this.input = document.createElement('input');
        this.input.type = 'text';
        this.input.className = 'ms__input';
        this.input.placeholder = this.getPlaceholderText();
        this.input.autocomplete = 'off';
        this.setComboboxAria(this.input);

        this.input.readOnly = this.isInputReadOnly();

        // The chevron is ms's `toggle` icon (core renderIcon over MS_ICONS: a masked glyph by
        // default, replaceable by name). It's a real flex box beside the input (not an overlay
        // the click falls through), so it drives open/close itself, mirroring the input's
        // mousedown toggle.
        const toggle = document.createElement('span');
        toggle.className = 'ms__toggle';
        this.setIcon(toggle, 'toggle');
        this.chevron = toggle;
        this.reconcileChevron();
        toggle.addEventListener('mousedown', (e) => {
            e.preventDefault();      // keep the tap from shifting focus; we drive open/close directly
            e.stopPropagation();
            if (this.#isOpen) {
                this.justClosedViaClick = true;
                this.closeWith('toggle');
                setTimeout(() => { this.justClosedViaClick = false; }, 0);
            } else {
                // `open-trigger="manual"`: a click never opens (the chevron is hidden there; only code and ↓ / Enter do).
                if (this.openTrigger === 'manual') return;
                this.openFromPress();
                // Focus the search field so keyboard nav works right after opening (open()
                // already guards the trailing click). The fullscreen overlay owns its own focus.
                if (this.presentationMode !== 'fullscreen') this.input.focus();
            }
        });

        this.counter = document.createElement('span');
        this.counter.className = 'ms__counter';
        this.counter.style.display = 'none';

        // Inline clear (✕). tabIndex -1 keeps it out of the tab order (it mirrors the
        // Clear-All action); mousedown/preventDefault stops the tap blurring the input
        // first, so clearClick() can clear and then restore focus. Hidden until
        // updateClearButton() finds a selection to clear.
        this.clearButton = document.createElement('button');
        this.clearButton.type = 'button';
        this.clearButton.className = 'ms__input-clear';
        this.setIcon(this.clearButton, 'clearSelection');
        this.clearButton.tabIndex = -1;
        this.clearButton.setAttribute('aria-label', this.labels.text('ariaLabels.clearAllSelections'));
        this.clearButton.style.display = 'none';
        this.clearButton.addEventListener('mousedown', (e) => e.preventDefault());
        this.clearButton.addEventListener('click', (e) => {
            e.stopPropagation();
            this.clearClick();
        });

        inputWrapper.appendChild(this.input);
        inputWrapper.appendChild(this.counter);
        inputWrapper.appendChild(this.clearButton);
        inputWrapper.appendChild(toggle);

        // Create badges container
        this.badgesContainer = document.createElement('div');
        this.badgesContainer.className = 'ms__badges';

        // Create wrapper for input and badges (needed for positioning)
        const wrapper = document.createElement('div');
        wrapper.className = 'ms__wrapper';

        // Add layout modifier based on badges position
        if (this.effectiveBadgesPosition === 'left' || this.effectiveBadgesPosition === 'right') {
            wrapper.classList.add('ms__wrapper--inline');
        }

        // Build the structure: element contains wrapper, which contains inputWrapper and badgesContainer
        wrapper.appendChild(inputWrapper);
        wrapper.appendChild(this.badgesContainer);
        this.element.appendChild(wrapper);

        // Field text cut by the ellipsis → the full text in a hover tooltip.
        this.attachInputTooltip();

        // The dropdown, hint, and popover are appended to the CONTAINER (the shadow
        // root / body), not under the .ms--rtl element — so they can't inherit RTL
        // from that class, and the component's logical properties need `direction`
        // to resolve. Direction does inherit from the host's `dir="rtl"`, but set
        // `dir` explicitly on each panel too so RTL is deterministic regardless of
        // how it was detected (host attr vs. ancestor) or where the panel is portaled.
        const panelDir = this.isRTL ? 'rtl' : null;

        // Create dropdown (attached to container)
        this.dropdown = document.createElement('div');
        this.dropdown.className = 'ms__dropdown';
        if (panelDir) this.dropdown.dir = panelDir;
        // Inner wrapper handles scrolling, outer clips to border-radius
        this.dropdownInner = document.createElement('div');
        this.dropdownInner.className = 'ms__dropdown-inner';
        this.dropdown.appendChild(this.dropdownInner);
        container.appendChild(this.dropdown);

        // Create hint if provided (attached to container)
        this.reconcileSearchHint(container);

        // Create selected popover (attached to container)
        this.selectedPopover = document.createElement('div');
        this.selectedPopover.className = 'ms__selected-popover';
        if (panelDir) this.selectedPopover.dir = panelDir;
        container.appendChild(this.selectedPopover);

        this.renderDropdown();
    }

    /**
     * Check if virtual scroll should be used
     */
    private shouldUseVirtualScroll(): boolean {
        if (!this.options.isVirtualScrollEnabled) return false;

        const threshold = this.options.virtualScrollThreshold ?? 100;
        return this.filteredOptions.length >= threshold;
    }

    /**
     * Check if any options have groups
     */
    private hasGroups(): boolean {
        return this.filteredOptions.some(option => {
            const group = this.getItemGroup(option);
            return group && group.trim() !== '';
        });
    }

    /**
     * Whether the flat-group cascade checkbox is active: a multi-select, grouped,
     * non-tree list with `group-select-mode="cascade"`. When on, each group header
     * gets a tristate checkbox that toggles all of that group's visible members.
     * Tree mode has its own `checkbox-mode` cascade, so this stays flat-only.
     */
    private isGroupCascadeActive(): boolean {
        return !this.isTreeMode()
            && this.options.isMultiple !== false
            && !!this.options.isGroupsAllowed
            && this.options.groupSelectMode === 'cascade'
            && this.hasGroups();
    }

    /**
     * Tristate check-state of a group from its members: `checked` if every
     * non-disabled member is selected, `unchecked` if none are, else
     * `indeterminate`. Disabled members are excluded from the denominator so a
     * group with a stuck-disabled member can still read fully checked. An empty
     * (or all-disabled) group reads `unchecked`.
     */
    private groupCheckState(members: T[]): NodeCheckState {
        return this.groupSelectionInfo(members).checkState;
    }

    /**
     * Selection roll-up for a flat group's (visible) members: which are selected, how many, and
     * the tristate check-state. `selectedCount` counts every selected member (including a
     * disabled-but-selected one) — it's the "N behind the group title". `checkState` excludes
     * disabled members from its denominator (mirrors the select-all), so a group with a stuck
     * disabled member can still read fully `checked`. Shared by the header count, the tristate
     * checkbox, and the `renderGroupLabelContentCallback` context.
     */
    private groupSelectionInfo(members: T[]): {
        members: T[];
        selectedMembers: T[];
        selectedCount: number;
        memberCount: number;
        selectableCount: number;
        checkState: NodeCheckState;
    } {
        let selectableCount = 0;
        let selectedSelectable = 0;
        const selectedMembers: T[] = [];
        for (const opt of members) {
            const disabled = this.getItemDisabled(opt);
            const isSelected = this.selectedValues.has(String(this.getItemValue(opt)));
            if (!disabled) selectableCount++;
            if (isSelected) {
                selectedMembers.push(opt);
                if (!disabled) selectedSelectable++;
            }
        }
        const checkState: NodeCheckState =
            selectableCount === 0 || selectedSelectable === 0
                ? 'unchecked'
                : selectedSelectable === selectableCount ? 'checked' : 'indeterminate';
        return {
            members,
            selectedMembers,
            selectedCount: selectedMembers.length,
            memberCount: members.length,
            selectableCount,
            checkState
        };
    }

    /**
     * Formats the small count chip shared by the in-input counter and the per-group header count.
     * Default `[selected]` (matches the historical in-input `[N]`; the number locale-formatted via core
     * `formatNumber`, `locale` → page → browser); a `getCountLabelCallback` (raw numbers) can
     * switch both to e.g. `selected/total`.
     */
    private formatCountLabel(selected: number, total: number, groupName?: string, ctx = this.countLabelCtx(selected, total, groupName)): string {
        if (this.options.getCountLabelCallback) return this.options.getCountLabelCallback(ctx);
        return `[${formatNumber(selected, { locale: this.options.locale ?? undefined })}]`;
    }

    /** The {@link CountLabelContext} of a count chip — `getCountLabelCallback`'s ctx and the `ariaLabels.groupSelected` label ctx. */
    private countLabelCtx(selected: number, total: number, groupName?: string): CountLabelContext<T> {
        return this.renderCtx(groupName === undefined
            ? { selectedCount: selected, totalCount: total, count: selected }
            : { selectedCount: selected, totalCount: total, groupName, count: selected });
    }

    /**
     * Trailing count chip for a group header — any grouped list (rendered only when >0 selected).
     * The chip is a generic `<span>` (ARIA ignores an `aria-label` there), so the visible `[N]` is
     * `aria-hidden` and the spoken text (`ariaLabels.groupSelected`) is a visually hidden sibling.
     */
    private groupCountHtml(selectedCount: number, total: number, groupName: string): string {
        if (selectedCount <= 0) return '';
        const ctx = this.countLabelCtx(selectedCount, total, groupName);
        const label = this.formatCountLabel(selectedCount, total, groupName, ctx);
        const spoken = this.labels.text('ariaLabels.groupSelected', { ctx });
        return `<span class="ms__group-count"><span class="ms__group-count-text" aria-hidden="true">${escapeHtml(label)}</span>`
            + `<span class="ms__visually-hidden">${escapeHtml(spoken)}</span></span>`;
    }

    /**
     * Shared markup for a `.ms__checkbox` input — the single source of truth for option rows, tree
     * nodes, and group headers. Indeterminate is a pure CSS state (the box is `appearance: none`, so
     * no native `input.indeterminate` is needed — virtual-scroll-safe) plus `aria-checked="mixed"`.
     */
    private checkboxHtml(opts: { checked?: boolean; indeterminate?: boolean; disabled?: boolean } = {}): string {
        const cls = opts.indeterminate ? 'ms__checkbox ms__checkbox--indeterminate' : 'ms__checkbox';
        const attrs = [
            opts.checked ? 'checked' : '',
            opts.indeterminate ? 'aria-checked="mixed"' : '',
            opts.disabled ? 'disabled' : ''
        ].filter(Boolean).join(' ');
        return `<input type="checkbox" class="${cls}" tabindex="-1" aria-hidden="true"${attrs ? ' ' + attrs : ''}>`;
    }

    /** Group-header tristate checkbox (maps the group's roll-up state onto `checkboxHtml`). */
    private groupCheckboxHtml(state: NodeCheckState): string {
        return this.checkboxHtml({ checked: state === 'checked', indeterminate: state === 'indeterminate' });
    }

    // -- ARIA combobox / listbox (core /a11y createActiveDescendant, SPEC 12.25) --

    /** `role="listbox"` + multiselectable (+ the control's accessible name) on an options container. */
    private listboxAttrs(): string {
        const label = this.input?.getAttribute('aria-label') || this.hostEl().getAttribute('aria-label');
        return ` role="listbox"${this.options.isMultiple ? ' aria-multiselectable="true"' : ''}${label ? ` aria-label="${escapeHtml(label)}"` : ''}`;
    }

    /** The search field (the control input or the sheet's own) is a combobox driving the listbox. */
    private setComboboxAria(input: HTMLInputElement): void {
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-haspopup', 'listbox');
        input.setAttribute('aria-expanded', String(this.#isOpen));
    }

    private activeNav: ActiveDescendant | null = null;
    private activeNavInput: HTMLElement | null = null;
    private activeNavListbox: HTMLElement | null = null;

    /**
     * Point `aria-activedescendant` at the highlighted row (`.ms__option--focused`) after every render,
     * open / close and virtual recycle. The keyboard model stays the picker's own (navigate mode, tree,
     * virtual rows, the "add new" prompt, caret-aware Home / End, `beforeKeydownCallback`), so core's helper
     * runs with `shouldHandleKeys: false` (ARIA only) and the picker drives `setActive()`.
     */
    private reconcileListboxAria(): void {
        if (this.#isDestroyed) return;
        for (const field of [this.input, this.fullscreenSearchInput]) field?.setAttribute('aria-expanded', String(this.#isOpen));
        const listbox = this.#isOpen ? (this.dropdown?.querySelector('[role="listbox"]') as HTMLElement | null) : null;
        if (!listbox) {
            this.activeNav?.destroy();
            this.activeNav = this.activeNavInput = this.activeNavListbox = null;
            return;
        }
        const input = (this.presentationMode === 'fullscreen' && this.fullscreenSearchInput) || this.input;
        if (listbox !== this.activeNavListbox || input !== this.activeNavInput) {
            this.activeNav?.destroy();
            this.activeNavListbox = listbox;
            this.activeNavInput = input;
            this.activeNav = createActiveDescendant(input, listbox, {
                getItems: () => Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]')),
                shouldHandleKeys: false,
                shouldScroll: false, // the picker scrolls its own (virtual) list
            });
        }
        this.activeNav!.setActive(listbox.querySelector('.ms__option--focused[role="option"]') as HTMLElement | null);
    }

    private renderDropdown(opts?: { preserveScroll?: boolean }): void {
        this.renderDropdownContent(opts);
        this.reconcileListboxAria();
    }

    private renderDropdownContent(opts?: { preserveScroll?: boolean }): void {
        // Clean up any existing action button tooltips before re-rendering
        this.destroyAllActionButtonTooltips();
        // Release the previous render's loaders (runs a render hook's cleanup).
        this.clearLoaders();
        // A re-render rebuilds the rows, detaching any info button the full-label
        // reveal is anchored to — dismiss it so it can't trail a stale anchor.
        this.hideLabelReveal();

        // Cascade tree rows derive their tristate from the checked-atom set — keep
        // it in sync with the (policy-projected) selection before rendering.
        this.refreshCascadeAtoms();

        // Check if we should use virtual scrolling
        if (this.shouldUseVirtualScroll()) {
            // Add virtual scroll class to dropdown for CSS adjustments
            this.dropdown.classList.add('ms__dropdown--virtual');
            this.renderDropdownVirtual();
            return;
        }
        // Remove virtual scroll class if not using it
        this.dropdown.classList.remove('ms__dropdown--virtual');

        // Clean up virtual scroll when switching to normal rendering
        // This prevents stale references when items drop below threshold (e.g., search with 0 results)
        if (this.virtualScroll) {
            this.virtualScroll.destroy();
            this.virtualScroll = null;
            this.optionsContainer = null;
        }

        // Normal rendering (existing code)
        let html = '';

        if (this.isLoading) {
            // The spinner is drawn by core renderLoader() into the slot (SPEC §12.14) — the
            // slot carries role="status" + aria-label, so the visible text is aria-hidden.
            html += '<div class="ms__loading">';
            html += '<span class="ms__loader-slot" data-ms-loader="search"></span>';
            html += `<div class="ms__loading-text" aria-hidden="true">${this.labels.html('messages.searching')}</div>`;
            html += '</div>';
            this.dropdownInner.innerHTML = html;
            this.mountLoaders(this.dropdownInner);
            return;
        }

        const actionsHTML = this.renderActionsHTML();
        const actionsAtBottom = this.options.actionsPosition === 'bottom';
        if (!actionsAtBottom) html += actionsHTML;

        // When virtual scroll is enabled but the current result count is below the
        // threshold (so we render normally), pin rows to the same fixed row height
        // the virtual list uses — otherwise the height visibly jumps as the result
        // count crosses the threshold (e.g. filtering from many matches to few).
        if (this.options.isVirtualScrollEnabled) {
            const virtualScrollItemHeight = this.scaledOptionHeight();
            html += `<div class="ms__options ms__options--fixed-height"${this.listboxAttrs()} style="--_ms-option-height: ${virtualScrollItemHeight}px;">`;
        } else {
            html += `<div class="ms__options"${this.listboxAttrs()}>`;
        }

        if (this.filteredOptions.length === 0) {
            html += this.renderEmptyStateHTML();
        } else if (this.isTreeMode()) {
            this.treeNodes.forEach((node, index) => {
                html += this.renderTreeNode(node, index);
            });
        } else {
            if (this.options.isGroupsAllowed) {
                const groups = this.groupOptions(this.filteredOptions);
                // Each option's index must be its position in `filteredOptions`, not its position
                // within its group — `focusedIndex` is global, so per-group indices would make
                // every group's Nth item appear focused at once.
                const indexOf = new Map<T, number>();
                this.filteredOptions.forEach((opt, i) => indexOf.set(opt, i));
                Object.keys(groups).forEach(groupName => {
                    html += '<div class="ms__group">';
                    if (groupName !== '__ungrouped__') html += this.renderGroupHeaderHtml(groupName, groups[groupName]);
                    groups[groupName].forEach(option => {
                        html += this.renderOption(option, indexOf.get(option) ?? -1);
                    });
                    html += '</div>';
                });
            } else {
                this.filteredOptions.forEach((option, index) => {
                    html += this.renderOption(option, index);
                });
            }
        }

        html += '</div>';
        if (actionsAtBottom) html += actionsHTML;

        // A plain selection re-render (commit()) rebuilds the whole list via innerHTML,
        // which resets scroll to the top. Capture the current offset and restore it after
        // so selecting an item leaves the list where the user was. NOT done on filter/open
        // renders (default) — there the list content changed and scroll SHOULD reset (a
        // filtered result set starts at the top). The scroller is .ms__options in the
        // fullscreen sheet and .ms__dropdown-inner in the floating panel; capture both and
        // restore both (a write to the non-scrolling one clamps to 0, harmlessly).
        let prevInnerScroll = 0;
        let prevOptionsScroll = 0;
        if (opts?.preserveScroll) {
            prevInnerScroll = this.dropdownInner.scrollTop;
            prevOptionsScroll = (this.dropdownInner.querySelector('.ms__options') as HTMLElement | null)?.scrollTop ?? 0;
        }

        this.dropdownInner.innerHTML = html;
        this.mountLoaders(this.dropdownInner);

        if (opts?.preserveScroll) {
            this.dropdownInner.scrollTop = prevInnerScroll;
            const newOptions = this.dropdownInner.querySelector('.ms__options') as HTMLElement | null;
            if (newOptions) newOptions.scrollTop = prevOptionsScroll;
        }

        // Attach tooltips to action buttons after rendering
        this.attachActionButtonTooltips();
        // Attach tooltips to dropdown options
        this.attachOptionTooltips();
        // Flag clipped labels so their fullscreen info affordance appears.
        this.markTruncatedOptions();
        // Round the first/last rows so a focused row's outline follows the panel corners.
        this.reconcileEdgeOptionRadii();
    }

    /**
     * The header row of a flat group: its label (or `renderGroupLabelContentCallback`'s), the
     * per-group selected-count chip and — cascade mode — the tristate select-all checkbox. Shared by
     * the standard render and the grouped virtual list (`isDivided`: a later group's header row,
     * which draws the divider the standard render's `.ms__group + .ms__group` does).
     */
    private renderGroupHeaderHtml(groupName: string, members: T[], isDivided = false): string {
        const groupCascade = this.isGroupCascadeActive();
        // `data-group` anchors the label for scrollToGroup() (public API).
        const groupAttr = ` data-group="${escapeHtml(groupName)}"`;
        const selectAttr = groupCascade ? ' data-group-select="cascade"' : '';
        // One roll-up per header powers the tristate checkbox (cascade only), the
        // per-group selected-count chip (ANY grouped list), AND the callback context —
        // so they can never disagree.
        const info = this.groupSelectionInfo(members);
        // Cascade mode: a tristate select-all checkbox + a marker/class the click
        // handler routes on. The checkbox precedes the label content.
        const checkbox = groupCascade ? this.groupCheckboxHtml(info.checkState) : '';
        // The header goes flex when it carries a checkbox (--selectable) or a count
        // chip (--has-count) so the chip can park at the trailing edge.
        let baseLabelClass = groupCascade ? 'ms__group-label ms__group-label--selectable' : 'ms__group-label';
        if (isDivided) baseLabelClass += ' ms__group-label--divided';
        // Check if custom group label callback is provided
        // Default: title + a trailing count of how many of the group's members are
        // currently selected (any grouped list, cascade or not).
        const countHtml = this.groupCountHtml(info.selectedCount, info.memberCount, groupName);
        const defaultLabel = (): string => `${escapeHtml(groupName)}${countHtml}`;
        // A custom label (core `renderSlotHtml`: string = HTML, null = the default, false =
        // empty) owns its content — it gets the selection via context and renders its own
        // count (see BU03); the checkbox chrome stays ours. `info` is exactly the selection
        // half of GroupLabelRenderContext, spread so it can't drift.
        const callback = this.options.renderGroupLabelContentCallback;
        const slot = callback
            ? renderSlotHtml(() => callback(this.renderCtx({ groupName, ...info })), defaultLabel)
            : { html: defaultLabel(), kind: 'default' as const };
        const labelClass = slot.kind === 'default' && countHtml ? `${baseLabelClass} ms__group-label--has-count` : baseLabelClass;
        return `<div class="${labelClass}"${groupAttr}${selectAttr}>${checkbox}${slot.html}</div>`;
    }

    /**
     * Round the OUTER corners of the row at the very top and the row at the very
     * bottom of the list so a focused/selected row's background — and crucially its
     * focus `outline`, which traces the row's OWN box and follows its border-radius
     * but NOT an ancestor's overflow clip — curves with the panel instead of poking a
     * square corner past it.
     *
     * Keyed off DOM order, not option index, so grouping works: when grouped the top
     * row is a `.ms__group-label` (not the first option, which sits below it), so we
     * round whichever element is physically first/last. VirtualScroll renders rows in
     * index order into one innerHTML, so DOM order == visual order there too.
     *
     * Logical corners (`border-start-*` / `border-end-*`) so it mirrors in RTL. A
     * space-taking vertical scrollbar occupies the inline-END gutter, so the END-side
     * corners stay square then (the panel's rounded end corner is the scrollbar
     * track's). The radius is 0 in the fullscreen sheet (that scope zeroes the var).
     */
    private reconcileEdgeOptionRadii(): void {
        const optionsEl = this.dropdownInner.querySelector('.ms__options') as HTMLElement | null;
        if (!optionsEl) return;
        // The scroll container is the options list itself (fullscreen / virtual, where it
        // sets its own overflow) or the inner wrapper (floating non-virtual). Pick whichever
        // actually scrolls; reading layout here forces a sync reflow so the metrics are fresh.
        const scroller = (optionsEl.scrollHeight > optionsEl.clientHeight + 1) ? optionsEl : this.dropdownInner;
        // Overlay scrollbars take no width, so both sides round; a classic scrollbar means
        // the END-side corners stay square. `offsetWidth - clientWidth` is the gutter.
        const roundEnd = (scroller.offsetWidth - scroller.clientWidth) <= 0;
        const radius = 'var(--ms-dropdown-inner-border-radius)';

        // All content rows in DOM (== visual) order. Reset any previously-set corners first
        // (option nodes get recycled by virtual scroll), then round the physical edges.
        const rows = Array.from(optionsEl.querySelectorAll<HTMLElement>('.ms__option, .ms__group-label'));
        rows.forEach((el) => {
            el.style.borderStartStartRadius = '';
            el.style.borderStartEndRadius = '';
            el.style.borderEndStartRadius = '';
            el.style.borderEndEndRadius = '';
        });

        // TOP edge = first content row: a group label when grouped, else the first option.
        const firstRow = rows[0];
        if (firstRow) {
            firstRow.style.borderStartStartRadius = radius;
            if (roundEnd) firstRow.style.borderStartEndRadius = radius;
        }
        // BOTTOM edge = last option (a group label never sits at the bottom of the list, so
        // walk back past any trailing label to the real last option).
        let lastRow: HTMLElement | undefined;
        for (let i = rows.length - 1; i >= 0; i--) {
            if (rows[i].classList.contains('ms__option')) { lastRow = rows[i]; break; }
        }
        if (lastRow) {
            lastRow.style.borderEndStartRadius = radius;
            if (roundEnd) lastRow.style.borderEndEndRadius = radius;
        }
    }

    /**
     * The virtual list's rows for the current `filteredOptions` (see {@link #virtualRows}). Grouped
     * (a flat list with `allow-groups` and grouped options): each group's header row, then its
     * members — header rows take no keyboard focus, as the highlight moves by option index.
     */
    private virtualRows(): VirtualRow<T>[] {
        const isGrouped = !this.isTreeMode() && !!this.options.isGroupsAllowed && this.hasGroups();
        if (this.#virtualRowsFor === this.filteredOptions && isGrouped === !!this.#virtualRowOfIndex) return this.#virtualRows;
        this.#virtualRowsFor = this.filteredOptions;
        if (!isGrouped) {
            this.#virtualRows = this.filteredOptions;
            this.#virtualRowOfIndex = this.#virtualIndexOfRow = null;
            return this.#virtualRows;
        }
        const indexOf = new Map<T, number>();
        this.filteredOptions.forEach((opt, i) => indexOf.set(opt, i));
        const rows: VirtualRow<T>[] = [];
        const rowOfIndex: number[] = new Array(this.filteredOptions.length).fill(-1);
        const indexOfRow: number[] = [];
        const groups = this.groupOptions(this.filteredOptions);
        Object.keys(groups).forEach(groupName => {
            if (groupName !== '__ungrouped__') {
                rows.push(new VirtualGroupRow(groupName, groups[groupName]));
                indexOfRow.push(-1);
            }
            groups[groupName].forEach(option => {
                const index = indexOf.get(option) ?? -1;
                if (index >= 0) rowOfIndex[index] = rows.length;
                rows.push(option);
                indexOfRow.push(index);
            });
        });
        this.#virtualRows = rows;
        this.#virtualRowOfIndex = rowOfIndex;
        this.#virtualIndexOfRow = indexOfRow;
        return rows;
    }

    /** The virtual row of the option at `index` (header rows shift a grouped list's options down). */
    private virtualRowOf(index: number): number {
        return this.#virtualRowOfIndex ? (this.#virtualRowOfIndex[index] ?? -1) : index;
    }

    /** The virtual row of `group`'s header, or -1 (no such group, or the list isn't grouped). */
    private virtualGroupRowOf(group: string): number {
        if (!this.#virtualRowOfIndex) return -1;
        return this.#virtualRows.findIndex(row => row instanceof VirtualGroupRow && row.group === group);
    }

    /** One row of the virtual list: a group header (a later group's draws the divider) or an option. */
    private renderVirtualRow(row: VirtualRow<T>, rowIndex: number): string {
        if (row instanceof VirtualGroupRow) return this.renderGroupHeaderHtml(row.group, row.members, rowIndex > 0);
        if (this.isTreeMode()) return this.renderTreeNode(this.treeNodes[rowIndex], rowIndex);
        return this.renderOption(row, this.#virtualIndexOfRow ? this.#virtualIndexOfRow[rowIndex] : rowIndex);
    }

    /**
     * Render dropdown with virtual scrolling
     */
    private renderDropdownVirtual(): void {
        // Clean up any existing action button tooltips before re-rendering
        this.destroyAllActionButtonTooltips();

        // Only create HTML structure if virtual scroll doesn't exist yet
        if (!this.virtualScroll) {
            let html = '';

            // Render actions (Select All/Clear All) outside the virtual scroll container.
            const actionsHTML = this.renderActionsHTML();
            const actionsAtBottom = this.options.actionsPosition === 'bottom';
            if (!actionsAtBottom) html += actionsHTML;

            // Create options container for virtual scroll (sizing applied below).
            html += `<div class="ms__options ms__options--virtual"${this.listboxAttrs()} style="overflow-y: auto; position: relative;"></div>`;
            if (actionsAtBottom) html += actionsHTML;
            this.dropdownInner.innerHTML = html;

            // Get options container
            this.optionsContainer = this.dropdownInner.querySelector('.ms__options') as HTMLDivElement;
        }

        // Apply sizing on EVERY render, not just first creation — the container is built
        // once (guarded by !virtualScroll) but the presentation can change afterwards
        // (floating ⇄ fullscreen). Floating: a fixed maxHeight scroll box. Fullscreen: the
        // panel is a flex column, so flex-fill it and drop the fixed height. Also refresh
        // --_ms-option-height so scaled rows match the JS itemHeight.
        this.reconcileVirtualOptionsSizing(this.optionsContainer);

        if (this.filteredOptions.length === 0) {
            // Destroy virtual scroll when showing empty message to prevent stale state
            if (this.virtualScroll) {
                this.virtualScroll.destroy();
                this.virtualScroll = null;
            }
            this.optionsContainer.innerHTML = this.renderEmptyStateHTML();
            this.mountLoaders(this.optionsContainer);
            return;
        }

        // Initialize or update virtual scroll (row height matches the scaled inline
        // --_ms-option-height above so the scroll math and the CSS agree).
        const itemHeight = this.scaledOptionHeight();
        const bufferSize = this.options.virtualScrollOverscan ?? 10;

        // Defer initialization until container has dimensions
        this.#isVirtualRenderPending = true;
        requestAnimationFrame(() => {
            this.#isVirtualRenderPending = false;
            if (!this.optionsContainer) {
                return;
            }

            if (!this.virtualScroll) {
                this.virtualScroll = new VirtualScroll<VirtualRow<T>>({
                    container: this.optionsContainer,
                    itemHeight,
                    items: this.virtualRows(),
                    renderItem: (row, rowIndex) => this.renderVirtualRow(row, rowIndex),
                    bufferSize,
                    onVisibleRangeChange: () => {
                        // Re-attach tooltips to options recycled into view by virtual scrolling.
                        this.attachOptionTooltips();
                        // Re-flag clipped labels on the freshly-rendered rows.
                        this.markTruncatedOptions();
                        // Re-round the edge rows as they're recycled into/out of view.
                        this.reconcileEdgeOptionRadii();
                        // The active row may have been recycled into / out of view.
                        this.reconcileListboxAria();
                    }
                });
            } else {
                // Reused instance: pick up the (possibly rescaled) fullscreen row height.
                this.virtualScroll.setItemHeight(itemHeight);
                this.virtualScroll.setItems(this.virtualRows());
            }

            // Navigate mode: setItems() above resets scroll to 0 on a new items array, which
            // undoes the synchronous scrollToFocused() handleSearch ran before this frame —
            // re-apply it so a match far below the fold is scrolled into view.
            if (this.options.searchMode === 'navigate' && this.typedTerm.trim() && this.focusedIndex >= 0) {
                this.scrollToFocused('search');
            }

            // Attach tooltips to action buttons after rendering
            this.attachActionButtonTooltips();
            this.reconcileListboxAria();
        });
    }

    /**
     * Built-in state of `select-all` / `clear-selection` — the `defaults` layer under the consumer's
     * static fields and `get*Callback`s (core `resolveActionItem`):
     * - `select-all` is disabled when it would add nothing (every selectable, non-disabled filtered
     *   option is already selected — this also covers an empty list — or the pick limit is reached).
     * - `clear-selection` is disabled when nothing is selected.
     * Text defaults come from `labels['buttons.selectAll']` / `labels['buttons.clearSelection']`.
     */
    private getBuiltInActionDefaults(action: MultiSelectAction | 'custom'): { text?: string; isDisabled?: boolean } {
        if (action === 'select-all') {
            return {
                text: this.labels.text('buttons.selectAll'),
                isDisabled: this.isAtSelectionLimit() || !this.filteredOptions.some(option =>
                    !this.getItemDisabled(option) && !this.selectedValues.has(String(this.getItemValue(option)))),
            };
        }
        if (action === 'clear-selection') {
            return { text: this.labels.text('buttons.clearSelection'), isDisabled: this.selectedValues.size === 0 };
        }
        return {};
    }

    /** `actionButtons` with the string shorthand expanded — same item objects until the array changes. */
    private getActionItems(): MultiSelectActionItem<T>[] {
        const source = this.options.actionButtons ?? null;
        if (source !== this.actionItemsSource) {
            this.actionItemsSource = source;
            this.actionItemsCache = normalizeActionItems<MultiSelectActionItem<T>>(source);
        }
        return this.actionItemsCache;
    }

    /**
     * Render the action buttons block (rows of `.ms__action-btn`). Each field resolves
     * `get*Callback(ctx)` → static value → built-in default. A button carries `data-action`
     * (the built-in name or `custom`), `data-id`, and its index in `actionButtons`
     * (`data-ms-item-index`) so a click resolves to the same item object.
     */
    private renderActionsHTML(): string {
        const items = this.getActionItems();
        if (!this.options.isMultiple || items.length === 0) return '';

        const position = this.options.actionsPosition === 'bottom' ? 'bottom' : 'top';
        const align = this.options.actionsAlign ?? 'stretch';

        const positionClass = ` ms__actions--${position}`;
        const stickyClass = this.options.isActionsSticky ? ' ms__actions--sticky' : '';
        const wrapClass = this.options.actionsLayout === 'wrap' ? ' ms__actions--wrap' : '';
        const alignClass = ` ms__actions--align-${align}`;

        // Render-time callbacks get the surface ctx only (the activation fields come at click).
        const ctx = this.buildActionContext();
        const rows = new Map<number, string[]>();
        items.forEach((item, itemIndex) => {
            const resolved = resolveActionItem(item, ctx, this.getBuiltInActionDefaults(item.action ?? 'custom'));
            if (!resolved.isVisible) return;

            const classes = ['ms__action-btn'];
            if (resolved.isDanger) classes.push('ms__action-btn--danger');
            if (resolved.isToggled) classes.push('ms__action-btn--toggled');
            if (resolved.cssClass) classes.push(resolved.cssClass);

            let attrs = ` class="${escapeHtml(classes.join(' '))}" data-action="${escapeHtml(resolved.action)}" data-ms-item-index="${itemIndex}"`;
            if (resolved.id) attrs += ` data-id="${escapeHtml(resolved.id)}"`;
            if (resolved.isDisabled) attrs += ' disabled';
            if (resolved.isToggled) attrs += ' aria-pressed="true"';
            if (!resolved.text && resolved.tooltip) attrs += ` aria-label="${escapeHtml(resolved.tooltip)}"`;

            // The label is text (escaped); the icon follows core renderIcon (markup / hook results are inserted raw).
            let inner = '';
            if (resolved.icon) inner += `<span class="ms__action-btn-icon" aria-hidden="true">${renderIcon(resolved.icon, { prefix: 'ms', host: this.hostEl(), context: { item } })}</span>`;
            if (resolved.text) inner += `<span class="ms__action-btn-label">${escapeHtml(resolved.text)}</span>`;

            const rowNum = Math.max(1, Math.floor(item.row ?? 1));
            if (!rows.has(rowNum)) rows.set(rowNum, []);
            rows.get(rowNum)!.push(`<button type="button"${attrs}>${inner}</button>`);
        });

        if (rows.size === 0) return '';

        // Always emit rows in ascending row order. For the bottom position, CSS flips the visual
        // stacking (column-reverse) so row 1 still lands at the panel's outer edge.
        const rowsHTML = Array.from(rows.keys())
            .sort((a, b) => a - b)
            .map(rowNum => `<div class="ms__actions-row" data-row="${rowNum}">${rows.get(rowNum)!.join('')}</div>`)
            .join('');

        return `<div class="ms__actions${positionClass}${stickyClass}${wrapClass}${alignClass}">${rowsHTML}</div>`;
    }

    private renderOption(option: T, index: number): string {
        const value = this.getItemValue(option);
        const displayValue = this.getItemDisplayValue(option);
        const icon = this.getItemIcon(option);
        const subtitle = this.getItemSubtitle(option);
        const disabled = this.getItemDisabled(option);

        const isSelected = this.selectedValues.has(String(value));
        const isFocused = index === this.focusedIndex;
        const isMatched = this.matchingIndices.has(index);

        // At the pick limit an unselected row can't be added: dimmed like a disabled one, still focusable.
        const isLimited = !isSelected && !disabled && this.isAtSelectionLimit();

        const classes = ['ms__option'];
        if (isSelected) classes.push('ms__option--selected');
        if (isFocused) classes.push('ms__option--focused');
        if (isMatched) classes.push('ms__option--matched');
        if (disabled) classes.push('ms__option--disabled');
        if (isLimited) classes.push('ms__option--limit');

        const checkboxAlignAttr = this.options.checkboxAlign && this.options.checkboxAlign !== 'center'
            ? ` data-checkbox-align="${this.options.checkboxAlign}"`
            : '';

        let html = `<div class="${classes.join(' ')}" role="option" aria-selected="${isSelected}"${disabled || isLimited ? ' aria-disabled="true"' : ''} data-value="${escapeHtml(String(value))}" data-index="${index}"${checkboxAlignAttr}>`;

        if (this.options.isCheckboxesShown && this.options.isMultiple) {
            html += this.checkboxHtml({ checked: isSelected, disabled: disabled || isLimited });
        }

        html += '<div class="ms__option-content">';

        // Check if custom render callback is provided
        if (this.options.renderOptionContentCallback) {
            const context: OptionContentRenderContext<T> = this.renderCtx({
                option,
                optionIndex: index,
                isSelected,
                isFocused,
                isMatched,
                isOptionDisabled: disabled,
                isTreeNode: false
            });
            const callback = this.options.renderOptionContentCallback;
            html += renderSlotHtml(() => callback(context), () => this.defaultOptionContentHtml(option, icon, displayValue, subtitle)).html;
        } else {
            html += this.defaultOptionContentHtml(option, icon, displayValue, subtitle);
        }

        html += this.renderOptionInfoButton();
        html += '</div>';
        html += '</div>';

        return html;
    }

    /**
     * Trailing info affordance for an option row, emitted only for the fullscreen
     * overlay. CSS keeps it hidden until `markTruncatedOptions()` tags the row
     * `.ms__option--truncated`, so it appears only when the label is actually clipped.
     * Tapping it reveals the full label — the touch substitute for the hover option
     * tooltip, which never fires on touch (the very devices that get fullscreen).
     * `tabindex="-1"` keeps it out of the tab order; the search input owns keyboarding.
     */
    private renderOptionInfoButton(): string {
        if (this.presentationMode !== 'fullscreen') return '';
        return `<button type="button" class="ms__option-info" tabindex="-1" aria-label="${escapeHtml(this.labels.text('ariaLabels.showFullLabel'))}" data-ms-icon="showFullLabel">${this.icon('showFullLabel')}</button>`;
    }

    /**
     * Render a single tree-mode row. Separate from `renderOption`: a tree row is
     * indented by its depth (via the `--_ms-tree-depth` custom property) and
     * tagged branch/leaf, but otherwise carries the same selection/checkbox/
     * icon/subtitle content. The tree is always fully expanded, so there is no
     * chevron/toggle — every node is just a normal, selectable option.
     */
    private renderTreeNode(node: LTreeNode<T>, index: number): string {
        const option = node.data as T;
        const value = this.getItemValue(option);
        const displayValue = this.getItemDisplayValue(option);
        const icon = this.getItemIcon(option);
        const subtitle = this.getItemSubtitle(option);
        const disabled = this.getItemDisabled(option);

        // In cascade mode the checked/indeterminate state is derived from the
        // node's subtree, not directly from `selectedValues` (which holds the
        // policy-projected emitted values). Elsewhere it's a plain membership test.
        const cascade = this.isCascadeMode() && this.cascadeIndex;
        const cascadeState = cascade
            ? nodeCheckState(this.cascadeIndex!, node, this.cascadeCheckedAtoms)
            : null;
        const isSelected = cascade ? cascadeState === 'checked' : this.selectedValues.has(String(value));
        const isIndeterminate = cascadeState === 'indeterminate';
        const isFocused = index === this.focusedIndex;
        // Navigate mode keeps the whole tree visible and highlights matches in place
        // (matchingIndices is empty in filter mode, so this is false there).
        const isMatched = this.matchingIndices.has(index);
        const selectable = node.isSelectable !== false;
        const level = node.level ?? 1;
        const depth = Math.max(0, level - 1);

        const classes = ['ms__option', 'ms__option--tree'];
        classes.push(node.hasChildren ? 'ms__option--tree-branch' : 'ms__option--tree-leaf');
        if (isSelected) classes.push('ms__option--selected');
        if (isIndeterminate) classes.push('ms__option--indeterminate');
        if (isFocused) classes.push('ms__option--focused');
        if (isMatched) classes.push('ms__option--matched');
        if (disabled) classes.push('ms__option--disabled');
        // At the pick limit a node that isn't fully checked can't be added (see renderOption).
        const isLimited = selectable && !isSelected && !disabled && this.isAtSelectionLimit();
        if (isLimited) classes.push('ms__option--limit');
        // Non-selectable nodes look normal (NOT greyed like disabled) but carry a
        // hook class and drop their checkbox so they read as structure, not choices.
        if (!selectable) classes.push('ms__option--tree-unselectable');

        const checkboxAlignAttr = this.options.checkboxAlign && this.options.checkboxAlign !== 'center'
            ? ` data-checkbox-align="${this.options.checkboxAlign}"`
            : '';

        const selectableAttr = selectable ? '' : ' data-selectable="false"';
        const ariaOption = selectable
            ? ` role="option" aria-selected="${isSelected}" aria-level="${level}"${disabled || isLimited ? ' aria-disabled="true"' : ''}`
            : ' role="presentation"';
        let html = `<div class="${classes.join(' ')}"${ariaOption} data-value="${escapeHtml(String(value))}" data-index="${index}" data-path="${escapeHtml(String(node.path))}" data-level="${level}" style="--_ms-tree-depth: ${depth};"${checkboxAlignAttr}${selectableAttr}>`;

        if (this.options.isCheckboxesShown && this.options.isMultiple && selectable) {
            html += this.checkboxHtml({ checked: isSelected, indeterminate: isIndeterminate, disabled: disabled || isLimited });
        }

        html += '<div class="ms__option-content">';

        if (this.options.renderOptionContentCallback) {
            const context: OptionContentRenderContext<T> = this.renderCtx({
                option,
                optionIndex: index,
                isSelected,
                isFocused,
                isMatched,
                isOptionDisabled: disabled,
                // Tree metadata — lets the callback branch on depth / branch-vs-leaf /
                // tristate without re-deriving any of it from the raw data item.
                isTreeNode: true,
                isBranch: node.hasChildren,
                isLeaf: !node.hasChildren,
                childCount: Object.keys(node.children).length,
                level,
                depth,
                path: node.path,
                isSelectable: selectable,
                isIndeterminate
            });
            const callback = this.options.renderOptionContentCallback;
            html += renderSlotHtml(() => callback(context), () => this.defaultOptionContentHtml(option, icon, displayValue, subtitle)).html;
        } else {
            html += this.defaultOptionContentHtml(option, icon, displayValue, subtitle);
        }

        html += this.renderOptionInfoButton();
        html += '</div>';
        html += '</div>';

        return html;
    }

    /**
     * Empty-dropdown content. When "add new" is enabled (isAddNewAllowed) AND the user has typed
     * a non-empty search term, show a clickable "add new" prompt instead of the plain emptyMessage —
     * choosing it (click via handleDropdownClick, or Enter via the keydown handler) runs handleAddNew.
     * Otherwise fall back to the emptyMessage.
     */
    private renderEmptyStateHTML(): string {
        if (this.isAddNewPromptShown()) {
            const value = (this.typedTerm || '').trim();
            // Pending: an async beforeAddCallback is running — spinner + "Adding …", not clickable.
            if (this.addNewPending) {
                return `<div class="ms__add-new ms__add-new--loading" aria-busy="true">`
                    + `<span class="ms__loader-slot ms__add-new-loader" data-ms-loader="add-new"></span>`
                    + `<span class="ms__add-new-text">${this.getAddNewPendingText(value)}</span>`
                    + `</div>`;
            }
            const focused = this.addNewFocused ? ' ms__add-new--focused' : '';
            return `<div class="ms__add-new${focused}" role="button" data-ms-action="add-new">`
                + `<span class="ms__add-new-icon" aria-hidden="true" data-ms-icon="addNew">${this.icon('addNew')}</span>`
                + `<span class="ms__add-new-text">${this.getAddNewText(value)}</span>`
                + `</div>`;
        }
        return `<div class="ms__empty">${this.labels.html(this.isNoData() ? 'messages.noData' : 'messages.noResults')}</div>`;
    }

    /** Empty-state kind: true = nothing exists at all (`labels['messages.noData']`), false = data exists but
     *  the search matched nothing (`labels['messages.noResults']`). With a `searchCallback` the data set is
     *  remote, so a typed term that came back empty is a miss, not "no data". */
    private isNoData(): boolean {
        if (this.options.searchCallback && (this.typedTerm || '').trim()) return false;
        return this.allOptions.length === 0;
    }

    /** True when the empty dropdown is currently showing the clickable "add new" prompt. */
    private isAddNewPromptShown(): boolean {
        return !!this.options.isAddNewAllowed
            && !this.isAtSelectionLimit()
            && this.filteredOptions.length === 0
            && !!(this.typedTerm || '').trim();
    }

    /**
     * Resolve the "add new" prompt label for the typed text. Priority: getAddNewTextCallback
     * (returns plain text — fully escaped here) → `labels['labels.addNew']` template (trusted config string;
     * only the `{value}` substitution is escaped) → the default `Add "{value}"`.
     */
    private getAddNewText(value: string): string {
        const ctx: AddContext<T> = this.renderCtx({ value });
        if (this.options.getAddNewTextCallback) {
            return escapeHtml(String(this.options.getAddNewTextCallback(ctx)));
        }
        return this.labels.html('labels.addNew', { ctx });
    }

    /**
     * Draw every loader slot (`[data-ms-loader="<context>"]`) in a freshly rendered subtree
     * through core `renderLoader()` (SPEC §12.14): instance `renderLoadingCallback` >
     * page-wide `window.components.renderLoadingCallback` > the default `.ms__loader` span.
     * Contexts: `search` (async searchCallback in flight, `labels['messages.searching']`) and `add-new`
     * (async beforeAddCallback in flight, `labels['messages.addNewPending']`).
     */
    private mountLoaders(root: ParentNode): void {
        root.querySelectorAll<HTMLElement>('[data-ms-loader]').forEach(slot => {
            const context = slot.dataset.msLoader || 'search';
            const html = context === 'add-new'
                ? this.getAddNewPendingText((this.typedTerm || '').trim())
                : this.labels.html('messages.searching');
            this.loaderRemovers.push(renderLoader(this.hostEl(), slot, context, {
                prefix: 'ms',
                label: this.htmlToText(html),
                renderLoadingCallback: this.options.renderLoadingCallback ?? null,
                labels: (this.labelsView ??= createLabelsView(this.labels)),
                isReadonly: !!this.options.isReadonly,
                isDisabled: !!this.options.isDisabled,
            }));
        });
    }

    /** Remove every loader drawn by mountLoaders() (runs render-hook cleanups). */
    private clearLoaders(): void {
        const removers = this.loaderRemovers;
        this.loaderRemovers = [];
        for (const remove of removers) remove();
    }

    /** Plain text of a label that may contain HTML (labels allow markup) — for aria-label. */
    private htmlToText(html: string): string {
        const tpl = document.createElement('template');
        tpl.innerHTML = html;
        return (tpl.content.textContent || '').trim();
    }

    /** Pending-prompt label shown (with a spinner) while an async beforeAddCallback runs. */
    private getAddNewPendingText(value: string): string {
        const ctx: AddContext<T> = this.renderCtx({ value });
        return this.labels.html('messages.addNewPending', { ctx });
    }

    /**
     * Wrap the current term's matches in `<mark>`, under the same rules as the search itself
     * (`ces` highlights `Čes` in `Český`; word modes only mark word starts/ends; a regex marks
     * its own matches). Display values are trusted HTML (rendered as-is, like the subtitle and
     * icon), so core's `highlightHtml` marks only text runs — never inside a tag or an entity.
     */
    private highlightMatch(text: string): string {
        const term = this.currentSearchTerm();
        if (term.kind === 'none' || !text) return text;
        return highlightHtml(text, term, {
            behavior: this.options.searchBehavior || 'normalized',
            match: this.options.searchMatch || 'contains',
        });
    }

    private groupOptions(options: T[]): Record<string, T[]> {
        const groups: Record<string, T[]> = {};

        options.forEach(option => {
            const groupName = this.getItemGroup(option) || '__ungrouped__';
            if (!groups[groupName]) {
                groups[groupName] = [];
            }
            groups[groupName].push(option);
        });

        return groups;
    }

    /**
     * The input takes no typing: a readonly control, or search disabled (a plain picker). Native
     * `readOnly`, not a keydown filter — it still takes focus, arrows / Enter, and lets the shown
     * value be selected and copied, but shows no caret and raises no soft keyboard.
     */
    private isInputReadOnly(): boolean {
        return !!this.options.isReadonly || !this.options.isSearchEnabled;
    }

    /**
     * The input placeholder for the current data / search state — a `placeholders.*` label with its
     * {@link PlaceholderContext} as `{ ctx }`. The key: no options at all and a non-empty
     * `placeholders.noData` → that; search disabled → `placeholders.select` (`''` = deliberately
     * empty, L4); the search-mode toggle shown → `placeholders.filter` / `.navigate` by mode;
     * otherwise `placeholders.search`. No label layer is special — the whole chain resolves the key.
     */
    private getPlaceholderText(): string {
        if (this.allOptions.length === 0) {
            const noData = this.labels.text('placeholders.noData', { ctx: this.placeholderCtx('placeholders.noData') });
            if (noData) return noData;
        }
        const key = this.placeholderKey();
        return this.labels.text(key, { ctx: this.placeholderCtx(key) });
    }

    /** The placeholder key outside the no-data case (see {@link getPlaceholderText}). */
    private placeholderKey(): PlaceholderKey {
        if (!this.options.isSearchEnabled) return 'placeholders.select';
        if (this.options.isSearchModeToggleShown) {
            return (this.options.searchMode || 'filter') === 'navigate' ? 'placeholders.navigate' : 'placeholders.filter';
        }
        return 'placeholders.search';
    }

    /** The {@link PlaceholderContext} for `key`. */
    private placeholderCtx(key: PlaceholderKey): PlaceholderContext<T> {
        const selectedCount = this.selectedValues.size;
        const remaining = this.remainingPicks();
        const missing = this.missingPicks();
        return this.ctx({
            key,
            searchMode: this.options.searchMode || 'filter',
            isOpen: this.#isOpen,
            selectedCount,
            totalCount: this.allOptions.length,
            maxSelectedCount: this.selectionLimit(),
            remaining,
            minSelectedCount: this.selectionMinimum(),
            missing,
            count: missing ? missing : remaining ?? selectedCount,
        });
    }

    /** Re-apply the placeholder to the live inputs (selection change, mode switch, open / close). */
    private refreshSearchPlaceholder(): void {
        const ph = this.getPlaceholderText();
        if (this.input) this.input.placeholder = ph;
        if (this.fullscreenSearchInput) this.fullscreenSearchInput.placeholder = ph;
    }

    private renderBadges(): void {
        this.renderBadgesAndField();
        // The field text may have changed under a shown field-text tooltip: re-resolve it
        // (hides it when the new text fits).
        this.tooltips.get(INPUT_TOOLTIP_ID)?.refresh();
    }

    private renderBadgesAndField(): void {
        // Keep the inline clear (✕) in sync with the current selection on every refresh.
        this.updateClearButton();

        // Clean up existing tooltips before re-rendering
        this.destroyAllBadgeTooltips();

        const selectedOptions = this.getOrderedSelectedOptions();
        const count = this.selectedValues.size;

        if (!this.options.isMultiple) {
            this.badgesContainer.innerHTML = '';
            this.counter.style.display = 'none';

            let selectedLabel: string | undefined;
            if (selectedOptions[0]) {
                // Check if custom render callback is provided
                if (this.options.getSelectedDisplayCallback) {
                    selectedLabel = this.options.getSelectedDisplayCallback(this.renderCtx({ option: selectedOptions[0] }));
                } else {
                    selectedLabel = this.getItemDisplayValue(selectedOptions[0]);
                }
            }

            if (!this.#isOpen && count > 0 && selectedOptions.length > 0) {
                this.input.value = selectedLabel!;
            } else if (!this.#isOpen) {
                this.input.value = '';
            }
            // The placeholder reads the selection (`{ctx.selectedCount}`) — keep it current.
            this.refreshSearchPlaceholder();
            return;
        }

        let effectiveMode = this.options.badgesDisplayMode;
        const exceedsThreshold = this.options.badgesThreshold !== null && count > this.options.badgesThreshold;

        // Preserve 'none' mode even when threshold exceeded (user explicitly wants no display)
        if (exceedsThreshold && effectiveMode !== 'none') {
            effectiveMode = this.options.badgesThresholdMode || 'count';
        }

        // Closed count mode shows the count in the placeholder; otherwise the placeholder label, which
        // reads the selection (`{ctx.selectedCount}`), so it is refreshed on every change — open or closed.
        if (!this.#isOpen && count > 0 && effectiveMode === 'count') {
            this.input.placeholder = this.counterText(count);
        } else {
            this.refreshSearchPlaceholder();
        }

        if (this.options.isCounterShown && count > 0) {
            // Counter counts the rolled-up cover (the branches a person picked),
            // not the policy-expanded emitted values — so `all`/`leaves` don't
            // balloon it. Under rolled-up this equals `count`, so nothing changes.
            const counterItems = this.counterSelection();
            const counterCount = counterItems.length;
            this.counter.textContent = this.formatCountLabel(counterCount, this.allOptions.length);
            this.counter.title = this.buildCounterTooltip(counterItems);
            this.counter.style.display = counterCount > 0 ? '' : 'none';
        } else {
            this.counter.title = '';
            this.counter.style.display = 'none';
        }

        // None mode: no display in badges area
        if (effectiveMode === 'none') {
            this.badgesContainer.innerHTML = '';
            return;
        }

        if (effectiveMode === 'badges') {
            this.badgesContainer.className = `ms__badges ms__badges--${this.effectiveBadgesPosition}`;
            this.badgesContainer.innerHTML = selectedOptions
                .map(option => this.renderBadgeHTML(option, { displayMode: 'badges', isInPopover: false }))
                .join('');
        } else if (effectiveMode === 'partial') {
            // Partial mode: show limited badges + "+X more" badge
            this.badgesContainer.className = `ms__badges ms__badges--${this.effectiveBadgesPosition}`;

            const maxVisible = this.options.maxVisibleBadgeCount || 3;
            const visibleOptions = selectedOptions.slice(0, maxVisible);
            const remainingCount = count - maxVisible;

            const visibleBadgesHtml = visibleOptions
                .map(option => this.renderBadgeHTML(option, { displayMode: 'partial', isInPopover: false }))
                .join('');

            let moreBadgeHtml = '';
            if (remainingCount > 0) {
                const moreCtx = this.counterCtx(count, remainingCount);
                const moreText = this.counterText(count, remainingCount, moreCtx);

                moreBadgeHtml = `
                    <div class="ms__badge ms__badge--counter ms__badge--more" data-ms-action="show-selected">
                        <span class="ms__badge-text">${moreText}</span>
                        <button type="button" class="ms__badge-remove" data-ms-action="remove-hidden" aria-label="${escapeHtml(this.labels.text('ariaLabels.removeHiddenItems', { ctx: moreCtx }))}" data-ms-icon="removeItem">${this.icon('removeItem')}</button>
                    </div>
                `;
            }

            this.badgesContainer.innerHTML = visibleBadgesHtml + moreBadgeHtml;
        } else if (effectiveMode === 'compact') {
            // Compact mode: show first item + count in a single removable badge
            this.badgesContainer.className = `ms__badges ms__badges--${this.effectiveBadgesPosition}`;
            if (count > 0) {
                const firstItem = selectedOptions[0];
                const firstItemText = this.getItemBadgeDisplayValue(firstItem);
                const remainingCount = count - 1;

                // Build compact text: "FirstItem (+X more)" or just "FirstItem" if only one
                let compactText = firstItemText;
                if (remainingCount > 0) {
                    const moreText = this.counterText(count, remainingCount);
                    compactText = `${firstItemText} (${moreText})`;
                }

                this.badgesContainer.innerHTML = `
                    <div class="ms__badge" data-ms-action="show-selected">
                        <span class="ms__badge-text">${compactText}</span>
                        <button type="button" class="ms__badge-remove" data-ms-action="clear-count" aria-label="${escapeHtml(this.labels.text('ariaLabels.clearAllSelections'))}" data-ms-icon="removeItem">${this.icon('removeItem')}</button>
                    </div>
                `;
            } else {
                this.badgesContainer.innerHTML = '';
            }
        } else {
            // Count mode
            this.badgesContainer.className = `ms__badges ms__badges--${this.effectiveBadgesPosition}`;
            if (count > 0) {
                const countText = this.counterText(count);
                this.badgesContainer.innerHTML = `
                    <div class="ms__badge ms__badge--counter" data-ms-action="show-selected">
                        <span class="ms__badge-text">${countText}</span>
                        <button type="button" class="ms__badge-remove" data-ms-action="clear-count" aria-label="${escapeHtml(this.labels.text('ariaLabels.clearAllSelections'))}" data-ms-icon="removeItem">${this.icon('removeItem')}</button>
                    </div>
                `;
            } else {
                this.badgesContainer.innerHTML = '';
            }
        }

        // Attach tooltips after rendering badges
        this.attachBadgeTooltips();
    }

    private attachEvents(): void {
        // Toggle dropdown when clicking input
        this.input.addEventListener('mousedown', (e) => {
            e.stopPropagation();

            // `open-trigger` typing / manual: a press on the input is a plain text-field press
            // (caret, focus) — it neither opens nor closes the dropdown.
            if (this.openTrigger !== 'focus') return;

            if (this.#isOpen) {
                // Close if already open and prevent focus from reopening
                this.justClosedViaClick = true;
                this.closeWith('toggle');
                setTimeout(() => {
                    this.justClosedViaClick = false;
                }, 0);
            } else {
                // Opening into the fullscreen overlay: never let the opening tap focus the
                // underlying <input> (it's covered by the sheet). Keyboard-off default → no
                // field takes focus, so the soft keyboard stays down. Autofocus → enterFullscreen
                // focuses the sheet's OWN search; without this preventDefault the input's native
                // focus lands AFTER that and steals it back (caret in the hidden input, keyboard
                // up but the visible search unfocused). preventDefault blocks only focus/selection,
                // not the click that follows.
                if (this.presentationMode === 'fullscreen') {
                    e.preventDefault();
                }
                // Open if closed (don't rely on focus event as input might already be
                // focused). The click that follows is inside (the host), so core's overlay
                // tree never reads it as an outside click.
                this.openFromPress();
            }
        });

        this.input.addEventListener('focus', () => {
            // Focused = typing / scrolling the text: the field-text tooltip steps aside.
            this.tooltips.get(INPUT_TOOLTIP_ID)?.hide();
            // Open on focus only if not already open and didn't just close via click
            // This handles keyboard navigation (Tab key)
            // `open-trigger="focus"` only (Tab, a <label> click).
            if (this.openTrigger === 'focus' && !this.#isOpen && !this.justClosedViaClick) {
                this.open();
            }
        });
        // Core `observeTextInput`: once per committed change — an IME's half-typed syllables don't search.
        observeTextInput(this.input, (value) => {
            // Auto-open dropdown when user starts typing (if search is enabled). `open-trigger`:
            // `focus` — any committed change; `typing` — a non-empty term (as web-daterangepicker:
            // clearing the field doesn't open it); `manual` — never.
            const trigger = this.openTrigger;
            if (this.options.isSearchEnabled && !this.#isOpen
                && (trigger === 'focus' || (trigger === 'typing' && value.length > 0))) {
                this.isOpeningByTyping = true;
                try {
                    this.open();
                } finally {
                    this.isOpeningByTyping = false;
                }
            }

            this.handleSearch(value);
        });
        this.input.addEventListener('keydown', (e) => this.handleKeydown(e));

        // Both panels are nodes in core's overlay tree (single-active group, nesting, outside
        // click, and Escape for the selected-items popover), registered on open: see
        // createDropdownPopover() / createSelectedPopover().

        // A press on an option must not move focus. Each row holds a focusable checkbox:
        // letting the press focus it blurs the search input. Floating: the wrapper's
        // :focus-within ring dropped and came back (a flash on every select), and with
        // close-on-select the refocus never ran, so focus was lost. Fullscreen: the sheet
        // search blurred (dropping the soft keyboard mid-search) or the underlying control
        // input popped the keyboard. preventDefault on mousedown blocks the focus/selection
        // the press would cause while leaving the click (which drives selection) intact.
        // Scoped to option rows so header controls (search, close) still focus.
        this.dropdown.addEventListener('mousedown', (e) => {
            const onOption = (e.target as HTMLElement).closest('.ms__option');
            if (onOption) e.preventDefault();
        });

        // Scroll-to-dismiss: a real drag on the options list means "let me browse" —
        // blur the sheet search so the soft keyboard tucks away and the full list shows.
        // touchmove is a genuine user gesture (programmatic list scrolling from typing /
        // match-stepping never fires it), so auto-scroll-to-match won't wrongly dismiss
        // the keyboard mid-type. Fullscreen only; passive so it never blocks the scroll.
        this.dropdown.addEventListener('touchmove', (e) => {
            if (this.presentationMode !== 'fullscreen') return;
            if ((e.target as HTMLElement).closest('.ms__options')) this.fullscreenSearchInput?.blur();
        }, { passive: true });

        this.dropdown.addEventListener('click', (e) => this.handleDropdownClick(e));

        // Phone sheet: did the user last press or type inside it? A keyboard close returns focus
        // to the control input, a touch close leaves it (see endSheet()).
        for (const panel of [this.dropdown, this.selectedPopover]) {
            panel.addEventListener('pointerdown', () => { this.isSheetPressUsed = true; });
            panel.addEventListener('keydown', () => { this.isSheetPressUsed = false; });
        }


        // Prevent click propagation for show-selected action (in badges container)
        this.badgesContainer.addEventListener('mousedown', (e) => {
            const showSelectedBtn = (e.target as HTMLElement).closest('[data-ms-action="show-selected"]');
            if (showSelectedBtn && !this.showSelectedPopover) {
                e.stopPropagation();
            }
        });
        this.badgesContainer.addEventListener('click', (e) => this.handleBadgeClick(e));

        // Prevent click propagation for count badge to avoid immediate popover close
        this.counter.addEventListener('mousedown', (e) => {
            if (!this.showSelectedPopover) {
                e.stopPropagation();
            }
        });
        this.counter.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleSelectedPopover();
        });

        this.selectedPopover.addEventListener('click', (e) => this.handleSelectedPopoverClick(e));
    }

    private async handleSearch(value: string): Promise<void> {
        this.typedTerm = value;
        // A fresh keystroke drops the "add new" prompt highlight — arrows re-focus it.
        this.addNewFocused = false;
        // ...and any highlight from now on is search's auto-highlight, not the user's.
        this.isFocusNavigated = false;

        // If search is disabled, don't filter options
        if (!this.options.isSearchEnabled) {
            return;
        }

        // beforeSearchCallback (BOTH async and local search): `false` skips the search, a string
        // replaces the term. A sync hook answers in this tick; an async one is awaited, and a
        // keystroke that arrived meanwhile wins.
        let processedValue = value;
        if (this.options.beforeSearchCallback) {
            let gate = runBeforeCallbackEager<object, unknown>(this.options.beforeSearchCallback as (ctx: object) => unknown,
                this.ctx({ term: value }), 'beforeSearchCallback');
            if (gate instanceof Promise) {
                gate = await gate;
                if (this.typedTerm !== value) return;
            }
            if (gate.isRejected) {
                // beforeSearchCallback returned false - don't search, show all options
                dataLogger.debug(`[${this.instanceId}] beforeSearchCallback blocked search for term:`, value);
                this.activeTerm = NO_SEARCH_TERM;
                this.activeTermFor = value;
                this.abortInFlightSearch();
                this.matchingIndices.clear();
                if (this.isTreeMode()) {
                    this.typedTerm = '';
                    this.rebuildTreeVisible();
                } else {
                    this.filteredOptions = [...this.allOptions];
                }
                this.renderDropdown();
                return;
            }
            if ('value' in gate) {
                // Only a string replaces the term; anything else (`true`, `null`, …) = continue.
                if (typeof gate.value === 'string') processedValue = gate.value;
                else if (gate.value != null && gate.value !== true) {
                    dataLogger.warn(`[${this.instanceId}] beforeSearchCallback returned a ${typeof gate.value} — expected false, a string or nothing; continuing with the typed term`);
                }
            }
            if (processedValue !== value) {
                dataLogger.debug(`[${this.instanceId}] beforeSearchCallback transformed: "${value}" -> "${processedValue}"`);
            }
        }

        // Prepare the internal term once for this keystroke (on the searchCallback path it only
        // drives highlighting, so the default preparation is used — not getSearchTermCallback).
        this.activeTerm = this.prepareSearchTerm(processedValue, !this.options.searchCallback);
        this.activeTermFor = value;

        if (this.options.searchCallback) {
            // ASYNC SEARCH PATH
            // The term for the consumer's search: getSearchTermCallback's result (any shape),
            // else the plain term. An empty result means no search (like a too-short term).
            let callbackTerm: unknown = processedValue;
            if (this.options.getSearchTermCallback) {
                callbackTerm = this.options.getSearchTermCallback(this.ctx(this.searchTermContext(processedValue, 'callback')));
            }
            const noCallbackTerm = callbackTerm == null || callbackTerm === '';
            // Check minimum search length
            if (processedValue.length < this.options.minSearchLength || noCallbackTerm) {
                this.abortInFlightSearch(); // No longer want any in-flight results
                if (this.options.shouldKeepOptionsOnSearch) {
                    // Keep showing initial options (full tree in tree mode).
                    if (this.isTreeMode()) this.rebuildTreeVisibleFromMatches(this.allOptions);
                    else this.filteredOptions = [...this.allOptions];
                    dataLogger.debug(`[${this.instanceId}] Search term below minimum, showing ${this.allOptions.length} initial options`);
                } else {
                    // Clear options (old behavior)
                    this.filteredOptions = [];
                    if (this.isTreeMode()) this.treeNodes = [];
                }
                this.matchingIndices.clear();
                this.renderDropdown();
                return;
            }

            // Core `createAsyncRunner` (SPEC §12.22): debounced by `search-debounce`, a newer keystroke
            // aborts the request in flight (the consumer's `signal`) and only the latest run lands.
            this.runAsyncSearch(value, processedValue, callbackTerm);
        } else {
            // LOCAL SEARCH PATH
            if (this.isTreeMode()) {
                if ((this.options.searchMode || 'filter') === 'navigate') {
                    // NAVIGATE MODE: keep the whole tree visible and jump between matches
                    // (parity with the flat-list navigate branch below).
                    const firstMatchIndex = this.rebuildTreeVisibleForNavigate();
                    if (this.currentSearchTerm().kind === 'none') {
                        this.focusedIndex = -1; // empty box: nothing focused (parity with open())
                    } else if (firstMatchIndex >= 0) {
                        this.focusedIndex = firstMatchIndex;
                    } // else: term with no matches — keep previous focus (flat-navigate parity)
                    this.renderDropdown();
                    if (this.focusedIndex >= 0) this.scrollToFocused('search');
                    this.updateFullscreenNav();
                    return;
                }
                // FILTER MODE (default): narrow the hierarchy to matches + their ancestors
                // rather than the flat option list, keeping indentation coherent.
                this.rebuildTreeVisible();
                this.matchingIndices.clear();
                // Auto-focus the first row only once there's a term (parity with open() and
                // the flat branches) — an empty box leaves nothing focused.
                this.focusedIndex = this.currentSearchTerm().kind !== 'none' ? this.firstFocusableIndex() : -1;
                this.renderDropdown();
                return;
            }
            const term = this.currentSearchTerm();
            if (term.kind === 'none') {
                // Empty (or whitespace-only) search - show all options. Leave nothing focused (focusedIndex -1),
                // matching a fresh open(): auto-focusing the first row is only meaningful once
                // the user types (so Enter picks the top result). Without this, calling
                // handleSearch('') — e.g. the search-mode toggle, or clearing the box — would
                // highlight the first row on an empty box, which reads as an accidental selection.
                this.filteredOptions = [...this.allOptions];
                this.matchingIndices.clear();
                this.focusedIndex = -1;
            } else {
                const searchMode = this.options.searchMode || 'filter';

                if (searchMode === 'filter') {
                    // FILTER MODE: Hide non-matching options (current behavior)
                    this.filteredOptions = this.allOptions.filter(option => this.matchesSearchTerm(option, term));
                    this.matchingIndices.clear(); // Not used in filter mode
                    // Auto-focus the first result that can take focus (disabled rows are skipped)
                    this.focusedIndex = this.firstFocusableIndex();
                    dataLogger.debug(`[${this.instanceId}] Filter mode: ${this.filteredOptions.length} matches for "${processedValue}"`);
                } else {
                    // NAVIGATE MODE: Keep all options visible, jump to first match, highlight all matches
                    this.filteredOptions = [...this.allOptions];
                    this.matchingIndices.clear();

                    // Find all matching indices and first match
                    let firstMatchIndex = -1;
                    this.allOptions.forEach((option, index) => {
                        if (this.matchesSearchTerm(option, term)) {
                            this.matchingIndices.add(index);
                            if (firstMatchIndex === -1 && this.isIndexFocusable(index)) {
                                firstMatchIndex = index;
                            }
                        }
                    });

                    // Keep previous focus if no match found (requirement: "keep previous focus")
                    if (firstMatchIndex >= 0) {
                        this.focusedIndex = firstMatchIndex;
                        dataLogger.debug(`[${this.instanceId}] Navigate mode: ${this.matchingIndices.size} matches, jumped to index ${firstMatchIndex}`);
                    } else {
                        // No match found - keep previous focusedIndex
                        dataLogger.debug(`[${this.instanceId}] Navigate mode: No matches found, keeping previous focus`);
                    }
                }
            }
            this.renderDropdown();
            // Scroll to focused item in navigate mode
            if (this.options.searchMode === 'navigate' && this.focusedIndex >= 0) {
                this.scrollToFocused('search');
            }
            this.updateFullscreenNav();
        }
    }

    /** Abort the search request currently in flight (and any debounced one not yet sent), and
     *  leave the loading state. The aborted request's results are then ignored (and the
     *  consumer's `searchCallback` can short-circuit its fetch via the `AbortSignal` it was
     *  handed). Every path that drops the typed term calls this — otherwise the dropped
     *  request's results are discarded unseen and the loader stays up. */
    private abortInFlightSearch(): void {
        this.searchRunner.cancel();
        this.isLoading = false;
    }

    /** The async `searchCallback` source: one core runner per picker. */
    private readonly searchRunner = createAsyncRunner({
        debounceMs: () => this.options.searchDebounce || 0,
        onLoadingChange: (isLoading) => {
            this.isLoading = isLoading;
            if (isLoading) this.renderDropdown();
        },
        onError: (error) => this.handleSearchFailure(error),
    });

    /**
     * Run the async `searchCallback` through {@link searchRunner}. Any request still in flight is
     * aborted before a new one starts, so a slow earlier request can't overwrite a newer one — and
     * consumers that wire the passed `AbortSignal` into their fetch get it actually cancelled.
     */
    private runAsyncSearch(value: string, processedValue: string, callbackTerm: unknown): void {
        dataLogger.debug(`[${this.instanceId}] Loading data for search term:`, processedValue);
        const self = this;
        this.searchRunner.run(
            (signal) => this.options.searchCallback!(this.ctx({
                term: callbackTerm,
                signal,
                get entries() { return self.getSearchEntries(); }
            }) as MultiSelectSearchContext<T, unknown>),
            (results) => {
                // A term changed by a path that didn't start a new run: drop the stale results.
                if (this.typedTerm !== value) return;
                this.renderSearchResults(results || []);
            },
        );
    }

    private renderSearchResults(searchResults: T[]): void {
        // Show the results. In tree mode, rebuild the hierarchy from the
        // returned matches (adding ancestors) so external search renders as a
        // coherent tree instead of a flat, mis-indexed list.
        if (this.isTreeMode()) {
            this.rebuildTreeVisibleFromMatches(searchResults);
        } else {
            this.filteredOptions = [...searchResults];
        }
        this.isLoading = false;
        this.matchingIndices.clear(); // Async search doesn't use matching indices

        // Auto-focus the first focusable result if search is enabled (disabled rows are skipped)
        this.focusedIndex = this.options.isSearchEnabled ? this.firstFocusableIndex() : -1;
        this.isFocusNavigated = false; // results replaced the list - the first row is auto-focused
        this.renderDropdown();
        // Results just replaced an empty/loading panel — its height changed, so
        // re-evaluate placement (a frozen 'bottom' may no longer fit; flip above).
        this.repositionDropdown();
        dataLogger.debug(`[${this.instanceId}] Loaded ${searchResults.length} results`);
    }

    private handleSearchFailure(error: unknown): void {
        dataLogger.error(`[${this.instanceId}] Error loading data:`, error);
        this.isLoading = false;
        if (this.options.shouldKeepOptionsOnSearch) {
            // Show initial options on error (full tree in tree mode).
            if (this.isTreeMode()) this.rebuildTreeVisibleFromMatches(this.allOptions);
            else this.filteredOptions = [...this.allOptions];
        } else {
            this.filteredOptions = [];
            if (this.isTreeMode()) this.treeNodes = [];
        }
        this.matchingIndices.clear();
        this.renderDropdown();
        // The error branch may have swapped in the full option list (keepOptionsOnSearch),
        // which likewise changes the panel height — re-evaluate placement.
        this.repositionDropdown();
    }

    private handleKeydown(e: KeyboardEvent): void {
        // A key confirming / choosing an IME candidate belongs to the IME, not to the list (core).
        if (isImeEnter(e)) return;
        // Consumer keyboard hook: runs before ALL built-in handling (open or closed). Returning
        // false suppresses the built-in handling of this key — the consumer owns preventDefault.
        // Synchronous: preventDefault must happen in this tick.
        if (this.options.beforeKeydownCallback) {
            const gate = runBeforeCallbackSync(this.options.beforeKeydownCallback, this.ctx({
                event: e,
                key: e.key,
                isOpen: this.#isOpen,
                searchTerm: this.typedTerm,
                focusedIndex: this.focusedIndex,
                focusedOption: (this.focusedIndex >= 0 ? this.filteredOptions[this.focusedIndex] : null) ?? null,
                filteredOptions: this.filteredOptions,
                selectedValues: this.selectedOptions.map(o => this.getItemValue(o)),
            }), 'beforeKeydownCallback');
            if (gate.isRejected) return;
        }

        // WebKit treats Backspace on a non-editable field as history Back. Only these two keys —
        // Ctrl+C / Ctrl+A on the shown value must keep working.
        if ((e.key === 'Backspace' || e.key === 'Delete') && e.currentTarget === this.input && this.input.readOnly) {
            e.preventDefault();
        }

        if (!this.#isOpen) {
            // Every `open-trigger` (manual too): ↓ / Alt+↓ / Enter are deliberate open gestures, so a
            // keyboard user is never locked out. open() itself refuses while readonly / disabled.
            if (e.key === 'Enter' || e.key === 'ArrowDown') {
                e.preventDefault();
                this.open();
            }
            return;
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (this.isAddNewPromptShown()) {
                    // The "add new" prompt is the only actionable row — arrow to highlight it.
                    this.focusAddNewPrompt();
                } else if (matchesShortcut(e, 'Mod+ArrowDown')) {
                    // Ctrl / ⌘ + ↓ (core `Mod`): jump to the next match (navigate mode only)
                    this.focusNextMatch();
                } else {
                    // Down: Next option
                    this.focusNext();
                }
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (this.isAddNewPromptShown()) {
                    this.focusAddNewPrompt();
                } else if (matchesShortcut(e, 'Mod+ArrowUp')) {
                    // Ctrl / ⌘ + ↑ (core `Mod`): jump to the previous match (navigate mode only)
                    this.focusPreviousMatch();
                } else {
                    // Up: Previous option
                    this.focusPrevious();
                }
                break;
            case 'Enter':
                e.preventDefault();
                if (this.focusedIndex >= 0) {
                    this.toggleOption(this.filteredOptions[this.focusedIndex]);
                } else if (
                    this.options.isAddNewAllowed
                    && this.filteredOptions.length === 0
                    && (this.typedTerm || '').trim()
                ) {
                    // No matches + typed text: commit the "add new" prompt (mirrors clicking it).
                    // Works with or without beforeAddCallback — the `add` event fires either way, so a
                    // consumer can handle creation themselves.
                    this.handleAddNew((this.typedTerm || '').trim());
                }
                // On the fullscreen sheet the on-screen Enter/Search key doubles as
                // "done typing" — drop focus off the header search so the soft keyboard
                // tucks away (the native "search → dismiss" gesture). Floating keeps its
                // input focused for continued keyboard use.
                if (this.presentationMode === 'fullscreen') this.fullscreenSearchInput?.blur();
                break;
            case 'Escape':
                e.preventDefault();
                // An open selected-items popover takes Escape first (core's overlay tree, which
                // stops the key before it gets here). Then: 1) clear the search, 2) close the
                // dropdown. With search off there is no search: single-select keeps the selected
                // label in the input while open, and Escape must not wipe it.
                if (this.options.isSearchEnabled && this.input.value) {
                    this.clearSearch();
                } else {
                    this.closeWith('escape');
                }
                break;
            case 'Tab':
                // The phone sheet is modal: Tab cycles inside it (core focus trap), never closes it.
                if (this.presentationMode === 'fullscreen') break;
                // No preventDefault: focus moves on to the next / previous field as usual.
                this.commitOnTab();
                this.closeWith('tab');
                break;
            case 'PageUp':
                e.preventDefault();
                this.focusPageUp();
                break;
            case 'PageDown':
                e.preventDefault();
                this.focusPageDown();
                break;
            case 'Home':
            case 'End': {
                // Caret-aware: in an editable search field, let Home/End move the text caret
                // first; only navigate the list when the caret is already at that end (or the
                // box is empty / read-only / there's no editable caret). Pressing Home in a search box with
                // text no longer steals the caret to jump to the first option. An active text
                // selection is left to the browser (native collapse), not treated as a boundary.
                const inp = e.target instanceof HTMLInputElement ? e.target : null;
                let atBoundary: boolean;
                if (!inp || inp.readOnly) {
                    atBoundary = true;
                } else if (inp.selectionStart !== inp.selectionEnd) {
                    atBoundary = false;
                } else {
                    const caret = inp.selectionStart ?? 0;
                    atBoundary = e.key === 'Home' ? caret === 0 : caret === inp.value.length;
                }
                if (atBoundary) {
                    e.preventDefault();
                    if (e.key === 'Home') this.focusFirst();
                    else this.focusLast();
                }
                break;
            }
        }
    }

    private handleDropdownClick(e: MouseEvent): void {
        interactionLogger.debug(`[${this.instanceId}] Dropdown clicked`, { target: (e.target as HTMLElement).className });

        e.stopPropagation();

        // Info affordance (fullscreen, clipped labels): reveal the full label instead
        // of toggling selection. Handled first — the button lives inside .ms__option, so
        // closest('.ms__option') would otherwise catch its tap; and its own toggle logic
        // must run before the blanket dismiss below.
        const infoBtn = (e.target as HTMLElement).closest('.ms__option-info') as HTMLElement | null;
        if (infoBtn) {
            e.preventDefault();
            this.toggleLabelReveal(infoBtn);
            return;
        }

        // Any other tap inside the panel dismisses an open full-label reveal.
        this.hideLabelReveal();

        // Internal controls carry `data-ms-action` — never the `action` event.
        const internal = (e.target as HTMLElement).closest('[data-ms-action]') as HTMLElement | null;
        if (internal) {
            e.preventDefault();
            if (internal.dataset.msAction === 'add-new') {
                const value = (this.typedTerm || '').trim();
                if (value) this.handleAddNew(value);
            }
            return;
        }

        // Action items: a configured action button, or a consumer `data-action` trigger inside
        // rendered option content. Activating one never toggles the row it sits in.
        const trigger = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
        if (trigger) {
            e.preventDefault();
            interactionLogger.debug(`[${this.instanceId}] Action trigger clicked:`, trigger.dataset.action);
            this.activateActionTrigger(trigger, e);
            return;
        }

        // Flat-group cascade: the header carries a tristate select-all checkbox.
        // Toggle the whole group's members. Routed before the .ms__option branch
        // (a group header is not an option row).
        const groupLabel = (e.target as HTMLElement).closest('.ms__group-label[data-group-select="cascade"]') as HTMLElement | null;
        if (groupLabel && groupLabel.dataset.group) {
            e.preventDefault();
            interactionLogger.debug(`[${this.instanceId}] Group header cascade toggle:`, groupLabel.dataset.group);
            this.toggleGroup(groupLabel.dataset.group);
            // Restore search focus for continued keyboard use (floating only; see
            // the option path below for the fullscreen rationale).
            if (this.#isOpen && this.presentationMode !== 'fullscreen') {
                this.input.focus();
            } else if (this.presentationMode === 'fullscreen') {
                this.fullscreenSearchInput?.blur();
            }
            return;
        }

        const option = (e.target as HTMLElement).closest('.ms__option') as HTMLElement;
        if (option && !option.classList.contains('ms__option--disabled')) {
            e.preventDefault();
            const value = option.dataset.value!;
            const optionIndex = this.filteredOptions.findIndex(opt => String(this.getItemValue(opt)) === value);
            interactionLogger.debug(`[${this.instanceId}] Option clicked:`, {
                value,
                optionIndex,
                closeOnSelect: this.options.shouldCloseOnSelect,
            });
            if (optionIndex >= 0) {
                // Anchor keyboard focus to the clicked option so subsequent
                // ArrowDown/ArrowUp move relative to where the user clicked.
                this.focusedIndex = optionIndex;
                this.toggleOption(this.filteredOptions[optionIndex]);
                // The mousedown guard keeps focus on the search input (the keydown
                // listener is bound to it); this refocus is the fallback when focus
                // was elsewhere (e.g. a click on the open list after Tab moved on).
                //
                // FLOATING only. In the fullscreen overlay `this.input` is the
                // control input hidden BEHIND the sheet; focusing it pops the soft
                // keyboard on every tap (and the keyboard-inset observer then
                // shrinks the sheet — the visible "blink"/shrink on select). The
                // dropdown's fullscreen mousedown guard already keeps focus where it
                // was (on the sheet search if the keyboard was up, nowhere if it was
                // down), so no refocus is needed — and none that would raise the keyboard.
                if (this.#isOpen && this.presentationMode !== 'fullscreen') {
                    this.input.focus();
                } else if (this.presentationMode === 'fullscreen') {
                    // Tapping a result signals "done typing" — blur the sheet search so
                    // the soft keyboard tucks away and the full list is visible. The
                    // mousedown guard kept focus on the search (it never moved to the
                    // option), so this blur is what actually dismisses the keyboard.
                    this.fullscreenSearchInput?.blur();
                }
            }
        }
    }

    private handleBadgeClick(e: MouseEvent): void {
        const clearCountBtn = (e.target as HTMLElement).closest('[data-ms-action="clear-count"]');
        if (clearCountBtn) {
            e.preventDefault();
            e.stopPropagation();
            interactionLogger.debug(`[${this.instanceId}] Clear count button clicked`);
            void this.userClearSelection('clear');
            return;
        }

        // Remove buttons must be matched BEFORE `show-selected`: the "+N more" (and count/compact)
        // badges carry `data-ms-action="show-selected"` on the pill itself, and their X
        // (`.ms__badge-remove`) is a DESCENDANT of it — so checking `show-selected` first would
        // let a `closest()` walk from the X match the parent and open the popover instead of
        // removing. Matching the remove button first lets the X do its job; a click on the pill
        // body (not the X) still falls through to the `show-selected` branch below.
        const removeBtn = (e.target as HTMLElement).closest('.ms__badge-remove, [data-ms-action="remove"]') as HTMLElement;
        if (removeBtn) {
            e.preventDefault();
            e.stopPropagation();

            // Handle remove-hidden action (remove all hidden items in partial mode). "Hidden" =
            // the items sorted AFTER the visible slice, so it honours `selectedOrder`.
            if (removeBtn.dataset.msAction === 'remove-hidden') {
                interactionLogger.debug(`[${this.instanceId}] Remove hidden items button clicked`);
                const maxVisible = this.options.maxVisibleBadgeCount || 3;
                const selectedOptions = this.getOrderedSelectedOptions();
                const hiddenOptions = selectedOptions.slice(maxVisible);

                // Deselect all hidden options (respecting the deselect veto per item)
                void this.bulkDeselect(hiddenOptions, 'badge');
                return;
            }

            // Regular badge remove. Value is on the control itself (built-in pill) or on the
            // nearest ancestor carrying `data-value` (the wrapper of a renderBadgeCallback badge).
            const value = removeBtn.dataset.value
                ?? (removeBtn.closest('[data-value]') as HTMLElement | null)?.dataset.value
                ?? '';
            const option = this.selectedByValue.get(value);
            if (option) {
                this.interactiveDeselect(option, 'badge');
            }
            return;
        }

        // A consumer `data-action` trigger inside rendered badge content → the `action` event.
        const trigger = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
        if (trigger) {
            e.preventDefault();
            e.stopPropagation();
            this.activateActionTrigger(trigger, e);
            return;
        }

        // Pill body (count / compact / "+N more" badges) opens the selected-items popover.
        const showSelectedBtn = (e.target as HTMLElement).closest('[data-ms-action="show-selected"]');
        if (showSelectedBtn) {
            e.preventDefault();
            e.stopPropagation();
            this.toggleSelectedPopover();
            return;
        }
    }

    /**
     * Move focus by computing a new index from (current, total).
     * Returning -1 from `compute` is a no-op (used for empty list / no match).
     */
    private focusBy(compute: (current: number, total: number) => number, dir: 1 | -1 = 1): void {
        const total = this.filteredOptions.length;
        if (total === 0) return;
        const target = compute(this.focusedIndex, total);
        if (target < 0) return;
        // Never land focus on a disabled option or a non-selectable tree node — scan past
        // it in the movement direction (then the opposite direction as a fallback).
        const next = this.resolveFocusableIndex(target, dir, total);
        if (next < 0) return;
        this.focusedIndex = next;
        this.isFocusNavigated = true;
        this.renderDropdown();
        this.scrollToFocused();
        this.updateFullscreenNav();
    }

    /**
     * Given a target index and a preferred direction, return the nearest focusable index
     * ({@link isIndexFocusable}: skips disabled options and non-selectable tree nodes). Falls
     * back to the opposite direction, then to -1 if nothing is focusable. So ArrowDown past the
     * last enabled row stays on it, Home/End land on the first/last enabled row.
     */
    private resolveFocusableIndex(start: number, dir: 1 | -1, total: number): number {
        let i = start;
        while (i >= 0 && i < total && !this.isIndexFocusable(i)) i += dir;
        if (i < 0 || i >= total) {
            i = start - dir;
            while (i >= 0 && i < total && !this.isIndexFocusable(i)) i -= dir;
        }
        return (i >= 0 && i < total) ? i : -1;
    }

    private focusNext(): void     { this.focusBy((i, n) => Math.min(n - 1, i + 1), 1); }
    private focusPrevious(): void { this.focusBy((i)    => Math.max(0, i - 1), -1); }
    private focusFirst(): void    { this.focusBy(()     => 0, 1); }
    private focusLast(): void     { this.focusBy((_, n) => n - 1, -1); }
    private focusPageUp(): void   { this.focusBy((i)    => Math.max(0, i - 10), -1); }
    private focusPageDown(): void { this.focusBy((i, n) => Math.min(n - 1, i + 10), 1); }

    /** Move keyboard focus onto the empty-state "add new" prompt (the only actionable row). */
    /**
     * Where the keyboard highlight starts when the dropdown opens: the selected option in a
     * single-select with no search term (it is in the full list), else nowhere (-1). Multi-select
     * and an active search keep their own rules (nothing / the first match).
     */
    private getOpenFocusIndex(): number {
        if (this.options.isMultiple || this.typedTerm || this.selectedValues.size === 0) return -1;
        const index = this.filteredOptions.findIndex(o => this.selectedValues.has(String(this.getItemValue(o))));
        // A selected option that is disabled can't be the active row: start from nothing.
        return index >= 0 && this.isIndexFocusable(index) ? index : -1;
    }

    /**
     * Bring the focused option into the middle of the list right after open — instantly and by
     * scrolling only the list itself (a page scroll would move the whole page, and a smooth
     * scroll from the top reads as a jump).
     */
    private revealFocusedOnOpen(): void {
        if (!this.#isOpen || this.focusedIndex < 0) return;
        const target = { option: this.filteredOptions[this.focusedIndex] ?? null, index: this.focusedIndex };
        const defaults: MultiSelectScrollOptions = { block: 'center', behavior: 'auto' };
        if (this.virtualScroll) {
            const options = this.resolveScroll(target, 'open', this.optionsContainer, defaults);
            if (options) this.virtualScroll.scrollToIndex(this.virtualRowOf(this.focusedIndex), options.block);
            return;
        }
        const el = this.dropdown.querySelector('.ms__option--focused') as HTMLElement | null;
        // The scroller differs by presentation (.ms__dropdown-inner floating, .ms__options in the
        // fullscreen sheet): the nearest one inside the dropdown. None (the list fits) → nothing to do.
        const scroller = el && findScrollContainer(el, { stopAt: this.dropdown.parentElement });
        if (!el || !scroller) return;
        const options = this.resolveScroll(target, 'open', scroller, defaults);
        if (options) scrollIntoContainer(el, { ...options, container: scroller });
    }

    /**
     * The one gate of every scroll the dropdown does on its own (keyboard move, navigate-mode search,
     * reveal on open, the `scrollTo*()` methods): runs `beforeScrollCallback` (core
     * `runBeforeCallbackSync`) with the option, the `source`, the list's scroll container and the
     * `defaults`. Returns the options to use, or `null` when the callback skipped the scroll (`false`,
     * or it threw).
     */
    private resolveScroll(
        target: { option: T | null; index: number; group?: string },
        source: MultiSelectScrollSource,
        container: HTMLElement | null,
        defaults: MultiSelectScrollOptions,
    ): MultiSelectScrollOptions | null {
        const hook = this.options.beforeScrollCallback;
        if (!hook) return defaults;
        const gate = runBeforeCallbackSync<object, Partial<MultiSelectScrollOptions>>(hook as (ctx: object) => unknown,
            this.ctx({ ...target, source, container, options: { ...defaults } }), 'beforeScrollCallback');
        if (gate.isRejected) {
            interactionLogger.debug(`[${this.instanceId}] beforeScrollCallback skipped the scroll (${source}, index ${target.index})`);
            return null;
        }
        const value = (gate as { value?: unknown }).value; // strictNullChecks is off: no union narrowing
        return value && typeof value === 'object' ? { ...defaults, ...(value as Partial<MultiSelectScrollOptions>) } : defaults;
    }

    /** `tab-behavior`, resolved: unset = `select-focused` (single) / `close` (multi). */
    private getTabBehavior(): TabBehavior {
        return this.options.tabBehavior ?? (this.options.isMultiple ? 'close' : 'select-focused');
    }

    /** `keep-search-on-close`, resolved: unset = keep in multi-select, clear in single-select. */
    private shouldKeepSearchOnClose(): boolean {
        return this.options.shouldKeepSearchOnClose ?? !!this.options.isMultiple;
    }

    /**
     * Tab / Shift+Tab with the dropdown open: select the focused option per `tab-behavior`
     * before the dropdown closes and focus moves on. Only ever adds — an already-selected option
     * is left alone (Tab must never un-pick in multi-select). A veto (`beforeSelectCallback`)
     * simply leaves the value unchanged.
     */
    private commitOnTab(): void {
        const behavior = this.getTabBehavior();
        if (behavior === 'close' || this.focusedIndex < 0) return;
        if (behavior === 'select-navigated' && !this.isFocusNavigated) return;
        const option = this.filteredOptions[this.focusedIndex];
        if (!option || this.selectedValues.has(String(this.getItemValue(option)))) return;
        interactionLogger.debug(`[${this.instanceId}] Tab commits focused option`, { behavior, index: this.focusedIndex });
        this.toggleOption(option);
    }

    private focusAddNewPrompt(): void {
        if (this.addNewFocused) return;
        this.addNewFocused = true;
        this.renderDropdown();
    }

    /** Matches the highlight can land on (disabled matches are skipped), in list order. */
    private focusableMatches(): number[] {
        return Array.from(this.matchingIndices).filter(i => this.isIndexFocusable(i)).sort((a, b) => a - b);
    }

    private focusNextMatch(): void {
        const matched = this.focusableMatches();
        if (matched.length === 0) return;
        const currentIndex = matched.findIndex(idx => idx === this.focusedIndex);
        const nextIndex = (currentIndex + 1) % matched.length;
        this.focusBy(() => matched[nextIndex]);
        interactionLogger.debug(`[${this.instanceId}] Jumped to next match: index ${this.focusedIndex} (${currentIndex + 1} of ${matched.length})`);
    }

    private focusPreviousMatch(): void {
        const matched = this.focusableMatches();
        if (matched.length === 0) return;
        const currentIndex = matched.findIndex(idx => idx === this.focusedIndex);
        const prevIndex = currentIndex <= 0 ? matched.length - 1 : currentIndex - 1;
        this.focusBy(() => matched[prevIndex]);
        interactionLogger.debug(`[${this.instanceId}] Jumped to previous match: index ${this.focusedIndex} (${currentIndex + 1} of ${matched.length})`);
    }

    /**
     * This engine's public facade (built once, cached). The element passes its own rebuild-proof
     * `el.controller` as `options.controller`, which every ctx uses instead (see
     * {@link publicController}); this one serves a bare engine (unit tests). Interactive methods route
     * through the same funnels as the gestures, so vetoes apply.
     */
    public getController(): MultiSelectController<T> {
        if (this.controller) return this.controller;
        const self = this;
        const byValue = (value: string | number): T | undefined =>
            this.allOptions.find(o => String(this.getItemValue(o)) === String(value));
        this.controller = {
            get selectedOptions() { return self.selectedOptions; },
            get selectedOption() { return self.selectedOption; },
            get selectedValue() { return self.selectedValue; },
            get options() { return self.allOptions; },
            get searchTerm() { return self.searchTerm; },
            get isOpen() { return self.isOpen; },
            get isMessageShown() { return self.isMessageShown; },
            setSelected: (values, opts) => this.setSelected(values, opts),
            selectAll: () => this.asCodeCall(() => { void this.userSelectAll(); }),
            clearSelection: () => this.asCodeCall(() => { void this.userClearSelection('clear-selection'); }),
            toggleValue: (value) => this.asCodeCall(() => {
                const opt = byValue(value);
                if (opt) this.toggleOption(opt);
            }),
            selectValue: (value) => this.asCodeCall(() => {
                if (this.selectedValues.has(String(value))) return; // already selected — no-op
                const opt = byValue(value);
                if (opt) this.toggleOption(opt);
            }),
            deselectValue: (value) => this.asCodeCall(() => {
                if (!this.selectedValues.has(String(value))) return; // not selected — no-op
                const opt = this.selectedByValue.get(String(value)) ?? byValue(value);
                if (opt) this.toggleOption(opt);
            }),
            toggleFocused: () => this.asCodeCall(() => {
                if (this.focusedIndex >= 0) this.toggleOption(this.filteredOptions[this.focusedIndex]);
            }),
            open: () => this.open(),
            close: () => this.closeWith('api'),
            toggle: () => this.toggle(),
            search: (term) => this.search(term),
            clearSearch: () => this.clearSearch(),
            scrollToValue: (value) => this.scrollToValue(value),
            getOptionByValue: (value) => this.getOptionByValue(value),
            scrollToGroup: (group) => this.scrollToGroup(group),
            scrollToIndex: (index) => this.scrollToIndex(index),
            refresh: () => this.refresh(),
            focusNext: () => this.focusNext(),
            focusPrevious: () => this.focusPrevious(),
            focusFirst: () => this.focusFirst(),
            focusLast: () => this.focusLast(),
            focusPageUp: () => this.focusPageUp(),
            focusPageDown: () => this.focusPageDown(),
            focusNextMatch: () => this.focusNextMatch(),
            focusPreviousMatch: () => this.focusPreviousMatch(),
            focusIndex: (index) => this.focusBy(() => index, 1),
            showMessage: (content, opts) => this.showMessage(content, opts),
            hideMessage: () => this.hideMessage(),
        };
        return this.controller;
    }

    /** The facade every ctx carries: the element's (rebuild-proof) one, else this engine's own. */
    private publicController(): MultiSelectController<T> {
        return this.options.controller ?? this.getController();
    }

    /**
     * The host custom element — `this.element` is the internal `.ms` mount (inside the shadow
     * root), so the host is its root node's `host` when shadowed, else the mount itself. The
     * element passes itself as `options.hostElement`; this is the bare-engine fallback (unit tests).
     */
    private hostEl(): HTMLElement {
        if (this.options.hostElement) return this.options.hostElement;
        const root = this.element.getRootNode();
        return (root instanceof ShadowRoot ? (root.host as HTMLElement) : this.element);
    }

    /** The presentation flags of the current panel (`floating` / `fullscreen`). */
    public presentationCtx(): PresentationContext {
        return createPresentationContext(this.presentationMode);
    }

    /**
     * Attach the component context to `fields`: `controller` + `element` (non-enumerable —
     * `JSON.stringify` / logs see only the data) and the presentation flags. Every callback ctx
     * and event detail goes through here (or {@link itemCtx} on the hot per-option paths).
     */
    public ctx<F extends object>(fields: F): F & MultiSelectContext<T> {
        return withComponentContext(fields, this.publicController(), this.hostEl(), this.presentationCtx()) as F & MultiSelectContext<T>;
    }

    /**
     * {@link ctx} plus the values every render callback receives ({@link MultiSelectRenderContext}): `labels` (core
     * `createLabelsView` — the whole chain, read live), `isReadonly`, `isDisabled` (effective). When one of them
     * changes the rendered callbacks re-run in place ({@link refreshLabels}, {@link setDisabled}, `updateOptions`).
     */
    private renderCtx<F extends object>(fields: F): F & MultiSelectRenderContext<T> {
        return this.ctx(Object.assign(fields, {
            labels: (this.labelsView ??= createLabelsView(this.labels)),
            isReadonly: !!this.options.isReadonly,
            isDisabled: !!this.options.isDisabled,
        }));
    }
    private labelsView?: LabelsView<Required<MultiSelectLabels>>;

    /**
     * The per-option ctx (`{ option }`) for the data accessors (`getValueCallback`, …), which run
     * for every option on every pass: one shared prototype carries `controller` / `element` /
     * the presentation flags as getters, so a call allocates one small object.
     */
    private itemCtx(option: T): ItemContext<T> {
        if (!this.itemCtxProto) {
            const self = this;
            this.itemCtxProto = Object.create(Object.prototype, {
                controller: { get() { return self.publicController(); } },
                element: { get() { return self.hostEl(); } },
                presentation: { get() { return self.presentationCtx().presentation; } },
                isFullscreen: { get() { return self.presentationCtx().isFullscreen; } },
                isModal: { get() { return self.presentationCtx().isModal; } },
            });
        }
        const ctx = Object.create(this.itemCtxProto) as ItemContext<T>;
        ctx.option = option;
        return ctx;
    }

    /** The selection as values — scalar-or-array `selectedValue` flattened to an array. */
    private selectedValueList(): (string | number)[] {
        const value = this.selectedValue;
        if (value == null) return [];
        return Array.isArray(value) ? value : [value];
    }

    /**
     * The {@link ActionContext} — the surface ctx of the action-item callbacks (render time)
     * and the base of the `action` detail (activation): a selection snapshot + the component context.
     */
    private buildActionContext(option?: T): ActionContext<T> {
        return this.ctx({
            ...this.selectionSnapshot(),
            ...(option !== undefined ? { option } : {}),
        });
    }

    /** The selection snapshot part of an action context (re-read before the `action` event). */
    private selectionSnapshot() {
        const selectedOptions = this.selectedOptions;
        return {
            selectedValues: this.selectedValueList(),
            selectedOptions,
            options: this.allOptions,
            selectedCount: selectedOptions.length,
            optionCount: this.allOptions.length,
            isOpen: this.#isOpen,
            searchTerm: this.typedTerm,
        };
    }

    /**
     * Activate an action item (core `runAction`: `beforeActionCallback` → `onClick` → built-in →
     * `action` event — a notification after the fact). `trigger` is a configured action button (`data-ms-item-index` → its
     * item) or a consumer `data-action` element in rendered option / badge content or in a
     * `showMessage` element (a synthetic item; `source` from where it sits, `dataset` = its
     * other `data-*`).
     */
    private activateActionTrigger(trigger: HTMLElement, sourceEvent: Event): void {
        // A disabled control runs no actions — consumer ones included. (Readonly still does:
        // an action may only inspect; the built-in select-all / clear are vetoed per option.)
        if (this.options.isDisabled) return;
        const configuredIndex = trigger.dataset.msItemIndex;
        const configured = configuredIndex !== undefined ? this.getActionItems()[Number(configuredIndex)] : undefined;

        let source: ActionSource = 'action-buttons';
        let option: T | undefined;
        if (!configured) {
            const row = trigger.closest<HTMLElement>('.ms__option');
            const badge = trigger.closest<HTMLElement>('.ms__badge');
            if (row) {
                source = 'option';
                option = this.filteredOptions[Number(row.dataset.index)];
            } else if (badge) {
                source = 'badge';
                const value = badge.dataset.value ?? badge.querySelector<HTMLElement>('.ms__badge-remove')?.dataset.value;
                option = value !== undefined ? this.selectedByValue.get(value) : undefined;
            } else if (this.messageEl?.contains(trigger)) {
                source = 'message';
            }
        }

        let item = configured ?? this.syntheticActionItems.get(trigger);
        if (!item) {
            item = {
                action: (trigger.dataset.action || 'custom') as MultiSelectAction | 'custom',
                id: trigger.dataset.id,
                text: trigger.textContent?.trim() ?? '',
            };
            this.syntheticActionItems.set(trigger, item);
        }

        const detail = Object.assign(this.buildActionContext(option), {
            action: item.action ?? 'custom',
            ...(item.id !== undefined ? { id: item.id } : {}),
            item,
            source,
            sourceEvent,
            triggerElement: trigger,
            // Configured buttons carry no consumer data-*; HTML triggers bring their own.
            dataset: configured ? {} : readActionDataset(trigger),
        }) as MultiSelectActionEventDetail<T>;

        void runAction({
            detail,
            beforeActionCallback: this.options.beforeActionCallback,
            // The event reports the state the built-in / onClick left: refresh the selection snapshot.
            // An async beforeActionCallback may outlive the engine (reinit / DOM move): then nothing runs.
            dispatchAction: (d) => { if (!this.#isDestroyed) this.options.onAction?.(Object.assign(d, this.selectionSnapshot())); },
            runBuiltIn: (d) => this.#isDestroyed ? undefined : this.runBuiltInAction(d.action),
        });
    }

    /** The built-in behaviour of `select-all` / `clear-selection` (vetoes apply per option). */
    private runBuiltInAction(action: string): void | Promise<void> {
        if (action === 'select-all') return this.userSelectAll();
        if (action === 'clear-selection') return this.userClearSelection('clear-selection');
    }

    /** Clear the search box (both the main input and the fullscreen search) and reset the visible
     *  list. Shared by Escape and the keyboard controller. */
    /**
     * Clear the search box and restore the full option list (resets the visible/matched sets and
     * drops keyboard focus). Public building block: pair it with `scrollToValue()` to reveal then
     * scroll to an option the current search had filtered out — `el.clearSearch(); el.scrollToValue(v)`.
     * Does not touch the selection (use `clearSelection()` for that).
     */
    public clearSearch(): void {
        this.input.value = '';
        if (this.fullscreenSearchInput) this.fullscreenSearchInput.value = '';
        this.typedTerm = '';
        this.abortInFlightSearch();
        this.resetVisibleToAll();
        this.matchingIndices.clear();
        this.focusedIndex = -1;
        this.renderDropdown();
        this.updateFullscreenNav();
        this.updateFullscreenSearchClear();
    }

    /**
     * Programmatically set the search text and filter — exactly as if the user typed it, so
     * `beforeSearchCallback`, `minSearchLength` and async `searchCallback` all apply the same way.
     * Reflects into the search box (and the fullscreen sheet's field). Does NOT open the dropdown —
     * call `open()` if you want it visible. Passing `''` clears (equivalent to `clearSearch()`).
     */
    public search(term: string): void {
        const value = term ?? '';
        this.input.value = value;
        if (this.fullscreenSearchInput) this.fullscreenSearchInput.value = value;
        void this.handleSearch(value);
        this.updateFullscreenSearchClear();
    }

    private scrollToFocused(source: MultiSelectScrollSource = 'keyboard'): void {
        if (this.focusedIndex < 0) return;
        const target = { option: this.filteredOptions[this.focusedIndex] ?? null, index: this.focusedIndex };
        if (this.virtualScroll) {
            // Keyboard nav wants MINIMAL movement ('nearest') — don't slam the focused row to the
            // top on every arrow keypress (the public scrollTo* commands default to 'start' instead).
            const options = this.resolveScroll(target, source, this.optionsContainer, { block: 'nearest', behavior: 'auto' });
            if (options) this.virtualScroll.scrollToIndex(this.virtualRowOf(this.focusedIndex), options.block);
            return;
        }
        // Standard mode: scroll the list to the row
        const focusedElement = this.dropdown.querySelector('.ms__option--focused') as HTMLElement | null;
        if (!focusedElement) return;
        // Keyboard-driven (arrow keys, navigate-mode typing): always instant — a smooth scroll per
        // keystroke lags behind the focus and is torn down by the next re-render.
        this.scrollIntoDropdown(focusedElement, { isInstant: true, source, target });
    }

    /**
     * Bring `el` into view by scrolling the list around it, never the page (core
     * `scrollIntoContainer` with `stopAt` = the dropdown's parent: no scroller inside the
     * dropdown → nothing scrolls), with the fullscreen-safe default. In the fullscreen sheet the soft keyboard
     * covers the lower viewport, so `block:'nearest'` can bottom-align a match BEHIND the keyboard;
     * centre it instead and scroll INSTANTLY (a smooth animation kicked off per-keystroke is torn
     * down by the next re-render and never settles — the "list jumps every letter" bug). Floating
     * scrolls the nearest edge: keyboard scrolling (`isInstant`) is always instant; programmatic
     * jumps (`scrollToIndex` / `scrollToValue` / `scrollToGroup`) use `--ms-scroll-behavior`
     * (→ `--base-scroll-behavior`: smooth; `auto` under reduced motion or `motion="none"`).
     * The caller may override `block`.
     */
    private scrollIntoDropdown(
        el: HTMLElement,
        opts: { block?: ScrollLogicalPosition; isInstant?: boolean; source: MultiSelectScrollSource; target: { option: T | null; index: number; group?: string } },
    ): void {
        const stopAt = this.dropdown.parentElement;
        const defaults: MultiSelectScrollOptions = this.presentationMode === 'fullscreen'
            ? { block: opts.block ?? 'center', behavior: 'auto' }
            : { block: opts.block ?? 'nearest', behavior: opts.isInstant ? 'auto' : this.getScrollBehavior() };
        // beforeScrollCallback (the one gate) sees the scroller core finds; none → the list fits.
        const container = this.options.beforeScrollCallback ? findScrollContainer(el, { stopAt }) : null;
        const options = this.resolveScroll(opts.target, opts.source, container, defaults);
        if (!options) return;
        scrollIntoContainer(el, { block: options.block, behavior: options.behavior, stopAt });
    }

    /** `--ms-scroll-behavior` read off the host (`smooth` when unset / not rendered). */
    private getScrollBehavior(): ScrollBehavior {
        return readScrollBehavior(this.hostEl(), '--ms-scroll-behavior');
    }

    /**
     * Scroll the open dropdown so the option at `index` (into the current `filteredOptions`) is
     * visible. Works in floating, fullscreen (mobile), virtual-scroll and tree modes. Resolves
     * `true` once scrolled, `false` if the dropdown is closed or the index is out of range. The scroll is deferred a frame
     * when the list isn't rendered yet (e.g. right after `open()` in virtual mode / the fullscreen
     * sheet build), so `el.open(); el.scrollToIndex(i)` works.
     */
    public scrollToIndex(index: number, opts?: { block?: ScrollLogicalPosition }): Promise<boolean> {
        return this.scrollToListIndex(index, opts);
    }

    /** {@link scrollToIndex}, also naming the group it reveals (`scrollToGroup()` → `beforeScrollCallback`'s `group`). */
    private scrollToListIndex(index: number, opts?: { block?: ScrollLogicalPosition }, group?: string): Promise<boolean> {
        const block = opts?.block ?? 'start';
        if (!this.#isOpen) {
            interactionLogger.debug(`[${this.instanceId}] scrollToIndex(${index}) → false (closed)`);
            return Promise.resolve(false);
        }
        if (index < 0 || index >= this.filteredOptions.length) {
            interactionLogger.debug(`[${this.instanceId}] scrollToIndex(${index}) → false (out of range, ${this.filteredOptions.length} options)`);
            return Promise.resolve(false);
        }
        interactionLogger.debug(`[${this.instanceId}] scrollToIndex(${index}, block=${block}) — virtual=${!!this.virtualScroll}, mode=${this.presentationMode}`);
        // Re-driving the open panel from an external control's click handler: shield the
        // trailing click so it doesn't bubble to our outside-click listener and close.
        this.armClickGuard();
        // An explicit jump right after open() wins: drop the reveal open() scheduled for the next frame.
        if (this.#openRevealFrame) {
            cancelAnimationFrame(this.#openRevealFrame);
            this.#openRevealFrame = 0;
        }
        return this.scrollToRenderedIndex(index, { block }, group);
    }

    /**
     * Scroll to the option whose value matches `value` (resolved within the current
     * `filteredOptions`). Returns false if it isn't in the currently visible list — e.g. filtered
     * out by a search, or (tree) under a collapsed ancestor. Call `clearSearch()` (or expand the
     * branch) first to reveal it, then scroll.
     */
    /** The option whose value equals `value` (string comparison), else a selected option with that value (kept across option swaps / async results), else `null`. */
    public getOptionByValue(value: string | number): T | null {
        const key = String(value);
        return this.allOptions.find(o => String(this.getItemValue(o)) === key)
            ?? this.selectedByValue.get(key)
            ?? null;
    }

    public scrollToValue(value: string | number, opts?: { block?: ScrollLogicalPosition }): Promise<boolean> {
        const index = this.filteredOptions.findIndex(o => String(this.getItemValue(o)) === String(value));
        interactionLogger.debug(`[${this.instanceId}] scrollToValue(${String(value)}) → index ${index} of ${this.filteredOptions.length}`);
        if (index < 0) return Promise.resolve(false);
        return this.scrollToIndex(index, opts);
    }

    /**
     * Scroll to a group: its header (`.ms__group-label`) is brought into view — in virtual-scroll
     * mode the header row, by index (it needn't be rendered yet). A list drawn without headers
     * (`allow-groups="false"`) scrolls to the group's FIRST option instead. Returns false in tree
     * mode (groups don't apply) or if the group has no options in the current filtered list.
     */
    public scrollToGroup(name: string, opts?: { block?: ScrollLogicalPosition }): Promise<boolean> {
        const block = opts?.block ?? 'start';
        if (!this.#isOpen || this.isTreeMode()) {
            interactionLogger.debug(`[${this.instanceId}] scrollToGroup(${name}) → false (${this.isTreeMode() ? 'tree mode' : 'closed'})`);
            return Promise.resolve(false);
        }
        // Shield the driving click (see scrollToIndex). The header branch below scrolls
        // directly without routing through scrollToIndex, so arm here to cover it too.
        this.armClickGuard();
        // Standard render: a real header exists — scroll it into view (shows the label).
        if (!this.virtualScroll) {
            const label = this.dropdown.querySelector(
                `.ms__group-label[data-group="${CSS.escape(name)}"]`
            ) as HTMLElement | null;
            if (label) {
                interactionLogger.debug(`[${this.instanceId}] scrollToGroup(${name}) — header found, scrolling label into view (block=${block})`);
                const first = this.filteredOptions.findIndex(o => (this.getItemGroup(o) || '') === name);
                this.scrollIntoDropdown(label, { block, source: 'api', target: { option: null, index: first, group: name } });
                return Promise.resolve(true);
            }
        }
        // Virtual mode (the header row by index), or the header isn't rendered yet: scroll by the
        // group's first option — scrollToRenderedIndex() swaps in the header row when there is one.
        const index = this.filteredOptions.findIndex(o => (this.getItemGroup(o) || '') === name);
        interactionLogger.debug(`[${this.instanceId}] scrollToGroup(${name}) — by index (virtual=${!!this.virtualScroll}), first member index ${index}`);
        if (index < 0) return Promise.resolve(false);
        return this.scrollToListIndex(index, { block }, name);
    }

    /**
     * Shared scroll worker for the public scrollTo* methods. Virtual mode uses the fixed-height
     * math (works even if the row isn't currently rendered) — on `group`'s header row when the list
     * draws one; otherwise scrolls the `.ms__group-label[data-group]` / `.ms__option[data-index]`
     * element into view. Defers one frame if the list isn't ready yet
     * (post-open virtual init / fullscreen sheet build), then retries once.
     */
    private scrollToRenderedIndex(index: number, opts?: { block?: ScrollLogicalPosition }, group?: string): Promise<boolean> {
        return new Promise<boolean>((resolve) => {
            const attempt = (retried: boolean): void => {
                if (!this.#isOpen || index < 0 || index >= this.filteredOptions.length) return resolve(false);
                // A group header row is the target (no option) when the list draws one.
                const headerRow = group !== undefined && this.virtualScroll ? this.virtualGroupRowOf(group) : -1;
                const target = { option: headerRow >= 0 ? null : (this.filteredOptions[index] ?? null), index, group };
                // A render's deferred setItems() resets the virtual scroll to 0 (e.g. right after open()
                // on a reused instance): scroll once it has run — the frame queued after it.
                if (this.virtualScroll && this.#isVirtualRenderPending) {
                    requestAnimationFrame(() => attempt(retried));
                    return;
                }
                if (this.virtualScroll) {
                    // The DOM ScrollLogicalPosition, as the virtual list's index math (default 'start').
                    const options = this.resolveScroll(target, 'api', this.optionsContainer, { block: opts?.block ?? 'start', behavior: 'auto' });
                    const row = headerRow >= 0 ? headerRow : this.virtualRowOf(index);
                    if (options) this.virtualScroll.scrollToIndex(row, options.block);
                    interactionLogger.debug(`[${this.instanceId}] scrollToRenderedIndex(${index}) via virtual row ${row} (block=${options?.block ?? 'skipped'})`);
                    return resolve(true);
                }
                const label = group !== undefined
                    ? this.dropdown.querySelector(`.ms__group-label[data-group="${CSS.escape(group)}"]`) as HTMLElement | null
                    : null;
                const el = label ?? this.dropdown.querySelector(`.ms__option[data-index="${index}"]`) as HTMLElement | null;
                if (el) {
                    this.scrollIntoDropdown(el, { block: opts?.block, source: 'api', target: label ? { ...target, option: null } : target });
                    interactionLogger.debug(`[${this.instanceId}] scrollToRenderedIndex(${index}) via the DOM row`);
                    return resolve(true);
                }
                // Not rendered yet (virtual instance still initializing, or sheet mid-build): retry once.
                if (retried) return resolve(false);
                interactionLogger.debug(`[${this.instanceId}] scrollToRenderedIndex(${index}) not rendered yet — deferring one frame`);
                requestAnimationFrame(() => attempt(true));
            };
            attempt(false);
        });
    }

    private toggleOption(option: T): void {
        // Disabled options must not be toggled regardless of how we got here
        // (click handler already filters disabled, but keyboard Enter used to
        // bypass — centralize the check at the choke point).
        if (this.getItemDisabled(option)) {
            interactionLogger.debug(`[${this.instanceId}] toggleOption ignored — option is disabled`);
            return;
        }
        // Tree mode: a non-selectable node (e.g. a branch in a leaves-only tree)
        // must not toggle, no matter how we got here.
        if (!this.isOptionSelectable(option)) {
            interactionLogger.debug(`[${this.instanceId}] toggleOption ignored — node is not selectable`);
            return;
        }
        const value = this.getItemValue(option);
        const valueKey = String(value);
        interactionLogger.debug(`[${this.instanceId}] toggleOption called`, { value, multiple: this.options.isMultiple });

        // Cascade mode: toggling a node flips its whole subtree and re-projects to
        // emitted values. Route through the dedicated path (which commits its own
        // added/removed diff) instead of the single-value select/deselect funnel.
        if (this.isCascadeMode() && this.cascadeIndex) {
            const index = this.cascadeIndex;
            const node = index.nodeByValue.get(valueKey);
            if (node) {
                // The veto runs on the clicked node: a deselect when its subtree is fully
                // checked, else a select (the cascade then flips the whole subtree).
                const checked = new Set(expandToAtoms(index, this.selectedValues));
                const isChecked = nodeCheckState(index, node, checked) === 'checked';
                // The pick limit: a select that would grow the emitted value list past it is blocked.
                if (!isChecked && this.cascadeToggleExceedsLimit(node)) {
                    interactionLogger.debug(`[${this.instanceId}] toggleOption ignored — maxSelectedCount reached`);
                    return;
                }
                void then(this.vetoOne(isChecked ? 'deselect' : 'select', option, 'option'), (isAllowed) => {
                    if (!isAllowed) return;
                    // An async veto: the subtree may have flipped meanwhile (a second click) —
                    // the approved direction no longer applies, so don't toggle it back.
                    if (this.cascadeIndex !== index) return;
                    const isCheckedNow = nodeCheckState(index, node, new Set(expandToAtoms(index, this.selectedValues))) === 'checked';
                    if (isCheckedNow !== isChecked) return;
                    if (!isChecked && this.cascadeToggleExceedsLimit(node)) return; // the selection grew meanwhile
                    this.toggleTreeCascade(node);
                    if (this.options.shouldCloseOnSelect) this.closeWith('select');
                });
                return;
            }
        }

        const wasSelected = this.selectedValues.has(valueKey);

        // Single-select: re-clicking (or Enter on) the already-selected option is a
        // no-op confirm, NOT a toggle-off. A single-select must always keep one value
        // once chosen — clearing the field is the clear (✕) button's job, not an
        // option re-click. Deselecting here would silently empty the control and
        // confuses users (the row gives no "you'd be un-picking this" cue in single
        // mode — there's no checkbox). Just close on the confirming click.
        if (wasSelected && !this.options.isMultiple) {
            this.closeWith('select');
            return;
        }

        // The pick limit (multiple mode): no new option once it's reached; deselecting still works.
        if (!wasSelected && this.isAtSelectionLimit()) {
            interactionLogger.debug(`[${this.instanceId}] toggleOption ignored — maxSelectedCount reached`);
            return;
        }

        const result = wasSelected
            ? this.interactiveDeselect(option, 'option')
            : this.interactiveSelect(option, 'option');

        void then(result, (changed) => {
            // A vetoed toggle changes nothing — leave the dropdown open so the user
            // can pick something else (single-select otherwise closes on every pick).
            if (!changed) return;
            if (!this.options.isMultiple) {
                this.closeWith('select');
            } else if (this.options.shouldCloseOnSelect) {
                this.closeWith('select');
            }
        });
    }

    /**
     * Run `beforeSelectCallback` / `beforeDeselectCallback` for one option (core contract:
     * `false` vetoes). Answers synchronously for a sync hook; a Promise only for an async one.
     */
    private vetoOne(kind: 'select' | 'deselect', option: T, source: SelectionSource): boolean | Promise<boolean> {
        if (this.isSelectionChangeBlocked()) return false;
        const hook = kind === 'select' ? this.options.beforeSelectCallback : this.options.beforeDeselectCallback;
        if (!hook) return true;
        const selectedOptions = this.selectedOptions;
        const gate = runBeforeCallbackEager(hook as (ctx: object) => unknown,
            this.ctx({ option, selectedOptions, selectedValues: this.selectedValueList(), source }),
            kind === 'select' ? 'beforeSelectCallback' : 'beforeDeselectCallback');
        return then(gate, (g: BeforeCallbackResult) => {
            if (g.isRejected) interactionLogger.debug(`[${this.instanceId}] ${kind} blocked by before${kind === 'select' ? 'Select' : 'Deselect'}Callback (${source})`);
            // Torn down while an async hook ran (reinit / DOM move): nothing may change.
            return !g.isRejected && !this.#isDestroyed;
        });
    }

    /** {@link vetoOne} over a bulk gesture → the allowed options (sync when every hook is). */
    private vetoMany(kind: 'select' | 'deselect', options: T[], source: SelectionSource): T[] | Promise<T[]> {
        if (this.isSelectionChangeBlocked()) return [];
        const hook = kind === 'select' ? this.options.beforeSelectCallback : this.options.beforeDeselectCallback;
        if (!hook || options.length === 0) return options;
        const results = options.map(option => this.vetoOne(kind, option, source));
        if (results.some(r => r instanceof Promise)) {
            return Promise.all(results).then(rs => options.filter((_, i) => rs[i]));
        }
        return options.filter((_, i) => results[i] as boolean);
    }

    /**
     * The single funnel for an interactive (user-initiated) selection of one option. Consults
     * `beforeSelectCallback` and only mutates state if allowed, so the veto can never be
     * bypassed by a new UI entry point. Programmatic `setSelected` does not route through here.
     * Resolves true if the option was selected, false if vetoed (sync for a sync hook).
     */
    private interactiveSelect(option: T, source: SelectionSource): boolean | Promise<boolean> {
        return then(this.vetoOne('select', option, source), (isAllowed) => {
            if (!isAllowed) return false;
            const valueKey = String(this.getItemValue(option));
            // An async veto may resolve after the state moved on (selected meanwhile, or the limit filled).
            if (this.selectedValues.has(valueKey) || this.isAtSelectionLimit()) return false;
            // Single-select replaces the current value. Clearing directly (rather
            // than via deselectOption) preserves the documented replacement
            // semantics: a replace fires select + change, but no deselect.
            if (!this.options.isMultiple) {
                this.selectedValues.clear();
                this.selectedByValue.clear();
            }
            this.selectOption(option);
            return true;
        });
    }

    /**
     * The single funnel for an interactive (user-initiated) deselection of one option — the
     * dropdown toggle, a badge × button, the selected-items popover × button. Consults
     * `beforeDeselectCallback`. Resolves true if the option was deselected, false if vetoed.
     */
    private interactiveDeselect(option: T, source: SelectionSource): boolean | Promise<boolean> {
        return then(this.vetoOne('deselect', option, source), (isAllowed) => {
            if (!isAllowed) return false;
            if (!this.selectedValues.has(String(this.getItemValue(option)))) return false;
            this.deselectOption(option);
            return true;
        });
    }

    /**
     * Commit the "add new" affordance for the typed text: `beforeAddCallback(ctx)` returns the
     * created option (append + select + clear the search), `false` (cancel — nothing happens),
     * or nothing (the consumer creates it). The `add` event fires unless cancelled, with
     * `option` only when one was created here.
     */
    private async handleAddNew(value: string): Promise<void> {
        // One creation at a time: Enter on the pending prompt must not run the hook again.
        // At the pick limit the new option couldn't be selected — the prompt is hidden then, too.
        if (this.isInteractionBlocked() || this.addNewPending || this.isAtSelectionLimit()) return;
        try {
            let newOption: T | undefined;

            if (this.options.beforeAddCallback) {
                dataLogger.debug(`[${this.instanceId}] Adding new option:`, value);

                // Show a pending state (spinner + "Adding …") while the hook runs — an async
                // creation (validation / server round-trip) otherwise leaves the prompt frozen.
                this.addNewFocused = false;
                this.addNewPending = true;
                this.renderDropdown();

                let gate: BeforeCallbackResult<T>;
                try {
                    gate = await runBeforeCallbackEager<object, T>(this.options.beforeAddCallback as (ctx: object) => unknown,
                        this.renderCtx({ value }), 'beforeAddCallback');
                } finally {
                    this.addNewPending = false;
                }
                if (this.#isDestroyed) return; // torn down (reinit / DOM move) while the hook ran

                // Cancel: no push, no select, no `add` event; the search stays so the user can adjust.
                if (gate.isRejected) {
                    dataLogger.debug(`[${this.instanceId}] beforeAddCallback canceled creation for:`, value);
                    this.renderDropdown(); // clear the spinner, restore the clickable prompt
                    return;
                }
                // `== null` (not falsy) so a valid primitive-mode option of 0 / "" still creates.
                // `true` is never an option: it means "go ahead" (the consumer creates it).
                if ('value' in gate && gate.value != null && (gate.value as unknown) !== true) newOption = gate.value;
            }

            if (newOption !== undefined) {
                // Append to the master list (selectOption + resetVisibleToAll read from it).
                // `newOption` may be a rich option object — it renders via the same get*/render*
                // callbacks as every other option.
                this.allOptions.push(newOption);

                // Reset the search box + visible list to ALL options so the picker leaves the
                // "one filtered result" state and shows the full (now longer) list — otherwise it
                // stays stuck showing only the just-added row until the user searches again.
                this.typedTerm = '';
                this.abortInFlightSearch();
                this.input.value = '';
                if (this.fullscreenSearchInput) this.fullscreenSearchInput.value = '';
                this.matchingIndices.clear();
                this.focusedIndex = -1;
                this.addNewFocused = false;
                this.resetVisibleToAll();

                // Select the new option (commit() re-renders the now-full list + badges).
                this.selectOption(newOption);
                this.updateFullscreenSearchClear();
            } else if (this.options.beforeAddCallback) {
                this.renderDropdown(); // clear the spinner; the consumer creates the option
            }

            // Notify the consumer that a creation was requested — whether or not an option was
            // materialized here (a consumer that creates it themselves handles it off this event).
            this.options.onAdd?.(this.ctx({
                value,
                ...(newOption !== undefined ? { option: newOption } : {}),
                selectedOptions: this.selectedOptions,
                selectedValues: this.selectedValueList(),
            }));

            if (newOption !== undefined && this.options.shouldCloseOnSelect) {
                this.closeWith('select');
            }
        } catch (error) {
            this.addNewPending = false;
            dataLogger.error(`[${this.instanceId}] Error adding new option:`, error);
            this.renderDropdown(); // clear the spinner if the hook threw
        }
    }

    private selectOption(option: T): void {
        const value = this.getItemValue(option);
        const valueKey = String(value);
        this.selectedValues.add(valueKey);
        this.selectedByValue.set(valueKey, option);
        this.commit({ added: [option] });
    }

    private deselectOption(option: T): void {
        const value = this.getItemValue(option);
        const valueKey = String(value);

        // Cascade mode: a badge/popover value is a policy *projection*, not a raw
        // selectedValues entry. Deleting the value alone would leave the node's
        // atoms checked elsewhere (e.g. policy "all" emits branch + every leaf),
        // so refreshCascadeAtoms would re-derive the branch as checked and the
        // removal would appear to do nothing. Route through the cascade path so
        // removing a node unchecks its whole subtree, exactly like un-toggling it.
        if (this.isCascadeMode() && this.cascadeIndex) {
            const node = this.cascadeIndex.nodeByValue.get(valueKey);
            if (node) {
                const atoms = this.cascadeIndex.atomsUnder.get(node.path) ?? [];
                const checkedAtoms = new Set(expandToAtoms(this.cascadeIndex, this.selectedValues));
                for (const a of atoms) checkedAtoms.delete(a);
                this.commitCascadeAtoms(checkedAtoms);
                return;
            }
        }

        this.selectedValues.delete(valueKey);
        this.selectedByValue.delete(valueKey);
        this.commit({ removed: [option] });
    }

    /**
     * The `select-all` gesture (action button, `controller.selectAll()`): every selectable,
     * non-disabled visible option, each through `beforeSelectCallback` (a vetoed one is skipped).
     * With `maxSelectedCount` only up to the limit, in display order.
     * Cascade mode checks the allowed atoms and projects through the policy — so Select All emits
     * the same rolled-up shape a click would.
     */
    private userSelectAll(): void | Promise<void> {
        if (this.isCascadeMode() && this.cascadeIndex) {
            const index = this.cascadeIndex;
            const checkedBefore = new Set(expandToAtoms(index, this.selectedValues));
            const candidates = this.treeNodes
                .filter(node => index.atomPaths.has(node.path) && !this.getItemDisabled(node.data as T)
                    && !checkedBefore.has(String(this.getItemValue(node.data as T))))
                .map(node => node.data as T);
            return then(this.vetoMany('select', candidates, 'select-all'), (allowed) => {
                const checkedAtoms = new Set(expandToAtoms(index, this.selectedValues));
                const max = this.selectionLimit();
                for (const option of allowed) {
                    const atom = String(this.getItemValue(option));
                    checkedAtoms.add(atom);
                    // The pick limit: stop (display order) before the projection outgrows it.
                    if (max !== null && this.computeCascadeValues(checkedAtoms).length > max) {
                        checkedAtoms.delete(atom);
                        break;
                    }
                }
                this.commitCascadeAtoms(checkedAtoms);
            });
        }

        // The pick limit caps the candidates in display order (before the veto, so a
        // beforeSelectCallback only hears about the options that would be added).
        const candidates = this.capToLimit(this.filteredOptions.filter((option, index) =>
            !this.getItemDisabled(option) && this.isIndexSelectable(index)
            && !this.selectedValues.has(String(this.getItemValue(option)))));
        return then(this.vetoMany('select', candidates, 'select-all'), (allowed) => this.addOptions(allowed));
    }

    /** The clear gestures (`clear-selection` action, inline ✕, count-badge ×): each option through `beforeDeselectCallback`. */
    private userClearSelection(source: 'clear-selection' | 'clear'): void | Promise<void> {
        return this.bulkDeselect(Array.from(this.selectedByValue.values()), source);
    }

    /** Deselect `options` in one change (one render, one `change`), each through `beforeDeselectCallback`. */
    private bulkDeselect(options: T[], source: SelectionSource): void | Promise<void> {
        return then(this.vetoMany('deselect', options, source), (allowed) => this.removeOptions(allowed));
    }

    /** Add `options` to the selection in one commit (skipping ones already selected; stops at the pick limit). */
    private addOptions(options: T[]): void {
        const added: T[] = [];
        for (const option of options) {
            const valueKey = String(this.getItemValue(option));
            if (this.selectedValues.has(valueKey)) continue;
            if (this.isAtSelectionLimit()) break; // an async veto may resolve after the limit filled
            this.selectedValues.add(valueKey);
            this.selectedByValue.set(valueKey, option);
            added.push(option);
        }
        this.commit({ added });
    }

    /**
     * Remove `options` from the selection in one commit. Cascade mode unchecks each one's whole
     * subtree and re-projects (a badge value is a policy projection, not a raw entry).
     */
    private removeOptions(options: T[]): void {
        if (this.isCascadeMode() && this.cascadeIndex) {
            const index = this.cascadeIndex;
            const checkedAtoms = new Set(expandToAtoms(index, this.selectedValues));
            for (const option of options) {
                const node = index.nodeByValue.get(String(this.getItemValue(option)));
                if (!node) continue;
                for (const atom of index.atomsUnder.get(node.path) ?? []) checkedAtoms.delete(atom);
            }
            this.commitCascadeAtoms(checkedAtoms);
            return;
        }
        const removed: T[] = [];
        for (const option of options) {
            const valueKey = String(this.getItemValue(option));
            if (this.selectedValues.delete(valueKey)) {
                this.selectedByValue.delete(valueKey);
                removed.push(option);
            }
        }
        this.commit({ removed });
    }

    /**
     * Clear the whole selection programmatically (bare-engine API, unit tests; the element resets through `setSelected`) — no veto.
     * Fires `deselect` per option + one `change`.
     */
    public clearSelection(): void {
        const removed = Array.from(this.selectedByValue.values());
        this.selectedValues.clear();
        this.selectedByValue.clear();
        this.commit({ removed });
    }

    /**
     * Flat-group cascade toggle: check or uncheck every (visible) member of a group in one
     * gesture. Fully checked → deselect its members; else → select its non-disabled members.
     * Each member goes through the select / deselect veto (`source: 'group'`); the allowed ones
     * apply in one commit (one render, one `change`). The group name itself is never selected.
     */
    private toggleGroup(groupName: string): void {
        const members = this.groupOptions(this.filteredOptions)[groupName];
        if (!members || members.length === 0) return;

        if (this.groupCheckState(members) === 'checked') {
            void this.bulkDeselect(members.filter(o => this.selectedValues.has(String(this.getItemValue(o)))), 'group');
        } else {
            const candidates = this.capToLimit(members.filter(o => !this.getItemDisabled(o) && !this.selectedValues.has(String(this.getItemValue(o)))));
            void then(this.vetoMany('select', candidates, 'group'), (allowed) => this.addOptions(allowed));
        }
    }

    /**
     * Inline clear (✕) handler: wipe the selection (each option through the deselect veto) and
     * any search text, then restore focus to the input. The commit's renderBadges() refreshes
     * this button's visibility (it hides once nothing is selected).
     */
    private clearClick(): void {
        interactionLogger.debug(`[${this.instanceId}] input clear (✕) clicked`);
        void then(this.userClearSelection('clear'), () => {
            // Nothing is selected anymore — close the selected-items popover if it was open
            // (it would otherwise linger showing "Selected Items (0)").
            if (this.showSelectedPopover && this.selectedValues.size === 0) this.hideSelectedPopover();
        });
        if (this.typedTerm || this.input.value) this.clearSearch();
        // Refocus for keyboard use, but guard the focus handler so clearing doesn't pop the
        // dropdown open (it opens on focus otherwise). Same one-tick guard the click-close uses.
        this.justClosedViaClick = true;
        this.input.focus();
        setTimeout(() => { this.justClosedViaClick = false; }, 0);
    }

    /**
     * Show the inline clear (✕) only when it is opted in (isClearShown), something is
     * selected, and the control is enabled. Called from renderBadges() so it tracks
     * every selection change. Uses inline display like the counter / fullscreen clear.
     */
    private updateClearButton(): void {
        if (!this.clearButton) return;
        const show = !!this.options.isClearShown && this.selectedValues.size > 0 && !this.isInteractionBlocked();
        this.clearButton.style.display = show ? '' : 'none';
    }

    /**
     * Re-render and fire callbacks after a selection state change.
     * `added` / `removed` drive per-item select/deselect callbacks.
     * `onChange` fires once if anything actually changed.
     */
    private commit(delta: { added?: T[]; removed?: T[] }): void {
        // Preserve the list scroll position: a selection toggle shouldn't jump the user
        // back to the top of the list (the innerHTML rebuild would otherwise reset it).
        this.renderDropdown({ preserveScroll: true });
        this.renderBadges();
        this.updateHiddenInput();

        const added = delta.added ?? [];
        const removed = delta.removed ?? [];
        if (added.length === 0 && removed.length === 0) return;
        this.announceLimitReached(added.length - removed.length);

        // One selection snapshot for every detail of this change (each detail gets the context).
        const selectedOptions = this.selectedOptions;
        const selectedValues = this.selectedValueList();
        if (this.options.onSelect) {
            for (const option of added) this.options.onSelect(this.ctx({ option, selectedOptions, selectedValues }));
        }
        if (this.options.onDeselect) {
            for (const option of removed) this.options.onDeselect(this.ctx({ option, selectedOptions, selectedValues }));
        }
        this.options.onChange?.(this.ctx({ selectedOptions, selectedValues }));
    }

    /**
     * Announce (core `announce()`, `labels['messages.limitReached']`) when a user pick just brought the
     * selection to the `maxSelectedCount` limit — once per reaching it (`grown` = values added by this
     * commit); a programmatic value never comes through here.
     */
    private announceLimitReached(grown: number): void {
        const max = this.selectionLimit();
        if (max === null || grown <= 0) return;
        const size = this.selectedValues.size;
        if (size < max || size - grown >= max) return;
        const ctx: LimitContext<T> = this.ctx({ max, selectedCount: size, count: max });
        announce(this.labels.text('messages.limitReached', { ctx }));
    }

    /**
     * A consumer that drives the open dropdown from their OWN button's click handler (a
     * repeat `el.open()`, or a scrollTo* command re-driving the already-open panel) claims
     * that click (core `claimCurrentClick()`), so core's overlay tree doesn't read it as an
     * outside click and close the panel. A click that opens it needs nothing: an overlay
     * activated during a click stays open. Harmless for non-click callers.
     */
    private armClickGuard(): void {
        this.dropdownPopover?.claimCurrentClick();
    }

    /** What opens the dropdown from the control (`open-trigger`, see {@link OpenTrigger}). */
    private get openTrigger(): OpenTrigger {
        return this.options.openTrigger ?? 'focus';
    }

    /** open() from a press (mousedown on the input / chevron): a phone sheet guards the tap's trailing click. */
    private openFromPress(): void {
        this.isOpeningByPress = true;
        try {
            this.open();
        } finally {
            this.isOpeningByPress = false;
        }
    }

    /** Open the dropdown (no-op if already open, or if there is nothing to show). */
    open(): void {
        uiLogger.debug(`[${this.instanceId}] open() called`, { isOpen: this.#isOpen });
        // Arm BEFORE the already-open early-return: a repeat open() from a consumer's
        // click handler must still shield that click, or it bubbles out and closes the
        // panel that's already showing.
        this.armClickGuard();
        if (this.#isOpen) return;
        if (this.isInteractionBlocked()) {
            uiLogger.debug(`[${this.instanceId}] open() ignored — ${this.options.isDisabled ? 'disabled' : 'readonly'}`);
            return;
        }

        // A message reflects the state at the moment it was shown. Opening changes that
        // state (and, on a phone, moves from a control-anchored toast to a fullscreen
        // overlay), so drop any lingering message rather than have it float — at its now
        // stale anchor and above-overlay z-index — over the sheet.
        this.hideMessage();

        // A sheet still animating out (closed a moment ago) is hidden now, before the reopen.
        this.completeSheetExit();
        this.#isOpen = true;
        this.tooltips.get(INPUT_TOOLTIP_ID)?.hide();
        this.element.classList.add('ms--open');
        // Open unanchored (the panel shows, so the first render measures it); positionDropdown()
        // anchors it after the render.
        this.dropdownPopover = this.createDropdownPopover();
        this.dropdownPopover.open();
        uiLogger.info(`[${this.instanceId}] Dropdown opened`);

        this.input.placeholder = this.getPlaceholderText();

        // Single-select reuses the input box to show the selected label while
        // closed, so on open we switch it back to "search mode". Show the current
        // search term rather than blanking it: close() has already cleared or kept
        // searchTerm/filteredOptions per shouldKeepSearchOnClose, so mirroring
        // searchTerm here keeps the box and the filtered list in sync (no stale
        // "java" filter lingering under an empty box).
        if (!this.options.isMultiple && this.options.isSearchEnabled) {
            this.input.value = this.typedTerm;
        }

        // If using searchCallback with keepOptionsOnSearch, ensure initial options are shown
        if (this.options.searchCallback && this.options.shouldKeepOptionsOnSearch && !this.typedTerm) {
            this.filteredOptions = [...this.allOptions];
            uiLogger.debug(`[${this.instanceId}] Showing ${this.allOptions.length} initial options on open`);
        }

        // Establish the fullscreen layout BEFORE rendering so the virtual scroller
        // measures the final, full-height container on its first pass (the header is a
        // sibling of dropdown-inner, so building it first doesn't disturb the render).
        if (this.presentationMode === 'fullscreen') {
            // Full-viewport overlay: no anchoring, its own header carries search + close.
            this.enterFullscreen();
        }

        // Single-select: keyboard navigation starts at the current value, like a native
        // <select> — ArrowUp from the selected row 30 goes to 29, not from the top.
        const startIndex = this.getOpenFocusIndex();
        if (startIndex >= 0) this.focusedIndex = startIndex;

        this.renderDropdown();

        if (this.presentationMode !== 'fullscreen') {
            this.positionDropdown();
        }
        if (startIndex >= 0) {
            this.#openRevealFrame = requestAnimationFrame(() => {
                this.#openRevealFrame = 0;
                this.revealFocusedOnOpen();
            });
        }

        // The hint mirrors the floating dropdown's placement; it has no role in the
        // fullscreen overlay (the header replaces it).
        if (this.hint && this.presentationMode === 'floating') {
            this.hint.classList.add('ms__hint--visible');
            this.positionHint();
        }

        this.options.onOpen?.(this.ctx({}));
    }

    /** Close the dropdown (no-op if already closed). */
    close(): void {
        this.closeWith('api');
    }

    /** Close the dropdown for `reason` (carried by the `close` event as `detail.reason`). */
    private closeWith(reason: DropdownCloseReason): void {
        uiLogger.debug(`[${this.instanceId}] close() called`, { isOpen: this.#isOpen, reason });
        if (!this.#isOpen) return;

        this.#isOpen = false;
        this.element.classList.remove('ms--open');
        this.reconcileListboxAria();
        // End the phone sheet's modal session first (page interactive again, focus back on a
        // keyboard close) — before the popover it hangs under leaves the overlay tree.
        const isSheetExit = !!this.sheetSession && this.dropdown.classList.contains('km-sheet');
        this.endSheet(this.shouldReturnSheetFocus(reason), isSheetExit);
        // Hides the panel, stops positioning, leaves the overlay tree — after the sheet's exit
        // animation on a phone (the fullscreen chrome goes with it, see exitFullscreen below).
        const popover = this.dropdownPopover;
        this.dropdownPopover = null;
        if (isSheetExit) {
            this.animateSheetOut(this.dropdown, () => {
                popover?.destroy();
                this.exitFullscreen();
            });
        } else {
            popover?.destroy();
        }
        if (this.hint) {
            this.hint.classList.remove('ms__hint--visible');
        }

        // Clear the search unless it is kept (default: kept in multi-select, cleared in single-select)
        if (!this.shouldKeepSearchOnClose()) {
            this.typedTerm = '';
            this.abortInFlightSearch();
            // Only clear input in multi-select mode or when search is enabled
            if (this.options.isMultiple || this.options.isSearchEnabled) {
                this.input.value = '';
            }

            this.resetVisibleToAll();
        }

        this.focusedIndex = -1;
        this.isFocusNavigated = false;

        // Tear down option tooltips so they don't linger while the dropdown is hidden.
        this.destroyAllOptionTooltips();
        this.hideLabelReveal();
        this.hideMessage();

        this.renderBadges();

        if (this.hintCleanup) {
            this.hintCleanup();
            this.hintCleanup = null;
        }

        // Tear down the fullscreen overlay chrome (no-op when the panel was floating; a phone
        // sheet animating out does it when the animation ends).
        if (!isSheetExit) this.exitFullscreen();

        // Reset placement tracking
        this.dropdownPlacement = null;


        uiLogger.debug(`[${this.instanceId}] Dropdown closed`, { reason });
        this.options.onClose?.(this.ctx({ reason }));
    }

    /** Toggle the dropdown open/closed. */
    toggle(): void {
        if (this.#isOpen) {
            this.closeWith('api');
        } else {
            this.open();
        }
    }

    /** Whether the dropdown is currently open. Assigning opens/closes it. */
    get isOpen(): boolean {
        return this.#isOpen;
    }

    set isOpen(value: boolean) {
        if (value) {
            this.open();
        } else {
            this.closeWith('api');
        }
    }

    /**
     * The anchor options both floating panels (dropdown, selected-items popover) share: anchor on
     * the input, sync width, default to 'bottom-start', flip on first compute then lock the
     * resulting placement, optionally clamp by dropdownMin/MaxWidth.
     */
    private floatingPanelAnchorOptions(panel: HTMLElement, opts: {
        getPlacement: () => Placement | null;
        setPlacement: (p: Placement) => void;
        isLocked?: () => boolean;
        shouldCapMaxWidth?: boolean;
        afterPosition?: () => void;
    }): AnchorOptions {
        const locked = opts.isLocked?.() ?? true;

        return {
            strategy: 'fixed',
            placement: 'bottom-start',
            // No `offset`: core's default is the page's field → panel gap `--base-dropdown-offset`.
            shift: 8,
            // Locked → flip once to where it fits, then pin (core 'freeze'). Unlocked
            // → re-flip every frame (default shouldFlip:true, no lock).
            lockPlacement: locked ? 'freeze' : false,
            // Narrow floating-ui's fixed-position containing-block heuristic to what browsers
            // really honour (transform/perspective/filter/backdrop-filter/will-change and, since
            // core rc18, contain: paint|layout|strict|content; container-type is ignored),
            // resolved from the portaled panel — core builds the custom platform for us. The
            // panel is appended to `container` (the shadow root; a bare engine: core findOverlayContainer), so its containing block
            // can differ from the input's; measuring from the panel is what the browser does.
            // Anything the heuristic still misses is caught by `onPositionDrift`, which warns, pointing
            // at the likely culprit.
            shouldUseFixedContainingBlock: true,
            // Viewport-safety cap: core's size() middleware sets the panel's inline max-width to the
            // space available on the resolved side (long content wraps instead of overflowing the
            // viewport edge); `cap` keeps the author's `dropdownMaxWidth` too — `min(cap, available)`.
            // Read when the popover is created (the dropdown's is created per open).
            maxWidth: { padding: 8, cap: (opts.shouldCapMaxWidth && this.options.dropdownMaxWidth) || undefined },
            // Panel widths are CSS-variable driven (themeable at app level, overridable per instance via
            // the dropdown-width / selected-popover-width attributes). The dropdown defaults to the field
            // width, which CSS can't measure — core publishes the live field (wrapper) width as
            // --_ms-input-current-width before every computation (so shift() measures the final width) and
            // `.ms__dropdown { width: var(--ms-dropdown-width) }` (whose default is that var) resolves it. It
            // MUST be set on the host: --ms-dropdown-width is declared on :host, so its nested var() resolves
            // against the host, not the panel; the resolved width inherits down to the shadow-tree panels.
            referenceWidthVar: { name: '--_ms-input-current-width', element: this.options.hostElement ?? this.element },
            onPositionDrift: (report) => this.warnDrift(report),
            beforeComputeCallback: () => {
                if (this.options.dropdownMinWidth) panel.style.minWidth = this.options.dropdownMinWidth;
            },
            onPlaced: (resolved) => {
                // Record the placement once (the hint mirrors it); after freeze it never changes.
                if (!opts.getPlacement()) opts.setPlacement(resolved);
                opts.afterPosition?.();
            }
        };
    }

    /**
     * Surface a multiselect-branded, once-per-instance warning when core's drift check
     * (`anchor`'s `onPositionDrift`) reports the panel didn't land where it was positioned. The
     * consumer has an ancestor that establishes a fixed containing block but isn't on the
     * reliable-anchors list.
     * We can't fix it from inside the library, but we point at the likely culprit. Core
     * owns the measurement + culprit-finding + CB-CSS diagnostic (`detectFixedDrift`).
     */
    private warnDrift(drift: DriftReport): void {
        if (this.positioningDriftWarned) return;
        this.positioningDriftWarned = true;
        uiLogger.warn(
            `[${this.instanceId}] Dropdown panel rendered ${drift.driftX.toFixed(0)}px / ${drift.driftY.toFixed(0)}px ` +
            `away from where the library positioned it. Most likely culprit: ${drift.culpritDescription}` +
            (drift.culpritCss ? ` (has ${drift.culpritCss})` : '') + `.\n` +
            `An ancestor of <web-multiselect> establishes a fixed-positioning containing block that the library's ` +
            `heuristic doesn't recognize. Fix on your side: replace the property with \`transform: translateZ(0)\` ` +
            `on that ancestor, OR move the trigger out of that ancestor's subtree. If neither is acceptable, ` +
            `please file an issue at https://github.com/keenmate/web-multiselect/issues with the ancestor's computed CSS.`
        );
    }

    /**
     * Re-anchor an already-open floating dropdown from scratch so a frozen placement
     * is re-evaluated against the panel's CURRENT height.
     *
     * Why it's needed: an async `searchCallback` opens the panel while it's still
     * empty / showing the loader — short, so it fits below the input and (with the
     * default `lock-placement`) freezes to `bottom`. When results arrive the panel
     * grows to full height, but the frozen placement pins it below the input, so it
     * overflows the viewport bottom instead of flipping above into the free space.
     * `renderDropdown()` only rewrites the inner HTML; it never re-anchors. The popover's
     * `reanchor()` re-runs core's flip-on-first-compute against the new height (picking the
     * side that fits), then re-freezes — so `lock-placement`
     * still holds for the common case (panels that open already-populated, e.g. local
     * filtering, never hit this path). No-op unless a floating dropdown is open.
     */
    private repositionDropdown(): void {
        if (!this.#isOpen || this.presentationMode === 'fullscreen') return;
        this.dropdownPlacement = null;
        this.dropdownPopover?.reanchor();
    }

    private positionDropdown(): void {
        // The fullscreen overlay is CSS-positioned (fixed, inset:0) — never anchored.
        if (this.presentationMode === 'fullscreen') return;
        this.dropdownPopover?.setAnchored(true);
    }

    /**
     * The dropdown as a core popover. Created per open (its options — lock placement,
     * overlay group — are read once, like the anchor was), opened unanchored; positionDropdown()
     * anchors it after the first render.
     */
    private createDropdownPopover(): PopoverHandle {
        const locked = !!this.options.shouldLockPlacement;
        return createPopover({
            reference: this.inputWrapper,
            panel: this.dropdown,
            shouldKeepMounted: true,
            visibleClass: 'ms__dropdown--visible',
            isAnchored: false,
            inheritThemeFrom: false, // the panel lives in our shadow root (a bare engine: no copy before either)
            overlayGroup: this.options.overlayGroup || undefined,
            returnFocusTo: this.input,
            // Core's overlay tree closes it on a click outside the panel, the host and the hint,
            // decided once the click has ended (a page button driving the API claims its click
            // through armClickGuard()).
            shouldCloseOnOutsideClick: true,
            getInsideElements: () => [this.options.hostElement ?? this.element, this.element, this.hint],
            // Like a native select: a page scroll (or a scroller around the control) closes the
            // floating dropdown; asked per scroll, so `close-on-scroll` and the presentation are
            // read live. The fullscreen sheet locks the page and is never closed this way.
            shouldCloseOnScroll: () => this.presentationMode === 'floating' && this.options.shouldCloseOnScroll !== false,
            onClose: (reason: PopoverCloseReason) => {
                // The overlay tree closed it (another overlay opened, its parent closed): close
                // the component too. 'api' is our own close() — already running.
                if (reason !== 'api') this.closeWith(reason);
            },
            ...this.floatingPanelAnchorOptions(this.dropdown, {
                getPlacement: () => this.dropdownPlacement,
                setPlacement: (p) => {
                    this.dropdownPlacement = p;
                    uiLogger.debug(`[${this.instanceId}] Locked dropdown placement:`, p);
                },
                isLocked: () => locked,
                shouldCapMaxWidth: true,
                afterPosition: () => { if (this.hint && this.#isOpen) this.positionHint(); }
            }),
        });
    }

    /**
     * Switch how the open panels are presented. 'floating' anchors them to the input
     * (the default); 'fullscreen' renders them as full-viewport overlays (the phone
     * pattern) — the dropdown with its own search header + close, the selected-items
     * popover with its existing header + close. Driven by the element's
     * `environmentChanged` hook (auto → fullscreen on phones). A no-op when unchanged;
     * when a panel is already open it re-applies live so an orientation flip / viewport
     * resize can swap presentation without a reopen.
     */
    public setPresentation(mode: 'floating' | 'fullscreen'): void {
        if (mode === this.presentationMode) return;
        this.presentationMode = mode;

        // Re-apply live to whichever panel is currently open (they're mutually exclusive).
        if (this.#isOpen) {
            if (mode === 'fullscreen') {
                // Drop the floating anchor + hint, stand up the overlay chrome. Re-render
                // so the list rebuilds at fullscreen sizing (e.g. virtual rows switch from
                // a fixed maxHeight to flex-fill) and measures the full-height container.
                this.dropdownPopover?.setAnchored(false); // still open, now CSS-placed
                if (this.hintCleanup) { this.hintCleanup(); this.hintCleanup = null; }
                if (this.hint) this.hint.classList.remove('ms__hint--visible');
                this.dropdownPlacement = null;
                this.enterFullscreen();
                this.renderDropdown();
            } else {
                // Drop the overlay chrome, re-render at floating sizing, re-anchor.
                this.exitFullscreen();
                this.renderDropdown();
                this.positionDropdown();
                if (this.hint) { this.hint.classList.add('ms__hint--visible'); this.positionHint(); }
            }
        } else if (this.showSelectedPopover) {
            if (mode === 'fullscreen') {
                this.selectedPopoverHandle?.setAnchored(false); // still open, now CSS-placed
                this.selectedPopoverPlacement = null;
                this.clearFloatingMinWidth(this.selectedPopover);
                this.selectedPopover.classList.add('ms__selected-popover--fullscreen');
                this.reconcileSelectedPopoverSheetChrome();
                this.rebuildSelectedPopoverVirtual();
                this.startSelectedPopoverSheet();
            } else {
                this.endSheet(true);
                this.selectedPopover.classList.remove('ms__selected-popover--fullscreen');
                this.reconcileSelectedPopoverSheetChrome();
                this.rebuildSelectedPopoverVirtual();
                this.positionSelectedPopover();
            }
        }
    }

    /**
     * An open virtual popover across a presentation switch: its row height (measured from the
     * presentation's --ms-badge-height) and body sizing (fixed scroll box vs flex-fill) are baked
     * in when the list is built — rebuild it for the new presentation. No-op when not virtual.
     */
    private rebuildSelectedPopoverVirtual(): void {
        if (!this.selectedPopoverVirtualScroll) return;
        this.selectedPopoverVirtualScroll.destroy();
        this.selectedPopoverVirtualScroll = null;
        this.selectedPopoverContainer = null;
        this.renderSelectedPopover();
    }

    /**
     * The phone sheet's modal session (core `startModalSession`, SPEC §12.19, rulebook C-CA-19):
     * the page behind goes inert, Tab cycles inside, Escape / the phone Back gesture ask to close
     * (`dismissCallback` closes the panel, which ends the session), page scroll is locked, the
     * page's open overlays are dismissed, and a press-opened sheet swallows the tap's trailing
     * click. The panel becomes core's full-screen frame (`.km-sheet`, SHEET_CHROME_CSS, SPEC §12.29)
     * while the session runs. `trigger: panel` makes the panel's own open popover (createPopover,
     * same element) the session's parent in the overlay tree, so it isn't dismissed with the
     * page's overlays. Focus moves nowhere on open — the dropdown focuses its own search only
     * with `shouldFullscreenAutofocus` (the soft keyboard stays down otherwise).
     */
    private startSheet(panel: HTMLElement, opts: {
        dismissCallback: (reason: ModalDismissReason) => void;
        returnFocusTo: HTMLElement | null;
        beforeEscapeCallback?: () => boolean | void;
        shouldFitToVisibleViewport?: boolean;
    }): void {
        if (this.sheetSession) return;
        this.adoptSheetChrome(panel);
        panel.classList.add('km-sheet');
        this.isSheetPressUsed = this.isOpeningByPress;
        this.sheetSession = startModalSession(panel, {
            trigger: panel,
            dismissCallback: opts.dismissCallback,
            initialFocus: false,
            returnFocusTo: opts.returnFocusTo,
            ...(opts.beforeEscapeCallback ? { beforeEscapeCallback: opts.beforeEscapeCallback } : {}),
            shouldFitToVisibleViewport: !!opts.shouldFitToVisibleViewport,
            isOpenedByPointer: this.isOpeningByPress,
            shouldCheckContainingBlock: !this.isSheetContainingBlockChecked,
            logSource: this.hostEl(),
        });
        this.isSheetContainingBlockChecked = true;
    }

    /**
     * End the phone sheet's session (no-op when none) and drop the `.km-sheet` frame — unless
     * `shouldKeepFrame`: the caller animates the sheet out first ({@link animateSheetOut} drops it).
     */
    private endSheet(shouldReturnFocus: boolean, shouldKeepFrame = false): void {
        const session = this.sheetSession;
        if (!session) return;
        this.sheetSession = null;
        // Focus goes back to the control input: its focus handler must not reopen the dropdown.
        const wasJustClosed = this.justClosedViaClick;
        this.justClosedViaClick = true;
        try {
            session.end({ shouldReturnFocus });
        } finally {
            this.justClosedViaClick = wasJustClosed;
        }
        if (shouldKeepFrame) return;
        this.dropdown.classList.remove('km-sheet');
        this.selectedPopover.classList.remove('km-sheet');
    }

    /**
     * Animate a closing phone sheet out (core `animateOut` with `km-sheet--closing`: the motion tokens,
     * instant with `motion="none"` / reduced motion), then drop the frame and run `complete` (hide the
     * panel, tear the sheet chrome down). The panel is inert meanwhile. A reopen / destroy mid-exit
     * finishes it at once ({@link completeSheetExit}).
     */
    private animateSheetOut(panel: HTMLElement, complete: () => void): void {
        this.completeSheetExit();
        let isDone = false;
        const done = (): void => {
            if (isDone) return;
            isDone = true;
            if (this.sheetExit?.complete === done) this.sheetExit = null;
            panel.classList.remove('km-sheet', 'km-sheet--closing');
            complete();
        };
        const handle = animateOut(panel, { className: 'km-sheet--closing', afterExitCallback: done });
        if (!isDone) this.sheetExit = { handle, complete: done };
    }

    /** Cut a running sheet exit short (a reopen, a presentation switch, destroy): hide it now. */
    private completeSheetExit(): void {
        const exit = this.sheetExit;
        if (!exit) return;
        this.sheetExit = null;
        exit.handle.cancel();
        exit.complete();
    }

    /** A keyboard close (Escape, Enter on a row / the ✕) returns focus to the control; a touch
     *  close or Back leaves it alone, so the soft keyboard doesn't pop up behind a closed sheet. */
    private shouldReturnSheetFocus(reason: DropdownCloseReason): boolean {
        return reason === 'escape' || (reason !== 'back' && !this.isSheetPressUsed);
    }

    /** The dropdown's close reason for a core modal-session dismissal (Escape / Back / the overlay tree). */
    private sheetCloseReason(reason: ModalDismissReason): DropdownCloseReason {
        return reason === 'backdrop' ? 'outside-click' : reason;
    }

    /** The selected-items popover as a phone sheet (its own header + ✕; no search, no keyboard inset). */
    private startSelectedPopoverSheet(): void {
        this.startSheet(this.selectedPopover, {
            dismissCallback: () => this.hideSelectedPopover(),
            // Like the floating popover: focusing the input would open the dropdown.
            returnFocusTo: null,
        });
    }

    /**
     * The fullscreen size multiplier = `--ms-fullscreen-rem ÷ --ms-rem` (both read off
     * the host). CSS scales itself — every size is `calc(N × --ms-rem)` and the panel
     * overrides `--ms-rem` — so this exists only for the JS-driven pixel heights that
     * CSS can't reach: the virtual/fixed option rows and the popover's virtual badges.
     * Returns 1 when floating (or when computed styles aren't readable, e.g. jsdom).
     *
     * Both are resolved by core `readCssLengthPx` (a probe), not parseFloat()-ed: `--ms-rem` is
     * `var(--base-rem, 10px)`, which is `1rem` under base-css-variables (parseFloat → 1),
     * and `--ms-fullscreen-rem` is a calc().
     */
    private fullscreenScale(): number {
        if (this.presentationMode !== 'fullscreen') return 1;
        const host = this.options.hostElement ?? this.element;
        const rem = readCssLengthPx(host, '--ms-rem');
        const fsRem = readCssLengthPx(host, '--ms-fullscreen-rem');
        return rem > 0 && fsRem > 0 ? fsRem / rem : 1;
    }

    /** Virtual/fixed row height (px), scaled up in the fullscreen phone view. */
    private scaledOptionHeight(): number {
        return Math.round((this.options.virtualScrollItemHeight ?? 50) * this.fullscreenScale());
    }

    /**
     * Size the virtual options scroll container for the current presentation. Applied on
     * every render (the container itself is built once), so a floating⇄fullscreen switch
     * re-sizes it: floating = a fixed maxHeight scroll box; fullscreen = flex-fill the
     * panel's flex column (no fixed height). Also refreshes --_ms-option-height to the
     * scaled row height so the CSS row height matches the virtual scroller's itemHeight.
     */
    private reconcileVirtualOptionsSizing(container: HTMLElement): void {
        container.style.setProperty('--_ms-option-height', `${this.scaledOptionHeight()}px`);
        if (this.presentationMode === 'fullscreen') {
            container.style.flex = '1 1 0';
            container.style.minHeight = '0';
            container.style.height = '';
            container.style.maxHeight = '';
        } else {
            const maxHeight = this.options.maxHeight || '20rem';
            container.style.flex = '';
            container.style.minHeight = '';
            container.style.height = maxHeight;
            container.style.maxHeight = maxHeight;
        }
    }

    /**
     * Virtual popover badge row height (px). In the fullscreen phone view the rows are
     * scaled up AND given extra height so a selected item is a comfortable, dropdown-like
     * touch target (the default 36px pill is short for touch). Mirrors the CSS
     * `--ms-badge-height` override for the fullscreen popover (floating.css) so the
     * virtual list's fixed height agrees with the non-virtual pills.
     */
    private scaledBadgeHeight(): number {
        const explicit = this.options.badgeHeight;
        if (explicit != null && explicit > 0) {
            if (this.presentationMode !== 'fullscreen') return explicit;
            return Math.round(explicit * this.fullscreenScale() * 1.2);
        }
        // Unset: the same --ms-badge-height the control's badges and the non-virtual popover use
        // (the fullscreen popover overrides it in CSS), so the rows match them and follow a theme.
        return this.measurePopoverLength('--ms-badge-height') || 36;
    }

    /** Gap between virtual popover rows (px): --ms-selected-popover-body-gap, as the CSS margin. */
    private popoverBadgeGap(): number {
        const measured = this.measurePopoverLength('--ms-selected-popover-body-gap');
        return measured > 0 ? measured : Math.round(4 * this.fullscreenScale());
    }

    /**
     * A length variable resolved where the popover's badges resolve it (inside the popover, so
     * the fullscreen overrides apply), in px. Measured on a probe, not parseFloat()-ed: the
     * variables are calc()s of --ms-rem. 0 when computed styles aren't readable (jsdom).
     */
    private measurePopoverLength(name: string): number {
        return readCssLengthPx(this.selectedPopover, name); // resolves while the popover is still display:none
    }

    /**
     * Clear the `dropdownMinWidth` ms writes on a floating panel (beforeComputeCallback) when it
     * turns fullscreen — an inline min-width beats the sheet CSS. The anchor's own geometry
     * (position / left / top, max-width) core puts back itself (`setAnchored(false)` / destroy).
     */
    private clearFloatingMinWidth(panel: HTMLElement): void {
        panel.style.minWidth = '';
    }

    /** Stand up the fullscreen dropdown overlay: modifier class, header, scroll lock, focus. */
    private enterFullscreen(): void {
        this.clearFloatingMinWidth(this.dropdown);
        this.dropdown.classList.add('ms__dropdown--fullscreen');
        this.buildFullscreenHeader();
        // Modal: inert page + Tab trap, Escape / Back close, scroll lock, the sheet shrinks to sit
        // above the soft keyboard, a transformed ancestor trapping the fixed sheet warns once.
        this.startSheet(this.dropdown, {
            dismissCallback: (reason) => this.closeWith(this.sheetCloseReason(reason)),
            returnFocusTo: this.input,
            // Escape clears a typed search first (as in the floating dropdown), then closes.
            beforeEscapeCallback: () => {
                if (this.options.isSearchEnabled && this.input.value) {
                    this.clearSearch();
                    return false;
                }
            },
            shouldFitToVisibleViewport: true,
        });

        // Seed the header search with the current term. Auto-focus (which pops the soft
        // keyboard) is OPT-IN via shouldFullscreenAutofocus — default is to open with the list
        // visible and the keyboard closed, so long lists browse cleanly and the bottom
        // action row stays on screen. When enabled, focus to type-to-filter immediately.
        // Opened by typing (`open-trigger="typing"`): the typed text isn't searched yet — seed the
        // field with it and keep typing there (focus + caret at the end), whatever the autofocus setting.
        const seed = this.isOpeningByTyping ? this.input.value : this.typedTerm;
        if (this.fullscreenSearchInput) this.fullscreenSearchInput.value = seed;
        this.updateFullscreenSearchClear();
        if (this.isOpeningByTyping && this.fullscreenSearchInput) {
            this.fullscreenSearchInput.focus();
            this.fullscreenSearchInput.setSelectionRange(seed.length, seed.length);
        } else if (this.options.shouldFullscreenAutofocus) {
            this.fullscreenSearchInput?.focus();
        } else {
            // Keyboard-off default: drop any focus the underlying input grabbed from the
            // opening tap (or a programmatic/focus-driven open) so the soft keyboard doesn't
            // linger over the sheet. The mousedown handler prevents the tap-focus up front;
            // this covers the other open paths.
            this.input.blur();
        }
    }

    /** Tear down the fullscreen dropdown chrome and restore page scroll (no-op if floating). */
    private exitFullscreen(): void {
        // No-op after a close (closeWith ended it); a live switch to floating returns focus to the input.
        this.endSheet(true);
        this.dropdown.classList.remove('ms__dropdown--fullscreen');
        if (this.fullscreenHeader) {
            this.fullscreenHeader.remove();
            this.fullscreenHeader = null;
            this.fullscreenSearchInput = null;
            this.fullscreenSearchClear = null;
            this.fullscreenModeToggle = null;
            this.fullscreenNav = null;
            this.fullscreenNavCount = null;
            this.fullscreenNavPrev = null;
            this.fullscreenNavNext = null;
        }
    }

    /**
     * Build the fullscreen overlay header: a search field (proxying to the same
     * `handleSearch`/`handleKeydown` path as the main input, since the overlay covers
     * it) plus a close button. Inserted before the scrolling list so it pins to the
     * top of the fixed panel. `renderDropdown()` only rewrites `dropdownInner`, so the
     * header survives re-renders.
     */
    private buildFullscreenHeader(): void {
        if (this.fullscreenHeader) return;

        // Core sheet chrome (SPEC §12.9): the header is core's createSheetHeader({ content }) — the bar /
        // close look is `km-sheet-*`; the ms classes keep only the ms layout around it (search field,
        // wrapped nav row, mode toggle).
        this.adoptSheetChrome(this.dropdown);
        const content: HTMLElement[] = [];

        if (this.options.isSearchEnabled) {
            // The input and its inline clear (✕) share a positioned wrapper so the
            // button can sit at the trailing edge of the field (inset-inline-end).
            const searchWrapper = document.createElement('div');
            searchWrapper.className = 'ms__fullscreen-search-wrapper';

            // Opt-in leading mode toggle (filter <-> navigate). Built first so it sits at
            // the field's leading edge: [toggle][input …clear].
            if (this.options.isSearchModeToggleShown) {
                const toggle = document.createElement('button');
                toggle.type = 'button';
                toggle.className = 'ms__fullscreen-mode-toggle';
                // Don't blur the search field on tap (parity with the clear button), then
                // flip the mode and restore focus in the click handler.
                toggle.addEventListener('mousedown', (e) => e.preventDefault());
                toggle.addEventListener('click', () => this.toggleSearchModeLive());
                searchWrapper.appendChild(toggle);
                this.fullscreenModeToggle = toggle;
            }

            const search = document.createElement('input');
            search.type = 'text';
            search.className = 'ms__fullscreen-search';
            search.placeholder = this.getPlaceholderText();
            search.autocomplete = 'off';
            this.setComboboxAria(search);

            // Proxy to the same search path as the main input, keeping the two in sync.
            observeTextInput(search, (value) => {
                this.input.value = value;
                this.handleSearch(value);
                this.updateFullscreenSearchClear();
            });
            // Arrow/Enter/Escape navigation lives on the main input's keydown; the header
            // search has focus in the overlay, so delegate to the same handler.
            search.addEventListener('keydown', (e) => this.handleKeydown(e));

            searchWrapper.appendChild(search);
            this.fullscreenSearchInput = search;

            // Clear-search button
            const clear = document.createElement('button');
            clear.type = 'button';
            clear.className = 'ms__fullscreen-search-clear';
            this.setIcon(clear, 'clearSearch');
            clear.setAttribute('aria-label', this.labels.text('ariaLabels.clearSearch'));
            // Use mousedown+preventDefault so the tap doesn't blur/steal focus from
            // the search field, then run the clear on click and restore focus.
            clear.addEventListener('mousedown', (e) => e.preventDefault());
            clear.addEventListener('click', () => this.clearFullscreenSearch());
            searchWrapper.appendChild(clear);
            this.fullscreenSearchClear = clear;

            content.push(searchWrapper);
        }

        // The ✕ is the icon `close` (core renderIcon through the host: `el.icons.close` / page icons).
        const { header, close } = createSheetHeader({
            content,
            closeLabel: this.labels.text('ariaLabels.close'),
            closeCallback: () => this.closeWith('close-button'),
            host: this.hostEl(),
        });
        header.classList.add('ms__fullscreen-header');
        header.classList.toggle('ms__fullscreen-header--no-search', !this.options.isSearchEnabled);
        close.classList.add('ms__fullscreen-close');

        // Navigate mode keeps the whole list visible and jumps focus between matches.
        // Desktop uses Ctrl / ⌘ + Arrow for that; touch has no such shortcut, so append a match
        // navigator (count + prev/next). Filter mode shrinks the list to matches, so it
        // needs no jump UI. Only built in navigate mode; the live mode toggle builds/tears
        // it down on switch (ensureFullscreenNav / removeFullscreenNav).
        this.dropdown.insertBefore(header, this.dropdownInner);
        this.fullscreenHeader = header;
        if (this.options.isSearchEnabled && (this.options.searchMode || 'filter') === 'navigate') {
            this.ensureFullscreenNav();
        }
        this.updateFullscreenModeToggle();
        this.updateFullscreenNav();
        this.updateFullscreenSearchClear();
    }

    /** Build the navigate-mode match navigator (count + prev/next) and append it to the
     *  fullscreen header, once. No-op if already built or the header isn't present. The
     *  nav wraps onto its own full-width row under the search box (header is flex-wrap;
     *  the nav takes 100% basis). */
    private ensureFullscreenNav(): void {
        if (this.fullscreenNav || !this.fullscreenHeader) return;

        const nav = document.createElement('div');
        nav.className = 'ms__fullscreen-nav';

        const count = document.createElement('span');
        count.className = 'ms__fullscreen-nav-count';
        nav.appendChild(count);

        const controls = document.createElement('div');
        controls.className = 'ms__fullscreen-nav-controls';

        const prev = document.createElement('button');
        prev.type = 'button';
        prev.className = 'ms__fullscreen-nav-btn ms__fullscreen-nav-btn--prev';
        this.setIcon(prev, 'prevMatch');
        prev.setAttribute('aria-label', this.labels.text('ariaLabels.prevMatch'));
        prev.addEventListener('click', () => this.focusPreviousMatch());

        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'ms__fullscreen-nav-btn ms__fullscreen-nav-btn--next';
        this.setIcon(next, 'nextMatch');
        next.setAttribute('aria-label', this.labels.text('ariaLabels.nextMatch'));
        next.addEventListener('click', () => this.focusNextMatch());

        controls.appendChild(prev);
        controls.appendChild(next);
        nav.appendChild(controls);
        this.fullscreenHeader.appendChild(nav);

        this.fullscreenNav = nav;
        this.fullscreenNavCount = count;
        this.fullscreenNavPrev = prev;
        this.fullscreenNavNext = next;
    }

    /** Remove the match navigator (switching to filter mode, which has no jump UI). */
    private removeFullscreenNav(): void {
        if (!this.fullscreenNav) return;
        this.fullscreenNav.remove();
        this.fullscreenNav = null;
        this.fullscreenNavCount = null;
        this.fullscreenNavPrev = null;
        this.fullscreenNavNext = null;
    }

    /** Flip searchMode filter<->navigate from the in-overlay toggle. */
    private toggleSearchModeLive(): void {
        const next: SearchMode = (this.options.searchMode || 'filter') === 'navigate' ? 'filter' : 'navigate';
        this.setSearchModeLive(next);
    }

    /**
     * Switch searchMode in place — the overlay's toggle path. The `search-mode` attribute
     * is reinit-on-change (it rebuilds and closes the overlay); this instead mutates the
     * live config, adds/removes the match navigator to match, and re-projects the current
     * term under the new mode (filter narrows the list / navigate keeps all + highlights),
     * all without tearing the open sheet down. Focus stays on the search field.
     */
    private setSearchModeLive(mode: SearchMode): void {
        if ((this.options.searchMode || 'filter') === mode) return;
        this.options.searchMode = mode;
        if (mode === 'navigate') this.ensureFullscreenNav();
        else this.removeFullscreenNav();
        this.updateFullscreenModeToggle();
        this.refreshSearchPlaceholder();
        // Re-run the current search so the list re-projects under the new mode. handleSearch
        // reads the (now-updated) searchMode and refreshes the navigator via updateFullscreenNav.
        void this.handleSearch(this.typedTerm);
        this.fullscreenSearchInput?.focus();
    }

    /** Sync the mode toggle's icon (via data-mode) and labels with the current searchMode.
     *  No-op when the toggle isn't built (opt-out, floating panel, or search hidden). */
    private updateFullscreenModeToggle(): void {
        if (!this.fullscreenModeToggle) return;
        const mode = (this.options.searchMode || 'filter');
        this.fullscreenModeToggle.dataset.mode = mode;
        // The glyph shows the CURRENT mode (magnifier = navigate, funnel = filter).
        const iconName: MultiSelectIconName = mode === 'navigate' ? 'navigateMode' : 'filterMode';
        if (this.fullscreenModeToggle.dataset.msIcon !== iconName) this.setIcon(this.fullscreenModeToggle, iconName);
        // The button switches TO the other mode; label it by the action, expose current
        // mode via aria-pressed(=navigate) for assistive tech.
        const isNavigate = mode === 'navigate';
        this.fullscreenModeToggle.setAttribute('aria-label',
            this.labels.text(isNavigate ? 'ariaLabels.switchToFilterMode' : 'ariaLabels.switchToNavigateMode'));
        this.fullscreenModeToggle.setAttribute('title',
            this.labels.text(isNavigate ? 'tooltips.switchToFilterMode' : 'tooltips.switchToNavigateMode'));
        this.fullscreenModeToggle.setAttribute('aria-pressed', String(mode === 'navigate'));
    }

    /**
     * Sync the fullscreen match navigator (navigate mode only) with the current search
     * state: hide it until there's a term, then show "N of M" while a match is focused
     * (or "M matches" / "No matches"), and disable the prev/next buttons when there's
     * nothing to step through. No-op when the navigator isn't built (floating panel,
     * filter mode, or search disabled).
     */
    private updateFullscreenNav(): void {
        if (!this.fullscreenNav) return;

        const total = this.matchingIndices.size;
        const hasTerm = !!this.typedTerm;
        this.fullscreenNav.style.display = hasTerm ? '' : 'none';

        if (this.fullscreenNavCount) {
            if (total === 0) {
                this.fullscreenNavCount.textContent = this.labels.text('messages.noResults');
            } else {
                const matched = Array.from(this.matchingIndices).sort((a, b) => a - b);
                const pos = matched.indexOf(this.focusedIndex);
                const ctx: MatchCountContext<T> = this.ctx({ position: pos >= 0 ? pos + 1 : null, total, count: total });
                this.fullscreenNavCount.textContent = this.labels.text(pos >= 0 ? 'labels.matchPosition' : 'labels.matchCount', { ctx });
            }
        }

        // Prev / next jump only between matches that can take focus (disabled ones are skipped).
        const disabled = total === 0 || this.focusableMatches().length === 0;
        if (this.fullscreenNavPrev) this.fullscreenNavPrev.disabled = disabled;
        if (this.fullscreenNavNext) this.fullscreenNavNext.disabled = disabled;
    }

    /**
     * Show the fullscreen search's inline clear (✕) only while the field has text.
     * No-op when the button isn't built (floating panel, search disabled).
     */
    private updateFullscreenSearchClear(): void {
        if (!this.fullscreenSearchClear) return;
        const hasText = !!(this.fullscreenSearchInput && this.fullscreenSearchInput.value);
        this.fullscreenSearchClear.style.display = hasText ? '' : 'none';
    }

    /**
     * Clear the fullscreen search term via the same path a keystroke takes, then
     * refocus the field so the user can keep typing. Touch has no keyboard Escape,
     * so this button is the on-screen way to reset a search.
     */
    private clearFullscreenSearch(): void {
        if (this.fullscreenSearchInput) this.fullscreenSearchInput.value = '';
        this.input.value = '';
        this.handleSearch('');
        this.updateFullscreenSearchClear();
        this.fullscreenSearchInput?.focus();
    }

    private positionHint(): void {
        if (!this.hint) return;

        // Clean up previous anchor if it exists
        if (this.hintCleanup) {
            this.hintCleanup();
        }

        // Hint sits opposite the dropdown: if the dropdown is on the bottom, the hint
        // goes on top and vice versa. shouldFlip:false keeps it there — it must not flip
        // back over the dropdown. Re-derived (and re-anchored) whenever the dropdown
        // placement changes (afterPosition calls this).
        let hintPlacement: Placement = 'top-start';
        if (this.dropdownPlacement) {
            if (this.dropdownPlacement.startsWith('bottom')) {
                hintPlacement = this.dropdownPlacement.replace('bottom', 'top') as Placement;
            } else if (this.dropdownPlacement.startsWith('top')) {
                hintPlacement = this.dropdownPlacement.replace('top', 'bottom') as Placement;
            }
        }

        const handle = anchor(this.hint, this.inputWrapper, {
            strategy: 'fixed',
            placement: hintPlacement,
            // No `offset`: the same field → panel gap as the dropdown (`--base-dropdown-offset`).
            shift: 8,
            shouldFlip: false
        });
        this.hintCleanup = () => handle.destroy();
    }

    private parseInitialSelection(): void {
        const initialValues = this.options.initialSelection;
        if (!initialValues || initialValues.length === 0) return;
        // A single-select can only hold one value. When seeding more than one
        // (declarative `value="a,b,c"`, or a reinit that preserved a
        // multi-selection while `multiple` flipped to false), keep only the
        // first — otherwise the extra values stay in selectedValues and their
        // rows render with the stale selected highlight.
        const values = this.options.isMultiple === false ? initialValues.slice(0, 1) : initialValues;
        values.forEach(value => {
            this.selectedValues.add(String(value));
        });
        this.reconcileSelectedOptions();
        this.renderBadges();
    }

    /**
     * Resolve any `selectedValues` entries that don't yet have a matching
     * `selectedOptions` object by looking them up in the current `allOptions`.
     * Idempotent; safe to call after init *and* after `options` is replaced
     * (e.g., async fetch, `searchCallback` result, or late `element.options =`
     * assignment). Without this, a `value` attribute declared before options
     * arrive ends up with phantom values that `selectedValue` can never report.
     */
    private reconcileSelectedOptions(): void {
        if (this.selectedValues.size === 0 || this.allOptions.length === 0) return;
        this.selectedValues.forEach(valueKey => {
            if (this.selectedByValue.has(valueKey)) return;
            const option = this.allOptions.find(opt => String(this.getItemValue(opt)) === valueKey);
            if (option) this.selectedByValue.set(valueKey, option);
        });
    }

    /**
     * Drop any selected value whose option is no longer present in `allOptions`. The inverse of
     * {@link reconcileSelectedOptions}: that one *adds* mappings as options arrive; this one
     * *removes* selections whose option left the list. Silent — no select/deselect/change (a
     * data-driven correction when the option set is replaced, not a user gesture). Gated by
     * `shouldPruneMissingSelection`; the default (off) KEEPS missing selections. Runs before
     * {@link buildTree}, so cascade atoms recompute from the already-pruned selection.
     */
    private pruneMissingSelection(): void {
        if (this.selectedValues.size === 0) return;
        const present = new Set(this.allOptions.map(opt => String(this.getItemValue(opt))));
        const toDrop: string[] = [];
        this.selectedValues.forEach(valueKey => {
            if (!present.has(valueKey)) toDrop.push(valueKey);
        });
        toDrop.forEach(valueKey => {
            this.selectedValues.delete(valueKey);
            this.selectedByValue.delete(valueKey);
        });
    }

    private toggleSelectedPopover(): void {
        if (this.showSelectedPopover) {
            this.hideSelectedPopover();
        } else {
            this.showPopover();
        }
    }

    private showPopover(): void {
        uiLogger.debug(`[${this.instanceId}] showPopover() called`);

        // Consumers rendering their own selection UI turn the popover off; the count badge /
        // in-input counter still show, but their triggers are inert. Gating here covers every
        // entry point (badge click, counter click, "+X more", keyboard) in one place.
        if (!this.options.isSelectedPopoverEnabled) {
            uiLogger.debug(`[${this.instanceId}] showPopover() suppressed (isSelectedPopoverEnabled=false)`);
            return;
        }
        if (this.options.isDisabled) {
            uiLogger.debug(`[${this.instanceId}] showPopover() suppressed (disabled)`);
            return;
        }

        if (this.#isOpen) {
            this.closeWith('overlay');
        }

        // Drop any lingering message — opening the popover changes the on-screen state
        // (see open()); a stale control-anchored toast would otherwise float over it.
        this.hideMessage();

        // A sheet still animating out (the dropdown sheet just closed, or this one) is hidden now.
        this.completeSheetExit();
        this.showSelectedPopover = true;
        // The fullscreen modifier goes on BEFORE the render: it re-declares --ms-badge-height for
        // the sheet, and the virtual list measures its row height from that variable.
        this.selectedPopover.classList.toggle('ms__selected-popover--fullscreen', this.presentationMode === 'fullscreen');
        this.renderSelectedPopover();
        // Core shows it (visibleClass) and makes it a node of the overlay tree: a click outside or
        // Escape closes it, and opening another overlay of the group (this dropdown, another
        // picker) closes it. Opened unanchored; positionSelectedPopover() anchors it when floating.
        this.selectedPopoverHandle = this.createSelectedPopover();
        this.selectedPopoverHandle.open();

        // Add virtual class if using virtual scroll (matches dropdown pattern)
        const threshold = this.options.virtualScrollThreshold ?? 100;
        if (this.selectedValues.size >= threshold) {
            this.selectedPopover.classList.add('ms__selected-popover--virtual');
        }

        if (this.presentationMode === 'fullscreen') {
            // Full-viewport overlay: no anchoring. The popover already renders its own
            // header + close button; the modal session does the rest (see startSheet()).
            this.startSelectedPopoverSheet();
        } else {
            this.positionSelectedPopover();
        }
    }

    private hideSelectedPopover(): void {
        uiLogger.debug(`[${this.instanceId}] hideSelectedPopover() called`);
        this.showSelectedPopover = false;
        // End the phone sheet's session first (no-op when floating) — before its parent popover goes.
        const isSheetExit = !!this.sheetSession && this.selectedPopover.classList.contains('km-sheet');
        this.endSheet(false, isSheetExit);
        // Hides the panel, stops positioning, leaves the overlay tree (its onClose('api') is a no-op) —
        // after the sheet's exit animation on a phone.
        const handle = this.selectedPopoverHandle;
        this.selectedPopoverHandle = null;
        const hidePanel = (): void => {
            handle?.destroy();
            this.selectedPopover.classList.remove('ms__selected-popover--visible');
            this.selectedPopover.classList.remove('ms__selected-popover--virtual');
            this.selectedPopover.classList.remove('ms__selected-popover--fullscreen');
            this.reconcileSelectedPopoverSheetChrome();
        };
        if (isSheetExit) this.animateSheetOut(this.selectedPopover, hidePanel);
        else hidePanel();
        this.hideMessage();
        this.selectedPopoverPlacement = null;

        // Cleanup virtual scroll
        if (this.selectedPopoverVirtualScroll) {
            this.selectedPopoverVirtualScroll.destroy();
            this.selectedPopoverVirtualScroll = null;
            this.selectedPopoverContainer = null;
        }

        // Tear down popover-only tooltips so they don't leak Floating UI cleanups.
        for (const id of Array.from(this.tooltips.keys())) {
            if (id.startsWith('popover-')) {
                this.tooltips.get(id)?.destroy();
                this.tooltips.delete(id);
            }
        }
    }

    private renderSelectedPopover(): void {
        const selectedOptions = this.getOrderedSelectedOptions();
        const count = this.selectedValues.size;

        // Use virtual scroll for large selections (same threshold as the dropdown)
        const threshold = this.options.virtualScrollThreshold ?? 100;
        if (count >= threshold) {
            this.renderSelectedPopoverVirtual(selectedOptions, count);
            return;
        }

        // Standard rendering for small selections
        this.selectedPopover.innerHTML = `
            <div class="ms__selected-popover-header">
                <span>${escapeHtml(this.selectedPopoverTitleText(count))}</span>
                <button type="button" class="ms__selected-popover-close" aria-label="${escapeHtml(this.labels.text('ariaLabels.close'))}" data-ms-icon="closePopover">${this.icon('closePopover')}</button>
            </div>
            <div class="ms__selected-popover-body">
                ${selectedOptions.map(option => this.renderBadgeHTML(option, { displayMode: this.options.badgesDisplayMode || 'badges', isInPopover: true })).join('')}
            </div>
        `;
        this.reconcileSelectedPopoverSheetChrome();

        // Attach tooltips to popover badges
        this.attachBadgeTooltips(this.selectedPopover);
    }

    /** Adopt core's `SHEET_CHROME_CSS` into the root `el` lives in (the shadow root; a bare
     *  engine: the overlay container's document / shadow root). Idempotent per root. */
    private adoptSheetChrome(el: HTMLElement): void {
        const root = el.getRootNode();
        if (root instanceof Document || root instanceof ShadowRoot) adoptStyles(root, SHEET_CHROME_CSS);
    }

    /** The selected-items popover header is a core sheet header (`km-sheet-header` / `-title` /
     *  `-close`, SPEC §12.9) only while it is the phone sheet — the floating popover keeps its
     *  own compact header. Re-run after every render and on a presentation switch. */
    private reconcileSelectedPopoverSheetChrome(): void {
        const isSheet = this.selectedPopover.classList.contains('ms__selected-popover--fullscreen');
        if (isSheet) this.adoptSheetChrome(this.selectedPopover);
        this.selectedPopover.querySelector('.ms__selected-popover-header')?.classList.toggle('km-sheet-header', isSheet);
        this.selectedPopover.querySelector('.ms__selected-popover-header > span')?.classList.toggle('km-sheet-title', isSheet);
        // As the phone sheet the button is core's km-sheet-close chip drawing its OWN icon (`closePopover`,
        // core km-sheet-close--icon), so `el.icons.closePopover` replaces it in both presentations.
        const closeButton = this.selectedPopover.querySelector('.ms__selected-popover-close');
        closeButton?.classList.toggle('km-sheet-close', isSheet);
        closeButton?.classList.toggle('km-sheet-close--icon', isSheet);
    }

    /** The UI strings (core `/locale`, rulebook D-NC-24): flat `<elementType>.<name>` keys; instance
     *  `labels` (short or full key) → the element's `translateCallback` → the page-wide one
     *  → page-wide `window.components.locale.labels['web-multiselect.<key>']` → the English default. `.text()` for
     *  attributes / `textContent` (escape it yourself inside an HTML string), `.html()` for markup
     *  (the template is HTML, the `{…}` values are escaped). */
    private get labels(): Labels<Required<MultiSelectLabels>> {
        return this.labelsApi ??= createLabels(this.hostEl(), DEFAULT_LABELS, () => this.options.labels,
            { tag: 'web-multiselect', getLocale: () => this.options.locale,
              // The element's `translateCallback` input (forwarded in the config) — also when the
              // engine runs bare (unit tests), with no host element carrying the property.
              getTranslateCallback: () => this.options.translateCallback });
    }
    private labelsApi?: Labels<Required<MultiSelectLabels>>;

    /** The selected-items popover header text (`labels['headers.selectedPopover']`, ctx: {@link SelectionCountContext}). */
    private selectedPopoverTitleText(count: number): string {
        const ctx: SelectionCountContext<T> = this.ctx({ selectedCount: count, count });
        return this.labels.text('headers.selectedPopover', { ctx });
    }

    private renderSelectedPopoverVirtual(selectedOptions: T[], count: number): void {
        // Only create HTML structure if virtual scroll doesn't exist yet
        if (!this.selectedPopoverVirtualScroll) {
            const badgeHeight = this.scaledBadgeHeight();
            // Floating: fixed 18rem scroll area. Fullscreen: flex-fill the sheet instead
            // (the panel is a bounded flex column, so the virtual scroller still measures a
            // real clientHeight after layout).
            const bodySizing = this.presentationMode === 'fullscreen'
                ? 'flex: 1 1 0; min-height: 0;'
                : 'height: 18rem;';
            const html = `
                <div class="ms__selected-popover-header">
                    <span>${escapeHtml(this.selectedPopoverTitleText(count))}</span>
                    <button type="button" class="ms__selected-popover-close" aria-label="${escapeHtml(this.labels.text('ariaLabels.close'))}" data-ms-icon="closePopover">${this.icon('closePopover')}</button>
                </div>
                <div class="ms__selected-popover-body ms__selected-popover-body--virtual" style="${bodySizing} overflow-y: auto; position: relative; --_ms-badge-height-virtual: ${badgeHeight}px;"></div>
            `;
            this.selectedPopover.innerHTML = html;
            this.reconcileSelectedPopoverSheetChrome();
            this.selectedPopoverContainer = this.selectedPopover.querySelector('.ms__selected-popover-body') as HTMLDivElement;
        } else {
            // Just update the count in header
            const header = this.selectedPopover.querySelector('.ms__selected-popover-header > span');
            if (header) {
                header.textContent = this.selectedPopoverTitleText(count);
            }
            this.reconcileSelectedPopoverSheetChrome();
        }

        if (!this.selectedPopoverContainer) return;

        // Initialize or update virtual scroll (same pattern as dropdown)
        // Add gap to itemHeight (4px default gap between badges), scaled to match.
        const badgeHeight = this.scaledBadgeHeight();
        const gap = this.popoverBadgeGap();
        const itemHeight = badgeHeight + gap;
        const bufferSize = this.options.virtualScrollOverscan ?? 10;

        // Defer initialization until container has dimensions
        requestAnimationFrame(() => {
            if (!this.selectedPopoverContainer) return;

            if (!this.selectedPopoverVirtualScroll) {
                this.selectedPopoverVirtualScroll = new VirtualScroll<T>({
                    container: this.selectedPopoverContainer,
                    itemHeight,
                    items: selectedOptions,
                    renderItem: (item) => this.renderBadgeHTML(item, { displayMode: this.options.badgesDisplayMode || 'badges', isInPopover: true }),
                    bufferSize,
                    onVisibleRangeChange: () => {
                        // Attach tooltips to newly rendered badges in virtual scroll
                        this.attachBadgeTooltips(this.selectedPopoverContainer!);
                    }
                });
            } else {
                this.selectedPopoverVirtualScroll.setItems(selectedOptions);
            }
        });
    }

    /**
     * Coerce a render-callback result to an HTML string. Callbacks may return a string
     * (HTML) or an HTMLElement (serialized via `outerHTML`); null/undefined → ''. Used by
     * every "return string | HTMLElement" content callback that builds into an innerHTML
     * string. (DOM sinks that hold a live node instead — the reveal/message panels — use
     * textContent/appendChild directly and intentionally don't go through here.)
     */
    /**
     * The built-in option content: icon (or the reserved gutter), the highlighted title and the subtitle.
     * Also what a `renderOptionContentCallback` returning `null` / `undefined` gets (core `renderSlotHtml`).
     */
    private defaultOptionContentHtml(option: T, icon: string | undefined, displayValue: string, subtitle: string | undefined): string {
        let html = '';
        if (icon) {
            html += `<span class="ms__option-icon">${renderIcon(icon, { prefix: 'ms', host: this.hostEl(), context: { option } })}</span>`;
        } else if (this.options.shouldReserveIconSlot) {
            // Reserve the fixed-width gutter so icon-less rows keep the same label start column
            // as rows that have an icon (most visible in a tree, where depth indent offsets each row).
            html += `<span class="ms__option-icon ms__option-icon--empty" aria-hidden="true"></span>`;
        }
        html += '<div class="ms__option-text">';
        html += `<div class="ms__option-title">${this.highlightMatch(displayValue)}</div>`;
        if (subtitle) html += `<div class="ms__option-subtitle">${subtitle}</div>`;
        html += '</div>';
        return html;
    }

    /**
     * Normalize a class callback result (`string | string[] | null`) to a single
     * space-joined string with falsy entries dropped — e.g. `['a', '', 'b'] → "a b"`,
     * `null → ""`. Callers add their own leading space / base class as needed.
     */
    private classSuffix(v: string | string[] | null | undefined): string {
        const arr = v == null ? [] : Array.isArray(v) ? v : [v];
        return arr.filter(Boolean).join(' ');
    }

    /**
     * Where a badge renders (`displayMode`, `isInPopover`) — shared by the badge render and the
     * sibling `get*` callbacks (display / class / tooltip), so they all see the same context.
     */
    private badgeRenderContext(isInPopover: boolean): BadgeRenderInfo {
        return { displayMode: this.options.badgesDisplayMode ?? 'badges', isInPopover };
    }

    /** The {@link BadgeContentRenderContext} for `item` — outside a render: configured mode, not in the popover. */
    private badgeCtx(option: T, info?: BadgeRenderInfo): BadgeContentRenderContext<T> {
        return this.renderCtx({ option, ...(info ?? this.badgeRenderContext(false)) });
    }

    /** Badges-area count text ("N selected" / "+X more") — `getCounterCallback(ctx)` or the label with the same ctx. */
    private counterText(count: number, moreCount?: number, ctx = this.counterCtx(count, moreCount)): string {
        const callback = this.options.getCounterCallback;
        if (callback) return callback(ctx);
        return this.labels.text(moreCount !== undefined ? 'labels.moreCount' : 'labels.selectedCount', { ctx });
    }

    /** The {@link CounterContext}: `count` = `moreCount` for the "+X more" text, else the selection count. */
    private counterCtx(selectedCount: number, moreCount?: number): CounterContext<T> {
        return this.renderCtx(moreCount === undefined
            ? { selectedCount, count: selectedCount }
            : { selectedCount, moreCount, count: moreCount });
    }

    /**
     * Render a removable badge for a selected option (used by the badges/partial display modes
     * and by the selected-items popover).
     *
     * - In the popover, `renderSelectedItemContentCallback` and `getSelectedItemClassCallback` win
     *   over the regular badge callbacks; that's how consumers customize popover items independently.
     * - The `data-value` and aria-label both go through `getItemBadgeDisplayValue` so badge text and
     *   accessible name stay in sync.
     */
    private renderBadgeHTML(option: T, ctx: BadgeRenderInfo): string {
        const value = this.getItemValue(option);

        // The full callback ctx: the option + where it renders + the component context.
        const renderCtx = this.badgeCtx(option, ctx);

        // Whole-badge override (main badges area only). The consumer owns the entire markup;
        // we only wrap it so removal + reconciliation keep working: the wrapper carries
        // `data-value`, and the click handler deselects on any inner `[data-ms-action="remove"]`
        // (or `.ms__badge-remove`). Falls back to the default pill when it returns nothing.
        if (!ctx.isInPopover && this.options.renderBadgeCallback) {
            const callback = this.options.renderBadgeCallback;
            const slot = renderSlotHtml(() => callback(renderCtx));
            if (slot.kind === 'hidden') return '';
            const customHtml = slot.html;
            if (slot.kind === 'custom' && customHtml.trim() !== '') {
                const classCb = this.options.getBadgeClassCallback;
                let wrapperClasses = 'ms__badge ms__badge--custom';
                if (classCb) {
                    const extra = this.classSuffix(classCb(renderCtx));
                    if (extra) wrapperClasses += ' ' + extra;
                }
                return `<div class="${escapeHtml(wrapperClasses)}" data-value="${escapeHtml(String(value))}">${customHtml}</div>`;
            }
        }

        // Resolve content
        // Core `renderSlotHtml`: string = HTML, null = the default text, false = empty.
        const popoverCallback = ctx.isInPopover ? this.options.renderSelectedItemContentCallback : undefined;
        const contentCallback = popoverCallback ?? this.options.renderBadgeContentCallback;
        const defaultContent = (): string => this.getItemBadgeDisplayValue(option, ctx);
        const badgeContent = contentCallback
            ? renderSlotHtml(() => contentCallback(renderCtx), defaultContent).html
            : defaultContent();

        // Resolve classes
        const classCallback = ctx.isInPopover
            ? (this.options.getSelectedItemClassCallback || this.options.getBadgeClassCallback)
            : this.options.getBadgeClassCallback;
        let badgeClasses = 'ms__badge';
        if (classCallback) {
            const extra = this.classSuffix(classCallback(renderCtx));
            if (extra) badgeClasses += ' ' + extra;
        }

        const removeCtx: RemoveItemContext<T> = this.ctx({ ...renderCtx, displayValue: this.getItemBadgeDisplayValue(option, ctx) });
        return `
            <div class="${escapeHtml(badgeClasses)}">
                <span class="ms__badge-text">${badgeContent}</span>
                <button type="button" class="ms__badge-remove" data-value="${escapeHtml(String(value))}" aria-label="${escapeHtml(this.labels.text('ariaLabels.removeItem', { ctx: removeCtx }))}" data-ms-icon="removeItem">${this.icon('removeItem')}</button>
            </div>
        `;
    }

    private handleSelectedPopoverClick(e: MouseEvent): void {
        e.stopPropagation();

        const closeBtn = (e.target as HTMLElement).closest('.ms__selected-popover-close');
        if (closeBtn) {
            e.preventDefault();
            this.hideSelectedPopover();
            return;
        }

        const removeBtn = (e.target as HTMLElement).closest('.ms__badge-remove') as HTMLElement;
        if (removeBtn) {
            e.preventDefault();
            const value = removeBtn.dataset.value!;
            const option = this.selectedByValue.get(value);
            if (option) {
                void then(this.interactiveDeselect(option, 'badge'), (removed) => {
                    if (!removed) return;
                    this.renderSelectedPopover();
                    if (this.selectedValues.size === 0) {
                        this.hideSelectedPopover();
                    }
                });
            }
            return;
        }

        // A consumer `data-action` trigger inside popover item content → the `action` event.
        const trigger = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
        if (trigger) {
            e.preventDefault();
            this.activateActionTrigger(trigger, e);
        }
    }

    private positionSelectedPopover(): void {
        // The fullscreen overlay is CSS-positioned (fixed, inset:0) — never anchored.
        if (this.presentationMode === 'fullscreen') return;
        this.selectedPopoverHandle?.setAnchored(true);
    }

    /**
     * The selected-items popover as a core popover, like the dropdown (createDropdownPopover):
     * kept mounted in our shadow root, opened unanchored, a node of core's overlay tree. A press
     * on the counter or a "show selected" badge is inside (they toggle it themselves). Escape
     * closes it wherever focus is; focus stays where it is (focusing the input would open the
     * dropdown).
     */
    private createSelectedPopover(): PopoverHandle {
        return createPopover({
            reference: this.inputWrapper,
            panel: this.selectedPopover,
            shouldKeepMounted: true,
            visibleClass: 'ms__selected-popover--visible',
            isAnchored: false,
            inheritThemeFrom: false, // the panel lives in our shadow root
            overlayGroup: this.options.overlayGroup || undefined,
            shouldCloseOnOutsideClick: true,
            shouldCloseOnEscape: true,
            returnFocusTo: null,
            getInsideElements: () => [this.counter, ...Array.from(this.badgesContainer.querySelectorAll('[data-ms-action="show-selected"]'))],
            onClose: (reason: PopoverCloseReason) => {
                // The overlay tree closed it (outside click, Escape, another overlay opened).
                // 'api' is our own hideSelectedPopover() — already running.
                if (reason !== 'api') this.hideSelectedPopover();
            },
            ...this.floatingPanelAnchorOptions(this.selectedPopover, {
                getPlacement: () => this.selectedPopoverPlacement,
                setPlacement: (p) => {
                    this.selectedPopoverPlacement = p;
                    uiLogger.debug(`[${this.instanceId}] Locked popover placement:`, p);
                }
            }),
        });
    }

    // ========================================================================
    // FORM INTEGRATION
    // ========================================================================

    private updateHiddenInput(): void {
        // Core `createFormInputs` (SPEC §12.21): light-DOM hidden inputs on the host (hostElement when
        // shadowed) — a string = one `name` input, an array = one `name[]` per value, never an `id`,
        // disabled while the control is. No `name` = no inputs.
        this.formInputs ??= createFormInputs(this.options.hostElement || this.element);
        if (!this.options.name) {
            this.formInputs.clear();
            this.options.formatValidityCallback?.(null);
            return;
        }
        const { value: formValue, failure } = this.formatFormValue();
        this.formInputs.write(this.options.name, formValue, { isDisabled: !!this.options.isDisabled });

        if (failure) {
            // A throwing getValueFormatCallback: '' was written, the host turns invalid (the form
            // won't submit unless `novalidate`), and `value-format-error` reports it.
            dataLogger.error(`[${this.instanceId}] getValueFormatCallback threw — submitting '':`, failure.error);
            this.options.formatValidityCallback?.(failure, this.labels.text('errors.valueFormat'), this.getValidityAnchor());
            this.options.onValueFormatError?.(this.ctx({ error: failure.error, value: failure.values }));
        } else {
            this.options.formatValidityCallback?.(null);
        }
    }

    // ── Form validity (the element maps these onto core's validity flags, SPEC §6.6) ──

    /** The `errors.required` label (`valueMissing` message). */
    public getRequiredMessage(): string {
        return this.labels.text('errors.required', { ctx: this.ctx({}) });
    }

    /**
     * The count constraints (multiple mode): `rangeUnderflow` while 1 … `minSelectedCount`−1 options are
     * selected (an empty selection is `required`'s business), `rangeOverflow` while more than
     * `maxSelectedCount` are (a programmatic value). Each is its message, or `null` when the rule holds.
     */
    public getCountValidity(): { rangeUnderflow: string | null; rangeOverflow: string | null } {
        const selectedCount = this.selectedValues.size;
        const min = this.selectionMinimum();
        const max = this.selectionLimit();
        let rangeUnderflow: string | null = null;
        let rangeOverflow: string | null = null;
        if (min !== null && selectedCount > 0 && selectedCount < min) {
            const ctx: MinSelectedContext<T> = this.ctx({ min, selectedCount, missing: min - selectedCount, count: min });
            rangeUnderflow = this.labels.text('errors.minSelected', { ctx });
        }
        if (max !== null && selectedCount > max) {
            const ctx: MaxSelectedContext<T> = this.ctx({ max, selectedCount, excess: selectedCount - max, count: max });
            rangeOverflow = this.labels.text('errors.maxSelected', { ctx });
        }
        return { rangeUnderflow, rangeOverflow };
    }

    /** Where the browser anchors the validation bubble: the control's input (the focus target). */
    public getValidityAnchor(): HTMLElement | undefined {
        return this.input ?? undefined;
    }

    /**
     * The value the form submits (also the element's `value` getter): a string for
     * `getValueFormatCallback` (wins over everything) / `text` / `json`, one string per
     * `name[]` field for `array`. A throwing `getValueFormatCallback` yields `''`.
     */
    public getFormValue(): string | string[] {
        return this.formatFormValue().value;
    }

    /** {@link getFormValue} plus the failure of a throwing `getValueFormatCallback` (no side effects). */
    private formatFormValue(): { value: string | string[]; failure?: { error: unknown; values: (string | number)[] } } {
        const values = Array.from(this.selectedByValue.values()).map(opt => this.getItemValue(opt));
        const callback = this.options.getValueFormatCallback;
        // Core `formatFormValue`: the callback wins (also over `array`: one field), then json / text / array.
        const result = formatFormValue(values, this.options.valueFormat || 'json', {
            separator: this.options.valueSeparator ?? ',',
            callback: callback && (() => callback(this.ctx({ selectedValues: values, selectedOptions: this.selectedOptions }))),
        });
        return 'error' in result ? { value: result.value, failure: { error: result.error, values } } : { value: result.value };
    }

    // ========================================================================
    // PUBLIC API
    // ========================================================================

    /** The selected option objects, in selection order. */
    public get selectedOptions(): T[] {
        return Array.from(this.selectedByValue.values());
    }

    /**
     * Set the selection programmatically. **Silent by default** — it does not fire
     * `select`/`deselect`/`change` (so restoring saved state, cascade resets, or a
     * server-authoritative correction can't loop back or trip "user changed it"
     * handlers). Pass `{ notify: true }` to announce the result as a **single
     * aggregate `change`** — for a deliberate user gesture (e.g. an action button)
     * that should reach the same listeners a manual pick does, without the per-item
     * `select`/`deselect` flood a bulk change would otherwise cause.
     */
    public setSelected(values: (string | number)[], opts: { notify?: boolean } = {}): void {
        // Single-select holds at most one value, whichever API set it (el.value = 'a,b' included).
        if (!this.options.isMultiple && values.length > 1) values = values.slice(0, 1);
        this.selectedValues = new Set(values.map(v => String(v)));
        this.selectedByValue.clear();
        values.forEach(value => {
            const valueKey = String(value);
            const option = this.allOptions.find(opt => String(this.getItemValue(opt)) === valueKey);
            if (option) {
                this.selectedByValue.set(valueKey, option);
            }
        });
        this.renderDropdown();
        this.renderBadges();
        this.updateHiddenInput();

        if (opts.notify && this.options.onChange) {
            this.options.onChange(this.ctx({ selectedOptions: this.selectedOptions, selectedValues: this.selectedValueList() }));
        }
    }

    /**
     * Merge a partial config update into the live picker without tearing down the DOM.
     *
     * Handles the cheap structural toggles inline (no-checkboxes class, badges-position class,
     * input placeholder, search-input mode) and re-renders dropdown + badges + hidden inputs.
     *
     * Returns `true` if the change could be applied in place, `false` when it needs a rebuild of the DOM
     * scaffolding (the caller falls back to destroy + re-init then). Every key applies in place today — a
     * `labels` / `locale` / `translateCallback` change too (refreshLabelChrome: the search hint is created /
     * removed in place).
     */
    /** Effective disabled state (the element merges its `isDisabled` input with a disabled `<fieldset>`). */
    public setDisabled(isDisabled: boolean): void {
        if (!!this.options.isDisabled === isDisabled) return;
        this.options.isDisabled = isDisabled;
        this.reconcileInteractionState();
        // `ctx.isDisabled` of the render callbacks: re-run them in place (selection / scroll kept).
        this.renderDropdown({ preserveScroll: true });
        this.renderBadges();
    }

    /** Disabled or readonly: the user can't change the selection or open the dropdown. */
    private isInteractionBlocked(): boolean {
        return !!this.options.isDisabled || !!this.options.isReadonly;
    }

    /**
     * A selection change is blocked: disabled / readonly, unless it is a call from code (a
     * controller selection method, see {@link asCodeCall}), which still works under both (core
     * SPEC §6.4, native semantics) and still runs the before-callbacks.
     */
    private isSelectionChangeBlocked(): boolean {
        return this.codeCallDepth === 0 && this.isInteractionBlocked();
    }

    /** Run a controller selection method as a call from code (not blocked by disabled / readonly). */
    private asCodeCall(fn: () => void): void {
        this.codeCallDepth++;
        try { fn(); } finally { this.codeCallDepth--; }
    }

    /**
     * Mirror `isDisabled` / `isReadonly` onto the DOM. Disabled: `.ms--disabled`, the input is
     * disabled (not focusable), the hidden form inputs are disabled (not submitted). Readonly:
     * `.ms--readonly`, the input stays focusable but read-only, the value is still submitted.
     * Either closes an open dropdown and hides the inline clear (✕).
     */
    private reconcileInteractionState(): void {
        const isDisabled = !!this.options.isDisabled;
        const isReadonly = !!this.options.isReadonly;
        this.element.classList.toggle('ms--disabled', isDisabled);
        this.element.classList.toggle('ms--readonly', isReadonly && !isDisabled);
        // The selected popover is a sibling of .ms (not inside it): mirror readonly so it
        // drops its badge ✕ too (a disabled control never shows the popover).
        this.selectedPopover?.classList.toggle('ms__selected-popover--readonly', isReadonly && !isDisabled);
        if (this.input) {
            this.input.disabled = isDisabled;
            this.input.readOnly = this.isInputReadOnly();
            if (isDisabled || isReadonly) this.input.setAttribute('aria-readonly', String(isReadonly && !isDisabled));
            else this.input.removeAttribute('aria-readonly');
        }
        for (const input of this.formInputs?.inputs ?? []) input.disabled = isDisabled;
        if (isDisabled || isReadonly) {
            if (this.#isOpen) this.closeWith('disabled');
            if (isDisabled && this.showSelectedPopover) this.hideSelectedPopover();
        }
        this.updateClearButton();
    }

    /**
     * `open-trigger="manual"`: only code and ↓ / Enter open the dropdown, so the chevron — which reads as "click to open" — is
     * hidden (Escape / outside click / Tab still close it). Every other trigger shows it.
     */
    private reconcileChevron(): void {
        if (this.chevron) this.chevron.style.display = this.openTrigger === 'manual' ? 'none' : '';
    }

    public updateOptions(partial: Partial<MultiSelectConfig<T>>): boolean {
        // `labels` / `locale` / `translateCallback` (the element's own label translator) re-resolve every UI
        // string in place (refreshLabels below) — no rebuild: selection, search, an open dropdown are kept.
        const isLabelsChanged = 'labels' in partial || 'locale' in partial || 'translateCallback' in partial;

        Object.assign(this.options, partial);
        if (isLabelsChanged) this.refreshLabelChrome('locale' in partial);

        if ('isReadonly' in partial || 'isDisabled' in partial) this.reconcileInteractionState();
        if ('openTrigger' in partial) this.reconcileChevron();

        // Inputs to the search-value pipeline — cached values are stale if any changed.
        if ('options' in partial || 'searchValueMember' in partial || 'getSearchValueCallback' in partial
            || 'displayValueMember' in partial || 'getDisplayValueCallback' in partial) {
            this.invalidateSearchValues();
        }
        // Search rules (a page-level switch, say): re-prepare and re-run the current term in place.
        const searchRulesChanged = 'searchBehavior' in partial || 'searchMatch' in partial
            || 'getSearchTermCallback' in partial || 'minSearchLength' in partial;
        if (searchRulesChanged) {
            if ('searchBehavior' in partial) this.preparedSearchValues.clear();
            this.activeTermFor = null;
            this.searchRegex.reset();
        }

        // Tree-affecting config keys — a change to any of these means the
        // hierarchy must be rebuilt from `allOptions`.
        const treeConfigChanged = 'pathMember' in partial || 'getPathCallback' in partial
            || 'parentPathMember' in partial || 'levelMember' in partial
            || 'hasChildrenMember' in partial || 'treePathSeparator' in partial
            || 'getParentPathCallback' in partial || 'getLevelCallback' in partial
            || 'getHasChildrenCallback' in partial
            || 'isTreeEnabled' in partial || 'isSelectableMember' in partial
            || 'getIsSelectableCallback' in partial;

        let optionsChanged = false;
        if ('options' in partial) {
            // Replace the option set in place (a nullish value clears to empty). We keep the
            // SAME array/objects the consumer handed us — reconcile re-maps the live selection
            // onto them. This is an in-place update, not a rebuild: an open dropdown stays open.
            this.allOptions = partial.options ?? [];
            this.reconcileSelectedOptions();
            if (this.options.shouldPruneMissingSelection) this.pruneMissingSelection();
            if (this.isTreeMode()) {
                // buildTree derives filteredOptions from the tree, honouring the current search term.
                this.buildTree();
            } else {
                this.filteredOptions = this.typedTerm ? this.filteredOptions : [...this.allOptions];
            }
            optionsChanged = true;
        } else if (treeConfigChanged) {
            // Tree config toggled/changed without new options — rebuild from the existing list.
            if (this.isTreeMode()) this.buildTree();
            else this.filteredOptions = this.typedTerm ? this.filteredOptions : [...this.allOptions];
        }

        // Cascade config (checkbox-mode / cascade-select-policy) changed live. buildTree
        // rebuilds the index on a tree/options change; when only these knobs move we must
        // refresh it here and re-project the current selection so badges/form/UI reflect the
        // new mode/policy. Silent (no select/deselect/change) — this is a config switch, not
        // a user gesture; the projection is a pure re-derivation of the same underlying pick.
        const cascadeConfigChanged = 'checkboxMode' in partial || 'cascadeSelectPolicy' in partial;
        if (cascadeConfigChanged && !treeConfigChanged && !('options' in partial) && this.isTreeMode()) {
            this.cascadeIndex = this.isCascadeMode()
                ? buildCascadeIndex(this.tree!, (d) => String(this.getItemValue(d)))
                : null;
            if (this.isCascadeMode() && this.cascadeIndex) {
                this.cascadeCheckedAtoms = expandToAtoms(this.cascadeIndex, this.selectedValues);
                const emitted = computeSelection(
                    this.cascadeIndex,
                    this.cascadeCheckedAtoms,
                    this.cascadePolicy(),
                    (d) => String(this.getItemValue(d))
                );
                const newOptions = new Map<string, T>();
                for (const v of emitted) {
                    const opt = (this.cascadeIndex.nodeByValue.get(v)?.data as T | undefined)
                        ?? this.selectedByValue.get(v);
                    if (opt !== undefined) newOptions.set(v, opt);
                }
                this.selectedValues = new Set(emitted);
                this.selectedByValue = newOptions;
            }
        }

        // Structural class on host
        this.element.classList.toggle('ms--no-checkboxes',
            !this.options.isCheckboxesShown || !this.options.isMultiple);
        this.element.classList.toggle('ms--no-selected-popover',
            !this.options.isSelectedPopoverEnabled);

        // Badges position can change between block (top/bottom) and inline (left/right) layouts.
        if ('badgesPosition' in partial) {
            this.effectiveBadgesPosition = this.options.badgesPosition || 'bottom';
            if (this.isRTL) {
                if (this.effectiveBadgesPosition === 'left') this.effectiveBadgesPosition = 'right';
                else if (this.effectiveBadgesPosition === 'right') this.effectiveBadgesPosition = 'left';
            }
            const wrapper = this.element.querySelector('.ms__wrapper');
            wrapper?.classList.toggle('ms__wrapper--inline',
                this.effectiveBadgesPosition === 'left' || this.effectiveBadgesPosition === 'right');
        }

        // Input placeholder (only safe to set when dropdown is closed; otherwise renderBadges takes over).
        // Recomputed unconditionally so live changes to any input — placeholder text (e.g. a language
        // switch), search mode, or the option list emptying/filling for cascades — are reflected.
        if (!this.#isOpen) {
            this.input.placeholder = this.getPlaceholderText();
        }

        // An in-place options swap keeps the dropdown open — preserve the scroll offset so the
        // list doesn't jump to the top on every pick, and clamp a now-out-of-range focus so it
        // can't highlight a row that the new (shorter) list no longer has.
        if (optionsChanged) this.clampFocusedIndex();
        this.renderDropdown({ preserveScroll: optionsChanged });
        this.renderBadges();
        this.updateHiddenInput();
        // Internal search only — re-running would re-fire a consumer's searchCallback.
        if (searchRulesChanged && this.typedTerm && !this.options.searchCallback) {
            void this.handleSearch(this.typedTerm);
        }
        return true;
    }

    /**
     * The UI strings changed — the page-wide `window.components.locale` (the element's `localeChanged()`); an
     * own `labels` / `locale` / `translateCallback` change takes the same path through {@link updateOptions}.
     * Re-resolves every label in place and re-runs the render callbacks (their `ctx.labels` reads the new chain):
     * selection, search term, highlight, an open dropdown and its scroll are kept — no rebuild.
     */
    public refreshLabels(): void {
        this.refreshLabelChrome(true);
        this.renderDropdown({ preserveScroll: true });
        this.renderBadges();
    }

    /**
     * The label-bearing chrome built once (not by a render pass): the inline clear's `aria-label`, the search
     * hint, the placeholders, the phone sheet's controls and the selected-items popover. `isLocaleChanged`:
     * the collation may differ too — a tree re-sorts its siblings. The caller re-renders the list + badges.
     */
    private refreshLabelChrome(isLocaleChanged: boolean): void {
        const text = (key: keyof MultiSelectLabels) => this.labels.text(key);
        this.clearButton?.setAttribute('aria-label', text('ariaLabels.clearAllSelections'));
        this.reconcileSearchHint();
        this.refreshSearchPlaceholder();
        this.fullscreenSearchClear?.setAttribute('aria-label', text('ariaLabels.clearSearch'));
        this.fullscreenHeader?.querySelector('.ms__fullscreen-close')?.setAttribute('aria-label', text('ariaLabels.close'));
        this.fullscreenNavPrev?.setAttribute('aria-label', text('ariaLabels.prevMatch'));
        this.fullscreenNavNext?.setAttribute('aria-label', text('ariaLabels.nextMatch'));
        if (this.fullscreenHeader) {
            this.updateFullscreenModeToggle();
            this.updateFullscreenNav();
        }
        if (this.showSelectedPopover) {
            // The virtual popover keeps its header across renders — re-label it first.
            this.selectedPopover.querySelector('.ms__selected-popover-close')?.setAttribute('aria-label', text('ariaLabels.close'));
            this.renderSelectedPopover();
        }
        if (isLocaleChanged && this.isTreeMode()) this.buildTree();
    }

    /**
     * The search hint (`labels.searchHint`) — the panel opposite the dropdown, present only while the label is
     * non-empty: created / re-texted / removed in place (a label change while open shows / hides it at once).
     */
    private reconcileSearchHint(container?: Node): void {
        const text = this.labels.text('labels.searchHint');
        if (!text) {
            if (this.hint) {
                this.hintCleanup?.();
                this.hintCleanup = null;
                this.hint.remove();
                this.hint = undefined;
            }
            return;
        }
        if (!this.hint) {
            const parent = container ?? this.dropdown.parentNode;
            if (!parent) return;
            this.hint = document.createElement('div');
            this.hint.className = 'ms__hint';
            if (this.isRTL) this.hint.dir = 'rtl';
            parent.appendChild(this.hint);
            this.hint.textContent = text;
            if (this.#isOpen && this.presentationMode === 'floating') {
                this.hint.classList.add('ms__hint--visible');
                this.positionHint();
            }
            return;
        }
        this.hint.textContent = text;
    }

    /**
     * Re-render the live view from the CURRENT option set without re-ingesting it — the
     * companion to assigning `options`.
     *
     * Use when option OBJECTS were mutated in place (e.g. `opt.disabled = true` on an object the
     * component already holds) or when external state a render callback reads
     * (`getIsDisabledCallback`, an i18n label map, `renderOptionContentCallback`) changed — there
     * is no new array to assign, so the `options` setter can't express it. Re-projects
     * filtered/tree from `allOptions` (honouring the current search term; does NOT re-fire an
     * async `searchCallback`), reconciles the selection, and repaints dropdown + badges + hidden
     * inputs. Silent: fires no select/deselect/change — a pure view recompute, not a user gesture.
     */
    public refresh(): void {
        this.invalidateSearchValues(); // option objects may have been mutated in place
        this.reconcileSelectedOptions();
        if (this.options.shouldPruneMissingSelection) this.pruneMissingSelection();
        if (this.isTreeMode()) {
            this.buildTree();
        } else if (!this.typedTerm) {
            this.filteredOptions = [...this.allOptions];
        }
        // Flat list under an active search term: keep filteredOptions as-is — it already holds
        // references to the same option objects, so the repaint reflects any in-place field
        // mutation. Re-deriving match membership would mean re-running the sync filter or an
        // async searchCallback, which is out of scope for a view refresh.
        // Also moves the highlight off an option that was just disabled in place.
        this.clampFocusedIndex();
        this.renderDropdown({ preserveScroll: true });
        this.renderBadges();
        this.updateHiddenInput();
    }

    /**
     * One of ms's own icons by name (core `renderIcon`, SPEC §12.33): `el.icons` / the page-wide
     * `window.components.icons` / the hooks replace it, else {@link MS_ICONS} (a masked glyph).
     */
    private icon(name: MultiSelectIconName): string {
        return renderIcon(name, { prefix: 'ms', host: this.hostEl(), defaults: MS_ICONS });
    }

    /** Fill a slot with an ms icon, tagged `data-ms-icon` so {@link repaintIcons} finds it again. */
    private setIcon(slot: HTMLElement, name: MultiSelectIconName): void {
        slot.dataset.msIcon = name;
        slot.innerHTML = this.icon(name);
    }

    /**
     * Re-render every icon in place — ms's own (`data-ms-icon` slots: chevron, ✕s, sheet controls) and
     * the option rows + action buttons — the element's `iconsChanged()` path (`icons`, the page-wide
     * `window.components.icons` or a `renderIconCallback` changed). Keeps the selection, search term,
     * highlight, scroll and an open dropdown.
     */
    public repaintIcons(): void {
        const roots = new Set<ParentNode>([this.element, this.dropdown, this.selectedPopover]);
        const root = this.element.getRootNode();
        if (root instanceof ShadowRoot || root instanceof Document) roots.add(root);
        for (const r of roots) {
            r?.querySelectorAll<HTMLElement>('[data-ms-icon]').forEach((slot) => {
                slot.innerHTML = this.icon(slot.dataset.msIcon as MultiSelectIconName);
            });
        }
        // A virtual list builds its action block once (with the container) — swap it in place.
        if (this.virtualScroll) {
            const actions = this.dropdownInner.querySelector(':scope > .ms__actions');
            if (actions) {
                const tmp = document.createElement('div');
                tmp.innerHTML = this.renderActionsHTML();
                actions.replaceWith(...Array.from(tmp.childNodes));
            }
        }
        this.renderDropdown({ preserveScroll: true });
    }

    /** The first selected option (the only one in single-select), or null. */
    public get selectedOption(): T | null {
        if (this.selectedByValue.size === 0) return null;
        return Array.from(this.selectedByValue.values())[0];
    }

    /** The current search box text (empty string when nothing is typed). Read-only; set it with `search(term)`, clear it with `clearSearch()`. */
    public get searchTerm(): string {
        return this.typedTerm;
    }

    /** The selection as returned to forms/consumers — a scalar (or null) in single-select, an array in multi-select. */
    /**
     * The raw selection keys, in selection order — including values whose option isn't in the
     * list (yet). What a rebuild re-seeds from, so "not loaded yet" can't read as "cleared".
     */
    public getSelectionSnapshot(): string[] {
        return [...this.selectedValues];
    }

    /**
     * Re-attach selected option objects the current list doesn't contain (an "add new" option,
     * or one dropped from `options`) after a rebuild re-seeded their values — otherwise they'd
     * stay unresolved and vanish from the value. Silent.
     */
    public adoptSelectedOptions(options: readonly T[]): void {
        let isChanged = false;
        for (const option of options) {
            const valueKey = String(this.getItemValue(option));
            if (!this.selectedValues.has(valueKey) || this.selectedByValue.has(valueKey)) continue;
            this.selectedByValue.set(valueKey, option);
            isChanged = true;
        }
        if (!isChanged) return;
        // Keep selection order: selectedByValue follows selectedValues.
        const ordered = new Map<string, T>();
        for (const valueKey of this.selectedValues) {
            const option = this.selectedByValue.get(valueKey);
            if (option !== undefined) ordered.set(valueKey, option);
        }
        this.selectedByValue = ordered;
        this.renderDropdown();
        this.renderBadges();
        this.updateHiddenInput();
    }

    public get selectedValue(): string | number | (string | number)[] | null {
        if (this.selectedByValue.size === 0) {
            return this.options.isMultiple ? [] : null;
        }

        const values = Array.from(this.selectedByValue.values()).map(opt => this.getItemValue(opt));

        // Single value in single-select, array in multi-select
        return this.options.isMultiple ? values : (values[0] ?? null);
    }

    // ========================================================================
    // TOOLTIPS (badge text, badge-remove buttons, action buttons)
    // ========================================================================

    /**
     * Create or replace a tracked tooltip with the given id. Replacing destroys the old one,
     * which is the normal flow when re-rendering badges/actions.
     */
    private spawnTooltip(spec: {
        id: string;
        trigger: HTMLElement;
        /** Static content, or resolved at every show (`null` / `''` = no tooltip that time). */
        content: TooltipOptions['content'];
        beforeShowCallback?: () => void;
        /** Override placement (default: `badgeTooltipPlacement`). */
        placement?: Placement;
        /** Override offset (default: `badgeTooltipOffset`). */
        offsetDistance?: number;
        /** Override show delay (default: `badgeTooltipDelay`). */
        showDelay?: number;
        /** Tooltip element CSS class (default: badge tooltip styling). */
        cssClass?: string;
        /** Visibility-toggle CSS class (default: badge tooltip visible class). */
        visibleClass?: string;
        /** Anchor to and follow the mouse pointer. */
        shouldFollowCursor?: boolean;
    }): void {
        this.tooltips.get(spec.id)?.destroy();
        // Prefer the shadow root over the page (findOverlayContainer) so portaled tooltips inherit
        // the host's --ms-tooltip-* variables and data-theme overrides.
        const rootNode = this.element.getRootNode();
        const shadowContainer = rootNode instanceof ShadowRoot ? rootNode : null;
        const tooltip = createTooltip({
            trigger: spec.trigger,
            container: this.options.container ?? shadowContainer ?? findOverlayContainer(spec.trigger),
            content: spec.content,
            placement: spec.placement ?? this.options.badgeTooltipPlacement ?? 'top',
            offset: spec.offsetDistance ?? this.options.badgeTooltipOffset ?? 8,
            // Core takes a {show, hide} delay; the old Tooltip defaulted hide to 100ms.
            delay: { show: spec.showDelay ?? this.options.badgeTooltipDelay ?? 100, hide: 100 },
            // Core createTooltip has no cssClass default and uses 'is-visible';
            // fall back to the component's badge-tooltip classes the old Tooltip
            // defaulted to (option tooltips override with ms__option-tooltip).
            cssClass: spec.cssClass ?? 'ms__badge-tooltip',
            visibleClass: spec.visibleClass ?? 'ms__badge-tooltip--visible',
            shouldFollowCursor: spec.shouldFollowCursor,
            beforeShowCallback: spec.beforeShowCallback
        });
        this.tooltips.set(spec.id, tooltip);
    }

    /**
     * Hover tooltip on the field showing the full text when the input clips it (the CSS
     * ellipsis). Resolved lazily at every show (and on {@link renderBadges}), so value /
     * display / width changes need no observer: no tooltip when the text fits, while the
     * dropdown is open, while the input is focused (typing), in the fullscreen sheet or on a
     * no-hover device (ellipsis only). Kept on disabled / readonly: reading the value helps.
     */
    private attachInputTooltip(): void {
        this.spawnTooltip({
            id: INPUT_TOOLTIP_ID,
            trigger: this.inputWrapper,
            content: () => this.getClippedFieldText(),
            // Same look / timing as web-daterangepicker's field-text tooltip.
            placement: 'top',
            offsetDistance: 6,
            showDelay: 300
        });
    }

    /** Hide the field-text tooltip now (the host is being detached — `disconnect()`). */
    hideFieldTooltip(): void {
        this.tooltips.get(INPUT_TOOLTIP_ID)?.hide();
    }

    /** The field's full text when it is clipped and nobody is typing; `null` = no field tooltip. */
    private getClippedFieldText(): string | null {
        const input = this.input;
        if (!input || this.#isOpen || this.presentationMode === 'fullscreen' || input.matches(':focus')) return null;
        // No hover on this device (touch): ellipsis only.
        if (typeof matchMedia === 'function' && matchMedia('(hover: none)').matches) return null;
        // The value (single-mode selection / getSelectedDisplayCallback) or, when empty, the
        // placeholder (the closed count summary). A placeholder has no scrollWidth — measure it.
        const text = input.value || input.placeholder;
        if (!text) return null;
        const available = input.clientWidth;
        const needed = input.value ? input.scrollWidth : this.measureFieldText(text);
        return needed > available + 1 ? text : null;
    }

    /** Rendered width of `text` in the field input's font (placeholder clip check). */
    private measureFieldText(text: string): number {
        const ctx = (this.fieldMeasureCanvas ??= document.createElement('canvas')).getContext('2d');
        if (!ctx) return 0;
        const style = getComputedStyle(this.input);
        ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        return ctx.measureText(text).width;
    }

    private destroyAllTooltips(): void {
        this.tooltips.forEach(t => t.destroy());
        this.tooltips.clear();
    }

    /** Build the badge-text tooltip content (callback overrides; default = displayValue + optional subtitle on next line). */
    private buildBadgeTooltipContent(option: T, info: BadgeRenderInfo): string | HTMLElement {
        if (this.options.getBadgeTooltipCallback) return this.options.getBadgeTooltipCallback(this.badgeCtx(option, info));
        const displayValue = this.getItemBadgeDisplayValue(option, info);
        const subtitle = this.getItemSubtitle(option);
        return subtitle ? `${displayValue}\n${subtitle}` : displayValue;
    }

    /** Build the remove-button tooltip text (callback > `labels['tooltips.removeItem']`, one {@link RemoveItemContext}). */
    private buildRemoveButtonTooltipText(displayValue: string, option: T, info?: BadgeRenderInfo): string {
        const ctx: RemoveItemContext<T> = this.renderCtx({ ...this.badgeCtx(option, info), displayValue });
        if (this.options.getRemoveButtonTooltipCallback) return this.options.getRemoveButtonTooltipCallback(ctx);
        return this.labels.text('tooltips.removeItem', { ctx });
    }

    private attachBadgeTooltips(container?: HTMLElement): void {
        if (!this.options.isBadgeTooltipsEnabled) return;

        const isPopover = !!container;
        // Same BadgeContentRenderContext the render* badge callbacks get, so the tooltip
        // and display siblings stay in sync with how the badge itself was rendered.
        const badgeCtx = this.badgeRenderContext(isPopover);
        const targetContainer = container || this.badgesContainer;
        // Every tooltip owner has its own fixed id prefix (badge- / popover- / option- / action-),
        // and an option value only ever follows a `text:` / `remove:` marker — so no value
        // (`option-3`, `more`, …) can collide with another tooltip's id, and each owner's cleanup
        // destroys only its own tooltips.
        const idPrefix = isPopover ? 'popover-' : 'badge-';
        const badges = targetContainer.querySelectorAll('.ms__badge:not(.ms__badge--more)');

        badges.forEach((badge: Element) => {
            const removeBtn = badge.querySelector('.ms__badge-remove') as HTMLElement;
            if (!removeBtn) return;
            const value = removeBtn.dataset.value!;
            const option = this.selectedByValue.get(value);
            if (!option) return;

            const textId = `${idPrefix}text:${value}`;
            const removeId = `${idPrefix}remove:${value}`;

            const badgeText = badge.querySelector('.ms__badge-text') as HTMLElement;
            if (badgeText) {
                this.spawnTooltip({
                    id: textId,
                    trigger: badgeText,
                    content: this.buildBadgeTooltipContent(option, badgeCtx)
                });
            }

            const displayValue = this.getItemBadgeDisplayValue(option, badgeCtx);
            this.spawnTooltip({
                id: removeId,
                trigger: removeBtn,
                content: this.buildRemoveButtonTooltipText(displayValue, option, badgeCtx),
                // Keep parent badge tooltip from overlapping the remove-button tooltip.
                beforeShowCallback: () => this.tooltips.get(textId)?.hide()
            });
        });

        // "+X more" badge remove button (only relevant for the main badges container, not popover).
        if (!isPopover) {
            const moreBadge = this.badgesContainer.querySelector('.ms__badge--more');
            const removeBtn = moreBadge?.querySelector('.ms__badge-remove') as HTMLElement | null;
            if (removeBtn && removeBtn.dataset.msAction === 'remove-hidden') {
                const maxVisible = this.options.maxVisibleBadgeCount || 3;
                const hiddenCount = this.selectedByValue.size - maxVisible;
                const moreCtx = this.counterCtx(this.selectedByValue.size, hiddenCount);
                this.spawnTooltip({
                    id: 'badge-more-remove',
                    trigger: removeBtn,
                    // The tooltip twin of the button's aria-label (`labels['tooltips.removeHiddenItems']`).
                    content: this.labels.text('tooltips.removeHiddenItems', { ctx: moreCtx })
                });
            }
        }
    }

    /** Build the option tooltip content (callback overrides; default = displayValue + optional subtitle on next line). */
    private buildOptionTooltipContent(option: T, context: OptionContentRenderContext<T>): string | HTMLElement {
        if (this.options.getOptionTooltipCallback) return this.options.getOptionTooltipCallback(context);
        const displayValue = this.getItemDisplayValue(option);
        const subtitle = this.getItemSubtitle(option);
        return subtitle ? `${displayValue}\n${subtitle}` : displayValue;
    }

    /**
     * Attach hover tooltips to the currently rendered dropdown options. Prunes existing option
     * tooltips first, so it's safe to call on every render and on every virtual-scroll range change
     * (where option DOM is recycled). Each option resolves its source object via `data-index` into
     * `filteredOptions`, the same global index `renderOption` was given.
     */
    private attachOptionTooltips(): void {
        this.destroyAllOptionTooltips();
        if (!this.options.isOptionTooltipsEnabled) return;

        const optionElements = this.dropdown.querySelectorAll('.ms__option');
        optionElements.forEach((el: Element) => {
            const optionEl = el as HTMLElement;
            const index = parseInt(optionEl.dataset.index ?? '-1', 10);
            if (index < 0) return;
            const option = this.filteredOptions[index];
            if (!option) return;

            // Same OptionContentRenderContext the row was rendered with — recomputed from the
            // identical expressions renderOption uses (selection/focus/match/disabled), so a
            // tooltip callback sees exactly the state its row shows. Flat shape (isTreeNode:false);
            // tree-only fields are left unset, matching the non-tree render path.
            const value = this.getItemValue(option);
            const context: OptionContentRenderContext<T> = this.renderCtx({
                option,
                optionIndex: index,
                isSelected: this.selectedValues.has(String(value)),
                isFocused: index === this.focusedIndex,
                isMatched: this.matchingIndices.has(index),
                isOptionDisabled: this.getItemDisabled(option),
                isTreeNode: false
            });

            const content = this.buildOptionTooltipContent(option, context);
            if (!content) return;
            this.spawnTooltip({
                id: `option-${index}`,
                trigger: optionEl,
                content,
                // Default to `top-start` (anchored to the row's start edge) so the tooltip doesn't
                // center on a full-width row. Falls through to the badge settings for delay/offset.
                placement: this.options.optionTooltipPlacement ?? 'top-start',
                offsetDistance: this.options.optionTooltipOffset ?? this.options.badgeTooltipOffset ?? 8,
                showDelay: this.options.optionTooltipDelay ?? this.options.badgeTooltipDelay ?? 100,
                cssClass: 'ms__option-tooltip',
                visibleClass: 'ms__option-tooltip--visible',
                shouldFollowCursor: this.options.shouldOptionTooltipFollowCursor
            });
        });
    }

    /**
     * Tag each currently-rendered fullscreen option row whose title is horizontally
     * clipped with `.ms__option--truncated`, so CSS reveals its info affordance.
     * Runs per virtual-scroll render (rows recycle) and on the non-virtual render.
     * Horizontal (ellipsis) overflow only — the truncation mode this pairs with;
     * a wrapping title isn't "cut", it grows vertically. No-op unless fullscreen.
     */
    private markTruncatedOptions(): void {
        if (this.presentationMode !== 'fullscreen') return;
        const rows = this.dropdown.querySelectorAll('.ms__option');
        rows.forEach((el) => {
            const row = el as HTMLElement;
            const title = row.querySelector('.ms__option-title') as HTMLElement | null;
            const truncated = !!title && title.scrollWidth > title.clientWidth + 1;
            row.classList.toggle('ms__option--truncated', truncated);
        });
    }

    /**
     * Reveal (or dismiss) the full label of a clipped fullscreen row when its info
     * affordance is tapped — hover tooltips don't fire on touch, and a hover tooltip's
     * synthetic mouseleave (from the tap itself, under devtools touch emulation) would
     * flash it away. So this is a manually-controlled `createPopover` panel, mounted in
     * the shadow root for component styling, that stays until explicitly dismissed:
     * a second tap on the same button, a list scroll, a re-render, an outside tap, or
     * closing the panel (see hideLabelReveal + its call sites). Tapping the same button
     * while it's shown toggles it off.
     */
    private toggleLabelReveal(infoBtn: HTMLElement): void {
        // Second tap on the same button closes it.
        if (this.labelRevealPopover && this.labelRevealTrigger === infoBtn) {
            this.hideLabelReveal();
            return;
        }
        this.hideLabelReveal(); // drop any reveal anchored to a different button

        const row = infoBtn.closest('.ms__option') as HTMLElement | null;
        if (!row) return;
        const index = parseInt(row.dataset.index ?? '-1', 10);
        if (index < 0) return;
        const option = this.isTreeMode()
            ? (this.treeNodes[index]?.data as T | undefined)
            : this.filteredOptions[index];
        if (!option) return;

        const value = this.getItemValue(option);
        const content = this.buildOptionTooltipContent(option, this.renderCtx({
            option,
            optionIndex: index,
            isSelected: this.selectedValues.has(String(value)),
            isFocused: index === this.focusedIndex,
            isMatched: this.matchingIndices.has(index),
            isOptionDisabled: this.getItemDisabled(option),
            isTreeNode: this.isTreeMode()
        }));
        if (!content) return;

        // Build the reveal panel. Reuse the option-tooltip look; --fullscreen lifts it
        // above the overlay (z-index). It is created WITHOUT --visible (opacity 0) and
        // revealed one frame after open() positions it — otherwise floating-ui's first
        // (async) placement lets the opaque panel paint one frame at the 0,0 origin.
        // String content may carry a "\n" subtitle → textContent honours it under the
        // tooltip's `white-space: pre-wrap`.
        const panel = document.createElement('div');
        panel.className = 'ms__option-tooltip ms__option-tooltip--fullscreen';
        if (typeof content === 'string') panel.textContent = content;
        else panel.appendChild(content);

        const rootNode = this.element.getRootNode();
        const shadowContainer = rootNode instanceof ShadowRoot ? rootNode : null;
        const container = (this.options.container ?? shadowContainer ?? findOverlayContainer(infoBtn)) as HTMLElement;

        this.labelRevealTrigger = infoBtn;
        this.labelRevealPanel = panel;
        this.labelRevealPopover = createPopover({
            reference: infoBtn,
            panel,
            container,
            // Anchor to the button's trailing/top edge so the bubble clears the row.
            placement: 'top-end',
            offset: this.options.optionTooltipOffset ?? this.options.badgeTooltipOffset ?? 8,
            shift: 8,
            strategy: 'fixed',
            // A list scroll moves the button away — core closes the reveal (the list is a
            // scroll container around the reference); clear our refs with it.
            shouldCloseOnScroll: true,
            onClose: (reason) => { if (reason !== 'api') this.hideLabelReveal(); }
        });
        this.labelRevealPopover.open();
        // Now positioned — reveal on the next frame so it fades in at the anchor, never 0,0.
        requestAnimationFrame(() => panel.classList.add('ms__option-tooltip--visible'));
    }

    /** Dismiss the full-label reveal popover, if shown. Idempotent. */
    private hideLabelReveal(): void {
        if (this.labelRevealPopover) {
            this.labelRevealPopover.destroy();
            this.labelRevealPopover = null;
        }
        if (this.labelRevealPanel) {
            this.labelRevealPanel.remove();
            this.labelRevealPanel = null;
        }
        this.labelRevealTrigger = null;
    }

    /**
     * Show a transient message ("toast") on top of the component. Its reason for existing:
     * in the fullscreen overlay the sheet covers the whole page, so a consumer can't surface
     * feedback (a blocked veto, a hint) where the user can see it. This renders above the
     * panel in BOTH presentations — anchored under the control when floating, pinned to the
     * bottom of the viewport (over the overlay) when fullscreen.
     *
     * Content is a string (plain text) or an HTMLElement (rich markup). `opts.variant`
     * (info | warning | error | success) picks the tone; `opts.autoHideMs` sets auto-dismiss
     * (0 = sticky). Tapping the message dismisses it; a `[data-action]` element inside fires the
     * `action` event first (`source: 'message'`). Only one shows at a time — a new call replaces
     * the previous.
     */
    public showMessage(content: string | HTMLElement, opts?: MessageOptions): void {
        this.hideMessage();

        const variant = opts?.variant ?? 'info';
        const duration = opts?.autoHideMs ?? 3000;
        const urgent = variant === 'danger' || variant === 'warning';

        const el = document.createElement('div');
        el.className = `ms__message ms__message--${variant}`;
        if (typeof content === 'string') el.textContent = content;
        else el.appendChild(content);
        // Screen readers hear it through core `announce()` (a page-level live region that exists before
        // the text arrives — a fresh `aria-live` element is often not read); urgent tones interrupt.
        announce(el.textContent?.trim() ?? '', { politeness: urgent ? 'assertive' : 'polite' });
        el.addEventListener('click', (e) => {
            const trigger = (e.target as HTMLElement).closest?.('[data-action]') as HTMLElement | null;
            if (trigger && el.contains(trigger)) this.activateActionTrigger(trigger, e);
            this.hideMessage();
        });

        const rootNode = this.element.getRootNode();
        const shadowContainer = rootNode instanceof ShadowRoot ? rootNode : null;
        const container = (this.options.container ?? shadowContainer ?? findOverlayContainer(this.input)) as HTMLElement;
        container.appendChild(el);
        this.messageEl = el;

        // Use the fullscreen (bottom-of-viewport) placement ONLY when a fullscreen overlay
        // is actually on screen. `presentationMode` is 'fullscreen' on phones even while the
        // panel is closed — so without the open check, a message fired with nothing open
        // would pin a detached toast to the bottom of the page. When closed (or floating),
        // anchor beneath the control so it reads as belonging to this component.
        const overlayOpen = this.presentationMode === 'fullscreen' && (this.#isOpen || this.showSelectedPopover);
        if (overlayOpen) {
            // Positioned by CSS (fixed, bottom-centre of the viewport, above the overlay).
            el.classList.add('ms__message--fullscreen');
        } else {
            const handle = anchor(el, this.inputWrapper, {
                strategy: 'fixed',
                placement: opts?.placement ?? 'bottom',
                offset: 8,
                shift: 8,
                // Flip once to a side that fits, then pin. Without freezing, a placement
                // with no stable fit (e.g. 'left' in a narrow viewport) makes flip +
                // autoUpdate oscillate between sides every frame.
                lockPlacement: 'freeze'
            });
            this.messageCleanup = () => handle.destroy();
        }

        // Next frame → opacity transition runs (element is in the DOM + positioned).
        requestAnimationFrame(() => el.classList.add('ms__message--visible'));

        if (duration > 0) {
            this.messageTimer = setTimeout(() => this.hideMessage(), duration);
        }
    }

    /** Dismiss the transient message, if shown. Idempotent. */
    /** Whether a {@link showMessage} message is currently shown. */
    public get isMessageShown(): boolean {
        return !!this.messageEl;
    }

    public hideMessage(): void {
        if (this.messageTimer !== null) { clearTimeout(this.messageTimer); this.messageTimer = null; }
        if (this.messageCleanup) { this.messageCleanup(); this.messageCleanup = null; }
        if (this.messageEl) {
            // Fade out (core `animateOut`: the closing keyframes, instant with motion off), then remove.
            const el = this.messageEl;
            this.messageEl = null;
            animateOut(el, { className: 'ms__message--closing', afterExitCallback: () => el.remove() });
        }
    }

    /**
     * Destroy only the option tooltips (prefixed `option-`). Called before re-rendering or
     * recycling the options list so per-option tooltip state doesn't leak.
     */
    private destroyAllOptionTooltips(): void {
        for (const id of Array.from(this.tooltips.keys())) {
            if (id.startsWith('option-')) {
                this.tooltips.get(id)?.destroy();
                this.tooltips.delete(id);
            }
        }
    }

    private attachActionButtonTooltips(): void {
        const items = this.getActionItems();
        if (items.length === 0) return;
        const ctx = this.buildActionContext();
        this.dropdown.querySelectorAll<HTMLElement>('.ms__action-btn[data-ms-item-index]').forEach((buttonElement) => {
            const itemIndex = Number(buttonElement.dataset.msItemIndex);
            const item = items[itemIndex];
            if (!item) return;
            const { tooltip } = resolveActionItem(item, ctx, this.getBuiltInActionDefaults(item.action ?? 'custom'));
            if (!tooltip) return;
            this.spawnTooltip({ id: `action-${itemIndex}`, trigger: buttonElement, content: tooltip });
        });
    }

    /**
     * Destroy only the action-button tooltips. Called from `renderDropdown`/`renderDropdownVirtual`
     * before rebuilding the actions row, so per-button tooltip state doesn't leak.
     */
    private destroyAllActionButtonTooltips(): void {
        for (const id of Array.from(this.tooltips.keys())) {
            if (id.startsWith('action-')) {
                this.tooltips.get(id)?.destroy();
                this.tooltips.delete(id);
            }
        }
    }

    /**
     * Destroy main-badges-container tooltips (prefixed `badge-`). Called before re-rendering the
     * badges container — on every selection, while the dropdown may be open — so it must leave the
     * option (`option-`), action-button (`action-`) and popover (`popover-`) tooltips alone.
     */
    private destroyAllBadgeTooltips(): void {
        for (const id of Array.from(this.tooltips.keys())) {
            if (id.startsWith('badge-')) {
                this.tooltips.get(id)?.destroy();
                this.tooltips.delete(id);
            }
        }
    }

    // ========================================================================
    // PUBLIC API
    // ========================================================================

    public destroy(): void {
        if (this.#isDestroyed) return;
        this.#isDestroyed = true;
        const wasOpen = this.#isOpen;
        this.#isOpen = false;
        this.activeNav?.destroy();
        this.activeNav = null;
        this.clearLoaders();
        this.destroyAllTooltips();
        this.hideLabelReveal();
        this.hideMessage();

        this.abortInFlightSearch();

        this.completeSheetExit();
        this.dropdownPopover?.destroy();
        this.dropdownPopover = null;
        if (this.hintCleanup) this.hintCleanup();
        this.selectedPopoverHandle?.destroy();
        this.selectedPopoverHandle = null;

        // Restore page scroll if we're torn down while a fullscreen overlay is open
        // (e.g. a DOM move destroys the picker mid-open).
        this.exitFullscreen();


        // Clean up virtual scroll
        if (this.virtualScroll) {
            this.virtualScroll.destroy();
            this.virtualScroll = null;
        }

        if (this.dropdown) this.dropdown.remove();
        if (this.hint) this.hint.remove();
        if (this.selectedPopover) this.selectedPopover.remove();

        // The hidden form inputs live in the host's light DOM, outside `element` — a rebuilt
        // engine starts with an empty list, so leaving them would submit stale duplicates.
        this.formInputs?.clear();

        // Clear the element's content to prevent duplication on re-initialization
        this.element.innerHTML = '';
        this.element.classList.remove('ms', 'ms--open', 'ms--no-checkboxes');

        // Torn down while open (reinit / DOM move / destroy()): pair the `open` with a `close`.
        if (wasOpen) this.options.onClose?.(this.ctx({ reason: 'destroy' as const }));

        initLogger.info(`[${this.instanceId}] Component destroyed`);
    }
}
