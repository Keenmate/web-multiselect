import { test, expect, Page, Locator, loadFixture, expectUnchanged } from './fixtures';

const PAGE = 'input-overflow';
const LONG = 'Extraordinarily long option label that cannot fit the field';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

/** The visible badge-styled tooltip (the field-text tooltip reuses the badge tooltip look). */
function visibleTooltip(page: Page): Locator {
    return page.locator('.ms__badge-tooltip.ms__badge-tooltip--visible');
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
    await expect(picker(page, 'ov-long').locator('.ms__input')).toHaveValue(LONG);
});

test('clipped field text: ellipsis + hover tooltip with the full text', async ({ page }) => {
    const input = picker(page, 'ov-long').locator('.ms__input');
    const state = await input.evaluate((el: HTMLInputElement) => ({
        textOverflow: getComputedStyle(el).textOverflow,
        isClipped: el.scrollWidth > el.clientWidth + 1
    }));
    expect(state).toEqual({ textOverflow: 'ellipsis', isClipped: true });

    await picker(page, 'ov-long').locator('.ms__input-wrapper').hover();
    await expect(visibleTooltip(page)).toBeVisible({ timeout: 2000 });
    await expect(visibleTooltip(page)).toHaveText(LONG);

    // Moving away hides it.
    await page.mouse.move(0, 0);
    await expect(visibleTooltip(page)).toHaveCount(0);
});

test('fitting field text: no tooltip', async ({ page }) => {
    await picker(page, 'ov-short').locator('.ms__input-wrapper').hover();
    // Past the 300ms show delay, still no tooltip.
    expect(await expectUnchanged(() => visibleTooltip(page).count(), { duration: 600 })).toBe(0);
});

test('widened field: the long text fits, no tooltip', async ({ page }) => {
    await expect(picker(page, 'ov-wide').locator('.ms__input')).toHaveValue(LONG);
    await picker(page, 'ov-wide').locator('.ms__input-wrapper').hover();
    // Past the 300ms show delay, still no tooltip.
    expect(await expectUnchanged(() => visibleTooltip(page).count(), { duration: 600 })).toBe(0);
});

test('widening a clipped field at runtime: no tooltip any more', async ({ page }) => {
    await picker(page, 'ov-long').evaluate((el: HTMLElement) => { el.style.width = '600px'; });
    await picker(page, 'ov-long').locator('.ms__input-wrapper').hover();
    // Past the 300ms show delay, still no tooltip.
    expect(await expectUnchanged(() => visibleTooltip(page).count(), { duration: 600 })).toBe(0);
});

test('focused / open field: the tooltip steps aside', async ({ page }) => {
    const p = picker(page, 'ov-long');
    await p.locator('.ms__input-wrapper').hover();
    await expect(visibleTooltip(page)).toBeVisible({ timeout: 2000 });
    await p.locator('.ms__input').click();
    await expect(p.locator('.ms__option').first()).toBeVisible();
    await expect(visibleTooltip(page)).toHaveCount(0);
});

test('disabled field keeps the tooltip (reading the value)', async ({ page }) => {
    await picker(page, 'ov-disabled').locator('.ms__input-wrapper').hover();
    await expect(visibleTooltip(page)).toBeVisible({ timeout: 2000 });
    await expect(visibleTooltip(page)).toHaveText(LONG);
});

test('clipped count summary (placeholder) shows its full text too', async ({ page }) => {
    const p = picker(page, 'ov-count');
    await expect(p.locator('.ms__input')).toHaveAttribute('placeholder', '2 items picked out of the list');
    await p.locator('.ms__input-wrapper').hover();
    await expect(visibleTooltip(page)).toBeVisible({ timeout: 2000 });
    await expect(visibleTooltip(page)).toHaveText('2 items picked out of the list');
});
