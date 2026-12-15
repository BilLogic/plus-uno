import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentPopup from './StudentPopup.jsx';
import { PRE_SESSION_ROSTER, SESSIONS_LEFT, STUDENT_GOALS, STUDENT_NOTES, STUDENT_TIPS } from '../fixtures.js';
import * as stories from './StudentPopup.stories.jsx';
import { NO_PAST_NOTES, SIX_PAST_NOTES, TWO_PAST_NOTES } from './pastNotesFixtures.js';

const studentOf = (id) => {
    const { name, firstName, goalStatus } = PRE_SESSION_ROSTER.find((s) => s.id === id);
    return { id, name, firstName, goalStatus };
};
const IRIS = studentOf('iris-calloway');
const MATEO = studentOf('mateo-brandt');
const WREN = studentOf('wren-haddad');
const forStudent = (student) => ({
    student,
    sessionsLeft: SESSIONS_LEFT[student.id],
    tips: STUDENT_TIPS[student.id] ?? [],
    notes: STUDENT_NOTES[student.id] ?? [],
    goals: STUDENT_GOALS[student.id],
});

/** A made-up student with the notes a past-notes story needs, in place of a roster student. */
const forFictional = ({ student, notes }) => ({ student, sessionsLeft: 4, tips: [], notes, goals: undefined });

const DIALOG = '[role="dialog"]';
const TIPS = '[data-testid="student-popup-tips"]';
const NOTES = '[data-testid="student-popup-notes"]';

export const ANATOMY = [
    { label: 'Student name', selector: `${DIALOG} h1`, component: 'Heading', description: 'The student’s full name, naming the Modal', side: 'top', at: 'start' },
    { label: 'Goal status', selector: `${DIALOG} .plus-status`, component: 'StatusTag', description: 'As the row words it: "To set", "Check due", "Update due" (warning) or "Checked" (success)', side: 'top', at: 'middle' },
    { label: 'Sessions left', selector: `${DIALOG} .plus-tag`, component: 'Tag', description: '"{n} sessions left", neutral', side: 'top', at: 'middle' },
    { label: 'Close', selector: `${DIALOG} .plus-close-btn`, component: 'CloseButton', description: 'Closes the pop-up; focus goes back to the row’s Notes and goals', side: 'top', at: 'end' },
    { label: 'Tabs', selector: `${DIALOG} [role="tablist"]`, component: 'Modal tabs', description: 'Tips and notes (open first) and Goals', side: 'start', at: 'start' },
    { label: 'Tips', selector: `${TIPS} .plus-template-section-header h2`, component: 'Heading (Section header)', description: 'Names the tips; its description opens with the AI sparkle', side: 'start', at: 'start' },
    { label: 'AI summary line', selector: `${TIPS} [data-ai-summary]`, component: 'AiIcon and text', description: '"AI summary of {n} notes from {m} tutors · Updated {date}"', side: 'start', at: 'middle' },
    { label: 'Who sees this', selector: `${TIPS} button[aria-label="Who sees this"]`, component: 'IconButton, subtle', description: 'Its tooltip says tutors and supervisors see tips and notes', side: 'end', at: 'start' },
    { label: 'Tip row', selector: `${TIPS} .plus-accordion-item`, component: 'AccordionItem', description: 'Try, Watch or Avoid with its icon, and the tip on one line', side: 'start', at: 'middle' },
    { label: 'Confidence', selector: `${TIPS} [data-confidence]`, component: 'Tag, gray', description: 'High, Medium or Low confidence; its tooltip names the tutors, sessions and when it was last seen', side: 'end', at: 'middle' },
    { label: 'Notes', selector: `${NOTES} .plus-template-section-header h2`, component: 'Heading (Section header)', description: 'Names the notes section', side: 'start', at: 'middle' },
    { label: 'See all notes', selector: `${NOTES} .plus-template-section-header button`, component: 'Button, subtle', description: 'Turns the Modal into All notes', side: 'end', at: 'middle' },
    { label: 'Today’s note', selector: `${NOTES} textarea`, component: 'TextArea', description: 'Today’s note for this student; it saves as the tutor types', side: 'bottom', at: 'middle' },
    { label: 'Your past notes', selector: `${NOTES} [data-testid="student-popup-past-notes"]`, component: 'Accordion, grouped', description: '"Your past notes ({count})", collapsed under Today’s note: the tutor’s own earlier notes, dated and read-only, newest first', side: 'end', at: 'end' },
    { label: 'Save status', selector: `${NOTES} .plus-field-caption`, component: 'TextArea caption', description: '"Saved" with a check after the note saves; "Notes save as you type" while it is empty', side: 'bottom', at: 'end' },
    { label: 'Goal check-in', selector: `${DIALOG} .plus-dialog-footer button`, component: 'Button, primary', description: '"Start goal check-in"; "Edit goals" (default) once the student is Checked. It switches this Modal to the goal check-in', side: 'bottom', at: 'end' },
];

