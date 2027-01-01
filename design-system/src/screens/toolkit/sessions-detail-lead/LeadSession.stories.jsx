import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { LEAD_SETUP_STEPS, LEAD_ZOOM_STEPS } from '@/flows/toolkit/fixtures.js';
import {
    ADDED_STUDENT,
    FILL_IN_TUTOR,
    LEAD_SESSION,
    LEAD_SESSION_ABSENT,
    LEAD_SESSION_BEFORE,
    LEAD_SESSION_PEAK,
    SENT_REQUEST,
} from '@/flows/toolkit/session/leadFixtures.js';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { centerOf, pressKey, pressTwice, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * Toolkit › Session view as the tutor who leads the session sees it. Get
 * ready is the Zoom setup, with the host key behind View session info. Two
 * stages come before the students: Roster, where the lead marks each tutor,
 * and Assignments, where they set who works with whom. A tutor marked Absent
 * leaves their students needing a tutor until Reassign shares them out; a
 * fill-in tutor arrives with nobody, and Give students fills their list.
 * Request tutors asks for more in Slack from either stage. Work with students
 * then lists the lead's own students, and Reflect is the same as a tutor's.
 *
 * Add tutor, in Roster, is for one who joined but isn't in the list.
 *
 * One story per drawn board (Get ready, Roster, Assignments, editing, tutor
 * absent, reassigned, fill-in, giving students, two leads, the busiest
 * session) and per state the boards leave out (copied, copying refused, more
 * students than the school plans, before the start, loading, the
 * load failed, no one to reassign to, a failed save, a failed request), then
 * the whole flow. A story with a play is a test.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/sessions-detail-lead/LeadSession.stories.jsx
 */
const ok = () => fn(() => Promise.resolve());
const led = (data, more = {}) => ({ ...data, onMarkTutor: ok(), onAddTutor: ok(), onRemoveTutor: ok(), onAssign: ok(), onConfirmAssignments: ok(), onRequestTutors: ok(), onRetry: fn(), ...more });

export default {
    title: 'Screens/Toolkit/Sessions/Detail (Lead tutor)',
    component: SessionFlow,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { onLeave: fn(), lead: led(LEAD_SESSION) },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <SessionFlow {...args} />
        </div>
    ),
};

const title = (canvas, name) => canvas.findByRole('heading', { level: 1, name });
const foot = (canvas) => within(canvas.getByRole('group', { name: 'Session stages' }));
/** Menus, popups and the Panel draw in the page's layer. */
const page = (canvasElement) => within(canvasElement.ownerDocument.body);
/** Waits for words that fade in to be seen. */
const shown = (canvas, words) => waitFor(() => expect(canvas.getByText(words)).toBeVisible());
const group = (canvas, name) => canvas.getByRole('list', { name });
const namesIn = (list) => within(list).getAllByRole('listitem').map((row) => row.textContent);
const button = (canvas, name) => canvas.getByRole('button', { name });
const markTutor = async (canvasElement, tutor, value) => {
    await userEvent.click(button(within(canvasElement), new RegExp(`^Attendance for ${tutor}`)));
    await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: value }));
};
/** Stands in for the clipboard, which a test browser may refuse. */
const stubClipboard = (writeText = () => Promise.resolve()) => {
    const own = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writes = fn(writeText);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: writes } });
    return {
        writes,
        restore: () => {
            if (own) Object.defineProperty(navigator, 'clipboard', own);
            else delete navigator.clipboard;
        },
    };
};
const moveTo = async (canvasElement, student, tutor) => {
    await userEvent.click(button(within(canvasElement), `Move ${student}`));
    await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: new RegExp(`^${tutor}`) }));
};

/** Get ready for the lead: the Zoom room is set up before anyone joins. */
export const GetReady = {
    name: 'Get ready',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await title(canvas, 'Get ready');
        const list = within(canvas.getByRole('region', { name: 'Set up Zoom' }));
        await expect(list.getAllByRole('checkbox')).toHaveLength(LEAD_SETUP_STEPS.length);
        await expect(button(foot(canvas), 'Next: Roster')).toBeEnabled();
        await expect(canvas.queryByRole('button', { name: 'Need help?' }), 'a lead is who tutors ask').toBeNull();
    },
};

