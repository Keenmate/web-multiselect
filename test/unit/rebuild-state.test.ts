import { describe, it, expect, afterEach } from 'vitest';
import { afterRemovalCheck, cleanup, mount, nextTask, resetPageState } from '@keenmate/web-components-core/testing';
import '../../src/index'; // registers <web-multiselect> (core registerComponent)

/**
 * The live state across a picker rebuild (a reinit-key change such as `labels`), a DOM move,
 * a removal + re-attach, `destroy()` and a deferred `form.reset()`: the selection is kept
 * (an empty one included), a new default wins, the form never submits stale duplicates.
 */

const ITEMS = [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
    { value: 'c', label: 'C' },
];

let el: any;
let form: HTMLFormElement | undefined;

const formEntries = () => [...new FormData(form!).entries()];
const hiddenInputs = () => el.querySelectorAll('input[type=hidden]').length;

afterEach(() => {
    cleanup();
    resetPageState();
});

describe('hidden form inputs', () => {
    it('a rebuild replaces them — no stale duplicate is submitted', async () => {
        form = document.createElement('form');
        el = await mount('web-multiselect', { attrs: { name: 'f' }, props: { options: ITEMS }, parent: form });

        el.setSelected(['a']);
        el.labels = { 'messages.noResults': 'x' }; // reinit key → the picker is rebuilt
        await nextTask();
        el.setSelected(['b']);

        expect(hiddenInputs()).toBe(1);
        expect(formEntries()).toEqual([['f', '["b"]']]);
    });

    it('destroy() removes them', async () => {
        form = document.createElement('form');
        el = await mount('web-multiselect', { attrs: { name: 'f' }, props: { options: ITEMS }, parent: form });
        el.setSelected(['a']);

        el.destroy();
        expect(hiddenInputs()).toBe(0);
        expect(formEntries()).toEqual([]);
    });
});

describe('selection across a rebuild', () => {
    it('a `value` assigned before connect survives a later rebuild', async () => {
        el = await mount('web-multiselect', { props: { options: ITEMS, value: ['a'] } });
        expect(el.selectedValue).toEqual(['a']);

        el.labels = { 'messages.noResults': 'x' };
        await nextTask();
        expect(el.selectedValue).toEqual(['a']);
    });

    it('a cleared selection stays cleared (the default does not come back)', async () => {
        el = await mount('web-multiselect', { attrs: { value: '["a"]' }, props: { options: ITEMS } });
        expect(el.selectedValue).toEqual(['a']);

        el.controller.clearSelection();
        el.labels = { 'messages.noResults': 'x' };
        await nextTask();
        expect(el.selectedValue).toEqual([]);
    });

    it('a changed default (`value` attribute) wins over the live selection', async () => {
        el = await mount('web-multiselect', { attrs: { value: '["a"]' }, props: { options: ITEMS } });
        el.setSelected(['b']);

        el.setAttribute('value', '["c"]');
        el.labels = { 'messages.noResults': 'x' };
        await nextTask();
        expect(el.selectedValue).toEqual(['c']);
    });

    it('an "add new" option stays selected when the source is re-parsed', async () => {
        el = await mount('web-multiselect', {
            attrs: { 'data-options': JSON.stringify(ITEMS), 'allow-add-new': true },
            props: { beforeAddCallback: ({ value }: { value: string }) => ({ value, label: value.toUpperCase() }) },
        });

        el.isOpen = true;
        el.controller.search('zed');
        el.shadowRoot.querySelector('.ms__input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        await nextTask();
        expect(el.selectedValue).toEqual(['zed']);

        el.labels = { 'messages.noResults': 'x' }; // rebuild re-parses data-options, which lacks "zed"
        await nextTask();
        expect(el.selectedValue).toEqual(['zed']);
        expect(el.selectedOptions[0].label).toBe('ZED');
    });
});

describe('DOM move and removal', () => {
    it('a synchronous move keeps the selection (no rebuild)', async () => {
        const a = await mount('div');
        const b = await mount('div');
        el = await mount('web-multiselect', { props: { options: ITEMS }, parent: a });
        el.setSelected(['b']);
        const input = el.shadowRoot.querySelector('.ms__input');

        b.appendChild(el); // disconnect + connect in the same task
        await afterRemovalCheck();
        expect(el.selectedValue).toEqual(['b']);
        expect(el.shadowRoot.querySelector('.ms__input')).toBe(input); // same picker
    });

    it('a removal holds the selection; re-attaching restores it', async () => {
        el = await mount('web-multiselect', { props: { options: ITEMS } });
        el.setSelected(['c']);

        el.remove();
        await afterRemovalCheck(); // core's removal check → the picker is released
        expect(el.selectedValue).toEqual(['c']);
        expect(el.value).toBe('["c"]');

        document.body.appendChild(el);
        await nextTask();
        expect(el.selectedValue).toEqual(['c']);
    });
});

describe('form.reset() without a built picker', () => {
    it('drops a `value` assigned while deferred — the default lands on release', async () => {
        form = document.createElement('form');
        el = await mount('web-multiselect', { attrs: { defer: true, value: '["a"]' }, props: { options: ITEMS }, parent: form });
        await nextTask(); // held: mount() doesn't wait for the release

        el.value = ['b'];
        el.formResetCallback(); // what form.reset() calls (happy-dom doesn't)
        el.release();
        await nextTask();
        expect(el.selectedValue).toEqual(['a']);
    });
});

describe('single-select', () => {
    it('`el.value` with several values keeps one', async () => {
        el = await mount('web-multiselect', { attrs: { multiple: 'false' }, props: { options: ITEMS } });

        el.value = 'a,b';
        expect(el.selectedOptions.length).toBe(1);
    });
});

describe('`options` follows the source precedence', () => {
    it('an empty `options` falls back to `data-options` (same as a rebuild)', async () => {
        el = await mount('web-multiselect', { attrs: { 'data-options': JSON.stringify(ITEMS) } });
        expect(el.controller.options.length).toBe(3);

        el.options = [];
        await nextTask();
        expect(el.controller.options.length).toBe(3);
    });

    it('declarative <option> children win over an `options` assignment', async () => {
        el = document.createElement('web-multiselect');
        el.innerHTML = '<option value="x">X</option><option value="y">Y</option>';
        await mount(el);
        expect(el.controller.options.length).toBe(2);

        el.options = ITEMS;
        await nextTask();
        expect(el.controller.options.map((o: any) => o.value)).toEqual(['x', 'y']);
    });
});
