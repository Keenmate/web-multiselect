import { test, expect, Page, Locator, loadFixture, attachEventRecorder, getRecordedEvents, expectUnchanged, expectConsoleErrors } from './fixtures';

const PAGE = 'form';

function picker(page: Page, id: string): Locator {
    return page.locator(`#${id}`);
}

async function selectAll(p: Locator, ...values: string[]): Promise<void> {
    await p.locator('.ms__input').click();
    for (const v of values) {
        await p.locator(`.ms__option[data-value="${v}"]`).click();
    }
}

test.beforeEach(async ({ page }) => {
    await loadFixture(page, PAGE);
});

test('default JSON format emits a single hidden input with JSON array value', async ({ page }) => {
    const p = picker(page, 'json-form');
    await selectAll(p, 'apple', 'banana');

    // Hidden input is rendered in light DOM (host), not shadow DOM.
    const hidden = page.locator('input[type="hidden"][name="fruits-json"]');
    await expect(hidden).toHaveCount(1);
    expect(await hidden.inputValue()).toBe(JSON.stringify(['apple', 'banana']));
    // no id: two pickers with the same name (or a host whose id is its name) would duplicate it
    expect(await hidden.getAttribute('id')).toBeNull();
});

test('value-format="text" emits comma-separated values', async ({ page }) => {
    const p = picker(page, 'text-form');
    await selectAll(p, 'apple', 'banana');

    const hidden = page.locator('input[type="hidden"][name="fruits-text"]');
    expect(await hidden.inputValue()).toBe('apple,banana');
});

test('value-separator: the initial value is submitted and el.value is exactly what the form submits', async ({ page }) => {
    const read = () => page.evaluate(() => {
        const el = document.getElementById('sep-form') as any;
        const fd = new FormData(document.getElementById('sep-real-form') as HTMLFormElement);
        return { value: el.value, submitted: fd.getAll('fruits-sep'), arr: fd.getAll('fruits-arr-init[]'), arrValue: (document.getElementById('arr-init') as any).value };
    });
    await expect.poll(async () => (await read()).submitted).toEqual(['apple|cherry']);
    expect(await read()).toEqual({ value: 'apple|cherry', submitted: ['apple|cherry'], arr: ['banana', 'cherry'], arrValue: ['banana', 'cherry'] });

    // The setter takes the same form; the selection follows, the `value` attribute stays the default.
    await page.evaluate(() => { (document.getElementById('sep-form') as any).value = 'banana|apple'; });
    const after = await read();
    expect(after.value).toBe('banana|apple');
    expect(after.submitted).toEqual(['banana|apple']);
    expect(await picker(page, 'sep-form').getAttribute('value')).toBe('apple|cherry');

    // Picking adds to the same submitted form.
    await selectAll(picker(page, 'sep-form'), 'cherry');
    expect((await read()).value).toBe('banana|apple|cherry');
});

test('value-format="array" emits multiple hidden inputs with name[]', async ({ page }) => {
    const p = picker(page, 'arr-form');
    await selectAll(p, 'apple', 'banana');

    const hidden = page.locator('input[type="hidden"][name="fruits-arr[]"]');
    await expect(hidden).toHaveCount(2);
    const values = await hidden.evaluateAll((inputs: HTMLInputElement[]) => inputs.map(i => i.value));
    expect(values).toEqual(['apple', 'banana']);
});

test('getValueFormatCallback overrides serialization', async ({ page }) => {
    const p = picker(page, 'custom-fmt');
    await selectAll(p, 'apple', 'banana');

    const hidden = page.locator('input[type="hidden"][name="custom-fmt"]');
    expect(await hidden.inputValue()).toBe('apple|banana');
});

