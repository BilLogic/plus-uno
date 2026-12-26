import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { expectShowMoreHeard } from '@/storybook-docs/lib/show-more-play.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentModal from '@/flows/toolkit/session/StudentModal.jsx';
import {
    PRE_SESSION_ROSTER,
    SESSIONS_LEFT,
    STUDENT_GOALS,
    STUDENT_NOTES,
    STUDENT_TIPS,
} from '@/flows/toolkit/fixtures.js';
import * as stories from './StudentModal.stories.jsx';

const studentOf = (id) => {
    const { name, firstName, goalStatus } = PRE_SESSION_ROSTER.find((s) => s.id === id);
    return { id, name, firstName, goalStatus };
};
const IRIS = studentOf('iris-calloway');
const MATEO = studentOf('mateo-brandt');
const WREN = studentOf('wren-haddad');
const TOBIAS = studentOf('tobias-kerr');
const forStudent = (student) => ({
    student,
    sessionsLeft: SESSIONS_LEFT[student.id],
    tips: STUDENT_TIPS[student.id] ?? [],
    notes: STUDENT_NOTES[student.id] ?? [],
    goals: STUDENT_GOALS[student.id],
});
const ownNotesOf = (studentId) => (STUDENT_NOTES[studentId] ?? []).filter((n) => n.author === 'You' && n.text.trim() !== '');

const DIALOG = '[role="dialog"]';
const TIPS = '[data-testid="student-popup-tips"]';
const NOTES = '[data-testid="student-popup-notes"]';

export const ANATOMY = [
    { label: 'Student name', selector: `${DIALOG} h1`, component: 'Heading', description: 'The student’s full name, naming the Modal', side: 'top', at: 'start' },
    { label: 'Goal status', selector: `${DIALOG} .plus-status`, component: 'StatusTag', description: 'As the row words it: "To set", "Check due", "Update due" (warning) or "Checked" (success)', side: 'top', at: 'middle' },
    { label: 'Sessions left', selector: `${DIALOG} .plus-tag`, component: 'Tag', description: '"{n} sessions left", neutral', side: 'top', at: 'middle' },
    { label: 'Close', selector: `${DIALOG} .plus-close-btn`, component: 'CloseButton', description: 'Closes the pop-up; focus goes back to the row’s Notes and goals', side: 'top', at: 'end' },
    { label: 'Tabs', selector: `${DIALOG} [role="tablist"]`, component: 'Modal tabs', description: 'Tips and notes (open first) and Goals', side: 'start', at: 'start' },
    { label: 'Tips', selector: `${TIPS} .plus-container-section-header h2`, component: 'Heading (Section header)', description: 'Names the tips; its description opens with the AI sparkle', side: 'start', at: 'start' },
    { label: 'AI summary line', selector: `${TIPS} [data-ai-summary]`, component: 'AiIcon and text', description: '"AI summary of {n} notes from {m} tutors · Updated {date}"', side: 'start', at: 'middle' },
    { label: 'Who sees this', selector: `${TIPS} button[aria-label="Who sees this"]`, component: 'IconButton, subtle', description: 'Its tooltip says fellow tutors and supervisors can read tips and notes', side: 'end', at: 'start' },
    { label: 'Tip row', selector: `${TIPS} .plus-accordion-item`, component: 'AccordionItem', description: 'Try, Watch or Avoid with its icon, and the tip, which wraps when it must', side: 'start', at: 'middle' },
    { label: 'Confidence', selector: `${TIPS} [data-confidence]`, component: 'Tag, gray', description: 'Appears once a tip is open: High, Medium or Low confidence; its tooltip names the tutors, sessions and when it was last seen', side: 'end', at: 'middle' },
    { label: 'Notes', selector: `${NOTES} .plus-container-section-header h2`, component: 'Heading (Section header)', description: 'Names the notes section; its description says fellow tutors and supervisors can read these notes', side: 'start', at: 'middle' },
    { label: 'See all notes', selector: `${NOTES} .plus-container-section-header button`, component: 'Button, subtle', description: 'Turns the Modal into All notes', side: 'end', at: 'middle' },
    { label: 'Today’s note', selector: `${NOTES} textarea`, component: 'TextArea', description: 'Today’s note for this student; it saves as the tutor types', side: 'bottom', at: 'middle' },
    { label: 'Save status', selector: `${NOTES} .plus-field-caption`, component: 'TextArea caption', description: '"Saved" with a check after the note saves; "Notes save as you type" the rest of the time', side: 'bottom', at: 'end' },
    { label: 'Your past notes', selector: `${NOTES} .plus-accordion-header`, component: 'Accordion', description: 'Collapsed section under Today’s note; opens to the tutor’s own earlier notes, newest first', side: 'bottom', at: 'middle' },
    { label: 'Goal check-in', selector: `${DIALOG} .plus-dialog-footer button`, component: 'Button, primary', description: '"Start goal check-in"; "Edit goals" (default) once the student is Checked. It switches this Modal to the goal check-in', side: 'bottom', at: 'end' },
];

