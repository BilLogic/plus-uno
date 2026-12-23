import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Select from './Select';

/**
 * Select on ui-sdk: the behavior ui-sdk's Combobox and Select parts give the
 * field, checked through the page's own markup.
 */

const SCHOOLS = [
    { value: 'north', label: 'North High' },
    { value: 'south', label: 'South High' },
    { value: 'riverside', label: 'Riverside Academy' },
    { value: 'cafe', label: 'Café Prep' },
];

const field = (name = 'School') => screen.getByRole('combobox', { name });
const options = () => screen.queryAllByRole('option');
const option = (name) => screen.getByRole('option', { name });

afterEach(() => cleanup());

describe('Select, typing and keys', () => {
    it('filters the list as you type and ignores accents', async () => {
        const user = userEvent.setup();
        render(<Select label="School" options={SCHOOLS} />);
        await user.type(field(), 'south');
        expect(options().map((row) => row.textContent)).toEqual(['South High']);
        await user.clear(field());
        await user.type(field(), 'cafe');
        expect(options().map((row) => row.textContent)).toEqual(['Café Prep']);
    });

    it('moves with the arrows and Home and End, and Enter picks', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Select label="School" options={SCHOOLS} onValueChange={onValueChange} />);
        await user.click(field());
        await screen.findAllByRole('option');
        await user.keyboard('{ArrowDown}');
        await user.keyboard('{End}');
        await waitFor(() => expect(field().getAttribute('aria-activedescendant')).toBe(option('Café Prep').id));
        await user.keyboard('{Home}');
        await waitFor(() => expect(field().getAttribute('aria-activedescendant')).toBe(option('North High').id));
        await user.keyboard('{ArrowDown}{Enter}');
        expect(onValueChange).toHaveBeenCalledWith('south', expect.objectContaining({ reason: 'item-press' }));
        expect(field()).toHaveValue('South High');
    });

    it('closes on Escape and puts the picked text back', async () => {
        const user = userEvent.setup();
        render(<Select label="School" options={SCHOOLS} defaultValue="north" />);
        await user.click(field());
        await user.clear(field());
        await user.type(field(), 'riv');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(options()).toHaveLength(0));
        expect(field()).toHaveValue('North High');
    });

    it('closes on Tab and moves on', async () => {
        const user = userEvent.setup();
        render(<><Select label="School" options={SCHOOLS} /><button type="button">Next</button></>);
        await user.click(field());
        expect(field()).toHaveAttribute('aria-expanded', 'true');
        await user.tab();
        expect(field()).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    });

    it('jumps to the next match when a letter is typed on a closed Select that is only picked from', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Select label="School" isSearchable={false} options={SCHOOLS} onValueChange={onValueChange} />);
        await user.tab();
        expect(field()).toHaveFocus();
        await user.keyboard('r');
        expect(onValueChange).toHaveBeenLastCalledWith('riverside', expect.anything());
    });

    it('keeps a number value a number', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Select label="Grade" options={[{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]} onValueChange={onValueChange} />);
        await user.click(field('Grade'));
        await user.click(await screen.findByRole('option', { name: 'Two' }));
        expect(onValueChange).toHaveBeenCalledWith(2, expect.anything());
    });
});

describe('Select, several values', () => {
    it('picks several, removes the last with Backspace and clears with Delete', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Select label="Schools" multiple options={SCHOOLS} onValueChange={onValueChange} />);
        await user.click(field('Schools'));
        await user.click(await screen.findByRole('option', { name: 'North High' }));
        await user.click(option('South High'));
        expect(onValueChange).toHaveBeenLastCalledWith(['north', 'south'], expect.anything());
        expect(options().length).toBeGreaterThan(0);
        await user.keyboard('{Backspace}');
        expect(onValueChange).toHaveBeenLastCalledWith(['north'], expect.objectContaining({ reason: 'remove-press' }));
        await user.keyboard('{Delete}');
        expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
    });

    it('stops at the limit', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Select label="Schools" multiple maxSelections={1} options={SCHOOLS} onValueChange={onValueChange} />);
        await user.click(field('Schools'));
        await user.click(await screen.findByRole('option', { name: 'North High' }));
        await user.click(option('South High'));
        expect(onValueChange).toHaveBeenCalledTimes(1);
    });

    it('ticks, unticks and shows a mixed Select all', async () => {
        const user = userEvent.setup();
        render(<Select label="Schools" multiple selectAll defaultValue={['north']} options={SCHOOLS} />);
        await user.click(field('Schools'));
        const all = await screen.findByRole('option', { name: 'Select all' });
        expect(all).toHaveAttribute('aria-checked', 'mixed');
        await user.click(all);
        expect(screen.getByRole('option', { name: 'Select all' })).toHaveAttribute('aria-checked', 'true');
        await user.click(screen.getByRole('option', { name: 'Select all' }));
        expect(screen.getByRole('option', { name: 'Select all' })).toHaveAttribute('aria-checked', 'false');
    });

    it('commits once on close with commitOnClose', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Select label="Schools" multiple commitOnClose options={SCHOOLS} onValueChange={onValueChange} />);
        await user.click(field('Schools'));
        await user.click(await screen.findByRole('option', { name: 'North High' }));
        await user.click(option('South High'));
        expect(onValueChange).not.toHaveBeenCalled();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(onValueChange).toHaveBeenCalledTimes(1));
        expect(onValueChange).toHaveBeenCalledWith(['north', 'south'], expect.anything());
    });
});

