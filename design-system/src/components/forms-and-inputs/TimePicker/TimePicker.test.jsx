import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, it, expect, vi } from 'vitest';
import TimePicker, { parseTime } from './TimePicker';

vi.mock('@fortawesome/fontawesome-free', () => ({}));

describe('parseTime', () => {
    it.each([
        ['02:30 PM', '02:30 PM'],
        ['2:30pm', '02:30 PM'],
        ['2:30 p', '02:30 PM'],
        ['02 : 30 PM', '02:30 PM'],
        ['02 : 30', '02:30 AM'],
        ['14:30', '02:30 PM'],
        ['1430', '02:30 PM'],
        ['930', '09:30 AM'],
        ['0930', '09:30 AM'],
        ['9', '09:00 AM'],
        ['00:15', '12:15 AM'],
        ['12:45', '12:45 PM'],
        ['12am', '12:00 AM'],
    ])('reads %s as %s', (text, expected) => {
        expect(parseTime(text)).toBe(expected);
    });

    it.each(['0199', '13pm', '24:00', 'abc', '', '9:5', '9 : 5', '9 30', ':30'])('refuses %s', (text) => {
        expect(parseTime(text)).toBeNull();
    });
});

describe('TimePicker', () => {
    it('is a combobox, with no separate AM/PM control', () => {
        const { container } = render(<TimePicker aria-label="Time" />);
        expect(screen.getByRole('combobox', { name: 'Time' })).toBeInTheDocument();
        expect(container.querySelector('.plus-field__trailing button[aria-haspopup="menu"]')).toBeNull();
    });

    it('shows a 24-hour value as the 12-hour time', () => {
        render(<TimePicker aria-label="Time" value="14:30" />);
        expect(screen.getByRole('combobox', { name: 'Time' })).toHaveValue('2:30 PM');
    });

    it('the input is the field control, drawing no box of its own', () => {
        render(<TimePicker aria-label="Time" />);
        expect(screen.getByRole('combobox', { name: 'Time' })).toHaveClass('plus-field__control');
    });

    it('offers every half hour of the day', () => {
        render(<TimePicker aria-label="Time" />);
        fireEvent.click(screen.getByRole('combobox', { name: 'Time' }));
        const options = screen.getAllByRole('option');
        expect(options).toHaveLength(48);
        expect(options[0]).toHaveTextContent('12:00 AM');
        expect(options[19]).toHaveTextContent('9:30 AM');
    });

    it('reports a picked time as a 12-hour value', () => {
        const onValueChange = vi.fn();
        render(<TimePicker aria-label="Time" onValueChange={onValueChange} />);
        fireEvent.click(screen.getByRole('combobox', { name: 'Time' }));
        fireEvent.click(screen.getByRole('option', { name: '2:30 PM' }));
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenLastCalledWith('02:30 PM', expect.anything());
    });

    it('draws the field invalid', () => {
        const { container } = render(<TimePicker aria-label="Time" invalid />);
        expect(container.querySelector('.plus-field')).toHaveClass('plus-field--invalid');
    });

    it('disables the combobox when disabled', () => {
        render(<TimePicker aria-label="Time" disabled value="02:30 PM" />);
        expect(screen.getByRole('combobox', { name: 'Time' })).toBeDisabled();
    });
});