export const RULES = [
    'One Modal, 8 columns wide: See all notes turns it into All notes, and Back returns; it never opens a second Modal.',
    'One press on Notes and goals only opens it: the second half of a double press doesn’t close it, and Enter held down types nothing in the note.',
    'Fellow tutors and supervisors can read tips and notes. The line under Notes says so before a tutor types, and the info button beside Tips says it for both.',
    'Before shared notes go live, tell tutors, and share only notes written after the change: tutors wrote the earlier ones when the help article said only they could see them.',
    'Tips are an AI summary of every tutor’s notes, grouped Try, Watch and Avoid. Confidence is High at 3 or more tutors and 5 or more sessions, Medium at 2 and 3, Low below.',
    'Today’s note saves 800 ms after typing stops, and "Saved" shows for 2 seconds. A failed save keeps the text and offers Try again; a note over 500 characters does not save until shortened. Every save from the pop-up belongs to its student and session, not to the pop-up: saves of one thing go one at a time, one that lands late leaves what is open alone, and one that fails is said in the pop-up, or by a danger Flag that stays, with Try again, once it is closed. A report or goal check-in not yet sent is kept when the pop-up closes, until it is sent or the session ends.',
    'Today’s note is kept with the session for each student: it is still there after closing, a stage change or Save and exit, and arrives in Reflect as the student’s Session note.',
    'Your past notes shows only the tutor’s own earlier notes, newest first, and blank ones do not count. It opens to the latest 3, and Show all opens the rest in place.',
    'Goals shows Effort and Progress, each with this week’s goal and a bullet chart of the weeks so far (the same history as a table for screen readers), and, for a student prompted for one, the strategy or "No strategy set yet". Before the first goal check-in it shows its empty state.',
    'Start goal check-in, or Edit goals once the student is Checked, switches this Modal to the goal check-in (its own Part).',
    'While the goal check-in is open the Blanket is opaque and covers the page, because the tutor shares that view with the student. It comes with the check-in’s first step and goes with the check-in. Every other view keeps the usual Blanket.',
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
        <div inert={!isFocused || undefined} style={{ position: 'relative', blockSize: 'calc(var(--height-2000) * 2.7)', width: '100%' }}>
            <StudentModal
                {...props}
                note={note}
                onNoteChange={(text) => { setNote(text); onNoteChange?.(text); }}
            />
        </div>
    );
};
Framed.propTypes = {
    ...StudentModal.propTypes,
    /** Leaves the pop-up live, so Today's note takes the focus ring as it opens. */
    isFocused: PropTypes.bool,
};

const renderPage = () => (
    <PartPage
        figmaNode="16377:14111"
        part="StudentModal"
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
    title: 'Screens/Toolkit/Sessions/Student modal',
    component: StudentModal,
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
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Student modal',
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
    tags: ['!dev'],
    name: 'Note empty',
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(field(canvasElement)).toHaveAttribute('placeholder', 'Add notes about this student. They show up in your session reflection.');
        await expect(dialog.getByText('Notes save as you type')).toBeInTheDocument();
    },
};

/** Typing: a note written, not yet saved; the field has the focus ring and no caption. */
export const Typing = {
    tags: ['!dev'],
    name: 'Typing',
    args: { note: 'Quiet during word problems', isFocused: true },
    play: async ({ canvasElement }) => {
        await expect(field(canvasElement)).toHaveValue('Quiet during word problems');
        await waitFor(() => expect(field(canvasElement)).toHaveFocus());
        await expect(dialogOf(canvasElement).getByText('Notes save as you type')).toBeInTheDocument();
    },
};

/** Saved: the note saved; "Saved" with a check under it. */
export const Saved = {
    tags: ['!dev'],
    name: 'Saved',
    args: { note: 'Quiet during word problems. Did better once we drew it out.', initialSaveStatus: 'saved' },
    play: async ({ canvasElement }) => {
        await expect(dialogOf(canvasElement).getByText('Saved')).toBeInTheDocument();
    },
};

/** Save failed: the text kept, the field invalid, with Try again. */
export const SaveFailed = {
    tags: ['!dev'],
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
    tags: ['!dev'],
    name: 'Too long',
    args: { note: 'Quiet during word problems, then '.repeat(16).trim() },
    play: async ({ canvasElement }) => {
        await expect(dialogOf(canvasElement).getByText('Shorten to 500 characters to save')).toBeInTheDocument();
        await expect(field(canvasElement)).toHaveAttribute('aria-invalid', 'true');
    },
};