describe('Select, create and load', () => {
    it('offers Create for text nothing matches and picks what onCreate makes', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Select label="School" isCreatable options={SCHOOLS} onValueChange={onValueChange} />);
        await user.type(field(), 'Westside');
        await user.click(await screen.findByRole('option', { name: /Westside/ }));
        expect(onValueChange).toHaveBeenCalledWith('Westside', expect.anything());
        expect(field()).toHaveValue('Westside');
    });

    it('pages through onLoadMore, fails on a later page and retries', async () => {
        const user = userEvent.setup();
        const many = Array.from({ length: 120 }, (_, i) => ({ value: `s${i}`, label: `School ${i}` }));
        let failNext = false;
        const loadOptions = vi.fn(async (text, { offset, limit }) => {
            if (offset > 0 && failNext) {
                failNext = false;
                throw new Error('down');
            }
            return { options: many.slice(offset, offset + limit), total: many.length };
        });
        render(<Select label="School" loadOptions={loadOptions} />);
        await user.click(field());
        await screen.findByRole('option', { name: 'School 0' });
        expect(loadOptions).toHaveBeenCalledTimes(1);
        failNext = true;
        await user.keyboard('{End}');
        await screen.findByText("Couldn't load options");
        await user.click(screen.getByRole('button', { name: 'Retry' }));
        await waitFor(() => expect(loadOptions).toHaveBeenLastCalledWith('', expect.objectContaining({ offset: 50, limit: 50 })));
        await screen.findByRole('option', { name: 'School 50' });
    });
});

/** A loader whose answers arrive when the test says, so they can come back out of order. */
const heldLoader = () => {
    const calls = [];
    const loadOptions = vi.fn((text, paging) => new Promise((resolve, reject) => {
        calls.push({ text, ...paging, resolve, reject });
    }));
    const lastFor = (text) => calls.filter((call) => call.text === text).at(-1);
    const answer = (call, labels, total = labels.length) => act(async () => {
        call.resolve({ options: labels.map((label) => ({ value: label, label })), total });
    });
    const fail = (call) => act(async () => { call.reject(new Error('down')); });
    return { calls, loadOptions, lastFor, answer, fail };
};

const labels = () => options().map((row) => row.textContent);

