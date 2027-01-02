import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { heard } from '@/lib/heard';
import Select from './Select';

/**
 * Several picks as text in a field you type in: the input holds them as a single
 * value is held, typing covers them, and they come back when the search ends.
 */

const SITES = [
    { value: 'lincoln', label: 'Lincoln Middle' },
    { value: 'north', label: 'North High' },
    { value: 'south', label: 'South High' },
    { value: 'river', label: 'Riverside Academy' },
    { value: 'cafe', label: 'Café Prep' },
    { value: 'oak', label: 'Oak Elementary' },
];
const TWO = ['lincoln', 'north'];
const FIVE = ['lincoln', 'north', 'south', 'river', 'cafe'];
const textOf = (values) => values.map((v) => SITES.find((site) => site.value === v).label).join(', ');

const field = () => screen.getByRole('combobox', { name: 'Sites' });
const setup = (props) => {
    const onValueChange = vi.fn();
    render(
        <>
            <Select label="Sites" multiple displayMode="text" options={SITES} onValueChange={onValueChange} {...props} />
            <button type="button">Next</button>
        </>,
    );
    return { user: userEvent.setup(), onValueChange };
};

/** What a field with something to clear says after its own description. */
const CLEAR_HINT = 'Press Delete to clear.';

describe.each([['two', TWO], ['five', FIVE]])('Select, %s picks as text in a field you type in', (_, picks) => {
    const all = textOf(picks);

    it('shows them at rest, as the field you only pick from does', () => {
        setup({ defaultValue: picks });
        expect(field()).toHaveValue(all);
        expect(field()).toHaveAccessibleDescription(CLEAR_HINT);
    });

    it('hides them behind the typed word, and still tells a screen reader', async () => {
        const { user } = setup({ defaultValue: picks, caption: 'Pick your sites' });
        await user.click(field());
        expect([field().selectionStart, field().selectionEnd]).toEqual([0, all.length]);
        await user.keyboard('oak');
        expect(field()).toHaveValue('oak');
        expect(field().selectionStart).toBe(3);
        expect(field()).toHaveAccessibleDescription(`${all} Pick your sites ${CLEAR_HINT}`);
        expect(screen.getAllByRole('option').map((row) => row.textContent)).toEqual(['Oak Elementary']);
    });

    it('brings them back after a pick, and the next word starts afresh', async () => {
        const { user, onValueChange } = setup({ defaultValue: picks });
        await user.click(field());
        await user.keyboard('oak{Enter}');
        expect(onValueChange).toHaveBeenLastCalledWith([...picks, 'oak'], expect.objectContaining({ reason: 'item-press' }));
        expect(field()).toHaveValue(`${all}, Oak Elementary`);
        await user.keyboard('nor');
        expect(field()).toHaveValue('nor');
    });

    it.each([
        ['Escape', '{Escape}'],
        ['leaving the field', '{Tab}'],
        ['clearing the typed word', '{Backspace}{Backspace}{Backspace}'],
    ])('brings them back on %s, all still picked', async (__, keys) => {
        const { user, onValueChange } = setup({ defaultValue: picks });
        await user.click(field());
        await user.keyboard('oak');
        await user.keyboard(keys);
        await waitFor(() => expect(field()).toHaveValue(all));
        expect(field()).toHaveAccessibleDescription(CLEAR_HINT);
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('takes the last one off with Backspace, and all of them with Clear or Delete', async () => {
        const { user, onValueChange } = setup({ defaultValue: picks });
        await user.click(field());
        await user.keyboard('{Backspace}');
        expect(onValueChange).toHaveBeenLastCalledWith(picks.slice(0, -1), expect.objectContaining({ reason: 'remove-press' }));
        expect(field()).toHaveValue(textOf(picks.slice(0, -1)));
        await waitFor(() => expect(heard()).toContain(`${textOf(picks.slice(-1))} removed`));
        await user.click(screen.getByRole('button', { name: 'Clear sites' }));
        expect(onValueChange).toHaveBeenLastCalledWith([], expect.objectContaining({ reason: 'clear-press' }));
        expect(field()).toHaveValue('');
        expect(field()).toHaveAttribute('placeholder', 'Select...');
    });

    it('shows them when disabled and when read-only, and takes no change', async () => {
        const { user, onValueChange } = setup({ defaultValue: picks, disabled: true });
        expect(field()).toHaveValue(all);
        fireEvent.keyDown(field(), { key: 'Backspace' });
        expect(onValueChange).not.toHaveBeenCalled();
        const readOnly = render(<Select label="Read" readOnly multiple displayMode="text" options={SITES} defaultValue={picks} onValueChange={onValueChange} />);
        const read = readOnly.getByRole('combobox', { name: 'Read' });
        expect(read).toHaveTextContent(all);
        await user.click(read);
        await user.keyboard('oak{Backspace}');
        expect(read).toHaveTextContent(all);
        expect(onValueChange).not.toHaveBeenCalled();
    });
});

describe('Select, picks as text, beside its other props', () => {
    it.each(['{ArrowLeft}', '{Escape}'])('typing replaces the picks wherever the caret is: after %s', async (key) => {
        const { user } = setup({ defaultValue: TWO });
        await user.click(field());
        await user.keyboard(`${key}oak`);
        expect(field()).toHaveValue('oak');
    });

    it('pasting replaces them too', async () => {
        const { user } = setup({ defaultValue: TWO });
        await user.click(field());
        await user.keyboard('{Escape}');
        await user.paste('oak');
        expect(field()).toHaveValue('oak');
    });

    it('never offers to create the picks themselves', async () => {
        const { user } = setup({ defaultValue: TWO, isCreatable: true });
        await user.click(field());
        await screen.findAllByRole('option');
        expect(screen.queryByText(/^Create/)).toBeNull();
        await user.keyboard('Elm');
        expect(await screen.findByText(/^Create/)).toBeInTheDocument();
    });

    it('shows picks held until the list closes', async () => {
        const { user, onValueChange } = setup({ defaultValue: TWO, commitOnClose: true });
        await user.click(field());
        await user.keyboard('{Backspace}');
        expect(field()).toHaveValue('Lincoln Middle');
        expect(onValueChange).not.toHaveBeenCalled();
        await user.keyboard('{Escape}');
        expect(onValueChange).toHaveBeenCalledWith(['lincoln'], expect.anything());
    });

    it('a form reset brings the first picks back', async () => {
        const user = userEvent.setup();
        render(<form aria-label="Form"><Select label="Sites" name="sites" multiple displayMode="text" options={SITES} defaultValue={TWO} /></form>);
        await user.click(field());
        await user.keyboard('oak{Enter}{Escape}');
        expect(field()).toHaveValue(`${textOf(TWO)}, Oak Elementary`);
        screen.getByRole('form').reset();
        await waitFor(() => expect(field()).toHaveValue(textOf(TWO)));
        expect(new FormData(screen.getByRole('form')).getAll('sites')).toEqual(TWO);
    });

    it('leaves Tags alone: the input stays empty beside them', () => {
        setup({ defaultValue: TWO, displayMode: 'tags' });
        expect(field()).toHaveValue('');
    });
});
