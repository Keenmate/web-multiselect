import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, listen, mount, resetPageState } from '@keenmate/web-components-core/testing';
import '../../src/index'; // registers <web-multiselect> (core registerComponent)
import { parseDefaultValue } from '../../src/converters';

afterEach(() => {
    cleanup();
    resetPageState();
});

/**
 * `value` attribute / `defaultValue` property — the initial selection (native
 * `defaultValue` semantics), parsed per `value-format` (the grammar the control submits).
 */

describe('parseDefaultValue', () => {
    it('json (default): JSON array, JSON scalar, bare-CSV fallback', () => {
        expect(parseDefaultValue('["a","b"]', 'json')).toEqual(['a', 'b']);
        expect(parseDefaultValue('[1,2]', undefined)).toEqual([1, 2]);
        expect(parseDefaultValue('5', 'json')).toEqual([5]);
        expect(parseDefaultValue('a, b', 'json')).toEqual(['a', 'b']);
        expect(parseDefaultValue('a', 'array')).toEqual(['a']);
    });

    it('text: always split on the separator (a JSON-looking value is not decoded)', () => {
        expect(parseDefaultValue('a,b,c', 'text')).toEqual(['a', 'b', 'c']);
        expect(parseDefaultValue('[x]', 'text')).toEqual(['[x]']);
        expect(parseDefaultValue('a | b|c', 'text', '|')).toEqual(['a', 'b', 'c']);
        expect(parseDefaultValue('a,b', 'text', '|')).toEqual(['a,b']);
    });

    it('json fallback splits on the separator too', () => {
        expect(parseDefaultValue('a;b', 'json', ';')).toEqual(['a', 'b']);
    });

    it('arrays pass through; blank / nullish → empty', () => {
        expect(parseDefaultValue(['x', 1], 'text')).toEqual(['x', 1]);
        expect(parseDefaultValue('  ', 'json')).toEqual([]);
        expect(parseDefaultValue(null, 'json')).toEqual([]);
    });
});

describe('<web-multiselect value> → initial selection', () => {
    let el: any;

    const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }];

    it('value attribute (text format) selects on first build; defaultValue property mirrors it', async () => {
        el = await mount('web-multiselect', { attrs: { 'value-format': 'text', value: 'a,c' }, props: { options: OPTIONS } });
        expect(el.selectedValue).toEqual(['a', 'c']);
        expect(el.defaultValue).toBe('a,c');
    });

    it('defaultValue property (array) selects on build', async () => {
        el = await mount('web-multiselect', { props: { options: OPTIONS, defaultValue: ['b'] } });
        expect(el.selectedValue).toEqual(['b']);
    });
});

