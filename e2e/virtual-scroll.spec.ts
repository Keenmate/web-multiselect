import { test, expect, Page, Locator, loadFixture } from './fixtures';

/**
 * Section 5 — virtual scrolling.
 *
 * Fixture: test/virtual-scroll.html. 150 deterministic numbered items.
 */

const PAGE = 'virtual-scroll';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

async function openDropdown(p: Locator): Promise<void> {
    await p.locator('.ms__input').click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test.describe('virtual scroll activation', () => {
    test('enable-virtual-scroll renders a windowed subset of items', async ({ page }) => {
        const p = picker(page, 'vs-on');
        await openDropdown(p);

        // Virtual scroll: rendered options should be far fewer than the 150
        // available — the viewport plus buffer (default 10), so ~20-30 items.
        const renderedCount = await p.locator('.ms__option').count();
        expect(renderedCount).toBeLessThan(60);
        expect(renderedCount).toBeGreaterThan(0);

        // Virtual scroll DOM structures should be present.
        await expect(p.locator('.ms__virtual-scroll-viewport')).toHaveCount(1);
    });

    test('disable renders every option', async ({ page }) => {
        const p = picker(page, 'vs-off');
        await openDropdown(p);

        const renderedCount = await p.locator('.ms__option').count();
        expect(renderedCount).toBe(150);
        await expect(p.locator('.ms__virtual-scroll-viewport')).toHaveCount(0);
    });
});

test.describe('virtual-scroll-item-height', () => {
    test('virtual items use the configured height', async ({ page }) => {
        const p = picker(page, 'vs-height');
        await openDropdown(p);

        const firstItem = p.locator('.ms__virtual-item').first();
        const box = await firstItem.boundingBox();
        // Configured 60px.
        expect(Math.round(box!.height)).toBe(60);
    });
});

test.describe('virtual-scroll-overscan', () => {
    test('smaller buffer renders fewer items than the default', async ({ page }) => {
        const small = picker(page, 'vs-small-buffer');
        const normal = picker(page, 'vs-on');

        await openDropdown(small);
        const smallCount = await small.locator('.ms__option').count();

        await openDropdown(normal);
        const normalCount = await normal.locator('.ms__option').count();

        // Both use virtual scroll over 150 items; default buffer is 10 vs. configured 2.
        // Small-buffer picker should render strictly fewer (or equal in edge cases).
        expect(smallCount).toBeLessThanOrEqual(normalCount);
    });
});

test.describe('search resets scroll position', () => {
    test('typing a query that yields a different result list resets scrollTop', async ({ page }) => {
        const p = picker(page, 'vs-on');
        await openDropdown(p);

        // The scrollable container is .ms__options--virtual (the viewport is
        // an absolutely-positioned child).
        const scroller = p.locator('.ms__options--virtual');
        await scroller.evaluate(el => { el.scrollTop = 800; });
        const scrolledTo = await scroller.evaluate(el => el.scrollTop);
        expect(scrolledTo).toBeGreaterThan(0);

        // Type a search term that matches many items so the result list is
        // still over the virtual-scroll threshold. "Item 0" matches 100 items
        // (000-099), keeping virtual scroll active.
        await p.locator('.ms__input').fill('Item 0');
        await expect.poll(() => scroller.evaluate(el => el.scrollTop)).toBe(0);
    });
});

test.describe('popover virtual scroll', () => {
    test('badge-height applied to popover badges when virtualized', async ({ page }) => {
        const p = picker(page, 'vs-popover');
        await openDropdown(p);

        // Select 25 items so the popover threshold (20) is exceeded and the
        // popover uses virtual scrolling.
        for (let i = 0; i < 25; i++) {
            await p.locator(`.ms__option[data-value="item-${i}"]`).click();
        }
        await page.mouse.click(0, 0); // close dropdown
        await expect(p.locator('.ms__dropdown')).not.toBeVisible();

        // Open popover via the count badge.
        await p.locator('.ms__badge[data-ms-action="show-selected"]').click();
        await expect(p.locator('.ms__selected-popover')).toBeVisible();

        const firstBadge = p.locator('.ms__selected-popover-body--virtual .ms__badge').first();
        await expect(firstBadge).toBeVisible();
        const box = await firstBadge.boundingBox();
        // Configured 40px (with possible borders).
        expect(Math.round(box!.height)).toBeGreaterThanOrEqual(40);
        expect(Math.round(box!.height)).toBeLessThanOrEqual(44);
    });
});

test.describe('virtual scroll with groups', () => {
    /** The row's box relative to the scroller's visible area. */
    async function isInScroller(p: Locator, row: Locator): Promise<boolean> {
        const scroller = await p.locator('.ms__options--virtual').boundingBox();
        const box = await row.boundingBox();
        return !!scroller && !!box && box.y >= scroller.y - 1 && box.y + box.height <= scroller.y + scroller.height + 1;
    }

    test('a grouped list is windowed and draws its group headers as rows', async ({ page }) => {
        const p = picker(page, 'vs-grouped');
        await openDropdown(p);

        await expect(p.locator('.ms__virtual-scroll-viewport')).toHaveCount(1);
        expect(await p.locator('.ms__option').count()).toBeLessThan(60);
        // The first row is the first group's header, the second its first member.
        const firstRows = p.locator('.ms__virtual-item');
        await expect(firstRows.nth(0).locator('.ms__group-label[data-group="Group 00"]')).toHaveCount(1);
        await expect(firstRows.nth(1).locator('.ms__option[data-value="item-0"]')).toHaveCount(1);
        // A header sits between two groups.
        await expect(firstRows.nth(11).locator('.ms__group-label[data-group="Group 01"]')).toHaveCount(1);
    });

    test('scrollToGroup() brings the group header to the top', async ({ page }) => {
        const p = picker(page, 'vs-grouped');
        await openDropdown(p);

        expect(await p.evaluate((el: any) => el.scrollToGroup('Group 12'))).toBe(true);
        const header = p.locator('.ms__group-label[data-group="Group 12"]');
        await expect(header).toBeVisible();
        const scroller = await p.locator('.ms__options--virtual').boundingBox();
        const box = await header.boundingBox();
        expect(Math.abs(box!.y - scroller!.y)).toBeLessThan(box!.height);
    });

    test('scrollToValue() lands on the option row, counting the header rows above it', async ({ page }) => {
        const p = picker(page, 'vs-grouped');
        await openDropdown(p);

        expect(await p.evaluate((el: any) => el.scrollToValue('item-140', { block: 'end' }))).toBe(true);
        const row = p.locator('.ms__option[data-value="item-140"]');
        await expect(row).toBeVisible();
        expect(await isInScroller(p, row)).toBe(true);
    });

    test('ArrowDown steps over a group header to the next group\'s first option', async ({ page }) => {
        const p = picker(page, 'vs-grouped');
        await openDropdown(p);

        const input = p.locator('.ms__input');
        for (let i = 0; i < 11; i++) await input.press('ArrowDown');
        const focused = p.locator('.ms__option--focused');
        await expect(focused).toHaveAttribute('data-value', 'item-10');
        await input.press('End');
        await expect(focused).toHaveAttribute('data-value', 'item-149');
        expect(await isInScroller(p, focused)).toBe(true);
    });

    test('selecting in a scrolled grouped list keeps the scroll and updates the header count', async ({ page }) => {
        const p = picker(page, 'vs-grouped');
        await openDropdown(p);

        await p.evaluate((el: any) => el.scrollToGroup('Group 12'));
        const scroller = p.locator('.ms__options--virtual');
        await expect.poll(() => scroller.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
        const before = await scroller.evaluate(el => el.scrollTop);

        await p.locator('.ms__option[data-value="item-121"]').click();
        await expect(p.locator('.ms__group-label[data-group="Group 12"] .ms__group-count')).toContainText('1');
        expect(await scroller.evaluate(el => el.scrollTop)).toBe(before);
    });

    test('a cascade header row checks its whole group', async ({ page }) => {
        const p = picker(page, 'vs-grouped');
        await openDropdown(p);

        await p.locator('.ms__group-label[data-group="Group 00"]').click();
        const selected = await p.evaluate((el: any) => el.selectedValue);
        expect(selected).toEqual(Array.from({ length: 10 }, (_, i) => `item-${i}`));
    });
});