/** View session info: the host key the second step asks for, with the school, teacher and time. */
export const SessionInfo = {
    name: 'Session info open',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'View session info' }));
        const info = await page(canvasElement).findByRole('dialog', { name: 'Session info' });
        await expect(info).toHaveTextContent(LEAD_SESSION.hostKey);
    },
};

/** Roster ten minutes before the start: nobody is marked yet. */
export const RosterBefore = {
    name: 'Roster: before the start',
    args: { lead: led(LEAD_SESSION_BEFORE), initialStage: 'roster', now: '2026-11-19T15:20:00' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await shown(canvas, '0 of 23 students here · 0 of 5 tutors here');
        await expect(canvas.getAllByRole('button', { name: /^Attendance for .*Not set$/ })).toHaveLength(5);
    },
};

/** Roster under way: each tutor marked, and each student as their tutor marked them. */
export const Roster = {
    name: 'Roster',
    args: { initialStage: 'roster' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await shown(canvas, '16 of 23 students here · 5 of 5 tutors here');
        await expect(button(foot(canvas), 'Next: Assignments')).toBeEnabled();
    },
};

/** A tutor marked Absent: their students are counted, nobody moves until Reassign. */
export const RosterTutorAbsent = {
    name: 'Roster: a tutor is absent',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByText(/5 of 5 tutors here/);
        await markTutor(canvasElement, 'Sam Okafor', 'Absent');
        await shown(canvas, '4 students need a tutor');
        await expect(args.lead.onMarkTutor).toHaveBeenCalledWith('sam-okafor', 'Absent');
        await expect(args.lead.onAssign, 'marking a tutor moves nobody').not.toHaveBeenCalled();
        await expect(button(foot(canvas), 'Reassign 4 students')).toBeEnabled();
    },
};

const openAddTutor = async (canvasElement, typed) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Add tutor' }));
    const dialog = within(await page(canvasElement).findByRole('dialog', { name: 'Add tutor' }));
    const search = dialog.getByRole('searchbox', { name: 'Find a tutor by name' });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.type(search, typed);
    return dialog;
};
const addTutorGone = (canvasElement) => waitFor(() => expect(page(canvasElement).queryByRole('dialog', { name: 'Add tutor' })).toBeNull());

/** Add tutor: whoever is already here has no Add, and each shows their university and email. */
export const AddTutor = {
    name: 'Roster: add a tutor',
    args: { initialStage: 'roster', lead: led({ ...LEAD_SESSION, tutors: [...LEAD_SESSION.tutors, FILL_IN_TUTOR] }) },
    play: async ({ canvasElement }) => {
        const dialog = await openAddTutor(canvasElement, 'Priya');
        await expect(within(dialog.getByRole('list', { name: 'In this session' })).queryByRole('button')).toBeNull();
        await expect(dialog.getByText('In session')).toBeInTheDocument();
        await expect(dialog.getByRole('button', { name: /^Add Priya Raman, .+ · priya\.raman@example\.edu$/ })).toBeEnabled();
    },
};

/** Added: last in the list, marked Present, with Undo. Nobody's students moved. */
export const TutorAdded = {
    name: 'Roster: a tutor added',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await openAddTutor(canvasElement, 'Priya N');
        await userEvent.click(dialog.getByRole('button', { name: /^Add Priya Nair, .+ · priya\.nair@example\.edu$/ }));
        await addTutorGone(canvasElement);
        await shown(canvas, 'Priya added');
        await expect(args.lead.onAddTutor).toHaveBeenCalledWith('priya-nair');
        await expect(args.lead.onAssign).not.toHaveBeenCalled();
        await expect(canvas.getByRole('heading', { name: 'Tutors (6)' })).toBeInTheDocument();
        await expect(namesIn(group(canvas, 'Tutors')).at(-1)).toMatch(/Priya Nair/);
        await waitFor(() => expect(button(canvas, 'Attendance for Priya Nair: Present')).toHaveFocus());
    },
};

/** The tutors and students are loading. */
export const RosterLoading = {
    name: 'Roster: loading',
    args: { initialStage: 'roster', lead: led({ ...LEAD_SESSION, status: 'loading' }) },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('status', { name: 'Loading tutors and students…' })).toBeInTheDocument();
    },
};

/** They didn't load: Try again asks for them once more. */
export const RosterFailed = {
    name: 'Roster: did not load',
    args: { initialStage: 'roster', lead: led({ ...LEAD_SESSION, status: 'error' }) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await expect(args.lead.onRetry).toHaveBeenCalledTimes(1);
        await expect(canvas.queryByRole('button', { name: 'Request tutors' })).toBeNull();
    },
};