describe('el.value — the submitted value (get/set)', () => {
    let el: any;

    const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }];

    async function make(attrs: Record<string, string>): Promise<any> {
        el = await mount('web-multiselect', { attrs, props: { options: OPTIONS } });
        return el;
    }
    const hidden = () => Array.from(el.querySelectorAll('input[type=hidden]')) as HTMLInputElement[];

    it('json (default): getter = the JSON array the form submits; setter parses the same', async () => {
        await make({ name: 'f', value: '["a","c"]' });
        expect(el.value).toBe('["a","c"]');
        expect(hidden().map((i) => i.value)).toEqual(['["a","c"]']);
        el.value = '["b"]';
        expect(el.selectedValue).toEqual(['b']);
        expect(el.value).toBe('["b"]');
        expect(el.getAttribute('value')).toBe('["a","c"]'); // the attribute stays defaultValue
    });

    it('text + value-separator: joins / splits on the separator', async () => {
        await make({ name: 'f', 'value-format': 'text', 'value-separator': '|', value: 'a|c' });
        expect(el.selectedValue).toEqual(['a', 'c']);
        expect(el.value).toBe('a|c');
        expect(hidden().map((i) => i.value)).toEqual(['a|c']);
        el.value = 'b|c';
        expect(el.value).toBe('b|c');
    });

    it('text: separator defaults to ","', async () => {
        await make({ 'value-format': 'text', value: 'a,b' });
        expect(el.value).toBe('a,b');
    });

    it('array: getter = one string per name[] field; setter takes an array', async () => {
        await make({ name: 'f', 'value-format': 'array', value: '["a","b"]' });
        expect(el.value).toEqual(['a', 'b']);
        expect(hidden().map((i) => `${i.name}=${i.value}`)).toEqual(['f[]=a', 'f[]=b']);
        el.value = ['c'];
        expect(el.value).toEqual(['c']);
    });

    it('getValueFormatCallback wins (one field, also for array)', async () => {
        el = await mount('web-multiselect', {
            attrs: { name: 'f', 'value-format': 'array' },
            props: { options: OPTIONS, getValueFormatCallback: (ctx: any) => ctx.selectedValues.join('+'), defaultValue: ['a', 'b'] },
        });
        expect(el.value).toBe('a+b');
        expect(hidden().map((i) => `${i.name}=${i.value}`)).toEqual(['f=a+b']);
    });

    it('a throwing getValueFormatCallback: empty string submitted, value-format-error + twin, recovery', async () => {
        el = document.createElement('web-multiselect');
        const boom = new Error('boom');
        const spy = listen(el, 'value-format-error', { shouldRecordOnHandlers: true });
        await mount(el, { attrs: { name: 'f' }, props: { options: OPTIONS, defaultValue: ['a'], getValueFormatCallback: () => { throw boom; } } });
        const twins = () => spy.log.filter((e) => e.kind === 'twin').map((e) => e.detail);
        expect(el.value).toBe('');
        expect(hidden().map((i) => `${i.name}=${i.value}`)).toEqual(['f=']);
        expect(spy.count).toBeGreaterThan(0);
        expect((spy.lastDetail as any).error).toBe(boom);
        expect((spy.lastDetail as any).value).toEqual(['a']);
        expect(twins().at(-1)).toBe(spy.lastDetail);

        // A working callback recovers on the next format.
        const count = spy.count;
        el.getValueFormatCallback = (ctx: any) => ctx.selectedValues.join('+');
        await el.whenSettled();
        el.value = '["a","b"]';
        expect(el.value).toBe('a+b');
        expect(hidden().map((i) => `${i.name}=${i.value}`)).toEqual(['f=a+b']);
        expect(spy.count).toBe(count);
    });

    it('setter is silent (no change event)', async () => {
        await make({});
        const changes = listen(el, 'change');
        el.value = '["a"]';
        expect(el.selectedValue).toEqual(['a']);
        expect(changes.count).toBe(0);
    });

    it('assigned before the build: returned in the submitted form and applied on the first build', async () => {
        el = document.createElement('web-multiselect');
        el.setAttribute('value-format', 'text');
        el.value = 'b,c';
        expect(el.value).toBe('b,c');
        await mount(el, { props: { options: OPTIONS } });
        expect(el.selectedValue).toEqual(['b', 'c']);
        expect(el.value).toBe('b,c');
    });
});

describe('el.options — live after the build (core getLiveValue)', () => {
    let el: any;

    it('returns the assigned array before the build, the live list after', async () => {
        el = document.createElement('web-multiselect');
        const opts = [{ value: 'a', label: 'A' }];
        el.options = opts;
        expect(el.options).toBe(opts);
        await mount(el);
        expect(el.options).toEqual(opts);
        expect(el.options).toBe(el.controller.options);
    });

    it('reflects options fed by data-options (not the property)', async () => {
        el = await mount('web-multiselect', { attrs: { 'data-options': '[{"value":"x","label":"X"}]' } });
        expect(el.options.map((o: any) => o.value)).toEqual(['x']);
    });

    it('a pending write is returned until it lands', async () => {
        el = await mount('web-multiselect', { props: { options: [{ value: 'a', label: 'A' }] } });
        const next = [{ value: 'b', label: 'B' }];
        el.options = next;
        expect(el.options).toBe(next);
        await el.whenSettled();
        expect(el.options.map((o: any) => o.value)).toEqual(['b']);
    });
});
