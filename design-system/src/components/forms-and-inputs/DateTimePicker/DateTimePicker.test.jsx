import React from 'react';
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

describe('DateTimePicker, new and old prop names', () => {
    it('passes disabled and invalid to both halves, old names too', () => {
        const { rerender } = render(<DateTimePicker label="Start" disabled />);
        expect(screen.getByRole('combobox', { name: /Date/ })).toBeDisabled();
        expect(screen.getByRole('combobox', { name: /Time/ })).toBeDisabled();
        rerender(<DateTimePicker label="Start" isDisabled />);
        expect(screen.getByRole('combobox', { name: /Time/ })).toBeDisabled();
        rerender(<DateTimePicker label="Start" invalid />);
        expect(screen.getByRole('combobox', { name: /Date/ })).toHaveAttribute('aria-invalid', 'true');
    });

    it('reports through onValueChange and the deprecated onChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onChange = vi.fn();
        render(<DateTimePicker label="Start" onValueChange={onValueChange} onChange={onChange} />);
        await user.type(screen.getByRole('combobox', { name: /Date/ }), '10/21/2026{Enter}');
        expect(onValueChange).toHaveBeenCalled();
        expect(onChange).toHaveBeenCalledTimes(onValueChange.mock.calls.length);
    });
});