/** Assignments before the start: who is planned with whom, with no one marked missing. */
export const AssignmentsBefore = {
    name: 'Assignments: before the start',
    args: { lead: led(LEAD_SESSION_BEFORE), initialStage: 'assignments', now: '2026-11-19T15:20:00' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await title(canvas, 'Assignments');
        await expect(canvas.queryByText('Not here yet'), 'no one is late before the start').toBeNull();
    },
};

/** Assignments: a card for each tutor, students who are here first, then what to do in Zoom. Looks good goes on. */
export const Assignments = {
    name: 'Assignments',
    args: { initialStage: 'assignments' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await title(canvas, 'Assignments');
        await expect(namesIn(group(canvas, 'Jordan Diaz')).at(-1)).toContain('Harry PotterNot here yet');
        const zoom = within(canvas.getByRole('region', { name: 'Then in Zoom' }));
        await expect(zoom.getByRole('checkbox', { name: LEAD_ZOOM_STEPS[0].text })).toHaveAccessibleDescription('33 rooms: one for each student, and 10 spare');
        await expect(button(foot(canvas), 'Looks good')).toBeEnabled();
    },
};

/** Copy assignments: each tutor's rooms and who is in which, ready to paste in the Zoom chat. */
export const CopyAssignments = {
    name: 'Assignments: copied',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const clipboard = stubClipboard();
        try {
            await userEvent.click(await canvas.findByRole('button', { name: 'Copy assignments' }));
            await expect(await canvas.findByText('Assignments copied')).toBeInTheDocument();
            const [[text]] = clipboard.writes.mock.calls;
            await expect(text).toContain('Jordan Diaz: Rooms 1–7\n1 Hermione\n2 Ron\n3 Harry');
            await expect(text, 'the whole call reads the chat').not.toMatch(/Granger|here/);
            // Then in Zoom is below the fold; the screen scrolls to it.
            canvas.getByRole('button', { name: 'Copy assignments' }).scrollIntoView({ block: 'center' });
        } finally {
            clipboard.restore();
        }
    },
};

/** The browser refused the clipboard: the text is there, selected, to copy by hand. */
export const CopyRefused = {
    name: 'Assignments: copying refused',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const clipboard = stubClipboard(() => Promise.reject(new Error('refused')));
        try {
            await userEvent.click(await canvas.findByRole('button', { name: 'Copy assignments' }));
            await shown(canvas, 'Your browser didn’t allow copying');
            const text = canvas.getByRole('textbox', { name: 'Assignments to copy' });
            await expect(text).toHaveFocus();
            await expect(text.selectionEnd - text.selectionStart).toBe(text.value.length);
        } finally {
            clipboard.restore();
        }
    },
};

/** More students than the school plans for a tutor: it says so, and Looks good still works. */
export const AboveTheSchoolsNumber = {
    name: 'Assignments: more students than planned',
    args: { initialStage: 'assignments', lead: led({ ...LEAD_SESSION, assigned: { ...LEAD_SESSION.assigned, 'lila-hart': 'jordan-diaz' } }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await shown(canvas, 'More than 5 students for Jordan Diaz');
        await expect(canvas.getByText(/Jordan has 6\. Lincoln Middle plans 5 for each tutor/)).toBeInTheDocument();
        await expect(button(foot(canvas), 'Looks good')).toBeEnabled();
    },
};

/** Editing: every row has a grip and a Move menu, and each move saves on its own. */
export const EditAssignments = {
    name: 'Assignments: editing',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Edit assignments' }));
        await waitFor(() => expect(button(canvas, 'Move Hermione Granger')).toHaveFocus());
        await moveTo(canvasElement, 'Hermione Granger', 'Hannah Brown');
        await expect(args.lead.onAssign).toHaveBeenCalledWith([{ studentId: 'hermione-granger', tutorId: 'hannah-brown' }]);
        await waitFor(() => expect(within(group(canvas, 'Hannah Brown')).getByText('Moved from Jordan')).toBeVisible());
        await waitFor(() => expect(button(canvas, 'Move Hermione Granger'), 'focus goes with the student').toHaveFocus());
        await expect(button(foot(canvas), 'Done')).toBeEnabled();
    },
};

