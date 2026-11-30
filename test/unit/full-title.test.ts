import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cleanup, mount, resetPageState } from '@keenmate/web-components-core/testing';
import '../../src/index'; // registers <web-multiselect> (core registerComponent)

/**
 * Unit tests for `full-title-member` + `show-badge-full-title`.
 *
 * A "full title" is a fully-qualified label that ships with the data (never
 * computed by the component). When `show-badge-full-title` is on, badges show
 * it instead of the display value, falling back to the display value for
 * options that don't carry one.
 */

const ITEMS = [
    { value: 'apple', label: 'Apple', fullTitle: 'Fruit / Pome fruit / Apple' },
    { value: 'plain', label: 'Plain' } // no fullTitle
];

let el: any;

function badgeTexts(): string[] {
    return Array.from(el.shadowRoot.querySelectorAll('.ms__badge')).map((b: any) =>
        b.textContent.replace(/[×✕�-]\s*$/, '').trim()
    );
}

async function setup(attrs: Record<string, string> = {}) {
    el = await mount('web-multiselect', {
        attrs: { 'value-member': 'value', 'display-value-member': 'label', 'full-title-member': 'fullTitle', ...attrs },
        props: { options: ITEMS },
    });
    el.setSelected(['apple', 'plain']);
}

afterEach(() => {
    cleanup();
    resetPageState();
});

describe('badge full title', () => {
    it('shows the full title on badges when show-badge-full-title is on', async () => {
        await setup({ 'show-badge-full-title': 'true' });
        expect(badgeTexts()).toContain('Fruit / Pome fruit / Apple');
    });

    it('falls back to the display value for options without a full title', async () => {
        await setup({ 'show-badge-full-title': 'true' });
        expect(badgeTexts()).toContain('Plain');
    });

    it('shows the plain display value when the opt-in is off (default)', async () => {
        await setup();
        const texts = badgeTexts();
        expect(texts).toContain('Apple');
        expect(texts).not.toContain('Fruit / Pome fruit / Apple');
    });

    it('lets an explicit getBadgeDisplayCallback win over the full title', async () => {
        el = await mount('web-multiselect', {
            attrs: { 'value-member': 'value', 'display-value-member': 'label', 'full-title-member': 'fullTitle', 'show-badge-full-title': 'true' },
            props: { getBadgeDisplayCallback: ({ option }: any) => `#${option.value}`, options: ITEMS },
        });
        el.setSelected(['apple']);
        expect(badgeTexts()).toContain('#apple');
    });
});
