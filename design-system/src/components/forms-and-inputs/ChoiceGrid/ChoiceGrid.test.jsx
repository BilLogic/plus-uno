import React, { useState } from 'react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

        const Controlled = () => {
            const [values, setValues] = useState({ clarity: 1 });
            return (
                <ChoiceGrid
                    type="radio"
                    rows={rows}
                    columns={columns}
                    value={values}
                    onValueChange={(next, details) => {
                        onValueChange(next, details);
                        setValues(next);
                    }}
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
    });

    it('supports checkbox mode with onValueChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const initial = { clarity: { 1: true } };

        render(
            <ChoiceGrid
                type="checkbox"
                rows={rows}
                columns={columns}
                value={initial}
                onValueChange={onValueChange}
            />
        );

        await user.click(screen.getByRole('checkbox', { name: 'Clarity High' }));
        expect(onValueChange).toHaveBeenCalledWith(
            { clarity: { 1: true, 2: true } },
            expect.objectContaining({ reason: 'press' }),
        );
        expect(initial.clarity[2]).toBeUndefined();
    });

    it('respects disabled, and readOnly (focus without change)', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <>
                <ChoiceGrid
                    type="radio"
                    rows={[{ id: 'r1', label: 'Row 1' }]}
                    columns={columns}
                    value={{ r1: 1 }}
                    readOnly
                    onValueChange={onValueChange}
                />
                <ChoiceGrid
                    type="radio"
                    rows={[{ id: 'r2', label: 'Row 2' }]}
                    columns={columns}
                    value={{ r2: 1 }}
                    disabled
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

        // An app's own state, which the agent's choice updates.
        const App = () => {
            const [value, setValue] = useState({ clarity: 1 });
            return (
                <ChoiceGrid
                    type="radio"
                    rows={rows}
                    columns={columns}
                    value={value}
                    onValueChange={(next, details) => { onValueChange(next, details); setValue(next); }}
                />
            );
        };
        render(<App />);

        const snap = agent.snapshot();
        expect(snap.find((c) => c.label === 'Clarity')).toMatchObject({ component: 'radio', label: 'Clarity', value: '1' });
        expect(snap.find((c) => c.label === 'Pacing')).toMatchObject({ component: 'radio', label: 'Pacing', value: null });

        await agent.act({ steps: [{ ref: 'Pacing', action: 'setValue', args: ['2'] }] });
        expect(onValueChange).toHaveBeenCalledWith(
            { clarity: 1, pacing: 2 },
            expect.objectContaining({ source: 'agent' }),
        );
        expect(agent.snapshot().find((c) => c.label === 'Pacing')).toMatchObject({ value: '2' });
    });
});

describe('ChoiceGrid, wider than its place', () => {
    let size;
    let observers;

    beforeEach(() => {
        size = { scrollWidth: 400, clientWidth: 100 };
        observers = [];
        for (const name of Object.keys(size)) {
            vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(() => size[name]);
        }
        vi.stubGlobal('ResizeObserver', class {
            constructor(callback) { this.callback = callback; observers.push(this); }
            observe() {}
            unobserve() {}
            disconnect() {}
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    const report = () => act(() => observers.forEach((observer) => observer.callback([])));
    const area = () => document.querySelector('.plus-choice-grid-wrapper');
    const renderGrid = (props) => {
        const grid = (more) => <ChoiceGrid rows={rows} columns={columns} value={{}} onValueChange={() => {}} {...props} {...more} />;
        const { rerender } = render(grid());
        report();
        return (more) => rerender(grid(more));
    };

    it.each(['radio', 'checkbox'])('is one named tab stop while disabled, in %s mode', async (type) => {
        renderGrid({ type, disabled: true });
        await waitFor(() => expect(screen.getByRole('group', { name: 'Choice grid' })).toBe(area()));
        await userEvent.tab();
        expect(area()).toHaveFocus();
    });

    it('is a named tab stop inside a disabled fieldset, which disables the choices too', async () => {
        render(<fieldset disabled><ChoiceGrid rows={rows} columns={columns} value={{}} onValueChange={() => {}} /></fieldset>);
        report();
        await waitFor(() => expect(screen.getByRole('group', { name: 'Choice grid' }).tabIndex).toBe(0));
    });

    it('is a region with the grid\'s own name when it has one', async () => {
        renderGrid({ disabled: true, 'aria-label': 'Session feedback' });
        await waitFor(() => expect(screen.getByRole('region', { name: 'Session feedback' })).toBe(area()));
    });

    it('is neither a tab stop nor named while everything fits', async () => {
        size.scrollWidth = 100;
        renderGrid({ disabled: true });
        expect(area().tabIndex).toBe(-1);
        expect(area()).not.toHaveAttribute('role');
        expect(area()).not.toHaveAttribute('aria-label');
    });

    it.each([{}, { readOnly: true }])('leaves Tab to the choices when they take focus (%o)', async (props) => {
        const update = renderGrid({ type: 'checkbox', ...props });
        expect(area().tabIndex).toBe(-1);
        update({ disabled: true });
        await waitFor(() => expect(area().tabIndex).toBe(0));
        update({ disabled: false });
        await waitFor(() => expect(area().tabIndex).toBe(-1));
    });

    it.each([
        ['radio', { clarity: 1 }, { ref: 'Clarity', action: 'setValue', args: ['2'] }],
        ['checkbox', { clarity: { 1: true } }, { ref: 'Clarity High', action: 'setChecked', args: [true] }],
    ])('keeps a disabled %s choice as it is, by press, key or agent', async (type, value, step) => {
        const onValueChange = vi.fn();
        const agent = createAgent();
        const update = renderGrid({ type, value, disabled: true, onValueChange });
        const high = screen.getByRole(type, { name: 'Clarity High' });

        fireEvent.click(high);
        fireEvent.click(high.closest('td'));
        fireEvent.click(high.parentElement.querySelector('input'));
        high.focus();
        for (const key of [' ', 'Enter', 'ArrowRight', 'ArrowLeft']) fireEvent.keyDown(high, { key });
        await agent.act({ steps: [step] }).catch(() => {});

        expect(onValueChange).not.toHaveBeenCalled();
        expect(high).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole(type, { name: 'Clarity Low' })).toHaveAttribute('aria-checked', 'true');

        // The same agent step does change an enabled grid.
        onValueChange.mockImplementation((next) => update({ disabled: false, value: next }));
        update({ disabled: false });
        await agent.act({ steps: [step] });
        expect(onValueChange).toHaveBeenCalledOnce();
        await waitFor(() => expect(high).toHaveAttribute('aria-checked', 'true'));
    });
});
