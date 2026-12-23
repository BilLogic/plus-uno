import React, { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ReflectionsPage, { ReflectionDueCard } from './ReflectionsPage.jsx';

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

    it('names the reflection Write reflection opens, then the oldest', async () => {
        const user = userEvent.setup();
        const onWriteReflection = vi.fn();
        render(<ReflectionsPage onWriteReflection={onWriteReflection} />);
        expect(screen.getByText('Next is Wed, Nov 18, due in 5 h. The oldest is from Tue, Nov 3.')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Write reflection' }));
        expect(onWriteReflection).toHaveBeenCalledWith(expect.objectContaining({ date: 'Wed, Nov 18' }));
    });

    it('drops the Feedback count for a new tutor, who has nothing to rate', () => {
        const feedbackRow = () => within(screen.getByRole('navigation', { name: 'Main' })).getAllByText('Feedback')[0].closest('a, button');
        const { unmount } = render(<ReflectionsPage />);
        expect(feedbackRow()).toHaveTextContent('2');
        unmount();
        render(<ReflectionsPage state="new" />);
        expect(feedbackRow()).not.toHaveTextContent(/\d/);
    });

    it('moves focus to the page title once Try again takes itself away', async () => {
        const user = userEvent.setup();
        const Host = () => {
            const [state, setState] = useState('error');
            return <ReflectionsPage state={state} onRetry={() => setState('loading')} />;
        };
        render(<Host />);
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        expect(screen.getByRole('status')).toHaveTextContent('Loading reflections…');
        expect(screen.getByRole('heading', { level: 1, name: 'Reflections' })).toHaveFocus();
    });
});

describe('ReflectionDueCard', () => {
    const next = { date: 'Thu, Nov 5', due: 'Overdue' };

    it.each([
        ['one owed', { owedCount: 1, nextOwed: { date: 'Wed, Nov 18', due: 'Due in 5 h' }, oldestOwed: { date: 'Wed, Nov 18' } }, 'Next is Wed, Nov 18, due in 5 h.'],
        ['the next one overdue, an older one owed', { owedCount: 2, nextOwed: next, oldestOwed: { date: 'Tue, Nov 3' } }, 'Next is Thu, Nov 5, overdue. The oldest is from Tue, Nov 3.'],
        ['the next one overdue and the oldest', { owedCount: 2, nextOwed: next, oldestOwed: { date: 'Thu, Nov 5' } }, 'Next is Thu, Nov 5, overdue.'],
    ])('%s', (_, props, text) => {
        render(<ReflectionDueCard {...props} onTime={{ written: 4, of: 8 }} />);
        expect(screen.getByText(text)).toBeInTheDocument();
    });

    it('says nothing under "You\'re caught up"', () => {
        const { container } = render(<ReflectionDueCard owedCount={0} nextOwed={null} oldestOwed={null} onTime={{ written: 5, of: 9 }} />);
        expect(screen.getByRole('heading', { name: "You're caught up" })).toBeInTheDocument();
        expect(container.querySelector('p')).toBeNull();
    });

    it('names no reflection when none is owed, whatever it is passed', () => {
        const { container } = render(<ReflectionDueCard owedCount={0} nextOwed={next} oldestOwed={{ date: 'Tue, Nov 3' }} onTime={{ written: 5, of: 9 }} />);
        expect(container.querySelector('p')).toBeNull();
    });
});
