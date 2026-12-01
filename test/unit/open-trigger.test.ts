import { describe, it, expect, afterEach } from 'vitest';
import { captureConsole, cleanup, mount, resetPageState } from '@keenmate/web-components-core/testing';
import '../../src/index'; // registers <web-multiselect> (core registerComponent)

/**
 * `openTrigger` / `open-trigger` — what opens the dropdown from the control (`focus` | `typing` | `manual`,
 * the web-daterangepicker values). The row (default, attribute parse, invalid value, live update) and the
 * gesture gating on the inner input. Real-browser coverage (Tab, label click, chevron, fullscreen): e2e/open-trigger.spec.ts.
 */

const ITEMS = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' }
];

let el: any;

const input = (): HTMLInputElement => el.shadowRoot.querySelector('.ms__input') as HTMLInputElement;

async function make(trigger?: string): Promise<void> {
    const attrs: Record<string, string> = { 'value-member': 'value', 'display-value-member': 'label' };
    if (trigger !== undefined) attrs['open-trigger'] = trigger;
    el = await mount('web-multiselect', { attrs, props: { options: ITEMS } });
    await el.whenSettled();
}

function type(text: string): void {
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
}

const press = (): boolean => input().dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
const key = (k: string): KeyboardEvent => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    input().dispatchEvent(e);
    return e;
};

afterEach(() => {
    cleanup();
    resetPageState();
});

describe('openTrigger row', () => {
    it('defaults to focus', async () => {
        await make();
        expect(el.openTrigger).toBe('focus');
    });

    it('parses the attribute', async () => {
        await make('typing');
        expect(el.openTrigger).toBe('typing');
        el.setAttribute('open-trigger', 'manual');
        await el.whenSettled();
        expect(el.openTrigger).toBe('manual');
    });

    it('an invalid value warns and keeps the previous one', async () => {
        await make('manual');
        const log = captureConsole();
        el.setAttribute('open-trigger', 'hover');
        await el.whenSettled();
        expect(el.openTrigger).toBe('manual');
        expect(log.lines('warn').some(l => l.includes('hover'))).toBe(true);
    });

    it('removing the attribute resets it to focus', async () => {
        await make('typing');
        el.removeAttribute('open-trigger');
        await el.whenSettled();
        expect(el.openTrigger).toBe('focus');
    });
});

describe('openTrigger gating', () => {

    it('focus: focus, a press, ArrowDown and typing open', async () => {
        await make('focus');
        input().dispatchEvent(new FocusEvent('focus'));
        expect(el.isOpen).toBe(true);
        el.close();
        press();
        expect(el.isOpen).toBe(true);
        el.close();
        key('ArrowDown');
        expect(el.isOpen).toBe(true);
        el.close();
        type('a');
        expect(el.isOpen).toBe(true);
    });

    it('typing: focus and a press do not open, a typed term does, ArrowDown still does', async () => {
        await make('typing');
        input().dispatchEvent(new FocusEvent('focus'));
        expect(el.isOpen).toBe(false);
        press();
        expect(el.isOpen).toBe(false);
        type('');
        expect(el.isOpen).toBe(false);
        type('b');
        expect(el.isOpen).toBe(true);
        // A press on the input while open doesn't close it (a text-field press: caret).
        press();
        expect(el.isOpen).toBe(true);
        el.close();
        key('ArrowDown');
        expect(el.isOpen).toBe(true);
    });

    it('manual: focus / a press / typing do not open; ↓, Enter and open() do', async () => {
        await make('manual');
        input().dispatchEvent(new FocusEvent('focus'));
        press();
        type('a');
        expect(el.isOpen).toBe(false);
        key('ArrowDown');
        expect(el.isOpen).toBe(true);
        el.close();
        const enter = key('Enter');
        expect(el.isOpen).toBe(true);
        expect(enter.defaultPrevented).toBe(true);
        el.close();
        el.open();
        expect(el.isOpen).toBe(true);
    });

    it('a live switch applies to the next gesture (on: update, no rebuild)', async () => {
        await make('focus');
        const before = input();
        el.openTrigger = 'manual';
        await el.whenSettled();
        expect(input()).toBe(before);
        press();
        expect(el.isOpen).toBe(false);
        el.openTrigger = 'focus';
        await el.whenSettled();
        press();
        expect(el.isOpen).toBe(true);
    });
});
