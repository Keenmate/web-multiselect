import { test, expect, Page, Locator, loadFixture } from './fixtures';

const PAGE = 'custom-styles';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

// The custom-styles CSS lands in the replaceable instance slot of the shadow root.
function slotText(p: Locator): Promise<string> {
    return p.evaluate((el) => el.shadowRoot!.querySelector('.ms-custom-styles')?.textContent?.trim() ?? '');
}

// The field border lives on the wrapper shell (the <input> itself is borderless);
// --ms-input-border-color drives its color, mirroring theming.spec.ts.
function borderColor(p: Locator): Promise<string> {
    return p.locator('.ms__input-wrapper').evaluate(el => getComputedStyle(el).borderTopColor);
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

// Border color transitions over 0.15s, so poll rather than reading a single frame.
test('custom-styles attribute injects the CSS verbatim and it applies', async ({ page }) => {
    const p = picker(page, 'cs-attr');
    expect(await slotText(p)).toBe(':host { --ms-input-border-color: rgb(255, 0, 0); }');
    await expect.poll(() => borderColor(p)).toBe('rgb(255, 0, 0)');
});

test('getCustomStylesCallback wins when both it and the attribute are set', async ({ page }) => {
    const p = picker(page, 'cs-precedence');
    // Green from the callback, not red from the attribute.
    expect(await slotText(p)).toContain('rgb(0, 128, 0)');
    await expect.poll(() => borderColor(p)).toBe('rgb(0, 128, 0)');
});

test('setting custom-styles at runtime applies reactively; removing it clears', async ({ page }) => {
    const p = picker(page, 'cs-reactive');
    const initial = await borderColor(p);
    expect(initial).not.toBe('rgb(255, 0, 0)');

    await p.evaluate(el => el.setAttribute('custom-styles', ':host { --ms-input-border-color: rgb(255, 0, 0); }'));
    await expect.poll(() => borderColor(p)).toBe('rgb(255, 0, 0)');

    await p.evaluate(el => el.removeAttribute('custom-styles'));
    // Slot node is removed when cleared, and the border falls back to the default.
    await expect.poll(() => slotText(p)).toBe('');
    await expect.poll(() => borderColor(p)).toBe(initial);
});

test('the customStyles property reflects and drives the slot', async ({ page }) => {
    const p = picker(page, 'cs-reactive');
    await p.evaluate(el => { (el as any).customStyles = ':host { --ms-input-border-color: rgb(0, 0, 255); }'; });
    await expect.poll(() => borderColor(p)).toBe('rgb(0, 0, 255)');
    expect(await p.evaluate(el => (el as any).customStyles)).toBe(':host { --ms-input-border-color: rgb(0, 0, 255); }');
});

test('page-wide customStyles styles every instance; an instance\'s own CSS overrides it', async ({ page }) => {
    await page.evaluate(() => {
        (window as any).components['web-multiselect'].customStyles = ':host { --ms-input-border-color: rgb(0, 0, 255); }';
    });
    const plain = picker(page, 'cs-reactive');
    // A second instance with no own CSS gets the page layer too.
    await page.evaluate(() => { (document.getElementById('cs-precedence') as any).getCustomStylesCallback = null; });
    const second = picker(page, 'cs-precedence');
    await expect.poll(() => borderColor(plain)).toBe('rgb(0, 0, 255)');
    expect(await plain.evaluate((el) => el.shadowRoot!.querySelector('.ms-custom-styles--page')?.textContent?.trim()))
        .toContain('rgb(0, 0, 255)');
    // cs-precedence still has its red custom-styles attribute, cs-attr too: the instance layer wins.
    await expect.poll(() => borderColor(second)).toBe('rgb(255, 0, 0)');
    await expect.poll(() => borderColor(picker(page, 'cs-attr'))).toBe('rgb(255, 0, 0)');
});

test('an @import is applied in the shadow root and linked once in <head> (fonts register), released when cleared', async ({ page }) => {
    const headLinks = () => page.evaluate(() =>
        Array.from(document.head.querySelectorAll('link[data-km-custom-styles]')).map((l) => new URL((l as HTMLLinkElement).href).pathname));
    expect(await headLinks()).toEqual([]);

    await page.evaluate(() => {
        (window as any).components['web-multiselect'].customStyles = "@import url('/test/custom-styles-import.css');";
    });
    // Every instance imports it; the head gets ONE shared link (core rc20 hoist).
    await expect.poll(headLinks).toEqual(['/test/custom-styles-import.css']);
    await expect.poll(() => borderColor(picker(page, 'cs-reactive'))).toBe('rgb(1, 2, 3)');

    await page.evaluate(() => { (window as any).components['web-multiselect'].customStyles = null; });
    await expect.poll(headLinks).toEqual([]);
});

test('dev-mode lint: custom CSS setting an unknown --ms-* variable warns once, with a suggestion (core lintCssVars)', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', (m) => { if (m.type() === 'warning' && m.text().includes('--ms-input-border-colour')) warnings.push(m.text()); });
    const p = picker(page, 'cs-reactive');
    await p.evaluate(el => el.setAttribute('custom-styles', ':host { --ms-input-border-colour: red; }'));
    await expect.poll(() => warnings.length).toBe(1);
    expect(warnings[0]).toContain('Did you mean');
    expect(warnings[0]).toContain('--ms-input-border-color');
    // A refresh with the same variable doesn't repeat it.
    await p.evaluate(el => el.setAttribute('custom-styles', ':host { --ms-input-border-colour: blue; }'));
    await page.waitForTimeout(100); // absence: a repeated warning would have been logged by now
    expect(warnings.length).toBe(1);
});
