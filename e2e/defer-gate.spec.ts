import { test, expect, Page, Locator, loadFixture } from './fixtures';

/**
 * `defer` / `release()` render gate (core BlissElement). While `defer` is present the element builds NO
 * shadow content on upgrade — options, callbacks and listeners are wired first,
 * then the gate is released (imperatively via `release()`, or by removing the
 * attribute) and the picker is built ONCE with everything already applied.
 *
 * The load-bearing case is flash-freedom: a `getCustomStylesCallback` set WHILE
 * deferred must be in effect at the first paint, so the pre-selected badges appear
 * already styled — never with the default badge background for a frame.
 *
 * Fixture: test/defer-gate.html — two deferred multiselects, released two ways.
 */

const PAGE = 'defer-gate';

const control = (page: Page, id: string): Locator => page.locator(`#${id} .ms__input`);
const badge = (page: Page, id: string): Locator => page.locator(`#${id} .ms__badge`).first();
const isReady = (page: Page, id: string): Promise<boolean> =>
    page.locator(`#${id}`).evaluate((el) => (el as unknown as { isReady: boolean }).isReady);

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test('holds the build while deferred — nothing rendered, not ready', async ({ page }) => {
    // The control chrome is not built and core's `ready` attribute is not set.
    await expect(control(page, 'ms-ready')).toHaveCount(0);
    expect(await isReady(page, 'ms-ready')).toBe(false);
    expect(await page.locator('#ms-ready').getAttribute('ready')).toBeNull();
    // No `ready` event has fired yet.
    await expect(page.locator('#ready-count')).toHaveText('0');
});

test('release() builds once, sets the ready attribute, and fires ready exactly once', async ({ page }) => {
    await page.locator('#btn-ready').click();

    await expect(control(page, 'ms-ready')).toBeVisible();
    expect(await isReady(page, 'ms-ready')).toBe(true);
    await expect(page.locator('#ms-ready')).toHaveAttribute('ready', '');
    await expect(page.locator('#ready-count')).toHaveText('1');

    // Idempotent: a second release() neither rebuilds nor re-announces.
    await page.locator('#btn-ready').click();
    await page.waitForTimeout(50); // absence: a second rebuild / ready event would have landed by now
    await expect(page.locator('#ready-count')).toHaveText('1');
});

test('the deferred getCustomStylesCallback is in effect at first paint (no flash)', async ({ page }) => {
    await page.locator('#btn-ready').click();

    // The pre-selected (value) badges render immediately with the custom
    // color wired while deferred — not the default badge background.
    const b = badge(page, 'ms-ready');
    await expect(b).toBeVisible();
    await expect(b).toHaveCSS('background-color', 'rgb(109, 40, 217)');
    // Two initial values → two badges built in the single render.
    await expect(page.locator('#ms-ready .ms__badge')).toHaveCount(2);
});

test('removing the `defer` attribute releases the gate (server-driven path)', async ({ page }) => {
    await expect(control(page, 'ms-attr')).toHaveCount(0);

    await page.locator('#btn-remove').click();

    await expect(control(page, 'ms-attr')).toBeVisible();
    expect(await isReady(page, 'ms-attr')).toBe(true);
    await expect(page.locator('#ms-attr')).toHaveAttribute('ready', '');
});
