import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentPopup from './StudentPopup.jsx';
import {
    NO_PAST_NOTES,
    PRE_SESSION_ROSTER,
    SESSIONS_LEFT,
    SIX_PAST_NOTES,
    STUDENT_GOALS,
    STUDENT_NOTES,
    STUDENT_TIPS,
    TWO_PAST_NOTES,
} from '../fixtures.js';
import * as stories from './StudentPopup.stories.jsx';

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
    { label: 'Save status', selector: `${NOTES} .plus-field-caption`, component: 'TextArea caption', description: '"Saved" with a check after the note saves; "Notes save as you type" while it is empty', side: 'bottom', at: 'end' },
    { label: 'Your past notes', selector: `${NOTES} .plus-accordion-header`, component: 'Accordion', description: 'Collapsed section under Today’s note; opens to the tutor’s own earlier notes, newest first', side: 'bottom', at: 'middle' },
    { label: 'Goal check-in', selector: `${DIALOG} .plus-dialog-footer button`, component: 'Button, primary', description: '"Start goal check-in"; "Edit goals" (default) once the student is Checked. It switches this Modal to the goal check-in', side: 'bottom', at: 'end' },
];

export const RULES = [
    'One Modal, 8 columns wide: See all notes turns it into All notes, and Back returns; it never opens a second Modal.',
    'Tutors and supervisors see tips and notes; the info button beside Tips says so.',
    'Tips are an AI summary of every tutor’s notes, grouped Try, Watch and Avoid. Confidence is High at 3 or more tutors and 5 or more sessions, Medium at 2 and 3, Low below.',
    'Today’s note saves 800 ms after typing stops, and "Saved" shows for 2 seconds. A failed save keeps the text and offers Try again; a note over 500 characters does not save until shortened.',
    'Today’s note is kept with the session for each student: it is still there after closing, a stage change or Save and exit, and arrives in Reflect as the student’s Session note.',
    'Your past notes shows only the tutor’s own earlier notes, newest first, and blank ones do not count. It opens to the latest 3, and Show all opens the rest in place.',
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

/** No past notes: the section is not rendered when the tutor has no earlier notes. */
export const NoPastNotes = {
    name: 'No past notes',
    args: {
        student: NO_PAST_NOTES.student,
        notes: NO_PAST_NOTES.notes,
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
        await expect(dialog.queryByText('Likes to read the problem aloud before starting.')).toBeNull();
        await expect(dialog.queryByTestId('student-popup-past-notes')).toBeNull();
    },
};

/** Past notes: 2 earlier notes from the tutor, collapsed by default. */
export const PastNotes = {
    name: 'Past notes',
    args: {
        student: TWO_PAST_NOTES.student,
        notes: TWO_PAST_NOTES.notes,
        initialPastNotes: 'closed',
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (2)' });
        await expect(header).toBeInTheDocument();
        await expect(header).toHaveAttribute('aria-expanded', 'false');
        await expect(dialog.queryByTestId('student-popup-past-notes')).toBeNull();
        await expect(dialog.queryByText('Quick with facts, slower on word problems.')).toBeNull();
        await expect(dialog.queryByTestId('student-popup-past-notes')?.querySelectorAll('input, textarea')).toBeFalsy();
    },
};

/** Past notes open: 2 notes shown with dates in order, no Show all button. */
export const PastNotesOpen = {
    name: 'Past notes open',
    args: {
        student: TWO_PAST_NOTES.student,
        notes: TWO_PAST_NOTES.notes,
        initialPastNotes: 'open',
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (2)' });
        await expect(header).toHaveAttribute('aria-expanded', 'true');

        const list = dialog.getByTestId('student-popup-past-notes');
        await expect(within(list).getByText('Nov 12')).toBeInTheDocument();
        await expect(within(list).getByText('Nov 5')).toBeInTheDocument();
        await expect(within(list).getByText(/Says his name KEET/)).toBeInTheDocument();
        await expect(within(list).getByText(/Stuck on negative slopes/)).toBeInTheDocument();
        expect(list.textContent.indexOf('Nov 12')).toBeLessThan(list.textContent.indexOf('Nov 5'));

        await expect(dialog.queryByText('Quick with facts, slower on word problems.')).toBeNull();
        await expect(dialog.queryByRole('button', { name: /^Show all/ })).toBeNull();
        await expect(within(list).queryByRole('textbox')).toBeNull();
    },
};

/** Past notes, four or more: opened, latest 3 shown, Button "Show all 5 notes". */
export const PastNotesFourOrMore = {
    name: 'Past notes, four or more',
    args: {
        student: SIX_PAST_NOTES.student,
        notes: SIX_PAST_NOTES.notes,
        initialPastNotes: 'open',
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (5)' });
        await expect(header).toHaveAttribute('aria-expanded', 'true');

        const list = dialog.getByTestId('student-popup-past-notes');
        await expect(within(list).getByText('Nov 12')).toBeInTheDocument();
        await expect(within(list).getByText('Nov 10')).toBeInTheDocument();
        await expect(within(list).getByText('Oct 29')).toBeInTheDocument();
        await expect(within(list).getByText(/Finished the worksheet early/)).toBeInTheDocument();
        await expect(within(list).getByText(/Needs a check-in to get started/)).toBeInTheDocument();
        await expect(within(list).getByText(/Explained his steps clearly/)).toBeInTheDocument();

        expect(list.textContent.indexOf('Nov 12')).toBeLessThan(list.textContent.indexOf('Nov 10'));
        expect(list.textContent.indexOf('Nov 10')).toBeLessThan(list.textContent.indexOf('Oct 29'));

        await expect(within(list).queryByText(/Phone out during/)).toBeNull();
        await expect(within(list).queryByText(/First session/)).toBeNull();
        await expect(dialog.queryByText('Rushed the units twice. Reading the problem back fixed it.')).toBeNull();
        await expect(within(list).queryByText('Nov 5')).toBeNull();

        const showAll = dialog.getByRole('button', { name: 'Show all 5 notes' });
        await expect(showAll).toBeInTheDocument();
        await expect(showAll).toHaveAttribute('aria-expanded', 'false');
        await expect(within(list).queryByRole('textbox')).toBeNull();
    },
};

/** All past notes shown: 5 shown with dates in order, Button "Show fewer notes". */
export const AllPastNotesShown = {
    name: 'All past notes shown',
    args: {
        student: SIX_PAST_NOTES.student,
        notes: SIX_PAST_NOTES.notes,
        initialPastNotes: 'all',
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (5)' });
        await expect(header).toHaveAttribute('aria-expanded', 'true');

        const list = dialog.getByTestId('student-popup-past-notes');
        await expect(within(list).getByText('Nov 12')).toBeInTheDocument();
        await expect(within(list).getByText('Nov 10')).toBeInTheDocument();
        await expect(within(list).getByText('Oct 29')).toBeInTheDocument();
        await expect(within(list).getByText('Oct 22')).toBeInTheDocument();
        await expect(within(list).getByText('Oct 15')).toBeInTheDocument();
        await expect(within(list).getByText(/Finished the worksheet early/)).toBeInTheDocument();
        await expect(within(list).getByText(/Needs a check-in to get started/)).toBeInTheDocument();
        await expect(within(list).getByText(/Explained his steps clearly/)).toBeInTheDocument();
        await expect(within(list).getByText(/Phone out during/)).toBeInTheDocument();
        await expect(within(list).getByText(/First session/)).toBeInTheDocument();

        const i1 = list.textContent.indexOf('Nov 12');
        const i2 = list.textContent.indexOf('Nov 10');
        const i3 = list.textContent.indexOf('Oct 29');
        const i4 = list.textContent.indexOf('Oct 22');
        const i5 = list.textContent.indexOf('Oct 15');
        expect(i1).toBeLessThan(i2);
        expect(i2).toBeLessThan(i3);
        expect(i3).toBeLessThan(i4);
        expect(i4).toBeLessThan(i5);

        await expect(dialog.queryByText('Rushed the units twice. Reading the problem back fixed it.')).toBeNull();
        await expect(within(list).queryByText('Nov 5')).toBeNull();

        const fewer = dialog.getByRole('button', { name: 'Show fewer notes' });
        await expect(fewer).toBeInTheDocument();
        await expect(fewer).toHaveAttribute('aria-expanded', 'true');
        await expect(within(list).queryByRole('textbox')).toBeNull();
    },
};

/* ---------- Test walks and fit ---------- */

const TEST = ['!dev'];

/** Test: open past notes by keyboard, Show all then Show fewer with focus staying on the Button. */
export const TestPastNotesWalk = {
    name: 'Test: open past notes by keyboard',
    tags: TEST,
    args: {
        student: SIX_PAST_NOTES.student,
        notes: SIX_PAST_NOTES.notes,
        isFocused: true,
    },
    render: (args) => <Framed {...args} isFocused />,
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (5)' });
        await expect(header).toHaveAttribute('aria-expanded', 'false');

        // Focus starts on Today's note field; Tab moves focus to the Accordion header
        const noteField = field(canvasElement);
        await waitFor(() => expect(noteField).toHaveFocus());
        await userEvent.tab();
        await expect(header).toHaveFocus();

        // Enter opens the section
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'true'));

        // Show all opens the rest in place
        const showAll = dialog.getByRole('button', { name: 'Show all 5 notes' });
        await expect(showAll).toHaveAttribute('aria-expanded', 'false');
        await userEvent.click(showAll);

        const showFewer = await dialog.findByRole('button', { name: 'Show fewer notes' });
        await expect(showFewer).toHaveAttribute('aria-expanded', 'true');
        await expect(showFewer).toHaveFocus();

        // Show fewer folds them back; focus stays on the Button
        await userEvent.click(showFewer);
        const showAllAgain = await dialog.findByRole('button', { name: 'Show all 5 notes' });
        await expect(showAllAgain).toHaveAttribute('aria-expanded', 'false');
        await expect(showAllAgain).toHaveFocus();
        await expect(header).toHaveAttribute('aria-expanded', 'true');
    },
};

