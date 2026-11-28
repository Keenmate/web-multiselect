import { test, expect, Page, Locator, loadFixture, attachEventRecorder, getRecordedEvents } from './fixtures';

/**
 * Section 4 (remaining) — dropdown positioning concerns.
 * The overflow-escape tests live in floating-panels.spec.ts.
 */

const PAGE = 'positioning';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

async function openDropdown(p: Locator): Promise<Locator> {
    await p.locator('.ms__input').click();
    const dropdown = p.locator('.ms__dropdown');
    await expect(dropdown).toBeVisible();
    return dropdown;
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test.describe('default placement', () => {
    test('opens below the input', async ({ page }) => {
        const p = picker(page, 'default-below');
        const dropdown = await openDropdown(p);
        const inputBox = await p.locator('.ms__input').boundingBox();
        const dropdownBox = await dropdown.boundingBox();

        expect(dropdownBox!.y).toBeGreaterThanOrEqual(inputBox!.y + inputBox!.height - 1);
    });

    test('the field → dropdown gap is --base-dropdown-offset (4 by default, follows the host)', async ({ page }) => {
        const p = picker(page, 'default-below');
        const gap = async () => {
            const dropdown = await openDropdown(p);
            const field = (await p.locator('.ms__input-wrapper').boundingBox())!;
            const panel = (await dropdown.boundingBox())!;
            await page.keyboard.press('Escape');
            await expect(dropdown).toBeHidden();
            return panel.y - (field.y + field.height);
        };
        expect(await gap()).toBeCloseTo(4, 0);
        await p.evaluate((el) => (el as HTMLElement).style.setProperty('--base-dropdown-offset', '12px'));
        expect(await gap()).toBeCloseTo(12, 0);
    });
});

test.describe('flip placement', () => {
    test('flips above when there is no room below', async ({ page }) => {
        const p = picker(page, 'flip-above');
        const dropdown = await openDropdown(p);
        const inputBox = await p.locator('.ms__input').boundingBox();
        const dropdownBox = await dropdown.boundingBox();

        // Dropdown should be above the input (its bottom <= input top).
        expect(dropdownBox!.y + dropdownBox!.height).toBeLessThanOrEqual(inputBox!.y + 1);
    });
});

test.describe('width constraints', () => {
    test('dropdown-min-width enforces minimum width', async ({ page }) => {
        const p = picker(page, 'min-width');
        const dropdown = await openDropdown(p);
        const box = await dropdown.boundingBox();
        expect(box!.width).toBeGreaterThanOrEqual(499); // ≈ 500px with sub-pixel
    });

    test('dropdown-max-width enforces maximum width', async ({ page }) => {
        const p = picker(page, 'max-width');
        const dropdown = await openDropdown(p);
        const box = await dropdown.boundingBox();
        // 250 max-width plus the dropdown's 1px border on each side.
        expect(box!.width).toBeLessThanOrEqual(253);
    });

    test('dropdown-width and selected-popover-width size the two panels independently of the input', async ({ page }) => {
        const p = picker(page, 'panel-widths');
        const inputW = (await p.locator('.ms__input').boundingBox())!.width;
        expect(inputW).toBeLessThan(220); // ~180px input, unaffected by the wide panels

        // Options dropdown honours dropdown-width="600px" (not the input width).
        const dropdown = await openDropdown(p);
        expect((await dropdown.boundingBox())!.width).toBeGreaterThanOrEqual(598);

        // Selected-items popover honours selected-popover-width="300px".
        await p.locator('.ms__option').first().click();
        await p.locator('.ms__counter').click();
        const popover = p.locator('.ms__selected-popover');
        await expect(popover).toBeVisible();
        const popW = (await popover.boundingBox())!.width;
        expect(popW).toBeGreaterThanOrEqual(298);
        expect(popW).toBeLessThanOrEqual(304); // 300px + borders — decoupled from the 600px dropdown
    });

    test('a theme-level CSS variable (no attribute) drives the dropdown width', async ({ page }) => {
        // The attributes are sugar over CSS vars; setting the var from the light DOM ("app/theme
        // level") must win over the :host default and size the dropdown — proving the var, not the
        // attribute, is the real knob.
        await page.addStyleTag({ content: `#default-below { --ms-dropdown-width: 30rem; }` });
        const p = picker(page, 'default-below');
        const inputW = (await p.locator('.ms__input').boundingBox())!.width;
        const dropdown = await openDropdown(p);
        const dropW = (await dropdown.boundingBox())!.width;
        expect(dropW).toBeGreaterThanOrEqual(478);   // 30rem = 480px at the page's 16px root
        expect(dropW).toBeGreaterThan(inputW + 100); // decoupled from the input
    });

    test('removing selected-popover-width falls back to the field width', async ({ page }) => {
        const p = picker(page, 'panel-widths');
        // Drop the per-instance override; the attribute handler must clear the inline var so the
        // :host default (var(--_ms-input-current-width)) takes over — the popover then tracks the
        // live field width, same as the dropdown.
        await p.evaluate((el: HTMLElement) => el.removeAttribute('selected-popover-width'));

        await openDropdown(p);
        await p.locator('.ms__option').first().click();
        await p.locator('.ms__counter').click();
        const popover = p.locator('.ms__selected-popover');
        await expect(popover).toBeVisible();
        const popW = (await popover.boundingBox())!.width;
        const fieldW = (await p.locator('.ms__input-wrapper').boundingBox())!.width;
        expect(Math.abs(popW - fieldW)).toBeLessThan(3); // tracks the field width, not a fixed 32rem
    });
});

test.describe('height constraints', () => {
    // Height counterparts to the width levers: both panels clamp to a CSS variable and scroll
    // their overflow. Set the var from the light DOM ("app/theme level") — same knob as widths.
    test('--ms-options-max-height clamps the dropdown and its list scrolls', async ({ page }) => {
        await page.addStyleTag({ content: `#default-below { --ms-options-max-height: 80px; }` });
        const p = picker(page, 'default-below');
        const dropdown = await openDropdown(p);
        // Panel clamped to ~80px (plus its 1px borders).
        expect((await dropdown.boundingBox())!.height).toBeLessThanOrEqual(84);
        // The clamp actually bit: the inner list overflows and scrolls.
        const overflowing = await p.locator('.ms__dropdown-inner').evaluate(
            (el) => el.scrollHeight > el.clientHeight + 1);
        expect(overflowing).toBe(true);
    });

    test('--ms-selected-popover-max-height clamps the selected-items popover', async ({ page }) => {
        await page.addStyleTag({ content: `#panel-widths { --ms-selected-popover-max-height: 70px; }` });
        const p = picker(page, 'panel-widths');
        // Select every option so the popover list overflows the clamp.
        const dropdown = await openDropdown(p);
        const count = await p.locator('.ms__option').count();
        for (let i = 0; i < count; i++) await p.locator('.ms__option').nth(i).click();
        await p.locator('.ms__counter').click();
        const popover = p.locator('.ms__selected-popover');
        await expect(popover).toBeVisible();
        expect((await popover.boundingBox())!.height).toBeLessThanOrEqual(74);
        const overflowing = await p.locator('.ms__selected-popover-body').evaluate(
            (el) => el.scrollHeight > el.clientHeight + 1);
        expect(overflowing).toBe(true);
    });

    test('--ms-selected-popover-body-max-height clamps the inner body independently of the panel', async ({ page }) => {
        // The body has its own inner clamp. With the outer panel left at its roomy default, a small
        // body max-height must bite on the body (scrolls) without collapsing the whole popover.
        await page.addStyleTag({ content: `#panel-widths { --ms-selected-popover-body-max-height: 60px; }` });
        const p = picker(page, 'panel-widths');
        await openDropdown(p);
        const count = await p.locator('.ms__option').count();
        for (let i = 0; i < count; i++) await p.locator('.ms__option').nth(i).click();
        await p.locator('.ms__counter').click();
        const body = p.locator('.ms__selected-popover-body');
        await expect(body).toBeVisible();
        // 60px content clamp + the body's own padding; well under the unclamped ~128px of 4 rows.
        expect((await body.boundingBox())!.height).toBeLessThanOrEqual(82);
        const overflowing = await body.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
        expect(overflowing).toBe(true); // the clamp bit — the body scrolls its overflow
    });

    test('--ms-input-height sizes the control', async ({ page }) => {
        await page.addStyleTag({ content: `#default-below { --ms-input-height: 60px; }` });
        const p = picker(page, 'default-below');
        const h = (await p.locator('.ms__input').boundingBox())!.height;
        expect(h).toBeGreaterThanOrEqual(58);
        expect(h).toBeLessThanOrEqual(62); // border-box: the 60px includes borders
    });
});

test.describe('anchor stability', () => {
    test('dropdown follows the input when ancestor scrolls', async ({ page }) => {
        const p = picker(page, 'anchor-picker');
        const dropdown = await openDropdown(p);

        const inputBoxBefore = await p.locator('.ms__input').boundingBox();
        const dropdownBoxBefore = await dropdown.boundingBox();
        const initialGap = dropdownBoxBefore!.y - inputBoxBefore!.y;

        // Scroll the ancestor.
        await page.locator('#anchor-scroll').evaluate(el => el.scrollTo(0, 200));
        // autoUpdate repositions on a later frame (one frame under load is not guaranteed):
        // wait until the relative offset is back. Either both moved together (dropdown follows
        // input) OR the dropdown closed; we're testing the "follows" path.
        await expect.poll(async () => {
            const inputBoxAfter = await p.locator('.ms__input').boundingBox();
            const dropdownBoxAfter = await dropdown.boundingBox();
            if (!dropdownBoxAfter || !inputBoxAfter) return 0; // closed meanwhile: the accepted path
            return Math.abs(dropdownBoxAfter.y - inputBoxAfter.y - initialGap);
        }).toBeLessThan(8);
    });
});

test.describe('containing-block drift detection', () => {
    // Regression: the drift check compared floating-ui's written left/top against a
    // VIEWPORT rect. When an ancestor the heuristic recognizes (transform/filter/…)
    // anchors the panel, those coordinates are relative to that ancestor's padding
    // box, so the check measured the ancestor's own offset and warned that a
    // perfectly-placed dropdown had "drifted" — telling consumers to fix working CSS.
    test('a transform ancestor anchors the panel without a false drift warning', async ({ page }) => {
        const warnings: string[] = [];
        page.on('console', (m) => {
            if (m.text().includes('away from where the library positioned it')) warnings.push(m.text());
        });
        await loadFixture(page, PAGE); // re-navigate so the listener sees load-time warnings too

        const p = picker(page, 'transform-anchored');
        const dropdown = await openDropdown(p);

        // The panel really is where it belongs: left-aligned with the field (the wrapper
        // shell the panel anchors to), just below it.
        const fieldBox = (await p.locator('.ms__input-wrapper').boundingBox())!;
        const dropBox = (await dropdown.boundingBox())!;
        expect(Math.abs(dropBox.x - fieldBox.x)).toBeLessThan(2);
        expect(dropBox.y - (fieldBox.y + fieldBox.height)).toBeLessThan(12);

        expect(warnings, 'drift warning fired for a correctly-anchored panel').toEqual([]);
    });
});

test.describe('outside-click behavior', () => {
    test('clicking outside closes the dropdown', async ({ page }) => {
        const p = picker(page, 'outside-click');
        const dropdown = await openDropdown(p);

        await page.mouse.click(5, 5); // top-left corner, far from any picker
        await expect(dropdown).not.toBeVisible();
    });
});

// The five length inputs are core `toCssLength()` rows: a number (property) or a bare number
// (attribute) means pixels, an invalid length is refused through core (`input-rejected`, the
// previous value kept), and `null` is refused (no nullable length; `undefined` / removing the
// attribute resets).
test.describe('CSS-length inputs (toCssLength)', () => {
    test('a number means px on both paths', async ({ page }) => {
        const p = picker(page, 'panel-widths');
        const r = await p.evaluate((el: any) => {
            el.dropdownWidth = 420;
            el.setAttribute('selected-popover-width', '250');
            el.maxHeight = 200;
            return { dw: el.dropdownWidth, spw: el.selectedPopoverWidth, mh: el.maxHeight };
        });
        expect(r).toEqual({ dw: '420px', spw: '250px', mh: '200px' });
        await expect.poll(() => p.evaluate((el: HTMLElement) => el.style.getPropertyValue('--ms-dropdown-width'))).toBe('420px');
        const dropdown = await openDropdown(p);
        expect(Math.round((await dropdown.boundingBox())!.width)).toBeGreaterThanOrEqual(418);
    });

    test('an invalid length and null are refused (input-rejected), the previous value kept', async ({ page }) => {
        const p = picker(page, 'panel-widths');
        await attachEventRecorder(p, ['input-rejected']);
        const r = await p.evaluate((el: any) => {
            el.setAttribute('dropdown-min-width', 'wide');
            el.maxHeight = 'tall';
            el.dropdownWidth = null;
            return { dw: el.dropdownWidth, mh: el.maxHeight, minW: el.dropdownMinWidth };
        });
        const rejected = (await getRecordedEvents<{ configKey: string }>(page, 'input-rejected')).map((event) => event.detail.configKey);
        expect(rejected).toEqual(['dropdownMinWidth', 'maxHeight', 'dropdownWidth']);
        expect(r.dw).toBe('600px');
        expect(r.mh).toBe('20rem');
        expect(r.minW).toBeUndefined();
    });

    test('undefined resets to the default', async ({ page }) => {
        const p = picker(page, 'panel-widths');
        const r = await p.evaluate((el: any) => {
            el.maxHeight = '10rem';
            const set = el.maxHeight;
            el.maxHeight = undefined;
            return { set, reset: el.maxHeight };
        });
        expect(r).toEqual({ set: '10rem', reset: '20rem' });
    });
});