test('throwing getValueFormatCallback: host invalid, submit blocked; novalidate submits empty; recovery', async ({ page, consoleErrors }) => {
    const r = await page.evaluate(async () => {
        const submits: (string | null)[] = [];
        const form = document.createElement('form');
        form.addEventListener('submit', (e) => { e.preventDefault(); submits.push(new FormData(form).get('fmt-err') as string | null); });
        const ms = document.createElement('web-multiselect') as any;
        ms.setAttribute('name', 'fmt-err');
        ms.setAttribute('value-member', 'value');
        ms.setAttribute('display-value-member', 'label');
        ms.options = [{ value: 'apple', label: 'Apple' }, { value: 'banana', label: 'Banana' }];
        ms.defaultValue = ['apple', 'banana'];
        ms.getValueFormatCallback = () => { throw new Error('boom'); };
        let invalids = 0;
        ms.addEventListener('invalid', () => invalids++);
        const errors: { message: string; value: unknown }[] = [];
        ms.addEventListener('value-format-error', (e: CustomEvent) => errors.push({ message: (e.detail.error as Error).message, value: e.detail.value }));
        const btn = document.createElement('button');
        btn.type = 'submit';
        form.append(ms, btn);
        document.body.append(form);
        await ms.whenSettled();

        btn.click();
        const blocked = {
            submits: submits.length, invalids, errors: errors.slice(-1),
            valid: ms.validity.valid, customError: ms.validity.customError,
            message: ms.validationMessage, isInvalid: ms.matches(':invalid'), checkValidity: ms.checkValidity(),
        };

        form.noValidate = true;
        btn.click();
        const novalidate = submits.slice();
        form.noValidate = false;

        ms.getValueFormatCallback = ({ selectedValues }: any) => selectedValues.join('|');
        await ms.whenSettled();
        btn.click();
        const recovered = { submits: submits.slice(novalidate.length), valid: ms.validity.valid, message: ms.validationMessage };
        form.remove();
        return { blocked, novalidate, recovered };
    });

    expect(r.blocked.submits).toBe(0);
    expect(r.blocked.invalids).toBeGreaterThan(0);
    expect(r.blocked.errors).toEqual([{ message: 'boom', value: ['apple', 'banana'] }]);
    expect(r.blocked.valid).toBe(false);
    expect(r.blocked.customError).toBe(true);
    expect(r.blocked.message).toBe('The value could not be formatted.');
    expect(r.blocked.isInvalid).toBe(true);
    expect(r.blocked.checkValidity).toBe(false);
    expect(r.novalidate).toEqual(['']);
    expect(r.recovered).toEqual({ submits: ['apple|banana'], valid: true, message: '' });
    // The callback throws on purpose: the component logs it.
    await expectConsoleErrors(consoleErrors, [/getValueFormatCallback threw/]);
});

test('labels["errors.valueFormat"] sets the validation message', async ({ page, consoleErrors }) => {
    const message = await page.evaluate(async () => {
        const ms = document.createElement('web-multiselect') as any;
        ms.setAttribute('name', 'fmt-err-label');
        ms.labels = { 'errors.valueFormat': 'Nelze naformátovat.' };
        ms.options = [{ value: 'a', label: 'A' }];
        ms.getValueFormatCallback = () => { throw new Error('x'); };
        document.body.append(ms);
        await ms.whenSettled();
        const msg = ms.validationMessage;
        ms.remove();
        return msg;
    });
    expect(message).toBe('Nelze naformátovat.');
    // The callback throws on purpose: the component logs it.
    await expectConsoleErrors(consoleErrors, [/getValueFormatCallback threw/]);
});

test('form.reset() clears a multiselect that has no value', async ({ page }) => {
    const p = picker(page, 'form-in-form');
    await selectAll(p, 'apple');

    const hidden = page.locator('input[type="hidden"][name="form-field"]');
    expect(await hidden.inputValue()).toBe(JSON.stringify(['apple']));

    // Trigger reset programmatically — the visible reset button can be covered
    // by the open dropdown in this fixture, but the form lifecycle is the same.
    await page.evaluate(() => (document.getElementById('real-form') as HTMLFormElement).reset());

    // formResetCallback should have cleared the picker; the hidden input
    // reflects the empty array now.
    expect(await hidden.inputValue()).toBe(JSON.stringify([]));
    expect(await p.evaluate((el: any) => el.selectedValue)).toEqual([]);
});

test('form.reset() restores the value selection; JS selection never rewrites the attribute', async ({ page }) => {
    const p = picker(page, 'form-init');
    const hidden = page.locator('input[type="hidden"][name="init-field"]');
    await expect.poll(() => p.evaluate((el: any) => el.selectedValue)).toEqual(['banana', 'cherry']);

    // User change + JS change: neither touches the `value` attribute.
    await selectAll(p, 'apple');
    await p.evaluate((el: any) => el.setSelected(['apple']));
    expect(await p.getAttribute('value')).toBe('banana,cherry');
    expect(await hidden.inputValue()).toBe(JSON.stringify(['apple']));

    await attachEventRecorder(p, ['change', 'select', 'deselect', 'add', 'open', 'close', 'action']);
    await page.evaluate(() => (document.getElementById('init-form') as HTMLFormElement).reset());
    // Anything deferred (a microtask, a frame) would land within the window.
    const events = await expectUnchanged(async () => (await getRecordedEvents(page, { currentTarget: '#form-init' })).map((event) => event.name));

    expect(await p.evaluate((el: any) => el.selectedValue)).toEqual(['banana', 'cherry']);
    expect(await hidden.inputValue()).toBe(JSON.stringify(['banana', 'cherry']));
    // A reset is not a user action — silent, like a native form.reset() (no event at all).
    expect(events).toEqual([]);
});

test('form.reset() on a single-select restores its initial value', async ({ page }) => {
    const p = picker(page, 'form-init-single');
    await expect.poll(() => p.evaluate((el: any) => el.selectedValue)).toBe('cherry');
    await p.evaluate((el: any) => el.setSelected(['apple']));
    expect(await p.evaluate((el: any) => el.selectedValue)).toBe('apple');

    await page.evaluate(() => (document.getElementById('init-form') as HTMLFormElement).reset());
    expect(await p.evaluate((el: any) => el.selectedValue)).toBe('cherry');
});