/** What the widest past notes state gets wrong: anything clipped, the Button on more than one line, the pop-up outside its screen. */
const fitFaults = (dialog, container) => {
    const clipped = [...dialog.querySelectorAll('*')]
        .filter((el) => !el.closest('.visually-hidden') && !el.closest('.plus-field-label--hidden') && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')
        .filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible')
        .map((el) => `clipped: ${el.textContent.trim().slice(0, 40)}`);
    const button = within(dialog).getByRole('button', { name: 'Show fewer notes' });
    const buttonHeight = button.getBoundingClientRect().height;
    const buttonLineHeight = parseFloat(getComputedStyle(button).lineHeight) || 20;
    const wrapped = buttonHeight > 1.5 * buttonLineHeight + 16 ? [`button on two lines: ${button.textContent}`] : [];
    const dialogRect = dialog.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const outside = (dialogRect.left < containerRect.left - 1 || dialogRect.right > containerRect.right + 1)
        ? ['pop-up outside its screen']
        : [];
    return [...clipped, ...wrapped, ...outside];
};

const fitStory = (width) => ({
    name: `Test: past notes fit at ${width}`,
    tags: [...TEST, 'measures-layout'],
    args: {
        student: SIX_PAST_NOTES.student,
        notes: SIX_PAST_NOTES.notes,
        initialPastNotes: 'all',
    },
    render: (args) => (
        <div data-fit style={{ inlineSize: width, blockSize: 900 }}>
            <Framed {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await canvasElement.ownerDocument.fonts?.ready;
        const container = canvasElement.querySelector('[data-fit]');
        const dialog = canvasElement.querySelector(DIALOG);
        await expect(fitFaults(dialog, container)).toEqual([]);
    },
});

export const TestPastNotesFitAt1280 = fitStory(1280);
export const TestPastNotesFitAt1024 = fitStory(1024);

