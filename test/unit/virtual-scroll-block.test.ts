import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, mount, onCleanup, resetPageState } from '@keenmate/web-components-core/testing';
import { VirtualScroll } from '../../src/virtual-scroll';

/** VirtualScroll.scrollToIndex places the row per `block` — 'end' at the bottom (it used to act as 'start'). */

const ITEM = 30;
const VIEWPORT = 300; // 10 rows visible
let container: HTMLDivElement;

async function make(): Promise<VirtualScroll<number>> {
    container = await mount('div');
    // happy-dom has no layout: give the viewport a height
    Object.defineProperty(container, 'clientHeight', { configurable: true, get: () => VIEWPORT });
    // …and the scroll range the 100-row spacer produces (core's box math clamps to scrollHeight)
    Object.defineProperty(container, 'scrollHeight', { configurable: true, get: () => 100 * ITEM });
    const vs = new VirtualScroll<number>({ container, itemHeight: ITEM, items: Array.from({ length: 100 }, (_, i) => i), renderItem: (i) => `<div>${i}</div>` });
    onCleanup(() => vs.destroy());
    // …and the geometry core's virtual window reads the list top from (the spacer scrolls with the content)
    const spacer = container.querySelector('.km-virtual-spacer') as HTMLElement;
    spacer.getBoundingClientRect = () => ({ top: -container.scrollTop, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: -container.scrollTop, toJSON() {} }) as DOMRect;
    return vs;
}

afterEach(() => {
    cleanup();
    resetPageState();
});

describe('VirtualScroll.scrollToIndex block', () => {
    it('start puts the row at the top', async () => {
        (await make()).scrollToIndex(50, 'start');
        expect(container.scrollTop).toBe(50 * ITEM);
    });

    it('center centres the row', async () => {
        (await make()).scrollToIndex(50, 'center');
        expect(container.scrollTop).toBe(50 * ITEM - (VIEWPORT - ITEM) / 2);
    });

    it('end puts the row at the bottom', async () => {
        (await make()).scrollToIndex(50, 'end');
        expect(container.scrollTop).toBe(51 * ITEM - VIEWPORT);
    });

    it('nearest leaves a visible row alone and moves an off-screen one to the closer edge', async () => {
        const v = await make();
        v.scrollToIndex(50, 'end');
        const before = container.scrollTop;
        v.scrollToIndex(45, 'nearest'); // visible
        expect(container.scrollTop).toBe(before);
        v.scrollToIndex(80, 'nearest'); // below → bottom edge
        expect(container.scrollTop).toBe(81 * ITEM - VIEWPORT);
    });
});
