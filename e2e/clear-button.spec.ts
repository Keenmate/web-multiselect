import { test, expect, Page, Locator, loadFixture, attachEventRecorder, getRecordedEvents } from './fixtures';

/**
 * Inline clear (✕) button — opt-in via `show-clear`.
 *
 * It wipes the whole selection, shows only while something is selected, fires a
 * single `change`, and refocuses the input. Not rendered at all without the
 * attribute.
 *
 * Fixture: test/clear-button.html — a multi-select and a single-select with
 * `show-clear`, plus a control without it. Each pre-loaded with three fruits.
 */

const PAGE = 'clear-button';

const picker = (page: Page, id: string): Locator => page.locator(`#${id}`);
const clearBtn = (p: Locator): Locator => p.locator('.ms__input-clear');

async function openDropdown(p: Locator): Promise<void> {
    await p.locator('.ms__input').click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();
}

const optionByValue = (p: Locator, value: string): Locator =>
    p.locator(`.ms__option[data-value="${value}"]`);

const getValue = (p: Locator): Promise<unknown> => p.evaluate((el: any) => el.selectedValue);

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test('hidden until something is selected, then appears', async ({ page }) => {
    const p = picker(page, 'ms-clear');
    await expect(clearBtn(p)).toBeHidden();

    await openDropdown(p);
    await optionByValue(p, 'apple').click();
    await expect(clearBtn(p)).toBeVisible();
});

test('clicking ✕ wipes the whole selection and hides again', async ({ page }) => {
    const p = picker(page, 'ms-clear');
    await openDropdown(p);
    await optionByValue(p, 'apple').click();
    await optionByValue(p, 'cherry').click();
    expect(await getValue(p)).toEqual(['apple', 'cherry']);

    await clearBtn(p).click();
    expect(await getValue(p)).toEqual([]);
    await expect(clearBtn(p)).toBeHidden();
});

test('clicking ✕ fires a single change event', async ({ page }) => {
    const p = picker(page, 'ms-clear');
    await openDropdown(p);
    await optionByValue(p, 'apple').click();

    await attachEventRecorder(p, ['change']);
    await clearBtn(p).click();
    expect(await getRecordedEvents(page, 'change')).toHaveLength(1);
});

test('✕ does not open the dropdown when clearing with it closed', async ({ page }) => {
    const p = picker(page, 'ms-clear');
    await openDropdown(p);
    await optionByValue(p, 'apple').click();
    // Close the dropdown, leaving the selection in place and the ✕ visible.
    await p.locator('.ms__input').click();
    await expect(p.locator('.ms__dropdown')).toBeHidden();
    await expect(clearBtn(p)).toBeVisible();

    await clearBtn(p).click();
    expect(await getValue(p)).toEqual([]);
    // Clearing must not pop the option list open.
    await expect(p.locator('.ms__dropdown')).toBeHidden();
});

test('✕ closes the selected-items popover if it was open', async ({ page }) => {
    const p = picker(page, 'ms-clear');
    await openDropdown(p);
    await optionByValue(p, 'apple').click();
    await optionByValue(p, 'cherry').click();

    // Open the selected-items popover from the [N] counter.
    await p.locator('.ms__counter').click();
    await expect(p.locator('.ms__selected-popover')).toBeVisible();

    await clearBtn(p).click();
    await expect(p.locator('.ms__selected-popover')).toBeHidden();
    expect(await getValue(p)).toEqual([]);
});

test('single-select: ✕ clears the value and empties the input', async ({ page }) => {
    const p = picker(page, 'ms-clear-single');
    await openDropdown(p);
    await optionByValue(p, 'banana').click();
    expect(await getValue(p)).toBe('banana');
    await expect(clearBtn(p)).toBeVisible();

    await clearBtn(p).click();
    expect(await getValue(p)).toBeNull();
    await expect(clearBtn(p)).toBeHidden();
    await expect(p.locator('.ms__input')).toHaveValue('');
});

test('no ✕ rendered without show-clear even when selected', async ({ page }) => {
    const p = picker(page, 'ms-noclear');
    await openDropdown(p);
    await optionByValue(p, 'apple').click();
    expect(await getValue(p)).toEqual(['apple']);
    await expect(clearBtn(p)).toBeHidden();
});

test('✕ box hugs its glyph (+ a small hover rim) and the glyph matches the toggle chevron', async ({ page }) => {
    const p = picker(page, 'ms-clear-single');
    await openDropdown(p);
    await optionByValue(p, 'banana').click();
    await expect(clearBtn(p)).toBeVisible();

    // Layout sizes (offsetWidth), not bounding boxes: the chevron rotates on open / close, and a
    // mid-transition rotated box reads wider than the glyph.
    const sizes = await p.evaluate((el: HTMLElement) => {
        const root = el.shadowRoot ?? el;
        const w = (sel: string): number => (root.querySelector(sel) as HTMLElement).offsetWidth;
        return { box: w('.ms__input-clear'), glyph: w('.ms__input-clear > *'), toggle: w('.ms__toggle > *') };
    });
    // Default 1.6rem glyph + 0.4rem rim = 20px; the old fixed box was 24px.
    expect(sizes.box).toBeLessThan(24);
    expect(Math.abs(sizes.box - (sizes.glyph + 4))).toBeLessThanOrEqual(1);
    expect(Math.abs(sizes.glyph - sizes.toggle)).toBeLessThanOrEqual(1);
});
