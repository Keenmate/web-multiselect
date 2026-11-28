import { test, expect, Page, Locator, loadFixture, expectUnchanged } from './fixtures';

const PAGE = 'search-debounce';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

function calls(page: Page, id: string): Promise<number> {
    return page.evaluate((key) => (window as any).fixture.callCounts[key], id);
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test('without debounce, the searchCallback fires once per keystroke', async ({ page }) => {
    const p = picker(page, 'ms-immediate');
    await p.locator('.ms__input').click();
    // type() dispatches one input event per character.
    await p.locator('.ms__input').type('abc', { delay: 60 });

    await expect.poll(() => calls(page, 'ms-immediate')).toBe(3);
});

test('with search-debounce, a burst of keystrokes collapses into one call', async ({ page }) => {
    const p = picker(page, 'ms-debounced');
    await p.locator('.ms__input').click();
    // 60ms between keystrokes is well under the 300ms debounce window.
    await p.locator('.ms__input').type('abc', { delay: 60 });

    await expect.poll(() => calls(page, 'ms-debounced')).toBe(1);
    // ...and no second call once the debounce window has passed.
    expect(await expectUnchanged(() => calls(page, 'ms-debounced'), { duration: 500 })).toBe(1);
});

test('debounced call uses the latest term (single result for full query)', async ({ page }) => {
    const p = picker(page, 'ms-debounced');
    await p.locator('.ms__input').click();
    await p.locator('.ms__input').type('abc', { delay: 60 });
    const options = p.locator('.ms__option');
    await expect(options).toHaveCount(1);
    await expect(options.first()).toContainText('ABC');
    // A call for a stale term would land after the 300 ms debounce and replace them.
    await expectUnchanged(() => options.allTextContents(), { duration: 500 });
});
