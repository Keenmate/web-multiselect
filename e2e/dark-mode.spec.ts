import { test, expect, Page, Locator, getRenderedContrast, getRelativeLuminance, getRgbaColors, loadFixture } from './fixtures';

/**
 * Basic dark-mode contrast checks.
 *
 * The component doesn't ship a "dark mode" per se — consumers compose dark themes by
 * overriding `--base-*` and `--ms-*` CSS variables. These specs verify that the
 * library's defaults don't produce illegible state transitions (e.g. white-on-light-gray
 * hover) when a consumer applies a dark palette.
 *
 * Strategy:
 *   1. Render two pickers — one with the bare-minimum dark overrides a consumer would
 *      reach for first (just `--base-main-bg` + `--base-text-color-1`), and one with the
 *      fuller recommended set (also `--base-hover-bg` + `--base-border-color`).
 *   2. Open the dropdown, hover or focus an option, and verify the rendered option's
 *      text vs background contrast ratio meets WCAG AA for non-text UI (≥ 3:1).
 *
 * Fixture: test/dark-mode.html.
 */

const PAGE = 'dark-mode';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

function input(p: Locator): Locator {
    return p.locator('.ms__input');
}

function options(p: Locator): Locator {
    return p.locator('.ms__option');
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test('option hover state stays readable on a dark page', async ({ page }) => {
    const p = picker(page, 'ms-dark');
    await input(p).click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();

    const firstOption = options(p).first();
    await firstOption.hover();

    const ratio = await getRenderedContrast(firstOption);
    // WCAG AA for non-text UI components is 3:1. Body-text AA is 4.5:1.
    // Hover state should clear the lower bar; if it doesn't, the option is illegible.
    expect(ratio, `hover contrast ratio was ${ratio.toFixed(2)}:1 — needs at least 3:1`).toBeGreaterThanOrEqual(3);
});

test('option hover stays readable when only the page declares color-scheme: dark', async ({ page }) => {
    // Regression test for the `light-dark()` fallbacks. The multiselect has zero --base-* /
    // --ms-* overrides — every color comes from the library defaults. The fixture's <body>
    // declares `color-scheme: dark`, which inherits into the multiselect's shadow DOM and
    // makes our `light-dark(<light>, <dark>)` fallbacks resolve to the dark branch.
    //
    // This is the dhl-rdm-organiogram pattern: an app with a dark visual theme that signals
    // its intent via `color-scheme: dark` on body. The library should "just work" on such
    // an app without the consumer enumerating ~15 CSS variable overrides.
    const p = picker(page, 'ms-dark-auto');
    await input(p).click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();

    const firstOption = options(p).first();
    await firstOption.hover();

    const ratio = await getRenderedContrast(firstOption);
    expect(ratio, `hover contrast ratio was ${ratio.toFixed(2)}:1 — needs at least 3:1`).toBeGreaterThanOrEqual(3);
});

test('option hover state stays readable with only minimal dark-theme overrides', async ({ page }) => {
    // Regression test for the variable-fallback fix: --ms-primary-bg used to fall back to
    // a bare `var(--base-main-bg)`, which made the hover color collapse onto the panel
    // background in dark themes. Now it mixes 8% of the current text color into the main
    // background, so the highlight stays visible even when the consumer only overrides
    // the obvious text + background variables.
    const p = picker(page, 'ms-dark-minimal');
    await input(p).click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();

    const firstOption = options(p).first();
    await firstOption.hover();

    const ratio = await getRenderedContrast(firstOption);
    expect(ratio, `hover contrast ratio was ${ratio.toFixed(2)}:1 — needs at least 3:1`).toBeGreaterThanOrEqual(3);
});

test('keyboard-focused option stays readable on a dark page', async ({ page }) => {
    const p = picker(page, 'ms-dark');
    await input(p).click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();

    // ArrowDown selects the first option as the focused/highlighted one.
    await input(p).press('ArrowDown');

    const focused = p.locator('.ms__option--focused');
    await expect(focused).toHaveCount(1);

    const ratio = await getRenderedContrast(focused);
    expect(ratio, `keyboard-focused contrast ratio was ${ratio.toFixed(2)}:1 — needs at least 3:1`).toBeGreaterThanOrEqual(3);
});

test('selected option stays readable on a dark page', async ({ page }) => {
    const p = picker(page, 'ms-dark');
    await input(p).click();
    await options(p).first().click();
    // Reopen if the click closed the dropdown (depends on close-on-select default).
    if (!(await p.locator('.ms__dropdown').isVisible())) {
        await input(p).click();
    }

    const selected = p.locator('.ms__option--selected').first();
    await expect(selected).toHaveCount(1);

    const ratio = await getRenderedContrast(selected);
    expect(ratio, `selected contrast ratio was ${ratio.toFixed(2)}:1 — needs at least 3:1`).toBeGreaterThanOrEqual(3);
});

// ============================================================================
// Framework class + per-instance signals
// ============================================================================
// These tests run on a LIGHT page (`test/dark-mode-signals.html`). Each
// multiselect is asked to render dark via a single signal: either a framework
// theme class on an ancestor (`data-theme="dark"`, `data-bs-theme="dark"`,
// `.dark`) or a per-instance attribute on the host (`data-theme="dark"`).
// If the dark-mode.css selectors don't fire, the picker renders light and the
// "is rendering dark" assertion fails — that's the regression gate.

const SIGNALS_PAGE = 'dark-mode-signals';

/** Returns the relative luminance (0-1) of the rendered input background. */
async function inputBgLuminance(p: Locator): Promise<number> {
    // The field background lives on the wrapper shell (the <input> itself is transparent).
    const wrapper = p.locator('.ms__input-wrapper');
    const [bgString] = await getRgbaColors(wrapper, [await wrapper.evaluate(el => getComputedStyle(el).backgroundColor)]);
    return getRelativeLuminance(bgString);
}

test.describe('framework class + per-instance signals', () => {
    test.beforeEach(async ({ page }) => {
        await loadFixture(page, SIGNALS_PAGE);
    });

    test('per-instance data-theme="dark" forces the host to render dark on a light page', async ({ page }) => {
        const p = picker(page, 'ms-instance-dark');
        const lum = await inputBgLuminance(p);
        expect(lum, `input bg luminance was ${lum.toFixed(3)} — expected dark (< 0.2)`).toBeLessThan(0.2);
    });

    test('Bootstrap data-bs-theme="dark" on an ancestor forces dark rendering', async ({ page }) => {
        const p = picker(page, 'ms-ancestor-bs-dark');
        const lum = await inputBgLuminance(p);
        expect(lum, `input bg luminance was ${lum.toFixed(3)} — expected dark (< 0.2)`).toBeLessThan(0.2);
    });

    test('Tailwind .dark class on an ancestor forces dark rendering', async ({ page }) => {
        const p = picker(page, 'ms-ancestor-tailwind-dark');
        const lum = await inputBgLuminance(p);
        expect(lum, `input bg luminance was ${lum.toFixed(3)} — expected dark (< 0.2)`).toBeLessThan(0.2);
    });

    test('data-theme="dark" on an ancestor forces dark rendering', async ({ page }) => {
        const p = picker(page, 'ms-ancestor-data-theme-dark');
        const lum = await inputBgLuminance(p);
        expect(lum, `input bg luminance was ${lum.toFixed(3)} — expected dark (< 0.2)`).toBeLessThan(0.2);
    });

    test('a picker with no signal of its own follows <html class="dark"> (page detection)', async ({ page }) => {
        const p = picker(page, 'ms-page');
        expect(await inputBgLuminance(p), 'light page → light picker').toBeGreaterThan(0.8);

        // Core detects the page once and re-detects on a signal change; the host
        // gets data-context-theme and its color-scheme flips.
        await page.evaluate(() => document.documentElement.classList.add('dark'));
        await expect(p).toHaveAttribute('data-context-theme', 'dark');
        const lum = await inputBgLuminance(p);
        expect(lum, `input bg luminance was ${lum.toFixed(3)} — expected dark (< 0.2)`).toBeLessThan(0.2);

        await page.evaluate(() => document.documentElement.classList.remove('dark'));
        await expect(p).not.toHaveAttribute('data-context-theme', /.*/);
    });

    test('per-instance data-theme="light" wins over ancestor data-theme="dark"', async ({ page }) => {
        // The host has data-theme="light" inside a wrapper with data-theme="dark"
        // (read via theme-source="closest"). The per-instance rule is declared after
        // the data-context-theme rule, so the host renders light. If the precedence
        // is wrong, this picker renders dark.
        const p = picker(page, 'ms-precedence-light');
        const lum = await inputBgLuminance(p);
        expect(lum, `input bg luminance was ${lum.toFixed(3)} — expected light (> 0.8)`).toBeGreaterThan(0.8);
    });

    test('hover contrast stays AA on the per-instance dark picker', async ({ page }) => {
        // Once the dark theme is applied, the hover state must still meet WCAG-AA
        // contrast just like in the page-color-scheme dark tests above.
        const p = picker(page, 'ms-instance-dark');
        await input(p).click();
        await expect(p.locator('.ms__dropdown')).toBeVisible();

        const firstOption = options(p).first();
        await firstOption.hover();

        const ratio = await getRenderedContrast(firstOption);
        expect(ratio, `hover contrast was ${ratio.toFixed(2)}:1 — needs at least 3:1`).toBeGreaterThanOrEqual(3);
    });
});

test.describe('focus marks (base-css-variables 2.3.0 focus color)', () => {
    // A navy accent on a dark page: the raw accent is ~1.4:1 on the field — the focus marks must use
    // --ms-focus-color (the accent lifted just far enough for 3:1), never the raw accent.
    async function contrastOn(p: Locator, selector: string, prop: string): Promise<number> {
        return p.evaluate((host: HTMLElement, [sel, cssProp]) => {
            const el = host.shadowRoot!.querySelector(sel) as HTMLElement;
            // Resolve a colour on a probe inside the shadow root (light-dark() and var() resolve there), as sRGB
            // channels 0..1 — not through a canvas: Firefox's canvas misreads `color(srgb …)` / `light-dark()`.
            const toRgb = (c: string) => {
                const probe = document.createElement('i');
                probe.style.color = `color(from ${c} srgb r g b)`;
                host.shadowRoot!.append(probe);
                const value = getComputedStyle(probe).color;
                probe.remove();
                const m = value.match(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/);
                if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
                const n = value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
                return n.map((v) => v / 255);
            };
            const lum = (rgb: number[]) => {
                const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const mark = lum(toRgb(getComputedStyle(el).getPropertyValue(cssProp)));
            const bg = lum(toRgb('var(--ms-main-bg)'));
            return (Math.max(mark, bg) + 0.05) / (Math.min(mark, bg) + 0.05);
        }, [selector, prop] as const);
    }

    test('a navy accent: the field border and the focused option ring are lifted to 3:1', async ({ page }) => {
        const p = picker(page, 'ms-dark-auto');
        await p.evaluate((el: HTMLElement) => el.style.setProperty('--ms-accent-color', '#1e3a8a'));
        await input(p).focus();
        await page.keyboard.press('ArrowDown');
        await expect(p.locator('.ms__option--focused')).toHaveCount(1);
        // Polled: the field border transitions (--ms-transition-normal), so a loaded run can read it mid-way.
        await expect.poll(() => contrastOn(p, '.ms__input-wrapper', 'border-top-color'), { message: 'field focus border' })
            .toBeGreaterThanOrEqual(3);
        await expect.poll(() => contrastOn(p, '.ms__option--focused', 'outline-color'), { message: 'option focus ring' })
            .toBeGreaterThanOrEqual(3);
        await expect(p.locator('.ms__option--focused')).toHaveCSS('outline-width', '2px');
    });
});
