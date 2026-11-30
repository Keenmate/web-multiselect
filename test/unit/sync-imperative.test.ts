import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, mount, resetPageState } from '@keenmate/web-components-core/testing';
import '../../src/index'; // registers <web-multiselect> (core registerComponent)

/**
 * Regression: the synchronous `el.options = data; el.setSelected(sel)` contract.
 *
 * Under the core async model a loose property write (`el.options = …`) coalesces
 * into a microtask reinit, so the picker still holds the *previous* options when
 * a synchronous imperative method runs on the very next line. That mismatch let
 * `setSelected` see `count` (from the requested values) diverge from the found
 * options — compact/partial badge rendering then dereferenced `selectedOptions[0]`
 * (undefined) and threw, aborting the caller's script.
 *
 * The element's imperative methods now `flush()` any pending write first, so this
 * classic ordering works without an intervening `await el.whenSettled()`.
 */

const ITEMS = [
    { value: 'js', label: 'JavaScript' },
    { value: 'ts', label: 'TypeScript' },
    { value: 'py', label: 'Python' },
    { value: 'go', label: 'Go' }
];

let el: any;
afterEach(() => {
    cleanup();
    resetPageState();
});

async function setup(attrs: Record<string, string> = {}): Promise<any> {
    el = await mount('web-multiselect', { attrs: { 'value-member': 'value', 'display-value-member': 'label', ...attrs } });
    return el;
}

describe('synchronous imperative API after a property write', () => {
    it('setSelected right after options = … applies without awaiting', async () => {
        await setup();
        el.options = ITEMS;
        el.setSelected(['js', 'ts', 'py']); // no await — must not throw
        expect(el.selectedOptions.map((o: any) => o.value)).toEqual(['js', 'ts', 'py']);
    });

    it('compact mode renders the picked option, not undefined (the original crash)', async () => {
        await setup({ 'badges-threshold': '5', 'badges-display-mode': 'compact' });
        el.options = ITEMS;
        el.setSelected(['js', 'ts', 'py']);
        const badges = el.shadowRoot.querySelector('.ms__badges')?.textContent ?? '';
        expect(badges).toContain('JavaScript');
        expect(badges).not.toContain('undefined');
    });

    it('partial mode renders visible badges + a "+N more" badge synchronously', async () => {
        await setup({
            'badges-threshold': '3',
            'badges-threshold-mode': 'partial',
            'max-visible-badge-count': '3'
        });
        el.options = ITEMS;
        el.setSelected(['js', 'ts', 'py', 'go']); // 4 > threshold 3 → partial; 3 visible → "+1 more"
        const badges = el.shadowRoot.querySelector('.ms__badges')?.textContent ?? '';
        expect(badges).toContain('JavaScript');
        expect(badges).toContain('more');
        expect(badges).not.toContain('undefined');
    });

    it('getValue reflects a selection made right after options =', async () => {
        await setup();
        el.options = ITEMS;
        el.setSelected(['py']);
        expect(el.selectedValue).toEqual(['py']);
    });
});