export const RULES = [
    'One Modal, 8 columns wide: See all notes turns it into All notes, and Back returns; it never opens a second Modal.',
    'Tutors and supervisors see tips and notes; the info button beside Tips says so.',
    'Tips are an AI summary of every tutor’s notes, grouped Try, Watch and Avoid. Confidence is High at 3 or more tutors and 5 or more sessions, Medium at 2 and 3, Low below.',
    'Today’s note saves 800 ms after typing stops, and "Saved" shows for 2 seconds. A failed save keeps the text and offers Try again; a note over 500 characters does not save until shortened.',
    'Today’s note is kept with the session for each student: it is still there after closing, a stage change or Save and exit, and arrives in Reflect as the student’s Session note.',
    'Your past notes sits under Today’s note, collapsed, with the count of the tutor’s own earlier notes (not today’s, not blank ones). It opens to the latest 3, newest first, each dated and read-only; with 4 or more, Show all {count} notes opens the rest in place and Show fewer notes folds them back. With none, the section is not drawn.',
    'Goals shows Effort and Progress, each with this week’s goal and a bullet chart of the weeks so far (the same history as a table for screen readers), and, for a student prompted for one, the strategy or "No strategy set yet". Before the first goal check-in it shows its empty state.',
    'Start goal check-in, or Edit goals once the student is Checked, switches this Modal to the goal check-in (its own Part).',
];

const DEFAULT_PROPS = {
    ...forStudent(IRIS),
    show: true,
    note: '',
    onNoteChange: fn(),
    onSaveNote: fn(() => Promise.resolve()),
    onClose: fn(),
};

/**
 * The pop-up over a stand-in screen, as the docs draw it: it covers its
 * positioned container. It keeps its own note, so a story can type. Still
 * (inert) unless `isFocused`, which leaves it live so the pop-up's own open
 * focus puts the focus ring on Today's note, as the Typing state draws it.
 */
const Framed = ({ note: initialNote = '', onNoteChange, isFocused = false, ...props }) => {
    const [note, setNote] = useState(initialNote);
    return (
        <div inert={!isFocused || undefined} style={{ position: 'relative', blockSize: 'var(--size-5400)', width: '100%' }}>
            <StudentPopup
                {...props}
                note={note}
                onNoteChange={(text) => { setNote(text); onNoteChange?.(text); }}
            />
        </div>
    );
};
Framed.propTypes = {
    ...StudentPopup.propTypes,
    /** Leaves the pop-up live, so Today's note takes the focus ring as it opens. */
    isFocused: PropTypes.bool,
};