/** A tutor is absent: their students sit in Need a tutor, first, until Reassign. */
export const NeedATutor = {
    name: 'Assignments: students need a tutor',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION_ABSENT) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await title(canvas, 'Assignments');
        await expect(within(group(canvas, 'Need a tutor')).getAllByRole('listitem')).toHaveLength(4);
        await expect(button(foot(canvas), 'Reassign 4 students')).toBeEnabled();
    },
};

/** Reassigned: shared between the tutors with the fewest students in the room, tagged with whose they were, with Undo. */
export const Reassigned = {
    name: 'Assignments: reassigned',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION_ABSENT) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Reassign 4 students' }));
        await expect(await canvas.findByText('4 students reassigned')).toBeInTheDocument();
        await expect(canvas.getAllByText('Moved from Sam')).toHaveLength(4);
        await expect(args.lead.onAssign.mock.calls[0][0]).toHaveLength(4);
        await expect(canvas.queryByRole('list', { name: 'Need a tutor' })).toBeNull();
    },
};

/** After reassigning, down at Then in Zoom, where Copy assignments gives the new rooms. */
export const ReassignedThenInZoom = {
    name: 'Assignments: reassigned, then in Zoom',
    args: Reassigned.args,
    play: async (context) => {
        await Reassigned.play(context);
        within(context.canvasElement).getByRole('button', { name: 'Copy assignments' }).scrollIntoView({ block: 'center' });
    },
};

/** Everyone else is absent too: nothing to reassign to, so it says what is left to do. */
export const NoOneToReassign = {
    name: 'Assignments: no tutor to reassign to',
    args: { initialStage: 'assignments', lead: led({ ...LEAD_SESSION, tutors: LEAD_SESSION.tutors.map((t) => ({ ...t, attendance: 'Absent' })) }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await shown(canvas, /No other tutor is here yet/);
        await expect(foot(canvas).queryByRole('button', { name: /^Reassign/ })).toBeNull();
        await expect(group(canvas, 'Need a tutor')).toBeVisible();
        const rooms = canvas.getByRole('checkbox', { name: LEAD_ZOOM_STEPS[0].text });
        await expect(rooms).toHaveAccessibleDescription('The number of rooms shows once a tutor is here');
        await expect(canvas.queryByRole('button', { name: 'Copy assignments' })).toBeNull();
    },
};

/** Checking off the rooms with nobody here holds nothing, so the first tutor to come still gets spare rooms. */
export const TestNoTutorHoldsNoRooms = {
    name: 'Test: no rooms are held before a tutor is here',
    tags: ['!dev', '!autodocs'],
    args: NoOneToReassign.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await shown(canvas, /No other tutor is here yet/);
        await userEvent.click(canvas.getByRole('checkbox', { name: LEAD_ZOOM_STEPS[0].text }));
        await newPress();
        await userEvent.click(button(foot(canvas), 'Back: Roster'));
        await title(canvas, 'Roster');
        await markTutor(canvasElement, 'Jordan Diaz', 'Present');
        await newPress();
        await userEvent.click(button(canvas, /^Assignments/));
        await title(canvas, 'Assignments');
        const rooms = canvas.getByRole('checkbox', { name: LEAD_ZOOM_STEPS[0].text });
        await expect(rooms).toBeChecked();
        await expect(rooms).toHaveAccessibleDescription(/^\d+ rooms: one for each student, and 3 spare$/);
    },
};

const withFillIn = { ...LEAD_SESSION_ABSENT, tutors: [...LEAD_SESSION_ABSENT.tutors, FILL_IN_TUTOR], request: SENT_REQUEST, assigned: { ...LEAD_SESSION.assigned, 'lila-hart': 'jordan-diaz', 'jaxon-lopez': 'leah-park', 'yusuf-nguyen': 'leah-park', 'priscilla-lowe': 'hannah-brown' } };

/** A fill-in tutor arrived: first in the list, with nobody yet, and the request shows its spots. */
export const FillInArrived = {
    name: 'Assignments: a fill-in tutor arrived',
    args: { initialStage: 'assignments', lead: led(withFillIn) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await title(canvas, 'Assignments');
        await expect(canvas.getByText('No students yet')).toBeVisible();
        await expect(button(canvas, '1 / 2 spots filled')).toBeVisible();
        await expect(button(canvas, 'Give students to Priya Nair')).toBeEnabled();
    },
};

