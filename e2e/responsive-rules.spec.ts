import { test, expect, devices, Page, Locator, loadFixture } from './fixtures';

/**
 * Responsive rules (core SPEC §6.7) on web-multiselect.
 *
 * Fixture test/responsive.html sets a PER-TAG rule before the component script loads
 * (`window.components['web-multiselect'].responsive = { device: { mobile: { presentation:
 * 'floating', badgesDisplayMode: 'count' } } }`), so it also covers registerComponent adopting it.
 * `#axes` carries both map axes (breakpoint.mobile → compact, device.mobile → partial);
 * `#old` uses the pre-rc15 device-keyed shape, which core ignores.
 *
 * - phone (Pixel 7 emulation → deviceClass `mobile`): the page rule applies to a bare picker,
 *   an attribute on the element beats it, the instance `responsive` map beats the attribute;
 *   overrides never reflect.
 * - desktop: no `device.desktop` entry → the page rule adds nothing; a narrowed window hits the
 *   `breakpoint` axis (capability over width: the device stays `desktop`).
 */

const PAGE = 'responsive';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

const fullscreen = (p: Locator) => p.locator('.ms__dropdown--fullscreen');
const floatingOpen = (p: Locator) => p.locator('.ms__dropdown--visible:not(.ms__dropdown--fullscreen)');

async function prop(page: Page, id: string, key: string): Promise<unknown> {
    return page.evaluate(async ([id, key]) => {
        const el = document.getElementById(id) as any;
        await el.whenReady();
        await el.whenSettled();
        return el[key];
    }, [id, key] as const);
}

// Pixel 7 without defaultBrowserType (not allowed in a describe group).
const { defaultBrowserType: _ignored, ...PHONE } = devices['Pixel 7'];

test.describe('phone viewport', () => {
    test.skip(({ browserName }) => browserName === 'firefox', 'isMobile unsupported');
    test.use(PHONE);

    test('a per-tag page rule applies to a picker with no own value', async ({ page }) => {
        await loadFixture(page, PAGE);
        expect(await prop(page, 'page', 'presentation')).toBe('floating');
        expect(await prop(page, 'page', 'badgesDisplayMode')).toBe('count');

        // `auto` would open fullscreen on a phone — the rule made it floating.
        const p = picker(page, 'page');
        await p.locator('.ms__input').click();
        await expect(floatingOpen(p)).toBeVisible();
        await expect(fullscreen(p)).toHaveCount(0);

        // Responsive overrides never reflect to attributes.
        await expect(p).not.toHaveAttribute('presentation', 'floating');
        await expect(p).not.toHaveAttribute('badges-display-mode', 'count');
    });

    test('an attribute on the instance beats the page rule', async ({ page }) => {
        await loadFixture(page, PAGE);
        expect(await prop(page, 'attr', 'presentation')).toBe('auto');
        expect(await prop(page, 'attr', 'badgesDisplayMode')).toBe('partial');

        const p = picker(page, 'attr');
        await p.locator('.ms__input').click();
        await expect(fullscreen(p)).toBeVisible();
    });

    test('the instance responsive map beats its own attribute', async ({ page }) => {
        await loadFixture(page, PAGE);
        expect(await prop(page, 'inst', 'presentation')).toBe('fullscreen');
        // keys the instance map does not name still come from the page rule
        expect(await prop(page, 'inst', 'badgesDisplayMode')).toBe('count');
        await expect(picker(page, 'inst')).toHaveAttribute('presentation', 'floating');

        const p = picker(page, 'inst');
        await p.locator('.ms__input').click();
        await expect(fullscreen(p)).toBeVisible();
    });

    test('device axis beats the breakpoint axis on the same key; the old map shape is ignored', async ({ page }) => {
        await loadFixture(page, PAGE);
        // Pixel 7: deviceClass mobile AND breakpoint mobile → device entry wins
        expect(await prop(page, 'axes', 'badgesDisplayMode')).toBe('partial');
        // `{ mobile: … }` (no axis) is ignored → the page rule's `floating` stays
        expect(await prop(page, 'old', 'presentation')).toBe('floating');
    });

    test('a property assignment becomes explicit and beats the page rule', async ({ page }) => {
        await loadFixture(page, PAGE);
        expect(await prop(page, 'page', 'badgesDisplayMode')).toBe('count');
        await page.evaluate(() => { (document.getElementById('page') as any).badgesDisplayMode = 'compact'; });
        expect(await prop(page, 'page', 'badgesDisplayMode')).toBe('compact');
    });
});

