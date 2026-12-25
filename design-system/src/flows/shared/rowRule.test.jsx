import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import FlagsTable, { visibleRecordings } from '../admin/coaching/FlagsTable.jsx';
import { COACHING_TODAY, DEFAULT_FILTERS, ME, OPEN_RECORDINGS, SCOPES, SCOPE_OPTIONS } from '../admin/coaching/fixtures.js';
import AlsoAssignedTable from '../training/lessons/AlsoAssignedTable.jsx';
import { LessonsTable } from '../training/onboarding/OnboardingStepsTable.jsx';
import AddTutorsModal from '../admin/tutors/AddTutorsModal.jsx';
import RosterRecapSection from '../toolkit/reflection/RosterRecapSection.jsx';

afterEach(cleanup);

const COACHING_PROPS = { recordings: OPEN_RECORDINGS, supervisor: ME, scopes: SCOPES, scopeOptions: SCOPE_OPTIONS, today: COACHING_TODAY };

// The row rule: the row opens, a word only when it is the person's turn, anything else in "…".
describe('the other rows follow the row rule', () => {
    it('Coaching: the quote is plain text, and the row opens the Panel', () => {
        const onOpenRecording = vi.fn();
        render(<FlagsTable {...COACHING_PROPS} onOpenRecording={onOpenRecording} />);
        // The first row of the person's own queue, oldest High first.
        const first = visibleRecordings(COACHING_PROPS, DEFAULT_FILTERS)[0];
        expect(screen.queryByRole('button', { name: first.moment })).toBeNull();
        fireEvent.click(screen.getByText(first.moment));
        expect(onOpenRecording).toHaveBeenCalledWith(expect.objectContaining({ id: first.id }), expect.anything());
        expect(screen.getByRole('link', { name: first.tutor })).toBeInTheDocument();
    });

    it('Assigned lessons: no word, the row and its name open the lesson', () => {
        const onStart = vi.fn();
        render(<AlsoAssignedTable assigned={[{ id: 'a', title: 'Giving Feedback', details: 'From Sam R.', length: '12 min' }]} onStart={onStart} />);
        expect(screen.queryByRole('button', { name: /^Start/ })).toBeNull();
        fireEvent.click(screen.getByText('From Sam R.'));
        fireEvent.click(screen.getByRole('link', { name: 'Giving Feedback' }));
        expect(onStart.mock.calls).toEqual([['a'], ['a']]);
    });

    it('Onboarding: Start on what is left, named with its lesson', () => {
        const onStartLesson = vi.fn();
        const onOpenLesson = vi.fn();
        render(<LessonsTable lessons={{ meta: '0 of 1 done', rows: [{ id: 'l', number: 1, title: 'Giving Feedback', minutes: 12, time: '12 min', status: 'not-started', action: 'Start' }] }} onStartLesson={onStartLesson} onOpenLesson={onOpenLesson} />);
        const word = screen.getByRole('button', { name: 'Start: Giving Feedback' });
        expect(word).toHaveClass('plus-row-action__word');
        fireEvent.click(word);
        expect(onStartLesson).toHaveBeenCalledTimes(1);
        expect(onOpenLesson).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('link', { name: 'Giving Feedback' }));
        expect(onOpenLesson).toHaveBeenCalledTimes(1);
    });

    it('Tutor import: Skip and Fix', () => {
        render(<AddTutorsModal show initialTab="multiple" step="rows" />);
        const skip = screen.getByRole('button', { name: 'Skip duplicate for Leah Park' });
        const fix = screen.getByRole('button', { name: 'Fix: use Carnegie Mellon for Sofia Reyes' });
        expect([skip.textContent, fix.textContent]).toEqual(['Skip', 'Fix']);
        expect(screen.getByText('“Carnegie Melon” should be Carnegie Mellon')).toBeInTheDocument();
    });

    it('Roster changes: Edit and Withdraw sit in "…", Undo stays in view', async () => {
        render(<RosterRecapSection rosterChanges={[
            { id: 'move', student: 'Lena Duarte', change: 'Move', status: 'pending' },
            { id: 'name', student: 'Izzy Calloway', change: 'Preferred name', status: 'saved' },
        ]} />);
        expect(screen.queryByRole('button', { name: /^(Edit|Withdraw)$/ })).toBeNull();
        expect(screen.getByRole('button', { name: 'Undo the name change for Izzy Calloway' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'More for Lena Duarte' }));
        const menu = await screen.findByRole('menu');
        expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Edit', 'Withdraw']);
    });
});
