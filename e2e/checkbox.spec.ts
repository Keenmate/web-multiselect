import { test, expect, Page, Locator, loadFixture } from './fixtures';

/**
 * The option checkbox is a custom-drawn box (native appearance removed). It reads
 * as a real control via the control-outline colour (--ms-checkbox-border-color, default
 * = --ms-input-border-color, as the contract's --base-checkbox-border-color) rather than the
 * generic --ms-border divider, plus a bold checkmark when checked. Width/colour are themeable
 * via --ms-checkbox-border-width/-color.
 */

const PAGE = 'tree';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

// A leaf row carries the checkbox (branches don't, in this fixture).
const LEAF_CB = '.ms__option[data-path="1.1.1"] .ms__checkbox';

async function openLeafCheckbox(page: Page, id: string): Promise<Locator> {
    const p = picker(page, id);
    await p.locator('.ms__input').click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();
    return p.locator(LEAF_CB);
}

test('unchecked checkbox border is the control outline (--ms-input-border-color)', async ({ page }) => {
    await loadFixture(page, PAGE);
    const cb = await openLeafCheckbox(page, 'tree-sel-member');
    await expect(cb).toHaveCSS('border-top-width', '1px');
    // The open field itself shows the focus border, so resolve the outline token next to the box.
    const outline = await cb.evaluate((el) => {
        const probe = document.createElement('span');
        probe.style.borderTop = '1px solid var(--ms-input-border-color)';
        el.parentElement!.appendChild(probe);
        const c = getComputedStyle(probe).borderTopColor;
        probe.remove();
        return c;
    });
    await expect(cb).toHaveCSS('border-top-color', outline);
});

/**
 * --ms-checkbox-scale (shared --base-checkbox-scale contract) resizes the box via
 * calc, NOT a CSS transform: box-sizing is border-box and the declared size IS the
 * rendered outer size, so width/height/border-width/radius all grow proportionally
 * while the masked ::after tick stays crisp (a transform would promote a compositing
 * layer and pixel-snap the mark off-centre). Defaults: --ms-rem 10px → 1.6rem box
 * (16px), 1px border, 0.3rem radius (3px). See variables.css + options.css comments.
 */
test('default scale renders the baseline box geometry', async ({ page }) => {
    await loadFixture(page, PAGE);
    const cb = await openLeafCheckbox(page, 'tree-sel-member');
    await expect(cb).toHaveCSS('width', '16px');
    await expect(cb).toHaveCSS('height', '16px');
    await expect(cb).toHaveCSS('border-top-left-radius', '3px');
    // box-sizing: border-box is load-bearing — the declared size is the outer size.
    await expect(cb).toHaveCSS('box-sizing', 'border-box');
});

test('--ms-checkbox-scale grows box, border-width and radius proportionally (no transform)', async ({ page }) => {
    await loadFixture(page, PAGE);
    // Set the scale on the host before opening so the first paint already carries it.
    await picker(page, 'tree-sel-member').evaluate((el) => {
        el.style.setProperty('--ms-checkbox-scale', '2');
    });
    const cb = await openLeafCheckbox(page, 'tree-sel-member');

    // 16px × 2 = 32px box; 1px × 2 = 2px border; 3px × 2 = 6px radius.
    await expect(cb).toHaveCSS('width', '32px');
    await expect(cb).toHaveCSS('height', '32px');
    await expect(cb).toHaveCSS('border-top-width', '2px');
    await expect(cb).toHaveCSS('border-top-left-radius', '6px');
    // The box must NOT be scaled via transform (that's the regression this guards).
    await expect(cb).toHaveCSS('transform', 'none');
});