describe('Select, answers that arrive late', () => {
    it('keeps the newer answer when an older one arrives after it', async () => {
        const user = userEvent.setup();
        const { loadOptions, lastFor, answer } = heldLoader();
        render(<Select label="School" loadOptions={loadOptions} />);
        await user.click(field());
        await waitFor(() => expect(lastFor('')).toBeTruthy());
        await user.type(field(), 'n');
        await waitFor(() => expect(lastFor('n')).toBeTruthy());
        await user.type(field(), 'o');
        await waitFor(() => expect(lastFor('no')).toBeTruthy());
        await answer(lastFor('no'), ['North High']);
        await waitFor(() => expect(labels()).toEqual(['North High']));
        await answer(lastFor('n'), ['Nope Nap']);
        await answer(lastFor(''), ['Everything not']);
        expect(labels()).toEqual(['North High']);
    });

    it('tells the loader when a newer search replaces its request', async () => {
        const user = userEvent.setup();
        const { loadOptions, lastFor } = heldLoader();
        render(<Select label="School" loadOptions={loadOptions} />);
        await user.click(field());
        await waitFor(() => expect(lastFor('')).toBeTruthy());
        expect(lastFor('').signal.aborted).toBe(false);
        await user.type(field(), 'n');
        await waitFor(() => expect(lastFor('n')).toBeTruthy());
        expect(lastFor('').signal.aborted).toBe(true);
        expect(lastFor('n').signal.aborted).toBe(false);
    });

    it('ignores a late failure from a replaced request', async () => {
        const user = userEvent.setup();
        const { loadOptions, lastFor, answer, fail } = heldLoader();
        render(<Select label="School" loadOptions={loadOptions} />);
        await user.click(field());
        await waitFor(() => expect(lastFor('')).toBeTruthy());
        await user.type(field(), 'n');
        await waitFor(() => expect(lastFor('n')).toBeTruthy());
        await answer(lastFor('n'), ['North High']);
        await fail(lastFor(''));
        expect(labels()).toEqual(['North High']);
        expect(screen.queryByText("Couldn't load options")).toBeNull();
    });

    it('drops a next page that arrives after a new search', async () => {
        const user = userEvent.setup();
        const { calls, loadOptions, lastFor, answer } = heldLoader();
        render(<Select label="School" loadOptions={loadOptions} />);
        await user.click(field());
        await waitFor(() => expect(calls).toHaveLength(1));
        await answer(calls[0], ['Anna', 'Nell'], 4);
        await user.keyboard('{End}');
        await waitFor(() => expect(calls).toHaveLength(2));
        // The next page starts after the rows that came, however many the server sent.
        expect(calls[1].offset).toBe(2);
        await user.type(field(), 'n');
        await waitFor(() => expect(lastFor('n')).toBeTruthy());
        await answer(lastFor('n'), ['Nell'], 1);
        await answer(calls[1], ['Nina', 'Noor'], 4);
        expect(labels()).toEqual(['Nell']);
    });

    it('Enter asks again when the first page failed, and shows what comes back', async () => {
        const user = userEvent.setup();
        const { calls, loadOptions, answer, fail } = heldLoader();
        render(<Select label="School" loadOptions={loadOptions} />);
        await user.click(field());
        await waitFor(() => expect(calls).toHaveLength(1));
        await fail(calls[0]);
        await screen.findByText("Couldn't load options");
        await user.keyboard('{Enter}');
        await waitFor(() => expect(calls).toHaveLength(2));
        expect(calls[1]).toMatchObject({ text: '', offset: 0 });
        await answer(calls[1], ['North High']);
        expect(labels()).toEqual(['North High']);
    });

    it('waits for an input method to finish a word before it searches', async () => {
        const { loadOptions, lastFor, calls } = heldLoader();
        render(<Select label="School" loadOptions={loadOptions} />);
        fireEvent.click(field());
        await waitFor(() => expect(calls).toHaveLength(1));
        fireEvent.compositionStart(field());
        fireEvent.input(field(), { target: { value: 'に' }, isComposing: true });
        fireEvent.input(field(), { target: { value: 'にほ' }, isComposing: true });
        await act(async () => { await new Promise((resolve) => { setTimeout(resolve, 20); }); });
        expect(calls.map((call) => call.text)).toEqual(['']);
        fireEvent.input(field(), { target: { value: '日本' }, isComposing: true });
        fireEvent.compositionEnd(field(), { data: '日本' });
        await waitFor(() => expect(lastFor('日本')).toBeTruthy());
        expect(calls.map((call) => call.text)).toEqual(['', '日本']);
    });
});

describe('Select, open and names', () => {
    it('asks the parent and lets it cancel', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn((open, details) => details.cancel());
        render(<Select label="School" options={SCHOOLS} onOpenChange={onOpenChange} />);
        await user.click(field());
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(field()).toHaveAttribute('aria-expanded', 'false');
    });

    it('asks to close once after a pick, a created option and Escape', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        render(<Select label="School" isCreatable options={SCHOOLS} onOpenChange={onOpenChange} />);
        const closes = () => onOpenChange.mock.calls.filter(([open]) => !open).length;
        await user.click(field());
        await user.click(await screen.findByRole('option', { name: 'North High' }));
        expect(closes()).toBe(1);
        await user.click(field());
        await user.clear(field());
        await user.type(field(), 'Westside');
        await user.click(await screen.findByRole('option', { name: /Westside/ }));
        expect(closes()).toBe(2);
        expect(field()).toHaveAttribute('aria-expanded', 'false');
        await user.click(field());
        await user.keyboard('{Escape}');
        expect(closes()).toBe(3);
    });

    it('is held open by open and closed by the parent', async () => {
        const user = userEvent.setup();
        const Parent = () => {
            const [open, setOpen] = useState(true);
            return (
                <>
                    <Select label="School" options={SCHOOLS} open={open} onOpenChange={setOpen} />
                    <button type="button" onClick={() => setOpen(false)}>Shut</button>
                </>
            );
        };
        render(<Parent />);
        expect(field()).toHaveAttribute('aria-expanded', 'true');
        await user.click(screen.getByRole('button', { name: 'Shut' }));
        await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
    });

    it('takes disabled and onValueChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const { rerender } = render(<Select label="School" options={SCHOOLS} disabled />);
        expect(field()).toBeDisabled();
        rerender(<Select label="School" options={SCHOOLS} onValueChange={onValueChange} />);
        await user.click(field());
        await user.click(await screen.findByRole('option', { name: 'North High' }));
        expect(onValueChange).toHaveBeenCalledWith('north', expect.anything());
    });

    it('accepts disabled on an option', async () => {
        const user = userEvent.setup();
        render(<Select label="School" options={[{ value: 'a', label: 'A', disabled: true }, { value: 'c', label: 'C' }]} />);
        await user.click(field());
        expect(option('A')).toHaveAttribute('aria-disabled', 'true');
        expect(option('C')).not.toHaveAttribute('aria-disabled', 'true');
    });
});