/** Tip open: a tip's reason and its confidence tag. */
export const TipOpen = {
    tags: ['!dev'],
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
    tags: ['!dev'],
    name: 'Every confidence',
    args: { ...forStudent(MATEO), initialOpenTips: ['0', '1', '2'] },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        for (const level of ['High', 'Medium', 'Low']) {
            await expect(dialog.getByText(`${level} confidence`)).toBeInTheDocument();
        }
    },
};

/** No notes yet: a student no tutor has written a note about, so topics for a first conversation take Tips' place, and there is no See all notes. */
export const NoNotesYet = {
    tags: ['!dev'],
    name: 'No notes yet',
    args: forStudent(WREN),
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByRole('heading', { name: 'First time with Wren' })).toBeInTheDocument();
        await expect(dialog.getByText('Say hi to Wren by name and ask how their day is going.')).toBeInTheDocument();
        await expect(dialog.queryByText('No tips yet')).toBeNull();
        await expect(dialog.queryByRole('button', { name: 'See all notes' })).toBeNull();
    },
};

/** All notes: every tutor's notes, newest first, with Back. */
export const AllNotes = {
    tags: ['!dev'],
    name: 'All notes',
    args: { initialView: 'notes' },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByRole('heading', { name: 'All notes' })).toBeInTheDocument();
        await expect(dialog.getByText('Every tutor’s notes about Iris, newest first. Fellow tutors and supervisors can read these notes.')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expect(dialog.queryByRole('tablist')).toBeNull();
    },
};

/** Goals: Iris's effort and progress goals, the weeks so far as bullet charts, no strategy yet, and Start goal check-in. */
export const Goals = {
    tags: ['!dev'],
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
    tags: ['!dev'],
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
    tags: ['!dev'],
    name: 'Goals empty',
    args: { ...forStudent(WREN), initialTab: 'goals' },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.getByText('No goals yet')).toBeInTheDocument();
        await expect(dialog.getByText('Goals show up here after Wren’s first goal check-in.')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: 'Start goal check-in' })).toBeInTheDocument();
    },
};

/** No past notes: Wren has no earlier notes; the section is absent. */
export const NoPastNotes = {
    tags: ['!dev'],
    name: 'No past notes',
    args: forStudent(WREN),
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        await expect(dialog.queryByRole('button', { name: /^Your past notes/ })).toBeNull();
        await expect(dialog.queryByTestId('student-popup-past-notes')).toBeNull();
    },
};

/** Past notes: Mateo has 3 earlier notes from the tutor, closed by default. */
export const PastNotes = {
    tags: ['!dev'],
    name: 'Past notes',
    args: forStudent(MATEO),
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (3)' });
        await expect(header).toBeInTheDocument();
        await expect(header).toHaveAttribute('aria-expanded', 'false');
        await expect(dialog.queryByTestId('student-popup-past-notes')).toBeNull();
        const otherTutorNote = STUDENT_NOTES[MATEO.id].find((n) => n.author !== 'You')?.text;
        if (otherTutorNote) await expect(dialog.queryByText(otherTutorNote)).toBeNull();
    },
};

/** Past notes open: Mateo, opened to his 3 notes, with no Show all button. */
export const PastNotesOpen = {
    tags: ['!dev'],
    name: 'Past notes open',
    args: {
        ...forStudent(MATEO),
        initialPastNotes: 'open',
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (3)' });
        await expect(header).toHaveAttribute('aria-expanded', 'true');

        const list = dialog.getByTestId('student-popup-past-notes');
        const expected = ownNotesOf(MATEO.id);
        const dates = [...list.querySelectorAll('.plus-comment-time')].map((el) => el.textContent);
        expect(dates).toEqual(expected.map((n) => n.when));

        for (const note of expected) {
            await expect(within(list).getByText(note.text)).toBeInTheDocument();
        }

        const otherTutorNote = STUDENT_NOTES[MATEO.id].find((n) => n.author !== 'You')?.text;
        await expect(within(list).queryByText(otherTutorNote)).toBeNull();
        await expect(dialog.queryByRole('button', { name: /^Show all/ })).toBeNull();
        await expect(within(list).queryByRole('textbox')).toBeNull();
    },
};