/** Give students: every other tutor's students, the fullest tutor first, each with Move; it stays open for the next. */
export const GiveStudents = {
    name: 'Assignments: giving students',
    args: { initialStage: 'assignments', lead: led(withFillIn) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Give students to Priya Nair' }));
        const popup = within(await page(canvasElement).findByRole('dialog', { name: 'Give students to Priya Nair' }));
        await userEvent.click(popup.getByRole('button', { name: 'Move Hermione Granger to Priya Nair' }));
        await expect(args.lead.onAssign).toHaveBeenCalledWith([{ studentId: 'hermione-granger', tutorId: 'priya-nair' }]);
        await waitFor(() => expect(within(group(canvas, 'Priya Nair')).getByText('Hermione Granger')).toBeVisible());
        await expect(popup.getByRole('button', { name: 'Move Ron Weasley to Priya Nair' }), 'focus on the next student').toHaveFocus();
    },
};

/** Two leads: a move the other lead made says who and when. */
export const TwoLeads = {
    name: 'Assignments: another lead moved someone',
    args: {
        initialStage: 'assignments',
        lead: led({ ...LEAD_SESSION, assigned: { ...LEAD_SESSION.assigned, 'hermione-granger': 'hannah-brown' }, moves: { 'hermione-granger': { by: 'Jordan', at: '3:42 PM' } } }),
    },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('Moved by Jordan · 3:42 PM')).toBeVisible();
    },
};

/** A student added to the roster since: they need a tutor. */
export const StudentAdded = {
    name: 'Assignments: a student was added',
    args: { initialStage: 'assignments', lead: led({ ...LEAD_SESSION, students: [...LEAD_SESSION.students, ADDED_STUDENT] }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await shown(canvas, '1 student needs a tutor');
        await expect(button(foot(canvas), 'Reassign 1 student')).toBeEnabled();
    },
};

/** The busiest session, 8 tutors and 35 students: the cards fold, the first one open. */
export const Peak = {
    name: 'Assignments: the busiest session',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION_PEAK) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await title(canvas, 'Assignments');
        await expect(button(canvas, 'Jordan Diaz’s students')).toHaveAttribute('aria-expanded', 'true');
        await userEvent.click(button(canvas, 'Kai Nguyen’s students'));
        await expect(group(canvas, 'Kai Nguyen')).toBeVisible();
    },
};

/** A move that didn't save stays as made, and says so until it does. */
export const SaveFailed = {
    name: 'Assignments: a move did not save',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION, { onAssign: fn(() => Promise.reject(new Error('offline'))) }) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Edit assignments' }));
        await moveTo(canvasElement, 'Hermione Granger', 'Hannah Brown');
        await shown(canvas, 'Assignments didn’t save');
        await expect(within(group(canvas, 'Hannah Brown')).getByText('Hermione Granger')).toBeInTheDocument();
        await expect(args.lead.onAssign).toHaveBeenCalledTimes(1);
    },
};

const openRequest = async (canvasElement) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: /^Request tutors|spots filled/ }));
    return within(await page(canvasElement).findByRole('complementary', { name: 'Request tutors' }));
};

/** Request tutors: how many, until when and why, and the Slack message they write. */
export const RequestTutors = {
    name: 'Request tutors',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION_ABSENT) },
    play: async ({ canvasElement }) => {
        const panel = await openRequest(canvasElement);
        await expect(panel.getByRole('textbox', { name: 'How many more tutors?' })).toHaveValue('1');
        await expect(panel.getByRole('radio', { name: '4:20 PM, the latest' })).toBeChecked();
        await expect(panel.getByRole('textbox', { name: 'Slack message' })).toHaveValue('Lincoln Middle, Ms. Whitaker, needs 1 more tutor by 4:20 PM. 16 of 23 students are here with 4 tutors. Tutor did not show up. Sign up in PLUS under Fill-ins.');
    },
};

/** Sent: the button counts the spots, and a second request can only ask for more. */
export const RequestSent = {
    name: 'Request tutors: sent',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION_ABSENT) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = await openRequest(canvasElement);
        await userEvent.click(panel.getByRole('button', { name: 'Send to Slack' }));
        await waitFor(() => expect(args.lead.onRequestTutors).toHaveBeenCalledTimes(1));
        await expect(await canvas.findByText('Tutors requested')).toBeInTheDocument();
        await expect(await canvas.findByRole('button', { name: '0 / 1 spots filled' })).toBeVisible();
    },
};

