import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, mount, resetPageState } from '@keenmate/web-components-core/testing';
import '../../src/index'; // registers <web-multiselect> (core registerComponent)

/**
 * `getSelectedDisplayCallback` (renamed from `renderSelectedContentCallback` in 3.0.0-rc05 — it returns
 * plain text that becomes the single-select input's value, rulebook C-CA-35: `get*` = text).
 */

const ITEMS = [
    { value: 'cz', label: 'Czechia', code: 'CZ' },
    { value: 'de', label: 'Germany', code: 'DE' }
];

let el: any;

afterEach(() => {
    cleanup();
    resetPageState();
});

function inputValue(): string {
    return (el.shadowRoot.querySelector('.ms__input') as HTMLInputElement).value;
}

async function setup(configure: (el: any) => void) {
    el = document.createElement('web-multiselect');
    configure(el);
    await mount(el, { attrs: { multiple: 'false', 'value-member': 'value', 'display-value-member': 'label' }, props: { options: ITEMS } });
    el.setSelected(['cz']);
    await el.whenSettled();
}

describe('getSelectedDisplayCallback', () => {
    it('sets the single-select input text from its return value', async () => {
        await setup((e) => { e.getSelectedDisplayCallback = ({ option }: any) => option.code; });
        expect(inputValue()).toBe('CZ');
    });

    it('is a declared input (property round-trips)', async () => {
        const fn = ({ option }: any) => option.code;
        await setup((e) => { e.getSelectedDisplayCallback = fn; });
        expect(el.getSelectedDisplayCallback).toBe(fn);
    });

    it('the old renderSelectedContentCallback name is no longer an input', async () => {
        const ctor = customElements.get('web-multiselect') as any;
        const keys = (ctor.inputs as Array<{ configKey: string }>).map((d) => d.configKey);
        expect(keys).toContain('getSelectedDisplayCallback');
        expect(keys).not.toContain('renderSelectedContentCallback');
        // Assigning the old name is a plain expando: the input shows the display value.
        await setup((e) => { e.renderSelectedContentCallback = ({ option }: any) => option.code; });
        expect(inputValue()).toBe('Czechia');
    });
});