/** Past notes, four or more: Iris, opened to the latest 3 of 5 notes, with Show all 5 notes. */
export const PastNotesFourOrMore = {
    tags: ['!dev'],
    name: 'Past notes, four or more',
    args: {
        ...forStudent(IRIS),
        initialPastNotes: 'open',
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (5)' });
        await expect(header).toHaveAttribute('aria-expanded', 'true');

        const list = dialog.getByTestId('student-popup-past-notes');
        const own = ownNotesOf(IRIS.id);
        const expected = own.slice(0, 3);
        const dates = [...list.querySelectorAll('.plus-comment-time')].map((el) => el.textContent);
        expect(dates).toEqual(expected.map((n) => n.when));

        for (const note of expected) {
            await expect(within(list).getByText(note.text)).toBeInTheDocument();
        }

        for (const unshown of own.slice(3)) {
            await expect(within(list).queryByText(unshown.text)).toBeNull();
        }

        const otherTutorNote = STUDENT_NOTES[IRIS.id].find((n) => n.author !== 'You')?.text;
        await expect(within(list).queryByText(otherTutorNote)).toBeNull();

        const showAll = dialog.getByRole('button', { name: 'Show all 5 notes' });
        await expect(showAll).toBeInTheDocument();
        await expect(showAll).toHaveAttribute('aria-expanded', 'false');
        await expect(within(list).queryByRole('textbox')).toBeNull();
    },
};

/** All past notes shown: Iris, all 5 notes shown, with Show fewer notes. */
export const AllPastNotesShown = {
    tags: ['!dev'],
    name: 'All past notes shown',
    args: {
        ...forStudent(IRIS),
        initialPastNotes: 'all',
    },
    play: async ({ canvasElement }) => {
        const dialog = dialogOf(canvasElement);
        const header = dialog.getByRole('button', { name: 'Your past notes (5)' });
        await expect(header).toHaveAttribute('aria-expanded', 'true');

        const list = dialog.getByTestId('student-popup-past-notes');
        const expected = ownNotesOf(IRIS.id);
        const dates = [...list.querySelectorAll('.plus-comment-time')].map((el) => el.textContent);
        expect(dates).toEqual(expected.map((n) => n.when));

        for (const note of expected) {
            await expect(within(list).getByText(note.text)).toBeInTheDocument();
        }

        const otherTutorNote = STUDENT_NOTES[IRIS.id].find((n) => n.author !== 'You')?.text;
        await expect(within(list).queryByText(otherTutorNote)).toBeNull();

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
        ...forStudent(IRIS),
        isFocused: true,
    },
    render: (args) => <Framed {...args} />,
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

        // Tab to the Show all Button and press Enter
        await userEvent.tab();
        const showAll = dialog.getByRole('button', { name: 'Show all 5 notes' });
        await expect(showAll).toHaveFocus();
        await expect(showAll).toHaveAttribute('aria-expanded', 'false');
        await userEvent.keyboard('{Enter}');

        // Assert it reads "Show fewer notes", is still focused, aria-expanded true
        const showFewer = await dialog.findByRole('button', { name: 'Show fewer notes' });
        await expect(showFewer).toBeInTheDocument();
        await expect(showFewer).toHaveFocus();
        await expect(showFewer).toHaveAttribute('aria-expanded', 'true');

        // Enter again; assert "Show all 5 notes", focused, aria-expanded false
        await userEvent.keyboard('{Enter}');
        const showAllAgain = await dialog.findByRole('button', { name: 'Show all 5 notes' });
        await expect(showAllAgain).toBeInTheDocument();
        await expect(showAllAgain).toHaveFocus();
        await expect(showAllAgain).toHaveAttribute('aria-expanded', 'false');
        await expect(header).toHaveAttribute('aria-expanded', 'true');
    },
};

/** Test: Show all and Show fewer say how many notes show, once a press, by keyboard, mouse and touch. */
export const TestPastNotesHeard = {
    name: 'Test: past notes say the count',
    tags: TEST,
    args: {
        ...forStudent(IRIS),
        initialPastNotes: 'open',
        isFocused: true,
    },
    render: (args) => <Framed {...args} />,
    play: async ({ canvasElement }) => {
        await expectShowMoreHeard(dialogOf(canvasElement).getByRole('button', { name: 'Show all 5 notes' }), {
            open: 'Showing 5 of 5 notes',
            close: 'Showing 3 of 5 notes',
        });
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
    const buttonLineHeight = parseFloat(getComputedStyle(button).lineHeight);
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
        ...forStudent(IRIS),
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

// Storybook reads a story's tags statically, so each carries its own literal list.
export const TestPastNotesFitAt1280 = { ...fitStory(1280), tags: ['!dev', 'measures-layout'] };
export const TestPastNotesFitAt1024 = { ...fitStory(1024), tags: ['!dev', 'measures-layout'] };