/** Sent, with its Flag closed: the button that counts the spots shows. */
export const RequestSentCounting = {
    name: 'Request tutors: counting spots',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION_ABSENT) },
    play: async (context) => {
        await RequestSent.play(context);
        const canvas = within(context.canvasElement);
        const flag = canvas.getByText('Tutors requested').closest('.plus-flag');
        await userEvent.click(within(flag).getByRole('button', { name: /^Dismiss/ }));
        await waitFor(() => expect(canvas.queryByText('Tutors requested')).toBeNull(), { timeout: 3000 });
        await expect(canvas.getByRole('button', { name: '0 / 1 spots filled' })).toBeVisible();
    },
};

/** Slack didn't take it: no spots are open, and every answer is kept. */
export const RequestFailed = {
    name: 'Request tutors: did not send',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION_ABSENT, { onRequestTutors: fn(() => Promise.reject(new Error('slack'))) }) },
    play: async ({ canvasElement }) => {
        const panel = await openRequest(canvasElement);
        await userEvent.click(panel.getByRole('button', { name: 'Send to Slack' }));
        await shown(panel, 'Slack didn’t get your request');
        await expect(panel.getByRole('button', { name: 'Try again' })).toBeEnabled();
    },
};

/** The message was edited, then an answer changed: it says so, with one press to write it again. */
export const RequestMessageEdited = {
    name: 'Request tutors: edited message out of date',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION_ABSENT) },
    play: async ({ canvasElement }) => {
        const panel = await openRequest(canvasElement);
        const message = panel.getByRole('textbox', { name: 'Slack message' });
        await userEvent.type(message, ' Thank you!');
        await userEvent.click(panel.getByRole('checkbox', { name: 'More students than expected' }));
        await shown(panel, 'Your message may be out of date');
    },
};

/** Work with students for a lead who took none. */
export const WorkNoStudents = {
    name: 'Work with students: none of your own',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByText('You have no students of your own')).toBeVisible();
    },
};

/** Work with students for a lead with two of their own. */
export const WorkWithStudents = {
    name: 'Work with students',
    args: { initialStage: 'work-with-students', lead: led({ ...LEAD_SESSION, assigned: { ...LEAD_SESSION.assigned, 'lila-hart': 'maya-lead', 'jaxon-lopez': 'maya-lead' } }) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await shown(canvas, 'Lila Hart');
        await expect(canvas.getByText('Jaxon Lopez')).toBeVisible();
        await expect(canvas.queryByText('Ron Weasley')).toBeNull();
    },
};

/* ---------- Walks and tests ---------- */

/** The whole way: set up Zoom, look at the roster, agree the assignments, and go on to work. */
export const WholeFlow = {
    name: 'Whole flow',
    args: { lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await title(canvas, 'Get ready');
        for (const box of within(canvas.getByRole('region', { name: 'Set up Zoom' })).getAllByRole('checkbox')) await userEvent.click(box);
        await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Roster' })).toHaveFocus());
        await userEvent.click(button(foot(canvas), 'Next: Assignments'));
        await title(canvas, 'Assignments');
        await newPress();
        await userEvent.click(button(foot(canvas), 'Looks good'));
        await title(canvas, 'Work with students');
        await expect(args.lead.onConfirmAssignments).toHaveBeenCalledTimes(1);
        await newPress();
        await userEvent.click(button(foot(canvas), 'Back: Assignments'));
        await title(canvas, 'Assignments');
        await expect(button(foot(canvas), 'Next: Work with students'), 'already agreed').toBeEnabled();
    },
};

/** Reassign from Roster goes to Assignments; Undo gives the students back, but one moved since stays. */
export const TestReassignAndUndo = {
    name: 'Test: reassign and undo',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByText(/5 of 5 tutors here/);
        await markTutor(canvasElement, 'Sam Okafor', 'Absent');
        await newPress();
        await userEvent.click(await canvas.findByRole('button', { name: 'Reassign 4 students' }));
        await title(canvas, 'Assignments');
        await newPress();
        await userEvent.click(button(canvas, 'Edit assignments'));
        await waitFor(() => expect(document.activeElement).toHaveAccessibleName(/^Move /));
        await newPress();
        await moveTo(canvasElement, 'Lila Hart', 'Jordan Diaz');
        await newPress();
        await userEvent.click(await canvas.findByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(within(group(canvas, 'Need a tutor')).getAllByRole('listitem')).toHaveLength(3));
        await expect(within(group(canvas, 'Jordan Diaz')).getByText('Lila Hart')).toBeInTheDocument();
        await expect(args.lead.onAssign.mock.calls.at(-1)[0].map((m) => m.tutorId)).toEqual(['sam-okafor', 'sam-okafor', 'sam-okafor']);
    },
};

