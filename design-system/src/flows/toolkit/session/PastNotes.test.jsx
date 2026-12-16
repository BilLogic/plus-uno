import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import StudentPopup from './StudentPopup.jsx';
import PastNotes, { pastNotesOf } from './PastNotes.jsx';

/**
 * Your past notes in the student pop-up: a collapsed section under Today's
 * note with the signed-in tutor's own earlier notes, the latest 3 first,
 * the rest behind Show all.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const STUDENT = { id: 'riley-quinn', name: 'Riley Quinn', firstName: 'Riley', goalStatus: 'Checked' };

const ONLY_OTHER_NOTES = [
    { when: 'Nov 12', author: 'Priya S.', text: 'Likes to read the problem aloud before starting.' },
    { when: 'Nov 10', author: 'Marcus L.', text: 'Strong on fractions, slower on word problems.' },
];

const BLANK_OWN_NOTES = [
    { when: 'Nov 12', author: 'You', text: '' },
    { when: 'Nov 10', author: 'You', text: '   ' },
    { when: 'Nov 5', author: 'Marcus L.', text: 'Other tutor note.' },
];

const THREE_OWN_NOTES = [
    { when: 'Nov 12', author: 'You', text: 'First own note: solved two-step equations.' },
    { when: 'Nov 10', author: 'Priya S.', text: 'Other tutor note: needed a break.' },
    { when: 'Nov 5', author: 'You', text: 'Second own note: worked with area models.' },
    { when: 'Oct 29', author: 'You', text: 'Third own note: asked for harder problems.' },
];

const FOUR_OWN_NOTES = [
    { when: 'Nov 12', author: 'You', text: 'First own note: solved two-step equations.' },
    { when: 'Nov 10', author: 'Priya S.', text: 'Other tutor note: needed a break.' },
    { when: 'Nov 8', author: 'You', text: 'Second own note: worked with area models.' },
    { when: 'Nov 5', author: 'You', text: 'Third own note: asked for harder problems.' },
    { when: 'Oct 29', author: 'You', text: 'Fourth own note: confident with unit rates.' },
];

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
            expect(pastNotesOf(FOUR_OWN_NOTES).map((n) => n.when)).toEqual(['Nov 12', 'Nov 8', 'Nov 5', 'Oct 29']);
        });

        it('other tutors’ notes never count', () => {
            expect(pastNotesOf(ONLY_OTHER_NOTES)).toEqual([]);
        });

        it('a blank own note and an own note of only spaces do not count', () => {
            expect(pastNotesOf(BLANK_OWN_NOTES)).toEqual([]);
        });
    });

    it('other tutors’ notes never count; a list with only other tutors’ notes renders nothing', () => {
        open({ student: STUDENT, notes: ONLY_OTHER_NOTES });
        expect(screen.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
        expect(list()).toBeNull();
    });

    it('a blank own note and an own note of only spaces do not count', () => {
        open({ student: STUDENT, notes: BLANK_OWN_NOTES });
        expect(screen.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
        expect(list()).toBeNull();
    });

    it('shows no section for a student with no notes at all', () => {
        render(<PastNotes notes={[]} />);
        expect(screen.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
    });

    it('starts closed', () => {
        open({ student: STUDENT, notes: THREE_OWN_NOTES });
        expect(toggle(3)).toHaveAttribute('aria-expanded', 'false');
        expect(list()).toBeNull();
    });

    it('sits under Today’s note', () => {
        open({ student: STUDENT, notes: THREE_OWN_NOTES });
        const note = screen.getByRole('textbox', { name: 'Today’s note' });
        expect(note.compareDocumentPosition(toggle(3)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('exactly 3 own notes: all 3 shown, no Show all Button', async () => {
        const user = userEvent.setup();
        open({ student: STUDENT, notes: THREE_OWN_NOTES });
        await user.click(toggle(3));
        expect(toggle(3)).toHaveAttribute('aria-expanded', 'true');
        const notes = within(list());
        expect(notes.getByText('Nov 12')).toBeInTheDocument();
        expect(notes.getByText('Nov 5')).toBeInTheDocument();
        expect(notes.getByText('Oct 29')).toBeInTheDocument();
        expect(notes.getByText('First own note: solved two-step equations.')).toBeInTheDocument();
        expect(notes.getByText('Second own note: worked with area models.')).toBeInTheDocument();
        expect(notes.getByText('Third own note: asked for harder problems.')).toBeInTheDocument();
        expect(notes.queryByText(/Other tutor note/)).toBeNull();
        expect(within(list()).queryByRole('textbox')).toBeNull();
        expect(screen.queryByRole('button', { name: /^Show all/ })).toBeNull();
    });

    it('exactly 4 own notes: 3 shown, Button "Show all 4 notes"; after it, 4 shown and "Show fewer notes"; after that, 3 shown', async () => {
        const user = userEvent.setup();
        open({ student: STUDENT, notes: FOUR_OWN_NOTES });
        await user.click(toggle(4));
        const notes = within(list());
        expect(notes.getByText('First own note: solved two-step equations.')).toBeInTheDocument();
        expect(notes.getByText('Second own note: worked with area models.')).toBeInTheDocument();
        expect(notes.getByText('Third own note: asked for harder problems.')).toBeInTheDocument();
        expect(notes.queryByText('Fourth own note: confident with unit rates.')).toBeNull();

        const showAll = screen.getByRole('button', { name: 'Show all 4 notes' });
        expect(showAll).toBeInTheDocument();
        expect(showAll).toHaveAttribute('aria-expanded', 'false');

        await user.click(showAll);
        expect(notes.getByText('Fourth own note: confident with unit rates.')).toBeInTheDocument();
        // In place: the same Modal, the same tab, Today's note still there.
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(screen.getByRole('textbox', { name: 'Today’s note' })).toBeInTheDocument();

        const fewer = screen.getByRole('button', { name: 'Show fewer notes' });
        expect(fewer).toBeInTheDocument();
        expect(fewer).toHaveAttribute('aria-expanded', 'true');

        await user.click(fewer);
        expect(within(list()).queryByText('Fourth own note: confident with unit rates.')).toBeNull();
        expect(screen.getByRole('button', { name: 'Show all 4 notes' })).toBeInTheDocument();
    });

    it('Show all and Show fewer by keyboard: focus the Button, press {Enter}, assert the Button still has focus each time', async () => {
        const user = userEvent.setup();
        open({ student: STUDENT, notes: FOUR_OWN_NOTES });
        await user.click(toggle(4));
        const showAll = screen.getByRole('button', { name: 'Show all 4 notes' });
        showAll.focus();
        expect(showAll).toHaveFocus();

        await user.keyboard('{Enter}');
        const showFewer = screen.getByRole('button', { name: 'Show fewer notes' });
        expect(showFewer).toBeInTheDocument();
        expect(showFewer).toHaveFocus();

        await user.keyboard('{Enter}');
        const showAllAgain = screen.getByRole('button', { name: 'Show all 4 notes' });
        expect(showAllAgain).toBeInTheDocument();
        expect(showAllAgain).toHaveFocus();
    });

    it('the note field stays editable and carries the new placeholder', () => {
        open({ student: STUDENT, notes: FOUR_OWN_NOTES });
        const noteField = screen.getByRole('textbox', { name: 'Today’s note' });
        expect(noteField).toBeEnabled();
        expect(noteField).toHaveAttribute(
            'placeholder',
            'Add notes about this student. They show up in your session reflection.',
        );
        expect(screen.getByRole('button', { name: 'See all notes' })).toBeInTheDocument();
        expect(screen.getByText('Notes save as you type')).toBeInTheDocument();
    });

    it('defaultOpen starts the section opened', () => {
        render(<PastNotes notes={THREE_OWN_NOTES} defaultOpen />);
        expect(toggle(3)).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('First own note: solved two-step equations.')).toBeInTheDocument();
    });

    it('defaultShowAll starts with all notes shown', () => {
        render(<PastNotes notes={FOUR_OWN_NOTES} defaultOpen defaultShowAll />);
        expect(screen.getByRole('button', { name: 'Show fewer notes' })).toBeInTheDocument();
        expect(screen.getByText('Fourth own note: confident with unit rates.')).toBeInTheDocument();
    });
});
