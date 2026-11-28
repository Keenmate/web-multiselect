import { test, expect, Page, Locator, loadFixture, attachEventRecorder, attachCallRecorder, getRecordedTimeline, expectUnchanged } from './fixtures';

/**
 * Imperative open/close API on the element: open() / close() / toggle() and the
 * isOpen property (get + set).
 *
 * The load-bearing case is open() driven from a consumer's OWN button click. The
 * component closes on an outside click via a document-level listener; without a
 * guard, that same click would bubble up right after open() ran and immediately
 * re-close the dropdown. open() arms a one-tick guard so the opening click is not
 * misread as an outside-click (mirrors the internal pointer-open path).
 *
 * Fixture: test/open-close-api.html — one multiselect plus light-DOM buttons that
 * call each method / assign the property.
 */

const PAGE = 'open-close-api';

const dropdown = (page: Page): Locator => page.locator('#ms .ms__dropdown');
const isOpen = (page: Page): Promise<boolean> =>
    page.locator('#ms').evaluate((el) => (el as unknown as { isOpen: boolean }).isOpen);

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test('open() from a button click opens and stays open', async ({ page }) => {
    await page.locator('#btn-open').click();
    await expect(dropdown(page)).toBeVisible();

    // Let the click fully settle — the regression closed it on the trailing
    // document click a tick later.
    // The trailing document click must not close it.
    expect(await expectUnchanged(() => isOpen(page))).toBe(true);
    await expect(dropdown(page)).toBeVisible();
});

test('close() from a button click closes', async ({ page }) => {
    await page.locator('#btn-open').click();
    await expect(dropdown(page)).toBeVisible();

    await page.locator('#btn-close').click();
    await expect(dropdown(page)).toBeHidden();
    expect(await isOpen(page)).toBe(false);
});

test('toggle() flips the dropdown open then closed', async ({ page }) => {
    await page.locator('#btn-toggle').click();
    await expect(dropdown(page)).toBeVisible();

    await page.locator('#btn-toggle').click();
    await expect(dropdown(page)).toBeHidden();
});

test('scrollToIndex from a button click re-drives the open panel without closing it', async ({ page }) => {
    await page.locator('#btn-open').click();
    await expect(dropdown(page)).toBeVisible();

    // Repeat-click an EXTERNAL control that re-drives the already-open dropdown. The
    // regression: open() no-ops when already open, so its guard didn't arm and the
    // scroll command's own click bubbled to the outside-click listener and closed the
    // panel — the "every second click closes it" symptom. scrollTo* now arms the guard.
    for (let i = 0; i < 4; i++) {
        await page.locator('#btn-scroll').click();
        expect(await expectUnchanged(() => isOpen(page), { duration: 100 })).toBe(true); // no outside-click close
        await expect(dropdown(page)).toBeVisible();
    }
    expect(await isOpen(page)).toBe(true);
});

test('isOpen property setter opens and closes', async ({ page }) => {
    await page.locator('#btn-prop-open').click();
    await expect(dropdown(page)).toBeVisible();
    expect(await isOpen(page)).toBe(true);

    await page.locator('#btn-prop-close').click();
    await expect(dropdown(page)).toBeHidden();
    expect(await isOpen(page)).toBe(false);
});

test('open / close events (+ onOpen / onClose twins) fire once per transition', async ({ page }) => {
    const ms = page.locator('#ms');
    // The detail's controller doesn't survive serializing it — record what the test reads.
    await attachEventRecorder(ms, ['open', 'close'], {
        mapDetail: (detail: any) => ({ hasController: !!detail.controller, presentation: detail.presentation }),
    });
    await attachCallRecorder(ms, 'onOpen');
    await attachCallRecorder(ms, 'onClose');
    await page.locator('#btn-open').click();
    await expect(dropdown(page)).toBeVisible();
    await page.locator('#btn-open').click(); // already open: no second event
    await page.locator('#btn-close').click();
    await expect(dropdown(page)).toBeHidden();
    await page.locator('#btn-close').click(); // already closed: no second event
    const timeline = (await getRecordedTimeline(page)).map((entry) =>
        entry.kind === 'call' ? [entry.name]
            : entry.name === 'open' ? [entry.name, (entry.detail as any).hasController, (entry.detail as any).presentation]
            : [entry.name, (entry.detail as any).hasController]);
    expect(timeline).toEqual([
        ['onOpen'], ['open', true, 'floating'], ['onClose'], ['close', true],
    ]);
});

test('showMessage / hideMessage / isMessageShown (element + controller)', async ({ page }) => {
    const ms = page.locator('#ms');
    expect(await ms.evaluate((el: any) => el.isMessageShown)).toBe(false);
    await ms.evaluate((el: any) => el.showMessage('Heads up', { variant: 'warning', autoHideMs: 0 }));
    expect(await ms.evaluate((el: any) => [el.isMessageShown, el.controller.isMessageShown])).toEqual([true, true]);
    await ms.evaluate((el: any) => el.controller.hideMessage());
    expect(await ms.evaluate((el: any) => el.isMessageShown)).toBe(false);
});

test('showMessage announces through core announce(); hideMessage fades it out, then removes it', async ({ page }) => {
    const ms = page.locator('#ms');
    await ms.evaluate((el: any) => el.showMessage('Saved', { variant: 'success', autoHideMs: 0 }));
    await expect(page.locator('[data-km-announcer="polite"]')).toHaveText('Saved');
    await expect(ms.locator('.ms__message')).not.toHaveAttribute('aria-live', /.+/);
    await ms.evaluate((el: any) => el.showMessage('Nope', { variant: 'danger', autoHideMs: 0 }));
    await expect(page.locator('[data-km-announcer="assertive"]')).toHaveText('Nope');
    await ms.evaluate((el: any) => el.hideMessage());
    await expect(ms.locator('.ms__message--closing')).toHaveCount(1);
    await expect(ms.locator('.ms__message')).toHaveCount(0);
});
