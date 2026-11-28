import { test, expect, Page, Locator, loadFixture, expectUnchanged, clearRecordings, getRecordedCalls, getRecordedEvents, getRecordedTimeline } from './fixtures';

const PAGE = 'action-buttons';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

async function openDropdown(p: Locator): Promise<void> {
    await p.locator('.ms__input').click();
    await expect(p.locator('.ms__dropdown')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

/** The interaction picker's callbacks and action events, in order: 'before:<action>', 'onClick', 'onAction:<action>', 'event:<action>'. */
async function getInteractionLog(page: Page): Promise<string[]> {
    const timeline = await getRecordedTimeline(page);
    return timeline.flatMap((entry) => {
        if (entry.kind === 'event') return entry.name === 'action' ? [`event:${(entry.detail as any).json.action}`] : [];
        if (entry.name === 'beforeActionCallback') return [`before:${entry.args[0]}`];
        if (entry.name === 'onAction') return [`onAction:${entry.args[0]}`];
        return entry.name === 'onClick' ? ['onClick'] : [];
    });
}

/** What each action event carried (recorded on the interaction picker at dispatch time). */
async function getActionDetails(page: Page): Promise<any[]> {
    return (await getRecordedEvents(page, { name: 'action', currentTarget: '#interaction' })).map((event) => event.detail);
}

test.describe('built-in actions', () => {
    test('string shorthand renders the built-ins with their default (labels) text', async ({ page }) => {
        const p = picker(page, 'builtins');
        await openDropdown(p);
        await expect(p.locator('.ms__action-btn[data-action="select-all"]')).toHaveText('Select all');
        await expect(p.locator('.ms__action-btn[data-action="clear-selection"]')).toHaveText('Clear all');
    });

    test('select-all selects every option', async ({ page }) => {
        const p = picker(page, 'builtins');
        await openDropdown(p);

        await p.locator('.ms__action-btn[data-action="select-all"]').click();

        const values = await p.evaluate((el: any) => el.selectedValue);
        expect(values).toEqual(['item-0', 'item-1', 'item-2', 'item-3', 'item-4', 'item-5', 'item-6', 'item-7']);
    });

    test('clear-selection empties selection', async ({ page }) => {
        const p = picker(page, 'builtins');
        await openDropdown(p);

        await p.locator('.ms__action-btn[data-action="select-all"]').click();
        await p.locator('.ms__action-btn[data-action="clear-selection"]').click();

        expect(await p.evaluate((el: any) => el.selectedValue)).toEqual([]);
    });
});

test.describe('custom action', () => {
    test('onClick fires when clicked', async ({ page }) => {
        const p = picker(page, 'custom');
        await openDropdown(p);

        await p.locator('.ms__action-btn.js-custom').click();
        expect(await getRecordedCalls(page, 'customClick')).toHaveLength(1);
    });
});

test.describe('dynamic visibility / disabled', () => {
    test('getIsVisibleCallback hides the button', async ({ page }) => {
        const p = picker(page, 'dynamic');
        await openDropdown(p);

        // __dynamicVisible defaults to false → hidden
        await expect(p.locator('.ms__action-btn.js-maybe-visible')).toHaveCount(0);
    });

    test('getIsDisabledCallback sets disabled attribute', async ({ page }) => {
        const p = picker(page, 'dynamic');
        await openDropdown(p);

        await expect(p.locator('.ms__action-btn.js-maybe-disabled')).toBeDisabled();
    });
});

test.describe('layout modifiers', () => {
    test('actions-sticky adds the modifier class', async ({ page }) => {
        const p = picker(page, 'sticky');
        await openDropdown(p);

        await expect(p.locator('.ms__actions')).toHaveClass(/ms__actions--sticky/);
    });

    test('actions-layout="wrap" adds the wrap modifier class', async ({ page }) => {
        const p = picker(page, 'wrap');
        await openDropdown(p);

        await expect(p.locator('.ms__actions')).toHaveClass(/ms__actions--wrap/);
    });
});

test.describe('action context', () => {
    test('callbacks receive a typed ctx with live state + a working controller', async ({ page }) => {
        const p = picker(page, 'ctx');
        await openDropdown(p);

        // getTextCallback reads ctx.selectedCount / ctx.optionCount for the label.
        await expect(p.locator('.ms__action-btn[data-action="select-all"]')).toHaveText('Selected 0/8');

        // onClick receives the action detail (ctx + action fields); it snapshots the shape and
        // drives the picker via d.controller.setSelected(..., { notify: true }).
        await p.locator('.ms__action-btn.js-ctx').click();

        const seen = await page.evaluate(() => (window as any).fixture.ctxSeen);
        expect(seen).toMatchObject({
            selectedCount: 0,
            optionCount: 8,
            isOpen: true,
            searchTerm: '',
            action: 'custom',
            id: 'ctx',
            source: 'action-buttons',
            hasController: true,
            elementIsHost: true,
        });
        expect(typeof seen.presentation).toBe('string');

        // The controller mutation applied (notify:true → aggregate change).
        expect(await p.evaluate((el: any) => el.selectedValue)).toEqual(['item-0', 'item-1']);

        // ...and the dynamic label re-computed from the new selection count.
        await expect(p.locator('.ms__action-btn[data-action="select-all"]')).toHaveText('Selected 2/8');
    });
});

test.describe('per-item callbacks fire on bulk operations', () => {
    test('select-all fires onSelect once per newly-selected item', async ({ page }) => {
        const p = picker(page, 'tracker');
        await openDropdown(p);

        await p.locator('.ms__action-btn[data-action="select-all"]').click();

        const selected = (await getRecordedCalls(page, 'trackerSelect')).map((call) => call.args[0]);
        // Assert the payload, not just the fire count — a length-only check passes
        // on 8 `undefined`s, which is exactly how a stale handler signature hides.
        expect([...selected].sort()).toEqual(
            Array.from({ length: 8 }, (_, i) => `item-${i}`).sort()
        );
    });

    test('clear-selection fires onDeselect once per removed item', async ({ page }) => {
        const p = picker(page, 'tracker');
        await openDropdown(p);

        await p.locator('.ms__action-btn[data-action="select-all"]').click();
        // Forget what select-all recorded so we only measure clear-selection's contribution.
        await clearRecordings(page);
        await p.locator('.ms__action-btn[data-action="clear-selection"]').click();

        const deselected = (await getRecordedCalls(page, 'trackerDeselect')).map((call) => call.args[0]);
        expect([...deselected].sort()).toEqual(
            Array.from({ length: 8 }, (_, i) => `item-${i}`).sort()
        );
    });
});

test.describe('base-css-variables 2.0 control tokens', () => {
    test('action buttons take the control outline; the focused input shows the focus halo', async ({ page }) => {
        const p = picker(page, 'builtins');
        await p.evaluate((el) => {
            const s = (el as HTMLElement).style;
            s.setProperty('--base-border-color', 'rgb(9, 9, 9)');
            s.setProperty('--base-input-border-color', 'rgb(1, 2, 3)');
            s.setProperty('--base-input-box-shadow-focus', 'rgb(4, 5, 6) 0px 0px 0px 3px');
        });
        await openDropdown(p);
        const btn = p.locator('.ms__action-btn[data-action="select-all"]');
        await expect.poll(() => btn.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe('rgb(1, 2, 3)');
        const wrapper = p.locator('.ms__input-wrapper');
        await expect.poll(() => wrapper.evaluate((el) => getComputedStyle(el).boxShadow)).toBe('rgb(4, 5, 6) 0px 0px 0px 3px');
    });
});

test.describe('interaction model (core action items)', () => {
    test('items render data-action / data-id, icon, isDanger, isToggled; hidden items are skipped', async ({ page }) => {
        const p = picker(page, 'interaction');
        await openDropdown(p);
        const exportBtn = p.locator('.ms__action-btn[data-action="custom"][data-id="export"]');
        await expect(exportBtn.locator('.ms__action-btn-icon')).toHaveText('⇩');
        await expect(exportBtn.locator('.ms__action-btn-label')).toHaveText('Export');
        await expect(p.locator('.ms__action-btn[data-id="danger"]')).toHaveClass(/ms__action-btn--danger/);
        const active = p.locator('.ms__action-btn[data-id="active"]');
        await expect(active).toHaveClass(/ms__action-btn--toggled/);
        await expect(active).toHaveAttribute('aria-pressed', 'true');
        await expect(p.locator('.ms__action-btn[data-id="hidden"]')).toHaveCount(0);
    });

    test('order: beforeActionCallback → onClick → onAction → action event; detail carries the context', async ({ page }) => {
        const p = picker(page, 'interaction');
        await openDropdown(p);
        await p.locator('.ms__action-btn[data-id="export"]').click();
        await expect.poll(() => getInteractionLog(page)).toEqual(['before:custom', 'onClick', 'onAction:custom', 'event:custom']);
        const [seen] = await getActionDetails(page);
        expect(seen.json).toMatchObject({ action: 'custom', id: 'export', source: 'action-buttons', dataset: {}, selectedCount: 0, optionCount: 8 });
        // controller / element are non-enumerable: present on the detail, absent from JSON.
        expect(seen.hasController).toBe(true);
        expect(seen.elementIsHost).toBe(true);
        expect(seen.json).not.toHaveProperty('controller');
        expect(seen.json).not.toHaveProperty('element');
        expect((await getRecordedEvents(page, 'action'))[0].composed).toBe(false);
    });

    test('a built-in fires the action event AFTER its behaviour ran (the detail snapshot is fresh)', async ({ page }) => {
        const p = picker(page, 'interaction');
        await openDropdown(p);
        await p.locator('.ms__action-btn[data-action="select-all"]').click();
        await expect.poll(async () => (await getActionDetails(page)).length).toBe(1);
        const [seen] = await getActionDetails(page);
        expect(seen.json.action).toBe('select-all');
        expect(seen.selectedAtEvent).toBe(8);
        expect(seen.json.selectedCount).toBe(8);
    });

    test('beforeActionCallback returning false cancels the event and the built-in', async ({ page }) => {
        const p = picker(page, 'interaction');
        await page.evaluate(() => { (window as any).fixture.vetoBuiltIns = true; });
        await openDropdown(p);
        await p.locator('.ms__action-btn[data-action="select-all"]').click();
        // A vetoed action never runs: no onClick, onAction or event after the before-callback.
        expect(await expectUnchanged(() => getInteractionLog(page))).toEqual(['before:select-all']);
        expect(await p.evaluate((el: any) => el.selectedValue)).toEqual([]);
    });

    test('a data-action trigger in option content fires action (source option, the option, dataset) and does not toggle the row', async ({ page }) => {
        const p = picker(page, 'interaction');
        await openDropdown(p);
        await p.locator('.ms__option[data-value="item-2"] .js-row-btn').click();
        await expect.poll(async () => (await getActionDetails(page)).length).toBe(1);
        const [seen] = await getActionDetails(page);
        expect(seen.json).toMatchObject({ action: 'custom', id: 'edit', source: 'option', dataset: { kind: 'row' }, option: { value: 'item-2' } });
        expect(await p.evaluate((el: any) => el.selectedValue)).toEqual([]);
    });

    test('el.controller drives the picker and is the controller on every detail', async ({ page }) => {
        const p = picker(page, 'interaction');
        const result = await p.evaluate((el: any) => {
            el.controller.selectAll();
            const afterAll = el.selectedValue.length;
            el.controller.clearSelection();
            return { afterAll, afterClear: el.selectedValue.length, same: el.controller === el.controller };
        });
        expect(result).toEqual({ afterAll: 8, afterClear: 0, same: true });
    });
});