test.describe('desktop viewport', () => {
    test('the mobile-only page rule adds nothing', async ({ page }) => {
        await loadFixture(page, PAGE);
        expect(await prop(page, 'page', 'presentation')).toBe('auto');
        expect(await prop(page, 'page', 'badgesDisplayMode')).toBe('badges');
        expect(await prop(page, 'inst', 'presentation')).toBe('floating');
        expect(await prop(page, 'axes', 'badgesDisplayMode')).toBe('badges');
    });

    test('a narrowed desktop window hits the breakpoint axis, not the device axis', async ({ page }) => {
        await page.setViewportSize({ width: 700, height: 800 });
        await loadFixture(page, PAGE);
        await expect.poll(() => prop(page, 'axes', 'badgesDisplayMode')).toBe('compact');
        // device stays desktop → the device.mobile page rule does not apply
        expect(await prop(page, 'page', 'presentation')).toBe('auto');

        // widening across the 768px line flips the breakpoint-only entry off
        await page.setViewportSize({ width: 1280, height: 800 });
        await expect.poll(() => prop(page, 'axes', 'badgesDisplayMode')).toBe('badges');
    });
});

/**
 * The `container` axis — the picker's OWN width (fixture test/container-rule.html). Replaces the removed
 * `collapse-badges-below`: a line of its own is the px key `{"container":{"<360":{"badgesDisplayMode":"count"}}}`
 * (core 1.0.0); the named bucket `narrow` follows the shared line `--base-container-narrow` (read AT the element, so a
 * CSS var moves it). The window never changes, only the frame width.
 */
test.describe('container axis (own width)', () => {
    const CONTAINER_PAGE = 'container-rule';
    const countBadge = (p: Locator) => p.locator('.ms__badges > .ms__badge[data-ms-action="show-selected"]');
    const itemBadges = (p: Locator) => p.locator('.ms__badges > .ms__badge:not([data-ms-action])');
    const setFrame = (page: Page, id: string, width: number) =>
        page.evaluate(([id, width]) => { document.getElementById(id)!.style.width = `${width}px`; }, [id, width] as const);

    test('a line of its own, the px key "<360": count below it, badges above, live', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await loadFixture(page, CONTAINER_PAGE);
        const p = picker(page, 'custom');

        // 600px frame: wide → the base mode (badges)
        expect(await prop(page, 'custom', 'badgesDisplayMode')).toBe('badges');
        await expect(itemBadges(p)).toHaveCount(3);

        // 400px: under the default 480 line but above the element's own 360 px key → still badges
        await setFrame(page, 'custom-frame', 400);
        await page.waitForTimeout(150);
        expect(await prop(page, 'custom', 'badgesDisplayMode')).toBe('badges');

        // 300px: narrow at the element → count
        await setFrame(page, 'custom-frame', 300);
        await expect.poll(() => prop(page, 'custom', 'badgesDisplayMode')).toBe('count');
        await expect(countBadge(p)).toHaveCount(1);
        await expect(countBadge(p)).toContainText(/3/);
        await expect(p).not.toHaveAttribute('badges-display-mode', 'count');

        // widen back → the base mode returns
        await setFrame(page, 'custom-frame', 600);
        await expect.poll(() => prop(page, 'custom', 'badgesDisplayMode')).toBe('badges');
        await expect(itemBadges(p)).toHaveCount(3);
    });

    test('the shared line moved by CSS var (--base-container-narrow: 360px + narrow): count below it, badges above', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await loadFixture(page, CONTAINER_PAGE);
        const p = picker(page, 'cssvar');

        // 600px frame: wide → the base mode (badges)
        expect(await prop(page, 'cssvar', 'badgesDisplayMode')).toBe('badges');
        await expect(itemBadges(p)).toHaveCount(3);

        // 400px: under the default 480 line but above the line moved to 360 at the element → still badges
        await setFrame(page, 'cssvar-frame', 400);
        await page.waitForTimeout(150);
        expect(await prop(page, 'cssvar', 'badgesDisplayMode')).toBe('badges');

        // 300px: narrow at the element → count
        await setFrame(page, 'cssvar-frame', 300);
        await expect.poll(() => prop(page, 'cssvar', 'badgesDisplayMode')).toBe('count');
        await expect(countBadge(p)).toHaveCount(1);
        await expect(countBadge(p)).toContainText(/3/);
        await expect(p).not.toHaveAttribute('badges-display-mode', 'count');

        // widen back → the base mode returns
        await setFrame(page, 'cssvar-frame', 600);
        await expect.poll(() => prop(page, 'cssvar', 'badgesDisplayMode')).toBe('badges');
        await expect(itemBadges(p)).toHaveCount(3);
    });

    test('the default 480px line; widening restores the configured (non-default) mode', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await loadFixture(page, CONTAINER_PAGE);
        expect(await prop(page, 'default', 'badgesDisplayMode')).toBe('partial');

        await setFrame(page, 'default-frame', 400);
        await expect.poll(() => prop(page, 'default', 'badgesDisplayMode')).toBe('count');
        await expect(countBadge(picker(page, 'default'))).toHaveCount(1);

        await setFrame(page, 'default-frame', 600);
        await expect.poll(() => prop(page, 'default', 'badgesDisplayMode')).toBe('partial');
        await expect(picker(page, 'default')).toHaveAttribute('badges-display-mode', 'partial');
    });
});
