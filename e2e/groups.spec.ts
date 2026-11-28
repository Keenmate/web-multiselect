import { test, expect, Page, Locator, loadFixture } from './fixtures';

const PAGE = 'groups';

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

test('group-member produces grouped headers + options', async ({ page }) => {
    const p = picker(page, 'grouped');
    await openDropdown(p);

    await expect(p.locator('.ms__group-label')).toHaveCount(2);
    await expect(p.locator('.ms__group-label').first()).toContainText(/Fruits/);
});

test('allow-groups="false" renders a flat list', async ({ page }) => {
    const p = picker(page, 'flat');
    await openDropdown(p);

    await expect(p.locator('.ms__group-label')).toHaveCount(0);
    await expect(p.locator('.ms__option')).toHaveCount(6);
});

test('renderGroupLabelContentCallback overrides label content', async ({ page }) => {
    const p = picker(page, 'custom-label');
    await openDropdown(p);

    // Wait for re-render after callback assignment
    await expect(p.locator('.js-custom-label')).toHaveCount(2);
    await expect(p.locator('.js-custom-label').first()).toContainText('[FRUITS]');
});

test('per-group selected-count chip shows in a plain (non-cascade) grouped list', async ({ page }) => {
    const p = picker(page, 'grouped'); // no group-select-mode → inert headers, no checkbox
    await openDropdown(p);

    const fruits = p.locator('.ms__group-label[data-group="Fruits"]');
    const fruitsCount = fruits.locator('.ms__group-count-text');

    // No checkbox (not cascade) and no chip yet (nothing selected).
    await expect(fruits.locator('.ms__checkbox')).toHaveCount(0);
    await expect(fruitsCount).toHaveCount(0);

    await p.locator('.ms__option[data-value="a1"]').click();
    await expect(fruitsCount).toHaveText('[1]');

    await p.locator('.ms__option[data-value="a2"]').click();
    await expect(fruitsCount).toHaveText('[2]');

    // Still no checkbox — the count is decoupled from cascade.
    await expect(fruits.locator('.ms__checkbox')).toHaveCount(0);

    // Deselecting back to zero removes the chip.
    await p.locator('.ms__option[data-value="a1"]').click();
    await p.locator('.ms__option[data-value="a2"]').click();
    await expect(fruitsCount).toHaveCount(0);
});

test('group header height does not shift when the count chip appears/disappears', async ({ page }) => {
    const p = picker(page, 'grouped');
    await openDropdown(p);

    const fruits = p.locator('.ms__group-label[data-group="Fruits"]');
    const empty = (await fruits.boundingBox())!.height;

    await p.locator('.ms__option[data-value="a1"]').click();
    await expect(fruits.locator('.ms__group-count-text')).toHaveText('[1]'); // chip now shown
    const withChip = (await fruits.boundingBox())!.height;

    // The chip shares the header font size and adds no vertical padding, so the row height holds.
    expect(Math.abs(withChip - empty)).toBeLessThanOrEqual(0.5);

    // …and it returns to the same height when the chip goes away.
    await p.locator('.ms__option[data-value="a1"]').click();
    await expect(fruits.locator('.ms__group-count')).toHaveCount(0);
    expect(Math.abs((await fruits.boundingBox())!.height - empty)).toBeLessThanOrEqual(0.5);
});

test('getCountLabelCallback formats both the in-input counter and the group count (x/y)', async ({ page }) => {
    const p = picker(page, 'group-count-callback'); // getCountLabelCallback = ({ selectedCount, totalCount }) => …
    await openDropdown(p);

    await p.locator('.ms__option[data-value="a1"]').click(); // Apple  (Fruits)
    await p.locator('.ms__option[data-value="a2"]').click(); // Banana (Fruits)

    // Group count: 2 of 3 Fruits — the group's total is its member count.
    await expect(p.locator('.ms__group-label[data-group="Fruits"] .ms__group-count-text')).toHaveText('2/3');
    // In-input counter: 2 of 6 total options — same formatter, whole-list total.
    await expect(p.locator('.ms__counter')).toHaveText('2/6');
});
