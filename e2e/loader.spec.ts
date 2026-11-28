import { test, expect, Page, Locator, loadFixture } from './fixtures';

// Shared loader (core SPEC §12.14): every loading state draws through core
// renderLoader() — instance renderLoadingCallback > window.components.renderLoadingCallback
// > the default .ms__loader drawn from the --ms-loader-* tokens.

const PAGE = 'loader';

const picker = (page: Page, id: string): Locator => page.locator(`#${id}`);

async function startSearch(page: Page, term = 'ab'): Promise<Locator> {
    const p = picker(page, 'ms-search');
    await p.locator('.ms__input').click();
    await p.locator('.ms__input').fill(term);
    return p;
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
    await page.waitForFunction(() => customElements.get('web-multiselect'));
});

test('async search draws the default loader with role=status + labels["messages.searching"]', async ({ page }) => {
    const p = await startSearch(page);
    const slot = p.locator('.ms__loader-slot');
    await expect(slot).toHaveAttribute('role', 'status');
    await expect(slot).toHaveAttribute('aria-label', 'Searching…');
    const loader = slot.locator('.ms__loader');
    await expect(loader).toHaveCount(1);
    await expect(loader).toHaveAttribute('aria-hidden', 'true');
    const style = await loader.evaluate((el) => {
        const cs = getComputedStyle(el);
        return {
            anim: cs.animationName,
            mask: cs.maskImage || (cs as any).webkitMaskImage,
            padding: cs.paddingTop,
            minHeight: cs.minHeight,
        };
    });
    expect(style.anim).toBe('ms-loader-spin');
    expect(style.mask).toContain('url(');
    // The spinner is NOT the loading-state container (.ms__loading): no padding / min-height.
    expect(style.padding).toBe('0px');
    expect(['0px', 'auto']).toContain(style.minHeight);
    await expect(p.locator('.ms__loading')).toHaveCount(1);

    await page.evaluate(() => (window as any).fixture.settle());
    await expect(p.locator('.ms__loader')).toHaveCount(0);
    await expect(p.locator('.ms__loading')).toHaveCount(0);
    await expect(p.locator('.ms__option')).toHaveCount(1);
});

test('aria-label is the plain text of an HTML labels["messages.searching"]', async ({ page }) => {
    await page.evaluate(() => {
        (document.getElementById('ms-search') as any).labels = { 'messages.searching': '<b>Hledám</b>…' };
    });
    const p = await startSearch(page);
    await expect(p.locator('.ms__loader-slot')).toHaveAttribute('aria-label', 'Hledám…');
});

test('the page-wide window.components.renderLoadingCallback replaces the default; cleanup runs on remove', async ({ page }) => {
    await page.evaluate(() => {
        (window as any).fixture.ctx = null;
        (window as any).fixture.cleaned = 0;
        (window as any).components.renderLoadingCallback = (ctx: any) => {
            (window as any).fixture.ctx = { component: ctx.component, context: ctx.context, label: ctx.label, isHost: ctx.element.id };
            const dots = document.createElement('span');
            dots.className = 'page-dots';
            ctx.containerElement.appendChild(dots);
            return () => { (window as any).fixture.cleaned++; };
        };
    });
    const p = await startSearch(page);
    await expect(p.locator('.ms__loader-slot .page-dots')).toHaveCount(1);
    await expect(p.locator('.ms__loader')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).fixture.ctx)).toEqual({
        component: 'web-multiselect', context: 'search', label: 'Searching…', isHost: 'ms-search',
    });

    await page.evaluate(() => (window as any).fixture.settle());
    await expect(p.locator('.page-dots')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => (window as any).fixture.cleaned)).toBe(1);
});

test('the instance renderLoadingCallback beats the page hook', async ({ page }) => {
    await page.evaluate(() => {
        (window as any).components.renderLoadingCallback = ({ containerElement }: any) => {
            containerElement.insertAdjacentHTML('beforeend', '<span class="page-dots"></span>');
        };
        (document.getElementById('ms-search') as any).renderLoadingCallback = ({ containerElement }: any) => {
            containerElement.insertAdjacentHTML('beforeend', '<span class="instance-bar"></span>');
        };
    });
    const p = await startSearch(page);
    await expect(p.locator('.ms__loader-slot .instance-bar')).toHaveCount(1);
    await expect(p.locator('.page-dots')).toHaveCount(0);
    await expect(p.locator('.ms__loader')).toHaveCount(0);
});

test('async add-new pending draws the loader (context add-new, labels["messages.addNewPending"])', async ({ page }) => {
    await page.evaluate(() => {
        (window as any).fixture.contexts = [];
        (window as any).components.renderLoadingCallback = (ctx: any) => {
            (window as any).fixture.contexts.push(ctx.context);
        };
    });
    const p = picker(page, 'ms-add');
    await p.locator('.ms__input').click();
    await p.locator('.ms__input').fill('zeta');
    await p.locator('.ms__add-new').click();
    const slot = p.locator('.ms__add-new--loading .ms__loader-slot');
    await expect(slot).toHaveAttribute('role', 'status');
    await expect(slot).toHaveAttribute('aria-label', 'Adding "zeta"…');
    expect(await page.evaluate(() => (window as any).fixture.contexts)).toContain('add-new');

    await page.evaluate(() => (window as any).fixture.settle());
    await expect(p.locator('.ms__add-new--loading')).toHaveCount(0);
});