/** Once copied, a move changes only that student's room, and the step says to send them again. */
export const TestRoomsHold = {
    name: 'Test: rooms hold once copied',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const roomOf = (student) => canvasElement.querySelector(`[data-student="${student}"] .plus-assignment-room`).textContent;
        const clipboard = stubClipboard();
        try {
            await userEvent.click(await canvas.findByRole('button', { name: 'Copy assignments' }));
            await canvas.findByText('Assignments copied');
            await expect(roomOf('amara-okoye')).toBe('Room 8');
            await newPress();
            await userEvent.click(button(canvas, 'Edit assignments'));
            await moveTo(canvasElement, 'Hermione Granger', 'Diego Alvarez');
            await waitFor(() => expect(roomOf('hermione-granger')).toBe('Room 13'));
            await expect(roomOf('ron-weasley')).toBe('Room 2');
            await expect(roomOf('amara-okoye')).toBe('Room 8');
            await newPress();
            await userEvent.click(button(foot(canvas), 'Done'));
            await waitFor(() => expect(canvas.getByRole('checkbox', { name: LEAD_ZOOM_STEPS[1].text })).toHaveAccessibleDescription(/changed since you copied/));
        } finally {
            clipboard.restore();
        }
    },
};

/** A failed move goes with Try again, and a later move carries it too. */
export const TestFailedMoveRetries = {
    name: 'Test: a failed move is sent again',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION, { onAssign: fn() }) },
    play: async ({ args, canvasElement }) => {
        args.lead.onAssign.mockReset();
        args.lead.onAssign.mockRejectedValueOnce(new Error('offline')).mockResolvedValue();
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Edit assignments' }));
        await moveTo(canvasElement, 'Hermione Granger', 'Hannah Brown');
        await canvas.findByText('Assignments didn’t save');
        await newPress();
        await moveTo(canvasElement, 'Ron Weasley', 'Leah Park');
        await waitFor(() => expect(args.lead.onAssign.mock.calls.at(-1)[0]).toEqual([
            { studentId: 'hermione-granger', tutorId: 'hannah-brown' },
            { studentId: 'ron-weasley', tutorId: 'leah-park' },
        ]));
        await waitFor(() => expect(canvas.queryByText('Assignments didn’t save')).toBeNull());
    },
};

/** Looks good pressed twice moves one stage and confirms once. */
export const TestDoublePress = {
    name: 'Test: Looks good pressed twice',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const press = await canvas.findByRole('button', { name: 'Looks good' });
        if (window.__vitest_browser__) await pressTwice('mouse', 80, ...centerOf(press));
        else await userEvent.dblClick(press);
        await title(canvas, 'Work with students');
        await expect(args.lead.onConfirmAssignments).toHaveBeenCalledTimes(1);
    },
};

/** Closing the Panel keeps the answers; Escape gives focus back to Request tutors. */
export const TestRequestKeepsDraft = {
    name: 'Test: the request keeps its answers',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION_ABSENT) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = await openRequest(canvasElement);
        await userEvent.click(panel.getByRole('checkbox', { name: 'Students need additional support' }));
        if (window.__vitest_browser__) await pressKey('Escape');
        else await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(page(canvasElement).queryByRole('complementary', { name: 'Request tutors' })).toBeNull());
        await waitFor(() => expect(button(canvas, 'Request tutors')).toHaveFocus());
        await newPress();
        const again = await openRequest(canvasElement);
        await expect(again.getByRole('checkbox', { name: 'Students need additional support' })).toBeChecked();
    },
};

