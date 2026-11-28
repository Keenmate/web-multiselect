import { test, expect, loadFixture } from './fixtures';

/**
 * The selected-items popover header is translatable via `labels["headers.selectedPopover"]`
 * (property or the `labels` JSON attribute). The `{ctx.count}` placeholder is replaced with
 * the current selection count, so translators control both the wording and the count
 * placement. Reuses the floating-panels fixture, whose `#popover-picker` is count-mode with
 * three pre-selected values.
 */

const PAGE = 'floating-panels';

test('labels["headers.selectedPopover"] translates the header and interpolates {ctx.count}', async ({ page }) => {
    await loadFixture(page, PAGE);
    const p = page.locator('#popover-picker');
    const badge = p.locator('.ms__badge[data-ms-action="show-selected"]');
    const header = p.locator('.ms__selected-popover-header > span');

    // Default (English) header.
    await badge.click();
    await expect(header).toHaveText('Selected Items (3)');
    // Floating popover keeps its compact header — core's sheet chrome is the phone sheet only.
    await expect(p.locator('.ms__selected-popover-close')).not.toHaveClass(/km-sheet-close/);
    // Close via the popover's own ✕ — the open popover covers the counter badge, so a
    // second badge click can't reach it (Chromium's hit-test lets it through; Firefox doesn't).
    await p.locator('.ms__selected-popover-close').click();

    // Translated header — {ctx.count} is substituted; wording and placement are the author's.
    await p.evaluate((el: any) => el.setAttribute('labels', JSON.stringify({ 'headers.selectedPopover': 'Vybrané položky ({ctx.count})' })));
    await badge.click();
    await expect(header).toHaveText('Vybrané položky (3)');
});
