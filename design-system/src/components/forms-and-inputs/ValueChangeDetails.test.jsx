import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DatePicker from './DatePicker/DatePicker';
import DateTimePicker from './DateTimePicker/DateTimePicker';
import PopupSelect from './PopupSelect/PopupSelect';
import SearchField from './SearchField/SearchField';
import Select from './Select/Select';
import TimePicker from './TimePicker/TimePicker';

/**
 * Every field reports a change as `onValueChange(value, details)`, and
 * `details.cancel()` refuses it: the field keeps what it showed.
 */

afterEach(() => cleanup());

const OPTIONS = [{ value: 'north', label: 'North' }, { value: 'south', label: 'South' }];
const refuse = () => vi.fn((_value, details) => details.cancel());
const reasonOf = (spy) => spy.mock.calls.at(-1)[1].reason;
const combobox = (name) => screen.getByRole('combobox', { name });

describe('Select', () => {
    it('keeps its value when a pick is refused', async () => {
        const user = userEvent.setup();
        const onValueChange = refuse();
        render(<Select label="School" options={OPTIONS} defaultValue="north" onValueChange={onValueChange} />);
        await user.click(combobox('School'));
        await user.click(screen.getByRole('option', { name: 'South' }));
        expect(reasonOf(onValueChange)).toBe('item-press');
        expect(combobox('School')).toHaveValue('North');
    });

    it('keeps its value when a clear is refused', async () => {
        const user = userEvent.setup();
        const onValueChange = refuse();
        render(<Select label="School" options={OPTIONS} defaultValue="north" onValueChange={onValueChange} />);
        await user.click(screen.getByRole('button', { name: /clear/i }));
        expect(reasonOf(onValueChange)).toBe('clear-press');
        expect(combobox('School')).toHaveValue('North');
    });
});

describe('PopupSelect', () => {
    it.each([true, false])('keeps its value when a pick is refused (searchable: %s)', async (isSearchable) => {
        const user = userEvent.setup();
        const onValueChange = refuse();
        render(<PopupSelect label="School" options={OPTIONS} defaultValue="north" isSearchable={isSearchable} onValueChange={onValueChange} />);
        await user.click(screen.getByRole('button', { name: 'School: North' }));
        await user.click(await screen.findByRole('option', { name: 'South' }));
        expect(onValueChange.mock.calls[0][1].option).toBe(OPTIONS[1]);
        expect(screen.getByRole('button', { name: 'School: North', hidden: true })).toBeInTheDocument();
    });
});

describe('SearchField', () => {
    it('keeps its text when typing and Escape are refused', async () => {
        const user = userEvent.setup();
        const onValueChange = refuse();
        render(<SearchField placeholder="Search students" defaultValue="ada" onValueChange={onValueChange} />);
        const input = screen.getByRole('searchbox');
        await user.type(input, 'm');
        expect(input).toHaveValue('ada');
        await user.keyboard('{Escape}');
        expect(reasonOf(onValueChange)).toBe('escape-key');
        expect(input).toHaveValue('ada');
    });
});

describe('TimePicker', () => {
    it('keeps its time when a pick is refused', async () => {
        const user = userEvent.setup();
        const onValueChange = refuse();
        render(<TimePicker aria-label="Start" defaultValue="09:00 AM" onValueChange={onValueChange} />);
        await user.click(combobox('Start'));
        await user.click(screen.getByRole('option', { name: '10:00 AM' }));
        expect(reasonOf(onValueChange)).toBe('item-press');
        expect(combobox('Start')).toHaveValue('9:00 AM');
    });
});

describe('DatePicker', () => {
    it('keeps its date when typed text is refused', async () => {
        const user = userEvent.setup();
        const onValueChange = refuse();
        render(<DatePicker aria-label="Day" defaultValue="2026-12-01" onValueChange={onValueChange} />);
        const input = combobox('Day');
        const before = input.value;
        await user.clear(input);
        await user.type(input, '12/15/2026{Enter}');
        expect(reasonOf(onValueChange)).toBe('input-change');
        expect(input).toHaveValue(before);
    });
});

describe('DateTimePicker', () => {
    it('keeps its time when a pick is refused', async () => {
        const user = userEvent.setup();
        const onValueChange = refuse();
        render(<DateTimePicker label="Start" defaultTimeValue="09:00 AM" onValueChange={onValueChange} />);
        await user.click(combobox('Start Time'));
        await user.click(screen.getByRole('option', { name: '10:00 AM' }));
        expect(reasonOf(onValueChange)).toBe('item-press');
        expect(combobox('Start Time')).toHaveValue('9:00 AM');
    });
});
