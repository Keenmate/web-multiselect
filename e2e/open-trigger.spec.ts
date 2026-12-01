import { test, expect, Page, Locator, loadFixture, expectUnchanged } from './fixtures';

/**
 * `open-trigger` — what opens the dropdown from the control (the web-daterangepicker values):
 *   focus  — Tab / <label> click / a press on the input / chevron / ↓ / Enter / typing all open it (default)
 *   typing — focus and a press on the input don't; a typed term does, and so do the chevron and ↓ / Enter
 *   manual — only deliberate acts: open() and ↓ / Enter (focus / label / click / typing don't; the chevron is hidden)
 *
 * Fixture: test/open-trigger.html — one picker per value (each with a <label for> and a button
 * before it to Tab in from) + a `typing` and a `manual` picker forced into the fullscreen sheet.
 */

const PAGE = 'open-trigger';

const host = (page: Page, id: string): Locator => page.locator(`#${id}`);
const input = (page: Page, id: string): Locator => host(page, id).locator('.ms__input');
const chevron = (page: Page, id: string): Locator => host(page, id).locator('.ms__toggle');
const isOpen = (page: Page, id: string): Promise<boolean> =>
    host(page, id).evaluate((el) => (el as unknown as { isOpen: boolean }).isOpen);

async function expectOpen(page: Page, id: string): Promise<void> {
    await expect.poll(() => isOpen(page, id)).toBe(true);
    await expect(host(page, id).locator('.ms__dropdown')).toBeVisible();
}

async function expectStaysClosed(page: Page, id: string): Promise<void> {
    expect(await expectUnchanged(() => isOpen(page, id))).toBe(false);
}