describe('Select, in a form and for an agent', () => {
    it('submits its committed values and not the draft', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <Select label="Schools" name="schools" multiple commitOnClose options={SCHOOLS} defaultValue={['north']} />
            </form>,
        );
        await user.click(field('Schools'));
        await user.click(await screen.findByRole('option', { name: 'South High' }));
        expect([...new FormData(screen.getByTestId('form')).entries()]).toEqual([['schools', 'north']]);
        await user.keyboard('{Escape}');
        await waitFor(() => expect([...new FormData(screen.getByTestId('form')).entries()]).toEqual([['schools', 'north'], ['schools', 'south']]));
    });

    it('is listed once, opens with setOpen and picks with setValue', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(<Select label="School" options={SCHOOLS} onValueChange={onValueChange} />);
        const entries = agent.snapshot().filter((item) => item.label === 'School');
        expect(entries).toHaveLength(1);
        expect(entries[0].actions).toEqual(expect.arrayContaining(['setOpen', 'setValue']));
        await agent.act({ steps: [{ ref: entries[0].ref, action: 'setOpen', args: [true] }] });
        await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'true'));
        await agent.act({ steps: [{ ref: entries[0].ref, action: 'setValue', args: ['south'] }] });
        await waitFor(() => expect(field()).toHaveValue('South High'));
        expect(agent.snapshot().find((item) => item.label === 'School').value).toBe('south');
    });

    it('is listed once when it is only picked from', async () => {
        const agent = createAgent();
        render(<Select label="Pick a school" isSearchable={false} options={SCHOOLS} />);
        const entries = agent.snapshot().filter((item) => item.label === 'Pick a school');
        expect(entries).toHaveLength(1);
        await agent.act({ steps: [{ ref: entries[0].ref, action: 'setValue', args: ['north'] }] });
        await waitFor(() => expect(field('Pick a school')).toHaveTextContent('North High'));
    });
});

describe('Select, one press', () => {
    it('opens once on one press, in the trigger and in the box around it', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        render(<Select label="School" isSearchable={false} options={SCHOOLS} onOpenChange={onOpenChange} />);
        await user.click(field());
        expect(field()).toHaveAttribute('aria-expanded', 'true');
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
        await user.click(document.querySelector('.plus-field'));
        expect(field()).toHaveAttribute('aria-expanded', 'true');
        expect(onOpenChange).toHaveBeenCalledTimes(3);
    });

    it('opens on one press in the box and closes on the caret', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        render(<Select label="School" options={SCHOOLS} onOpenChange={onOpenChange} />);
        await user.click(field());
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        await user.click(document.querySelector('.plus-select-caret'));
        await waitFor(() => expect(field()).toHaveAttribute('aria-expanded', 'false'));
    });
});