const renderPage = () => (
    <PartPage
        part="StudentPopup"
        flow="Toolkit"
        component={Framed}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

const dialogOf = (canvasElement) => within(canvasElement.querySelector(DIALOG));
const field = (canvasElement) => canvasElement.querySelector(`${DIALOG} textarea`);

/**
 * Toolkit › Parts › Student pop-up: the Modal Notes and goals opens on a
 * student in Work with students, with their tips, every tutor's notes and
 * Today's note.
 */
export default {
    title: 'Flows/Toolkit/Parts/Student pop-up',
    component: StudentPopup,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <Framed {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    name: 'Student pop-up',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const live = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${DIALOG}`);
        await expect(live).not.toBeNull();
        await expect(live).toHaveTextContent('Iris Calloway');
        for (const { label, selector } of ANATOMY.filter((a) => a.label !== 'Confidence')) {
            await expect(live.ownerDocument.querySelector(`section[aria-labelledby="heading-the-part"] ${selector}`), `anatomy "${label}" resolves`).not.toBeNull();
        }
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** Note empty: the field waits, with "Notes save as you type" under it. */
export const NoteEmpty = {
    name: 'Note empty',
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(field(canvasElement)).toHaveAttribute('placeholder', 'Add notes about this student. They show up in your session reflection.');
        await expect(dialog.getByText('Notes save as you type')).toBeInTheDocument();
    },
};

/** Typing: a note written, not yet saved; the field has the focus ring and no caption. */
export const Typing = {
    name: 'Typing',
    args: { note: 'Quiet during word problems', isFocused: true },
    play: async ({ canvasElement }) => {
        await expect(field(canvasElement)).toHaveValue('Quiet during word problems');
        await waitFor(() => expect(field(canvasElement)).toHaveFocus());
        await expect(dialogOf(canvasElement).queryByText('Notes save as you type')).toBeNull();
    },
};

/** Saved: the note saved; "Saved" with a check under it. */
export const Saved = {
    name: 'Saved',
    args: { note: 'Quiet during word problems. Did better once we drew it out.', initialSaveStatus: 'saved' },
    play: async ({ canvasElement }) => {
        await expect(dialogOf(canvasElement).getByText('Saved')).toBeInTheDocument();
    },
};

/** Save failed: the text kept, the field invalid, with Try again. */
export const SaveFailed = {
    name: 'Save failed',
    args: { note: 'Quiet during word problems.', initialSaveStatus: 'failed' },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('Didn’t save. Your note is safe here.')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
        await expect(field(canvasElement)).toHaveAttribute('aria-invalid', 'true');
    },
};

/** Too long: over 500 characters; it does not save until shortened. */
export const TooLong = {
    name: 'Too long',
    args: { note: 'Quiet during word problems, then '.repeat(16).trim() },
    play: async ({ canvasElement }) => {
        await expect(dialogOf(canvasElement).getByText('Shorten to 500 characters to save')).toBeInTheDocument();
        await expect(field(canvasElement)).toHaveAttribute('aria-invalid', 'true');
    },
};

/** Tip open: a tip's reason and its confidence tag. */
export const TipOpen = {
    name: 'Tip open',
    args: { initialOpenTips: ['0'] },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('High confidence')).toBeInTheDocument();
        await expect(dialog.getByText('AI summary of 14 notes from 5 tutors · Updated Nov 12')).toBeInTheDocument();
    },
};

/** Every confidence: Mateo's three tips open, High, Low and Medium. */
export const EveryConfidence = {
    name: 'Every confidence',
    args: { ...forStudent(MATEO), initialOpenTips: ['0', '1', '2'] },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        for (const level of ['High', 'Medium', 'Low']) {
            await expect(dialog.getByText(`${level} confidence`)).toBeInTheDocument();
        }
    },
};

/** No notes yet: a student no tutor has written a note about, so there are no tips and no See all notes. */
export const NoNotesYet = {
    name: 'No notes yet',
    args: forStudent(WREN),
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('No tips yet')).toBeInTheDocument();
        await expect(dialog.getByText('Tips show up here once tutors reflect on Wren.')).toBeInTheDocument();
        await expect(dialog.queryByRole('button', { name: 'See all notes' })).toBeNull();
    },
};

/** All notes: every tutor's notes, newest first, with Back. */
export const AllNotes = {
    name: 'All notes',
    args: { initialView: 'notes' },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByRole('heading', { name: 'All notes' })).toBeInTheDocument();
        await expect(dialog.getByText('All notes about Iris from every tutor, newest first.')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expect(dialog.queryByRole('tablist')).toBeNull();
    },
};

/** Goals: Iris's effort and progress goals, the weeks so far as bullet charts, no strategy yet, and Start goal check-in. */
export const Goals = {
    name: 'Goals',
    args: { initialTab: 'goals' },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('Goal this week: 25 min')).toBeInTheDocument();
        await expect(dialog.getByText('Goal this week: 2 skills')).toBeInTheDocument();
        await expect(dialog.getByRole('table', { name: 'Goal history: achieved and target each week' })).toBeInTheDocument();
        await expect(dialog.getByText('No strategy set yet')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Start goal check-in' })).toBeInTheDocument();
    },
};

/** Goals checked: Mateo, Checked this week, with Edit goals and no Strategy. */
export const GoalsChecked = {
    name: 'Goals checked',
    args: { ...forStudent(MATEO), initialTab: 'goals' },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('Goal this week: 30 min')).toBeInTheDocument();
        await expect(dialog.queryByRole('heading', { name: 'Strategy' })).toBeNull();
        await expect(dialog.getByRole('button', { name: 'Edit goals' })).toBeInTheDocument();
    },
};

/** Goals empty: Wren has no goals yet; the empty state, and Start goal check-in to set them. */
export const GoalsEmpty = {
    name: 'Goals empty',
    args: { ...forStudent(WREN), initialTab: 'goals' },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('No goals yet')).toBeInTheDocument();
        await expect(dialog.getByText('Goals show up here after Wren’s first goal check-in.')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Start goal check-in' })).toBeInTheDocument();
    },
};

/** Your past notes: a student the tutor has not written about before, so the section is not drawn. */
export const PastNotesNone = {
    name: 'Past notes, none',
    args: { ...forFictional(NO_PAST_NOTES) },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
    },
};

/** Your past notes: two of the tutor's own, collapsed; the other tutor's note does not count. */
export const PastNotesTwo = {
    name: 'Past notes, two',
    args: { ...forFictional(TWO_PAST_NOTES) },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByRole('button', { name: 'Your past notes (2)' })).toHaveAttribute('aria-expanded', 'false');
    },
};

/** Your past notes: six written, one blank, so five count; open to the latest 3. */
export const PastNotesLatestThree = {
    name: 'Past notes, latest 3',
    args: { ...forFictional(SIX_PAST_NOTES) },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await userEvent.click(dialog.getByRole('button', { name: 'Your past notes (5)' }));
        await expect(dialog.getByRole('button', { name: 'Show all 5 notes' })).toBeInTheDocument();
        await expect(dialog.queryByText(/Phone out during/)).toBeNull();
    },
};

/** Your past notes: Show all opens the rest in place; Show fewer is the way back. */
export const PastNotesShowAll = {
    name: 'Past notes, show all',
    args: { ...forFictional(SIX_PAST_NOTES) },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await userEvent.click(dialog.getByRole('button', { name: 'Your past notes (5)' }));
        await userEvent.click(dialog.getByRole('button', { name: 'Show all 5 notes' }));
        await expect(dialog.getByText(/First session/)).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Show fewer notes' })).toBeInTheDocument();
    },
};