test('form.reset() uses an defaultValue set from JS as the default', async ({ page }) => {
    const p = picker(page, 'form-in-form');
    await p.evaluate(async (el: any) => { el.defaultValue = ['cherry']; await el.whenSettled(); });
    await p.evaluate((el: any) => el.setSelected(['apple', 'banana']));

    await page.evaluate(() => (document.getElementById('real-form') as HTMLFormElement).reset());
    expect(await p.evaluate((el: any) => el.selectedValue)).toEqual(['cherry']);
});

// el.form / event.target.form — what host frameworks delegate through (Phoenix LiveView's phx-change resolves the
// owning form from event.target.form). Proven here with a real <form>: a simulated DOM can't wire ElementInternals.form,
// and a fake that returns the form would only prove the fake (rulebook C-TE-14).
test('el.form resolves the owning <form>; outside a form it is null', async ({ page }) => {
    expect(await picker(page, 'sep-form').evaluate((el: any) => el.form?.id ?? null)).toBe('sep-real-form');
    expect(await picker(page, 'json-form').evaluate((el: any) => el.form)).toBeNull();
});

test('a delegated change listener resolves the owning <form> via event.target.form', async ({ page }) => {
    await page.evaluate(() => {
        (window as any).fixture.delegated = [];
        document.body.addEventListener('change', (e) => {
            const target = e.target as any;
            if (target.localName === 'web-multiselect') (window as any).fixture.delegated.push(`${target.id} -> ${target.form?.id ?? null}`);
        });
    });
    await selectAll(picker(page, 'sep-form'), 'banana');
    await expect.poll(() => page.evaluate(() => (window as any).fixture.delegated)).toContain('sep-form -> sep-real-form');
});

// Labels (core SPEC §6.6 "Labels"): a label click on the form-associated host focuses the validity anchor (the
// combobox input) and the host's name (aria-labelledby > aria-label > labels) becomes the input's aria-label.
test.describe('labels', () => {
    /** The deepest focused element, through shadow roots: `<host id> > <class of the inner element>`. */
    async function deepFocus(page: Page): Promise<string | null> {
        return page.evaluate(() => {
            let a: Element | null = document.activeElement;
            let host: Element | null = null;
            while (a?.shadowRoot?.activeElement) { host = a; a = a.shadowRoot.activeElement; }
            return host ? `${host.id} > ${(a as HTMLElement).className.split(' ')[0]}` : null;
        });
    }

    test('a <label for> click focuses the inner input (and, like Tab, opens the dropdown)', async ({ page }) => {
        await page.locator('#lbl-for-label').click();
        await expect.poll(() => deepFocus(page)).toBe('lbl-for > ms__input');
        // focusing the input opens the dropdown — the component's focus behaviour, same as tabbing in
        await expect(picker(page, 'lbl-for').locator('.ms__dropdown')).toBeVisible();
    });

    test('a wrapping <label> click focuses the inner input', async ({ page }) => {
        await page.locator('#lbl-wrap-label').click({ position: { x: 2, y: 2 } });
        await expect.poll(() => deepFocus(page)).toBe('lbl-wrap > ms__input');
    });

    test('the label text is the combobox accessible name', async ({ page }) => {
        await expect(page.getByRole('combobox', { name: 'Favourite fruit', exact: true })).toHaveCount(1);
        await expect(page.getByRole('combobox', { name: 'Wrapped fruit', exact: true })).toHaveCount(1);
    });

    test('a host aria-label names the combobox; an unlabelled one keeps its own name', async ({ page }) => {
        await expect(page.getByRole('combobox', { name: 'Aria fruit', exact: true })).toHaveCount(1);
        const input = picker(page, 'lbl-none').locator('.ms__input');
        await expect(input).not.toHaveAttribute('aria-label');
        await expect(input).toHaveAccessibleName('Search…');
    });

    test('a label change renames it; removing the label gives the input back its own (none)', async ({ page }) => {
        const input = picker(page, 'lbl-for').locator('.ms__input');
        await page.evaluate(() => { document.getElementById('lbl-for-label')!.textContent = 'Renamed fruit'; });
        await input.focus();
        await expect(input).toHaveAttribute('aria-label', 'Renamed fruit');
        await input.blur();
        await page.evaluate(() => document.getElementById('lbl-for-label')!.remove());
        await input.focus();
        await expect(input).not.toHaveAttribute('aria-label');
        await expect(input).toHaveAccessibleName('Search…');
    });

    test('a disabled host: a label click does not focus or open it', async ({ page }) => {
        await page.locator('#lbl-disabled-label').click();
        expect(await expectUnchanged(() => deepFocus(page))).toBeNull();
        await expect(picker(page, 'lbl-disabled').locator('.ms__dropdown')).not.toBeVisible();
    });
});
