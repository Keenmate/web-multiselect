import { test, expect, Page, Locator, loadFixture, getRecordedCalls, expectUnchanged } from './fixtures';

const PAGE = 'add-new';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test('Enter on a no-match search term invokes beforeAddCallback and selects the result', async ({ page }) => {
    const p = picker(page, 'adder');
    await p.locator('.ms__input').click();
    await p.locator('.ms__input').fill('Mango'); // no matches in [Apple, Banana]
    await page.keyboard.press('Enter');

    const added = (await getRecordedCalls(page, 'beforeAddCallback')).map((call) => call.args[0]);
    expect(added).toEqual(['Mango']);

    // The new value should now be selected.
    const value = await p.evaluate((el: any) => el.selectedValue);
    expect(value).toEqual(['mango']);
});

test('Enter on a search term that matches does NOT invoke beforeAddCallback', async ({ page }) => {
    const p = picker(page, 'adder');
    await p.locator('.ms__input').click();
    await p.locator('.ms__input').fill('Ap'); // matches Apple
    await page.keyboard.press('Enter');

    expect(await expectUnchanged(() => getRecordedCalls(page, 'beforeAddCallback'))).toEqual([]);
});