describe('Select, tags in the field', () => {
    const multi = (props) => <Select label="Schools" multiple options={SCHOOLS} defaultValue={['north', 'south', 'riverside']} {...props} />;
    const tag = (name) => screen.getByRole('group', { name });

    it.each([['typed in', {}], ['only picked from', { isSearchable: false }]])('keeps focus in the field after a × press: %s', async (_, props) => {
        const user = userEvent.setup();
        render(multi(props));
        await user.click(screen.getByRole('button', { name: 'Remove South High' }));
        expect(screen.queryByRole('button', { name: 'Remove South High' })).toBeNull();
        expect(field('Schools')).toHaveFocus();
        await waitFor(() => expect(document.querySelector('[data-ui-sdk-announcer]')).toHaveTextContent('South High removed'));
    });

    it('moves from the input to the tags with the arrow keys and back', async () => {
        const user = userEvent.setup();
        render(multi());
        act(() => field('Schools').focus());
        await user.keyboard('{ArrowLeft}');
        expect(tag('Riverside Academy')).toHaveFocus();
        await user.keyboard('{ArrowLeft}');
        expect(tag('South High')).toHaveFocus();
        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(field('Schools')).toHaveFocus();
    });

    it('removes the focused tag with Delete and moves focus to its neighbor', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(multi({ onValueChange }));
        act(() => field('Schools').focus());
        await user.keyboard('{ArrowLeft}{ArrowLeft}{Delete}');
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenLastCalledWith(['north', 'riverside'], expect.objectContaining({ reason: 'remove-press' }));
        expect(tag('North High')).toHaveFocus();
    });

    it('leaves a read-only tag out of the arrow keys and without a ×', async () => {
        const user = userEvent.setup();
        render(multi({ readOnly: true }));
        act(() => field('Schools').focus());
        await user.keyboard('{ArrowLeft}{Delete}');
        expect(field('Schools')).toHaveFocus();
        expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull();
        expect(screen.getByText('South High')).toBeInTheDocument();
        expect(screen.queryAllByRole('option', { hidden: true })).toHaveLength(0);
    });
});

describe('Select, form reset', () => {
    it('goes back to its first value, one or several', async () => {
        const user = userEvent.setup();
        render(
            <form data-testid="form">
                <Select label="School" name="school" options={SCHOOLS} defaultValue="north" />
                <Select label="Schools" name="schools" multiple options={SCHOOLS} defaultValue={['north']} />
                <button type="reset">Reset</button>
            </form>,
        );
        await user.click(field('School'));
        await user.click(await screen.findByRole('option', { name: 'South High' }));
        await user.click(field('Schools'));
        await user.click(await screen.findByRole('option', { name: 'South High' }));
        await user.keyboard('{Escape}');
        const entries = () => [...new FormData(screen.getByTestId('form')).entries()];
        expect(entries()).toEqual([['school', 'south'], ['schools', 'north'], ['schools', 'south']]);
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        await waitFor(() => expect(entries()).toEqual([['school', 'north'], ['schools', 'north']]));
        expect(field('School')).toHaveValue('North High');
    });
});

describe('Select, its label', () => {
    it('focuses the field when pressed and leaves the list closed', async () => {
        const user = userEvent.setup();
        render(<Select label="School" options={SCHOOLS} />);
        await user.click(screen.getByText('School'));
        expect(field()).toHaveFocus();
        expect(field()).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('Select picked from, its trigger', () => {
    const uiSdkWarnings = (spy) => spy.mock.calls.map(([first]) => String(first)).filter((text) => text.startsWith('[ui-sdk]'));

    it('is named by its label for a screen reader, and a label press only moves to it, as for a native select', async () => {
        const user = userEvent.setup();
        render(<Select label="Site" options={[{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]} isSearchable={false} />);
        const trigger = screen.getByRole('combobox', { name: 'Site' });
        expect(trigger.tagName).toBe('BUTTON');
        const label = screen.getByText('Site', { selector: 'label' });

        await user.click(label);
        expect(trigger).toHaveFocus();
        expect(trigger).toHaveAttribute('aria-expanded', 'false');

        await user.click(trigger);
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
        await user.click(label);
        await waitFor(() => expect(trigger, 'a label press with the menu open closes it').toHaveAttribute('aria-expanded', 'false'));
        expect(trigger).toHaveFocus();
    });

    it('is the control it acts as: ui-sdk finds nothing to warn about, and keyboard, focus and name hold', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            const user = userEvent.setup();
            render(<Select label="School" isSearchable={false} options={SCHOOLS} />);
            await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
            const trigger = field();
            expect(uiSdkWarnings(warn)).toEqual([]);
            await user.tab();
            expect(trigger).toHaveFocus();
            await user.keyboard('{ArrowDown}');
            expect(options().length).toBe(SCHOOLS.length);
            await user.keyboard('{Escape}');
            expect(trigger).toHaveFocus();
        } finally {
            warn.mockRestore();
        }
    });

    it('never submits the form it sits in', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(<form onSubmit={onSubmit}><Select label="School" isSearchable={false} options={SCHOOLS} /></form>);
        await user.click(field());
        await user.keyboard('{Escape}');
        expect(onSubmit).not.toHaveBeenCalled();
    });
});
