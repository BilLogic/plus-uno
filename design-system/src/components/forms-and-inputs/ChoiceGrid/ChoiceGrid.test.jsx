import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import ChoiceGrid from './ChoiceGrid';

const rows = [
    { id: 'clarity', label: 'Clarity' },
    { id: 'pacing', label: 'Pacing' },
];

const columns = [
    { id: 1, label: 'Low' },
    { id: 2, label: 'High' },
];

describe('ChoiceGrid', () => {
    it('renders radio rows as <tr> radiogroups named by row label, supports arrow keys and numeric column ids', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onLegacyChange = vi.fn();

        const Controlled = () => {
            const [values, setValues] = useState({ clarity: 1 });
            return (
                <ChoiceGrid
                    type="radio"
                    rows={rows}
                    columns={columns}
                    values={values}
                    onValueChange={(next, details) => {
                        onValueChange(next, details);
                        setValues(next);
                    }}
                    onChange={onLegacyChange}
                />
            );
        };

        render(<Controlled />);

        const clarityRow = screen.getByRole('radiogroup', { name: 'Clarity' });
        const pacingRow = screen.getByRole('radiogroup', { name: 'Pacing' });
        expect(clarityRow.tagName).toBe('TR');
        expect(pacingRow.tagName).toBe('TR');

        const clarityLow = within(clarityRow).getByRole('radio', { name: 'Clarity Low' });
        const clarityHigh = within(clarityRow).getByRole('radio', { name: 'Clarity High' });
        expect(clarityLow).toHaveAttribute('aria-checked', 'true');
        expect(within(pacingRow).getByRole('radio', { name: 'Pacing Low' })).toHaveAttribute('aria-checked', 'false');

        clarityLow.focus();
        await user.keyboard('{ArrowRight}');
        expect(document.activeElement).toBe(clarityHigh);
        expect(clarityHigh).toHaveAttribute('aria-checked', 'true');
        expect(onValueChange).toHaveBeenLastCalledWith({ clarity: 2 }, expect.objectContaining({ reason: 'list-navigation' }));
        expect(onLegacyChange).toHaveBeenLastCalledWith('clarity', 2);
    });

    it('supports checkbox mode with onValueChange and legacy onChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onLegacyChange = vi.fn();
        const initial = { clarity: { 1: true } };

        render(
            <ChoiceGrid
                type="checkbox"
                rows={rows}
                columns={columns}
                values={initial}
                onValueChange={onValueChange}
                onChange={onLegacyChange}
            />
        );

        await user.click(screen.getByRole('checkbox', { name: 'Clarity High' }));
        expect(onValueChange).toHaveBeenCalledWith(
            { clarity: { 1: true, 2: true } },
            expect.objectContaining({ reason: 'press' }),
        );
        expect(onLegacyChange).toHaveBeenCalledWith({ clarity: { 1: true, 2: true } });
        expect(initial.clarity[2]).toBeUndefined();
    });

    it('respects disabled, readOnly (focus without change), and legacy prop names', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <>
                <ChoiceGrid
                    type="radio"
                    rows={[{ id: 'r1', label: 'Row 1' }]}
                    columns={columns}
                    values={{ r1: 1 }}
                    isReadOnly
                    onValueChange={onValueChange}
                />
                <ChoiceGrid
                    type="radio"
                    rows={[{ id: 'r2', label: 'Row 2' }]}
                    columns={columns}
                    values={{ r2: 1 }}
                    isDisabled
                    onValueChange={onValueChange}
                />
            </>
        );

        const roLow = screen.getByRole('radio', { name: 'Row 1 Low' });
        const roHigh = screen.getByRole('radio', { name: 'Row 1 High' });
        roLow.focus();
        await user.keyboard('{ArrowRight}');
        expect(document.activeElement).toBe(roHigh);
        expect(roLow).toHaveAttribute('aria-checked', 'true');
        expect(onValueChange).not.toHaveBeenCalled();

        expect(screen.getByRole('radio', { name: 'Row 2 Low' })).toHaveAttribute('data-disabled');
    });

    it('exposes ChoiceGrid radio rows by row name via createAgent', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();

        render(
            <ChoiceGrid
                type="radio"
                rows={rows}
                columns={columns}
                values={{ clarity: 1 }}
                onValueChange={onValueChange}
            />
        );

        const snap = agent.snapshot();
        expect(snap.find((c) => c.label === 'Clarity')).toMatchObject({ component: 'radio', label: 'Clarity', value: '1' });
        expect(snap.find((c) => c.label === 'Pacing')).toMatchObject({ component: 'radio', label: 'Pacing', value: null });

        await agent.act({ steps: [{ ref: 'Pacing', action: 'setValue', args: ['2'] }] });
        expect(onValueChange).toHaveBeenCalledWith(
            { clarity: 1, pacing: 2 },
            expect.objectContaining({ source: 'agent' }),
        );
    });
});
