import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { STUDENT_GOALS } from '../fixtures.js';
import StudentPopup from './StudentPopup.jsx';
import PastNotes, { pastNotesOf } from './PastNotes.jsx';
import { NO_PAST_NOTES, SIX_PAST_NOTES, TWO_PAST_NOTES } from './pastNotesFixtures.js';

/**
 * Your past notes in the student pop-up: a collapsed section under Today's
 * note with the signed-in tutor's own earlier notes, the latest 3 first,
 * the rest behind Show all.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const open = ({ student, notes }, props = {}) => render(
    <div style={{ position: 'relative', blockSize: '100vh' }}>
        <StudentPopup show student={student} notes={notes} note="" {...props} />
    </div>,
);
const toggle = (count) => screen.getByRole('button', { name: `Your past notes (${count})` });
const list = () => screen.queryByTestId('student-popup-past-notes');

describe('Flows › Toolkit › Session view › Student pop-up › Your past notes', () => {
    describe('pastNotesOf', () => {
        it('keeps the tutor’s own non-blank notes, in the order they arrive', () => {
            expect(pastNotesOf(SIX_PAST_NOTES.notes).map((n) => n.when)).toEqual(['Nov 12', 'Nov 10', 'Oct 29', 'Oct 22', 'Oct 15']);
        });

        it('drops other tutors’ notes', () => {
            expect(pastNotesOf(TWO_PAST_NOTES.notes)).toHaveLength(2);
            expect(pastNotesOf(NO_PAST_NOTES.notes)).toEqual([]);
        });

        it('drops a note of only spaces', () => {
            expect(pastNotesOf([{ when: 'Nov 1', author: 'You', text: '  ' }])).toEqual([]);
        });
    });

    it('shows no section, and no count, when the tutor has no earlier notes', () => {
        open(NO_PAST_NOTES);
        expect(screen.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
        expect(list()).toBeNull();
    });

    it('shows no section for a student with no notes at all', () => {
        render(<PastNotes notes={[]} />);
        expect(screen.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
    });

    it('opens collapsed, with the count of the tutor’s own notes', () => {
        open(TWO_PAST_NOTES);
        expect(toggle(2)).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText(/Prefers the whiteboard/)).toBeNull();
    });

    it('sits under Today’s note', () => {
        open(TWO_PAST_NOTES);
        const note = screen.getByRole('textbox', { name: 'Today’s note' });
        expect(note.compareDocumentPosition(toggle(2)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('expands to the tutor’s notes only, each dated and read-only, newest first', async () => {
        const user = userEvent.setup();
        open(TWO_PAST_NOTES);
        await user.click(toggle(2));
        expect(toggle(2)).toHaveAttribute('aria-expanded', 'true');
        const notes = within(list());
        expect(notes.getByText('Nov 12')).toBeInTheDocument();
        expect(notes.getByText('Nov 5')).toBeInTheDocument();
        expect(notes.getByText(/Prefers the whiteboard/)).toBeInTheDocument();
        // The other tutor's note on Nov 10 is not the tutor's own.
        expect(notes.queryByText(/Quick with facts/)).toBeNull();
        expect(within(list()).queryByRole('textbox')).toBeNull();
        expect(list().textContent.indexOf('Nov 12')).toBeLessThan(list().textContent.indexOf('Nov 5'));
    });

    it('offers no Show all with 3 or fewer', async () => {
        const user = userEvent.setup();
        open(TWO_PAST_NOTES);
        await user.click(toggle(2));
        expect(screen.queryByRole('button', { name: /^Show all/ })).toBeNull();
    });

    it('opens to the latest 3 of 5, leaving out the blank note from the count', async () => {
        const user = userEvent.setup();
        open(SIX_PAST_NOTES);
        await user.click(toggle(5));
        const notes = within(list());
        expect(notes.getByText(/Finished the worksheet early/)).toBeInTheDocument();
        expect(notes.getByText(/Needs a check-in to get started/)).toBeInTheDocument();
        expect(notes.getByText(/Explained his steps clearly/)).toBeInTheDocument();
        expect(notes.queryByText(/Phone out during/)).toBeNull();
        expect(notes.queryByText(/First session/)).toBeNull();
        expect(screen.getByRole('button', { name: 'Show all 5 notes' })).toBeInTheDocument();
    });

    it('Show all opens the rest in place, and Show fewer folds them back', async () => {
        const user = userEvent.setup();
        open(SIX_PAST_NOTES);
        await user.click(toggle(5));
        await user.click(screen.getByRole('button', { name: 'Show all 5 notes' }));
        const notes = within(list());
        expect(notes.getByText(/Phone out during/)).toBeInTheDocument();
        expect(notes.getByText(/First session/)).toBeInTheDocument();
        // In place: the same Modal, the same tab, Today's note still there.
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(screen.getByRole('textbox', { name: 'Today’s note' })).toBeInTheDocument();

        const fewer = screen.getByRole('button', { name: 'Show fewer notes' });
        expect(fewer).toHaveAttribute('aria-expanded', 'true');
        await user.click(fewer);
        expect(within(list()).queryByText(/Phone out during/)).toBeNull();
        expect(screen.getByRole('button', { name: 'Show all 5 notes' })).toBeInTheDocument();
    });

    it('keeps the focus on the button that Show all and Show fewer share', async () => {
        const user = userEvent.setup();
        open(SIX_PAST_NOTES);
        await user.click(toggle(5));
        await user.click(screen.getByRole('button', { name: 'Show all 5 notes' }));
        expect(screen.getByRole('button', { name: 'Show fewer notes' })).toHaveFocus();
        await user.click(screen.getByRole('button', { name: 'Show fewer notes' }));
        expect(screen.getByRole('button', { name: 'Show all 5 notes' })).toHaveFocus();
    });

    it('leaves Today’s note and See all notes as they were', () => {
        open(SIX_PAST_NOTES);
        expect(screen.getByRole('textbox', { name: 'Today’s note' })).toHaveAttribute(
            'placeholder',
            'Add notes about this student. They show up in your session reflection.',
        );
        expect(screen.getByRole('button', { name: 'See all notes' })).toBeInTheDocument();
        expect(screen.getByText('Notes save as you type')).toBeInTheDocument();
    });

    it('puts a Goals heading above the goal cards on the Goals tab', async () => {
        const user = userEvent.setup();
        open(SIX_PAST_NOTES, { goals: STUDENT_GOALS['iris-calloway'] });
        await user.click(screen.getByRole('tab', { name: 'Goals' }));
        const panel = document.querySelector('[data-panel="goals"]');
        const heading = within(panel).getByRole('heading', { name: 'Goals' });
        const effort = within(panel).getByRole('heading', { name: 'Effort' });
        expect(heading.compareDocumentPosition(effort) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('draws no Goals heading over the empty state', async () => {
        const user = userEvent.setup();
        open(SIX_PAST_NOTES);
        await user.click(screen.getByRole('tab', { name: 'Goals' }));
        expect(screen.getByText('No goals yet')).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Goals' })).toBeNull();
    });
});
