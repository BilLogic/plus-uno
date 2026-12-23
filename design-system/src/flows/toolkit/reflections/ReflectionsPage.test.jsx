import React, { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ReflectionsPage from './ReflectionsPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('ReflectionsPage', () => {
    it('selects pill and calls onViewChange when uncontrolled and onViewChange is provided', async () => {
        const user = userEvent.setup();
        const onViewChange = vi.fn();

        render(<ReflectionsPage onViewChange={onViewChange} />);

        const toWritePill = screen.getByRole('tab', { name: 'To write' });
        await user.click(toWritePill);

        expect(toWritePill).toHaveAttribute('aria-selected', 'true');
        expect(onViewChange).toHaveBeenCalledWith('to-write');
    });

    it('delegates to onViewChange without local update when view is controlled', async () => {
        const user = userEvent.setup();
        const onViewChange = vi.fn();

        const Controlled = () => {
            const [view, setView] = useState('all');
            return (
                <ReflectionsPage
                    view={view}
                    onViewChange={(next) => {
                        onViewChange(next);
                        setView(next);
                    }}
                />
            );
        };

        render(<Controlled />);

        const toWritePill = screen.getByRole('tab', { name: 'To write' });
        await user.click(toWritePill);

        expect(toWritePill).toHaveAttribute('aria-selected', 'true');
        expect(onViewChange).toHaveBeenCalledWith('to-write');
    });

    it('does not select pill locally when controlled and parent does not update view', async () => {
        const user = userEvent.setup();
        const onViewChange = vi.fn();

        render(<ReflectionsPage view="all" onViewChange={onViewChange} />);

        const toWritePill = screen.getByRole('tab', { name: 'To write' });
        await user.click(toWritePill);

        expect(toWritePill).toHaveAttribute('aria-selected', 'false');
        expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
        expect(onViewChange).toHaveBeenCalledWith('to-write');
    });

    it('formats row times with en dash and AM/PM in the table cells', () => {
        render(<ReflectionsPage />);
        const cells = screen.getAllByRole('cell');
        const cellTexts = cells.map((cell) => cell.textContent);
        expect(cellTexts).toContain('3:30–4:30 PM');
        expect(cellTexts).toContain('2:15–3:15 PM');
        expect(cellTexts).not.toContain('3:30 to 4:30');
    });

    it('splits School and Teacher into separate columns', () => {
        render(<ReflectionsPage />);
        const headers = screen.getAllByRole('columnheader').map((header) => header.textContent.replace(/, (not sorted|sorted .*)$/, ''));
        expect(headers).toEqual(['Date', 'Time', 'School', 'Teacher', 'Students', 'Status', 'Action']);
        const cellTexts = screen.getAllByRole('cell').map((cell) => cell.textContent);
        expect(cellTexts).toContain('Lincoln Middle');
        expect(cellTexts).toContain('Ms. Whitaker, period 8');
        expect(cellTexts).toContain('Westview K-8');
        expect(cellTexts).toContain('Mr. Okafor');
    });

    it('opens every row by its date, and says one word only on the rows that wait for the tutor', async () => {
        const user = userEvent.setup();
        const onOpen = vi.fn();
        render(<ReflectionsPage onOpen={onOpen} />);
        const table = screen.getByRole('table', { name: 'Reflections, owed first' });
        const rowOf = (date) => within(table).getByRole('link', { name: date }).closest('tr');
        const wordsOn = (date) => within(rowOf(date)).queryAllByRole('button').map((button) => [button.textContent, button.getAttribute('aria-label')]);
        expect(wordsOn('Wed, Nov 18')).toEqual([['Write', 'Write the reflection for Wed, Nov 18']]);
        expect(wordsOn('Thu, Nov 5')).toEqual([['Explain', 'Explain absence for Thu, Nov 5']]);
        expect(wordsOn('Mon, Nov 9')).toEqual([['Report', 'Report what happened for Mon, Nov 9']]);
        expect(wordsOn('Tue, Nov 17')).toEqual([]);

        await user.click(within(rowOf('Mon, Nov 9')).getByText('Westview K-8'));
        expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 9' }), 'report');
        await user.click(within(table).getByRole('link', { name: 'Tue, Nov 17' }));
        expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Tue, Nov 17' }), 'view');
        await user.click(within(table).getByRole('button', { name: 'Explain absence for Thu, Nov 5' }));
        expect(onOpen).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Thu, Nov 5' }), 'explain-absence');
        expect(onOpen).toHaveBeenCalledTimes(3);
    });
});