/** The next stage opens at its top, however far down the last one was read. */
export const TestStageOpensAtTheTop = {
    name: 'Test: the next stage opens at its top',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION) },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        const canvas = within(canvasElement);
        await withTestViewport(1280, 700, async () => {
            await canvas.findByText(/5 of 5 tutors here/);
            const before = canvas.getByRole('heading', { level: 1, name: 'Roster' }).getBoundingClientRect().top;
            canvas.getAllByRole('button', { name: /^Attendance for/ }).at(-1).scrollIntoView({ block: 'start' });
            await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Roster' }).getBoundingClientRect().top).toBeLessThan(before));
            await userEvent.click(button(foot(canvas), 'Next: Assignments'));
            const next = await canvas.findByRole('heading', { level: 1, name: 'Assignments' });
            await waitFor(() => expect(Math.abs(next.getBoundingClientRect().top - before)).toBeLessThan(2));
        });
    },
};

/** On a phone, the footer and the cards fit the screen. */
export const TestPhone = {
    name: 'Test: fits a phone',
    args: { initialStage: 'assignments', lead: led(LEAD_SESSION_ABSENT) },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        await withTestViewport(375, 812, async () => {
            const canvas = within(canvasElement);
            await waitFor(() => expect(button(foot(canvas), 'Reassign 4 students')).toHaveTextContent(/^Reassign$/));
            const card = group(canvas, 'Need a tutor').closest('[data-group]').getBoundingClientRect();
            await expect(card.left).toBeGreaterThanOrEqual(0);
            await expect(card.right).toBeLessThanOrEqual(375);
        });
    },
};

/** A tutor added can be marked, given students and taken off again; what they were given then needs a tutor. */
export const TestAddTutorThenUndo = {
    name: 'Test: a tutor added, given a student, then taken off',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await openAddTutor(canvasElement, 'Priya N');
        await userEvent.click(dialog.getByRole('button', { name: /^Add Priya Nair/ }));
        await addTutorGone(canvasElement);
        await newPress();
        await markTutor(canvasElement, 'Priya Nair', 'Late');
        await expect(args.lead.onMarkTutor).toHaveBeenCalledWith('priya-nair', 'Late');
        await newPress();
        await userEvent.click(button(foot(canvas), 'Next: Assignments'));
        await userEvent.click(await canvas.findByRole('button', { name: 'Give students to Priya Nair' }));
        const popup = within(await page(canvasElement).findByRole('dialog', { name: 'Give students to Priya Nair' }));
        await userEvent.click(popup.getByRole('button', { name: 'Move Hermione Granger to Priya Nair' }));
        await waitFor(() => expect(within(group(canvas, 'Priya Nair')).getByText('Hermione Granger')).toBeInTheDocument());
        await newPress();
        await userEvent.click(button(canvas, 'Undo'));
        await expect(args.lead.onRemoveTutor).toHaveBeenCalledWith('priya-nair');
        await waitFor(() => expect(canvas.queryByRole('list', { name: 'Priya Nair' })).toBeNull());
        await expect(within(group(canvas, 'Need a tutor')).getByText('Hermione Granger')).toBeInTheDocument();
    },
};

/** An add that fails is said in the pop-up, with the search kept; the next press can work. */
export const TestAddTutorFails = {
    name: 'Test: adding a tutor fails, then works',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION) },
    play: async ({ args, canvasElement }) => {
        args.lead.onAddTutor.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        const canvas = within(canvasElement);
        const dialog = await openAddTutor(canvasElement, 'Priya N');
        await userEvent.click(dialog.getByRole('button', { name: /^Add Priya Nair/ }));
        await expect(await dialog.findByText('Priya wasn’t added')).toBeInTheDocument();
        await expect(dialog.getByRole('searchbox')).toHaveValue('Priya N');
        await expect(canvas.getByText(/5 of 5 tutors here/)).toBeInTheDocument();
        await newPress();
        await userEvent.click(dialog.getByRole('button', { name: /^Add Priya Nair/ }));
        await addTutorGone(canvasElement);
        await expect(canvas.getByText(/6 of 6 tutors here/)).toBeInTheDocument();
        await expect(canvas.queryByText(/wasn’t added/)).toBeNull();
    },
};

/** Side by side, Tutors and Students start on one line, though only Tutors has a button. */
export const TestRosterListsLineUp = {
    name: 'Test: the two roster lists line up',
    args: { initialStage: 'roster', lead: led(LEAD_SESSION) },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        await withTestViewport(1280, 800, async () => {
            const canvas = within(canvasElement);
            await canvas.findByRole('button', { name: 'Add tutor' });
            const topOf = (name) => group(canvas, name).getBoundingClientRect().top;
            await waitFor(() => expect(Math.abs(topOf('Tutors') - topOf('Students'))).toBeLessThan(1));
        });
    },
};