describe('TimePicker keyboard and typing', () => {
    const setup = (props = {}) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<TimePicker aria-label="Time" onValueChange={onValueChange} {...props} />);
        return { user, onValueChange, field: screen.getByRole('combobox', { name: 'Time' }) };
    };
    const highlighted = (field) => document.getElementById(field.getAttribute('aria-activedescendant'));

    it('typing filters the list, the arrows move, and Enter picks and keeps focus', async () => {
        const { user, onValueChange, field } = setup();
        await user.click(field);
        await user.keyboard('9:30');
        expect(highlighted(field)).toHaveTextContent('9:30 AM');
        await user.keyboard('{ArrowDown}');
        expect(highlighted(field)).toHaveTextContent('9:30 PM');
        await user.keyboard('{Enter}');
        expect(onValueChange).toHaveBeenLastCalledWith('09:30 PM', expect.anything());
        expect(field).toHaveValue('9:30 PM');
        expect(field).toHaveAttribute('aria-expanded', 'false');
        expect(field).toHaveFocus();
    });

    it('opens on the picked time with Arrow Down', async () => {
        const { user, field } = setup({ value: '14:30' });
        await user.tab();
        expect(field).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(highlighted(field)).toHaveTextContent('2:30 PM');
    });

    it.each([
        ['1405', '02:05 PM', '2:05 PM'],
        ['905a', '09:05 AM', '9:05 AM'],
        ['21:05', '09:05 PM', '9:05 PM'],
        ['1430', '02:30 PM', '2:30 PM'],
    ])('Enter reads %s and reports it once', async (text, value, shown) => {
        const { user, onValueChange, field } = setup();
        await user.click(field);
        await user.keyboard(`${text}{Enter}`);
        expect(onValueChange.mock.calls).toEqual([[value, expect.anything()]]);
        expect(field).toHaveValue(shown);
        expect(field).toHaveFocus();
    });

    it('lists a typed time once, in the order of the day', async () => {
        const { user, field } = setup();
        await user.click(field);
        await user.keyboard('1405{Enter}');
        await user.click(field);
        const texts = screen.getAllByRole('option').map((option) => option.textContent);
        expect(texts.filter((text) => text === '2:05 PM')).toHaveLength(1);
        expect(texts).toHaveLength(49);
        expect(texts.slice(28, 31)).toEqual(['2:00 PM', '2:05 PM', '2:30 PM']);
        expect(screen.getAllByRole('option', { selected: true })).toHaveLength(1);
    });

    it('a text that is no time is refused and marks the field, until a time is picked', async () => {
        const { user, onValueChange, field } = setup();
        await user.click(field);
        await user.keyboard('abc{Enter}');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(field).toHaveAttribute('aria-invalid', 'true');
        await user.keyboard('2pm{Enter}');
        expect(onValueChange).toHaveBeenLastCalledWith('02:00 PM', expect.anything());
        expect(field).not.toHaveAttribute('aria-invalid', 'true');
    });

    it('takes only the listed times with timeIsEditable off', async () => {
        const { user, onValueChange, field } = setup({ timeIsEditable: false });
        await user.click(field);
        await user.keyboard('1405{Enter}');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(field).toHaveAccessibleDescription('Choose a time from the list');
        // A listed time is taken however it is typed.
        await user.keyboard('1430{Tab}');
        expect(onValueChange.mock.calls).toEqual([['02:30 PM', expect.anything()]]);
        expect(field).toHaveValue('2:30 PM');
        expect(field).not.toHaveAttribute('aria-invalid');
    });

    it('passing the pointer over a row does not pick it on the way out', async () => {
        const { user, onValueChange, field } = setup();
        await user.click(field);
        await user.keyboard('2:30');
        await user.hover(screen.getByRole('option', { name: '12:30 PM' }));
        await user.click(document.body);
        expect(onValueChange.mock.calls).toEqual([['02:30 AM', expect.anything()]]);
    });

    it('typing the time the field already has reports nothing', async () => {
        const { user, onValueChange, field } = setup({ value: '14:30' });
        await user.click(field);
        await user.keyboard('2:30pm{Tab}');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(field).toHaveValue('2:30 PM');
    });

    it('Escape drops the typed text, so leaving saves nothing', async () => {
        const { user, onValueChange, field } = setup({ value: '14:30' });
        await user.click(field);
        await user.keyboard('9:30{Escape}{Tab}');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(field).toHaveValue('2:30 PM');
    });

    it('a refused text never becomes a time by pressing Enter again', async () => {
        const { user, onValueChange, field } = setup();
        await user.click(field);
        await user.keyboard('99:99{Enter}{Enter}{Enter}{Enter}');
        expect(onValueChange).not.toHaveBeenCalled();
        expect(field).toHaveValue('99:99');
        expect(field).toHaveAttribute('aria-invalid', 'true');
    });

    /** The page holds `open` itself, as an app that must know when the list shows does. */
    let pageSetsOpen;
    const Controlled = (props) => {
        const [open, setOpen] = useState(false);
        pageSetsOpen = (next) => act(() => setOpen(next));
        return <TimePicker aria-label="Time" value="14:30" {...props} open={open} onOpenChange={setOpen} />;
    };
    const Uncontrolled = (props) => <TimePicker aria-label="Time" value="14:30" {...props} />;

    describe.each([['uncontrolled', Uncontrolled], ['controlled', Controlled]])('with %s open', (_name, Subject) => {
        it.each([
            ['Arrow Down', (user) => user.keyboard('{ArrowDown}')],
            ['Enter', (user) => user.keyboard('{Enter}')],
            ['a press', (user, field) => user.click(field)],
        ])('refused, reopened by %s, Escape brings back the saved time', async (_how, reopen) => {
            const user = userEvent.setup();
            const onValueChange = vi.fn();
            render(<Subject onValueChange={onValueChange} />);
            const field = screen.getByRole('combobox', { name: 'Time' });
            await user.click(field);
            await user.keyboard('99:99{Enter}');
            expect(field).toHaveValue('99:99');
            expect(field).toHaveAttribute('aria-invalid', 'true');
            expect(field).toHaveAttribute('aria-expanded', 'false');
            await reopen(user, field);
            expect(field).toHaveAttribute('aria-expanded', 'true');
            await user.keyboard('{Escape}');
            expect(field).toHaveAttribute('aria-expanded', 'false');
            expect(field).toHaveValue('2:30 PM');
            expect(field).not.toHaveAttribute('aria-invalid');
            expect(onValueChange).not.toHaveBeenCalled();
        });

        it.each([
            ['Enter', (user) => user.keyboard('{Enter}'), (user) => user.keyboard('{Enter}')],
            ['Enter, then a press', (user) => user.keyboard('{Enter}'), (user) => user.click(screen.getByRole('option', { name: '2:30 PM' }))],
            ['the caret, then a press', (user, field) => user.click(field.closest('.plus-field').querySelector('.plus-select-caret')), (user) => user.click(screen.getByRole('option', { name: '2:30 PM' }))],
        ])('refused, picking the time the field already has by %s clears it', async (_how, reopen, pick) => {
            const user = userEvent.setup();
            const onValueChange = vi.fn();
            render(<Subject onValueChange={onValueChange} />);
            const field = screen.getByRole('combobox', { name: 'Time' });
            await user.click(field);
            await user.keyboard('99:99{Enter}');
            await reopen(user, field);
            expect(highlighted(field)).toHaveTextContent(/^2:30 PM$/);
            await pick(user);
            expect(field).toHaveValue('2:30 PM');
            expect(field).not.toHaveAttribute('aria-invalid');
            expect(onValueChange).not.toHaveBeenCalled();
        });

        it('a refused Create row keeps the text, and picking the saved time again clears it', async () => {
            const user = userEvent.setup();
            render(<Subject />);
            const field = screen.getByRole('combobox', { name: 'Time' });
            await user.click(field);
            await user.keyboard('99:99');
            await user.click(screen.getByRole('option', { name: /99:99/ }));
            expect(field).toHaveValue('99:99');
            expect(field).toHaveAttribute('aria-invalid', 'true');
            await user.click(field);
            await user.click(screen.getByRole('option', { name: '2:30 PM' }));
            expect(field).toHaveValue('2:30 PM');
            expect(field).not.toHaveAttribute('aria-invalid');
        });
    });

    describe('with an input method', () => {
        /** Writes `text` after what the field holds, as an input method does: the last input, then the end. */
        const compose = (field, text) => {
            const before = field.value;
            fireEvent.compositionStart(field);
            [...text].forEach((_letter, i) => {
                fireEvent.input(field, { target: { value: before + text.slice(0, i + 1) }, isComposing: true });
            });
            fireEvent.compositionEnd(field, { data: text });
        };

        it.each([
            ['', '2:30', '02:30 AM', '2:30 AM'],
            ['2:30 ', 'pm', '02:30 PM', '2:30 PM'],
        ])('after %j, composing %s and Enter saves %s', async (typed, composed, saved, row) => {
            const { user, onValueChange, field } = setup();
            await user.click(field);
            if (typed) await user.keyboard(typed);
            await act(async () => compose(field, composed));
            expect(highlighted(field)).toHaveTextContent(new RegExp(`^${row}$`));
            await user.keyboard('{Enter}');
            expect(onValueChange.mock.calls).toEqual([[saved, expect.anything()]]);
        });
    });

    it.each(['disabled', 'readOnly'])('turning %s while someone types goes back to the saved time', async (prop) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const { rerender } = render(<TimePicker aria-label="Time" value="14:30" onValueChange={onValueChange} />);
        const field = () => screen.getByRole('combobox', { name: 'Time' });
        await user.click(field());
        await user.keyboard('9:3');
        rerender(<TimePicker aria-label="Time" value="14:30" onValueChange={onValueChange} {...{ [prop]: true }} />);
        if (prop === 'disabled') expect(field()).toHaveValue('2:30 PM');
        rerender(<TimePicker aria-label="Time" value="14:30" onValueChange={onValueChange} />);
        expect(field()).toHaveValue('2:30 PM');
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('a list the page opens and closes itself keeps a refused text', async () => {
        const user = userEvent.setup();
        render(<Controlled />);
        const field = screen.getByRole('combobox', { name: 'Time' });
        await user.click(field);
        await user.keyboard('99:99{Enter}');
        pageSetsOpen(true);
        expect(field).toHaveAttribute('aria-expanded', 'true');
        pageSetsOpen(false);
        expect(field).toHaveAttribute('aria-expanded', 'false');
        expect(field).toHaveValue('99:99');
        expect(field).toHaveAttribute('aria-invalid', 'true');
    });

    it('a new value from the page clears a refused text', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<TimePicker aria-label="Time" value="" />);
        const field = screen.getByRole('combobox', { name: 'Time' });
        await user.click(field);
        await user.keyboard('99:99{Tab}');
        expect(field).toHaveAttribute('aria-invalid', 'true');
        rerender(<TimePicker aria-label="Time" value="09:00" />);
        expect(field).toHaveValue('9:00 AM');
        expect(field).not.toHaveAttribute('aria-invalid');
    });

    it('Escape and Tab close the list and keep the picked time', async () => {
        const { user, onValueChange, field } = setup({ value: '14:30' });
        await user.click(field);
        await user.keyboard('9{Escape}');
        expect(field).toHaveAttribute('aria-expanded', 'false');
        expect(field).toHaveValue('2:30 PM');
        expect(field).toHaveFocus();
        await user.keyboard('{ArrowDown}{Tab}');
        expect(field).toHaveAttribute('aria-expanded', 'false');
        expect(field).not.toHaveFocus();
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('Delete clears the time and reports null', async () => {
        const { user, onValueChange, field } = setup({ defaultValue: '14:30' });
        await user.tab();
        await user.keyboard('{Delete}');
        expect(onValueChange.mock.calls).toEqual([[null, expect.anything()]]);
        expect(field).toHaveValue('');
        expect(field).toHaveFocus();
    });
});

