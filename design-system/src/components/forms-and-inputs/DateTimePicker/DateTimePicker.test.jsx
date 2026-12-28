import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import DateTimePicker from './DateTimePicker';

const submitted = (form) => [...new FormData(form).entries()];

describe('DateTimePicker, the date popup', () => {
    it('hugs its calendar: no field-width minimum and no fixed range width', async () => {
        const user = userEvent.setup();
        render(<DateTimePicker label="Session start" spacing="compact" />);
        await user.click(screen.getByRole('combobox', { name: /Date/ }));
        const popup = await screen.findByRole('dialog', { name: 'Choose a date' });
        expect(popup.style.minWidth).toBe('');
        expect(popup.style.width).toBe('');
        expect(popup.querySelector('.plus-calendar')).toHaveAttribute('data-size', '24');
        expect(popup).not.toHaveClass('plus-date-range-popup');
    });
});

describe('DateTimePicker, the section labels', () => {
    it('names each input by the field and its section, and a press on one focuses its input', async () => {
        const user = userEvent.setup();
        render(<DateTimePicker label="Session start" />);
        await user.click(screen.getByText('Time'));
        expect(screen.getByRole('combobox', { name: 'Session start Time' })).toHaveFocus();
        await user.click(screen.getByText('Date'));
        expect(screen.getByRole('combobox', { name: 'Session start Date' })).toHaveFocus();
    });
});

describe('DateTimePicker, in a form', () => {
    it('submits the date part as ISO while the field keeps the typed text', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <form>
                <DateTimePicker name="starts" label="Session start" />
            </form>,
        );
        const form = container.querySelector('form');
        const date = screen.getByRole('combobox', { name: /Date/ });
        await user.type(date, '10/21/2026{Enter}');
        expect(date).toHaveValue('10/21/2026');
        expect(submitted(form).find(([key]) => key === 'starts-date')).toEqual(['starts-date', '2026-10-21']);
    });
});

describe('DateTimePicker, the hints', () => {
    it('takes a date typed the way its hint shows, and shows it the same way', async () => {
        const user = userEvent.setup();
        render(<DateTimePicker label="Session start" />);
        const date = screen.getByRole('combobox', { name: /Date/ });
        const typed = date.placeholder.replace('MM', '10').replace('DD', '21').replace('YYYY', '2026').replace('YY', '26');
        await user.type(date, `${typed}{Enter}`);
        expect(date).not.toHaveAttribute('aria-invalid', 'true');
        expect(date).toHaveValue(typed);
    });

    it('takes a time typed the way its hint shows, spaces included', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<DateTimePicker label="Session start" onValueChange={onValueChange} />);
        const time = screen.getByRole('combobox', { name: /Time/ });
        const typed = time.placeholder.replace('__', '10').replace('__', '45');
        await user.type(time, `${typed}{Enter}`);
        expect(time).not.toHaveAttribute('aria-invalid', 'true');
        expect(time).toHaveValue('10:45 AM');
        expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ time: '10:45 AM' }), expect.anything());
    });
});

describe('DateTimePicker, the reported date', () => {
    it('reports the date as the field shows it, and keeps its century when passed back', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const Saved = () => {
            const [date, setDate] = useState('');
            return (
                <DateTimePicker
                    label="Start"
                    dateValue={date}
                    onValueChange={(change) => {
                        onValueChange(change);
                        setDate(change.date);
                    }}
                />
            );
        };
        render(<Saved />);
        const date = screen.getByRole('combobox', { name: /Date/ });
        await user.type(date, '10/21/1999{Enter}');
        expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ date: '10/21/1999' }));
        expect(date).toHaveValue('10/21/1999');
    });

    it('still reads a saved two-digit year as 20XX', () => {
        render(<DateTimePicker label="Start" dateValue="03/14/26" />);
        expect(screen.getByRole('combobox', { name: /Date/ })).toHaveValue('03/14/2026');
    });
});

describe('DateTimePicker, prop names', () => {
    it('passes disabled and invalid to both halves', () => {
        const { rerender } = render(<DateTimePicker label="Start" disabled />);
        expect(screen.getByRole('combobox', { name: /Date/ })).toBeDisabled();
        expect(screen.getByRole('combobox', { name: /Time/ })).toBeDisabled();
        rerender(<DateTimePicker label="Start" invalid />);
        expect(screen.getByRole('combobox', { name: /Date/ })).toHaveAttribute('aria-invalid', 'true');
    });

    it('reports through onValueChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<DateTimePicker label="Start" onValueChange={onValueChange} />);
        await user.type(screen.getByRole('combobox', { name: /Date/ }), '10/21/2026{Enter}');
        expect(onValueChange).toHaveBeenCalled();
    });
});