async function tabInto(page: Page, id: string): Promise<void> {
    await page.locator(`#before-${id.replace('ot-', '')}`).focus();
    await page.keyboard.press('Tab');
    await expect(input(page, id)).toBeFocused();
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test.describe('focus (default)', () => {
    const ID = 'ot-focus';
    test('Tab into the input opens', async ({ page }) => {
        await tabInto(page, ID);
        await expectOpen(page, ID);
    });
    test('a <label> click opens', async ({ page }) => {
        await page.locator('#ot-focus-label').click();
        await expectOpen(page, ID);
    });
    test('a click on the input opens; a second click closes', async ({ page }) => {
        await input(page, ID).click();
        await expectOpen(page, ID);
        await input(page, ID).click();
        await expect.poll(() => isOpen(page, ID)).toBe(false);
    });
    test('ArrowDown on the focused input reopens after Escape', async ({ page }) => {
        await tabInto(page, ID);
        await expectOpen(page, ID);
        await page.keyboard.press('Escape');
        await expect.poll(() => isOpen(page, ID)).toBe(false);
        await page.keyboard.press('ArrowDown');
        await expectOpen(page, ID);
    });
    test('typing reopens after Escape', async ({ page }) => {
        await tabInto(page, ID);
        await page.keyboard.press('Escape');
        await expect.poll(() => isOpen(page, ID)).toBe(false);
        await page.keyboard.type('ch');
        await expectOpen(page, ID);
    });
});

test.describe('typing', () => {
    const ID = 'ot-typing';
    test('Tab into the input does not open', async ({ page }) => {
        await tabInto(page, ID);
        await expectStaysClosed(page, ID);
    });
    test('a <label> click focuses but does not open', async ({ page }) => {
        await page.locator('#ot-typing-label').click();
        await expect(input(page, ID)).toBeFocused();
        await expectStaysClosed(page, ID);
    });
    test('a click on the input focuses but does not open', async ({ page }) => {
        await input(page, ID).click();
        await expect(input(page, ID)).toBeFocused();
        await expectStaysClosed(page, ID);
    });
    test('typing opens with the term searched; a click on the input then keeps it open', async ({ page }) => {
        await tabInto(page, ID);
        await page.keyboard.type('ch');
        await expectOpen(page, ID);
        await expect(host(page, ID).locator('.ms__option:visible')).toHaveCount(1);
        await input(page, ID).click();
        expect(await expectUnchanged(() => isOpen(page, ID))).toBe(true);
    });
    test('ArrowDown opens (an explicit open gesture)', async ({ page }) => {
        await tabInto(page, ID);
        await page.keyboard.press('ArrowDown');
        await expectOpen(page, ID);
    });
    test('the chevron opens', async ({ page }) => {
        await chevron(page, ID).click();
        await expectOpen(page, ID);
    });
    test('open() opens', async ({ page }) => {
        await host(page, ID).evaluate((el) => (el as unknown as { open(): void }).open());
        await expectOpen(page, ID);
    });
});

test.describe('manual', () => {
    const ID = 'ot-manual';
    test('Tab, a label click, a click and typing do not open; the chevron is hidden', async ({ page }) => {
        await expect(chevron(page, ID)).toBeHidden(); // it reads as "click to open" — a click never opens here
        await tabInto(page, ID);
        await page.locator('#ot-manual-label').click();
        await input(page, ID).click();
        await page.keyboard.type('ch');
        await expectStaysClosed(page, ID);
    });
    test('ArrowDown opens (a deliberate act; a keyboard user is never locked out)', async ({ page }) => {
        await tabInto(page, ID);
        await page.keyboard.press('ArrowDown');
        await expectOpen(page, ID);
    });
    test('Enter opens', async ({ page }) => {
        await tabInto(page, ID);
        await page.keyboard.press('Enter');
        await expectOpen(page, ID);
    });
    test('open() from a button opens; Escape closes', async ({ page }) => {
        await page.locator('#btn-open-manual').click();
        await expectOpen(page, ID);
        await input(page, ID).focus();
        await page.keyboard.press('Escape');
        await expect.poll(() => isOpen(page, ID)).toBe(false);
    });
});

test.describe('manual in the fullscreen sheet', () => {
    const ID = 'ot-sheet-manual';
    test('a click and typing do not open; ArrowDown opens the sheet', async ({ page }) => {
        await input(page, ID).click();
        await page.keyboard.type('c');
        await expectStaysClosed(page, ID);
        await page.keyboard.press('ArrowDown');
        await expect.poll(() => isOpen(page, ID)).toBe(true);
        await expect(host(page, ID).locator('.ms__fullscreen-search')).toBeVisible();
    });
    test('Enter opens the sheet', async ({ page }) => {
        await input(page, ID).click();
        await page.keyboard.press('Enter');
        await expect.poll(() => isOpen(page, ID)).toBe(true);
        await expect(host(page, ID).locator('.ms__fullscreen-search')).toBeVisible();
    });
});

test.describe('typing in the fullscreen sheet', () => {
    const ID = 'ot-sheet';
    test('a click does not open; the first typed character opens the sheet and typing continues in its search', async ({ page }) => {
        await input(page, ID).click();
        await expectStaysClosed(page, ID);
        await page.keyboard.type('c');
        await expect.poll(() => isOpen(page, ID)).toBe(true);
        const search = host(page, ID).locator('.ms__fullscreen-search');
        await expect(search).toBeVisible();
        await expect(search).toBeFocused();
        await expect(search).toHaveValue('c');
        await page.keyboard.type('h');
        await expect(search).toHaveValue('ch');
        await expect(host(page, ID).locator('.ms__option:visible')).toHaveCount(1);
    });
});

test('a live switch (focus → manual) applies to the next gesture', async ({ page }) => {
    await expect(chevron(page, 'ot-focus')).toBeVisible();
    await host(page, 'ot-focus').evaluate((el) => el.setAttribute('open-trigger', 'manual'));
    await input(page, 'ot-focus').click();
    await expectStaysClosed(page, 'ot-focus');
    await expect(chevron(page, 'ot-focus')).toBeHidden();
    await host(page, 'ot-focus').evaluate((el) => el.setAttribute('open-trigger', 'typing'));
    await expect(chevron(page, 'ot-focus')).toBeVisible();
});