describe('TimePicker whose page holds the time', () => {
    it('goes on showing it when the page does not take a change', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<TimePicker aria-label="Time" value="14:30" onValueChange={onValueChange} />);
        const field = screen.getByRole('combobox', { name: 'Time' });
        await user.tab();
        await user.keyboard('{Delete}');
        expect(onValueChange.mock.calls).toEqual([[null, expect.anything()]]);
        expect(field).toHaveValue('2:30 PM');
    });
});

describe('TimePicker for an agent', () => {
    const setup = () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(<TimePicker aria-label="Session start" defaultValue="14:30" onValueChange={onValueChange} />);
        const entries = agent.snapshot().filter((entry) => entry.label === 'Session start');
        const act = (action, ...args) => agent.act({ steps: [{ ref: entries[0].ref, action, args }] });
        return { entries, act, onValueChange, field: screen.getByRole('combobox', { name: 'Session start' }) };
    };

    it('is one entry under its name, and an agent sets a listed time', async () => {
        const { entries, act, onValueChange, field } = setup();
        expect(entries).toHaveLength(1);
        await act('setValue', '05:00 PM');
        expect(onValueChange.mock.calls).toEqual([['05:00 PM', expect.anything()]]);
        expect(field).toHaveValue('5:00 PM');
    });

    it('is refused a text that is no listed time', async () => {
        const { act, onValueChange, field } = setup();
        expect((await act('setValue', 'noon-ish')).ok).toBe(false);
        expect(onValueChange).not.toHaveBeenCalled();
        expect(field).toHaveValue('2:30 PM');
    });

    it('clears the time', async () => {
        const { act, onValueChange } = setup();
        await act('clear');
        expect(onValueChange.mock.calls).toEqual([[null, expect.anything()]]);
    });
});

describe('TimePicker states', () => {
    it('takes disabled, readOnly and invalid', () => {
        const { rerender } = render(<TimePicker aria-label="Time" disabled />);
        expect(screen.getByRole('combobox', { name: 'Time' })).toBeDisabled();
        rerender(<TimePicker aria-label="Time" readOnly value="14:30" />);
        expect(screen.getByRole('combobox', { name: 'Time' })).toHaveAttribute('aria-readonly', 'true');
        rerender(<TimePicker aria-label="Time" invalid />);
        expect(screen.getByRole('combobox', { name: 'Time' })).toHaveAttribute('aria-invalid', 'true');
    });
});
