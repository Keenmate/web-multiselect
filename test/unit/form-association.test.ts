import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, mount, resetPageState, stubElementInternals } from '@keenmate/web-components-core/testing';
import '../../src/index'; // registers <web-multiselect> (core registerComponent)

/**
 * Element-level form association. `<web-multiselect>` is a form-associated custom
 * element (`static formAssociated = true`); core's `BlissElement` exposes the
 * associated <form> via the public `el.form` getter (lazily attaching
 * ElementInternals). This is the surface host frameworks depend on: Phoenix
 * LiveView's `phx-change` delegation resolves the parent form through
 * `event.target.form`, which is `undefined` on a custom element without this
 * getter. See the v2 regression where `internals` went `#private` and the
 * wrapper's `.form` polyfill (reading the old, accidentally-public field) died.
 *
 * A simulated DOM does not wire real form association (`ElementInternals.form` is
 * undefined), and a fake that returns a form would only prove the fake (rulebook
 * C-TE-14) — so `el.form` resolving a real `<form>` (and `event.target.form`) is
 * tested in the browser: `e2e/form.spec.ts`. Here the stub only RECORDS the attach.
 */

let el: any;

afterEach(() => {
    cleanup();
    resetPageState();
});

describe('<web-multiselect> form association', () => {
    it('exposes a public `form` getter (inherited from core)', () => {
        el = document.createElement('web-multiselect');
        expect('form' in el).toBe(true);
        // No form + jsdom's unwired internals → null, but the read must not throw.
        expect(el.form).toBeNull();
    });

    it('does not attach internals itself (core owns the single attachInternals)', async () => {
        el = document.createElement('web-multiselect');
        const internals = stubElementInternals(el);
        await mount(el); // construct + connect (core attaches for :state(ready))
        void el.form;
        void el.form;
        expect(internals.attachCount).toBe(1); // memoized — attached exactly once, by core
    });
});
