import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components';
import RosterCheckPage from '@/flows/admin/students/RosterCheckPage.jsx';
import StudentsPage from '@/flows/admin/students/StudentsPage.jsx';
import { BROKEN_UPDATE, BUSY_WEEK_MOVES, REQUESTS, STUDENTS, TWO_ID_DUPLICATE } from '@/flows/admin/students/studentFixtures.js';

const TEST = ['!dev'];

const bodyOf = (canvasElement) => within(canvasElement.ownerDocument.body);
const panelOf = async (canvasElement, name = 'Roster request') => within(await bodyOf(canvasElement).findByRole('complementary', { name }));
const requestRow = (canvas, name) => canvas.findByRole('link', { name });
const queue = (canvas) => within(canvas.getByRole('table', { name: 'Roster requests to decide' }));
const decidedList = (canvas) => within(canvas.getByRole('table', { name: 'Recently decided' }));
const BUSY_WEEK = [...BUSY_WEEK_MOVES, ...REQUESTS];
const FOUR_MOVES = BUSY_WEEK_MOVES.map((r) => r.id);
const pickMoves = async (canvas, names) => {
    for (const name of names) await userEvent.click(within((await requestRow(canvas, name)).closest('tr')).getByRole('checkbox'));
};
const quietReports = () => {
    const was = globalThis.reportError;
    globalThis.reportError = () => {};
    return () => { globalThis.reportError = was; };
};
const openAt = (id) => ({ defaultTab: 'requests', requestsView: { defaultSelectedId: id } });

/**
 * Admin › Students: who is on every roster, and everything waiting to change
 * one. One story per state a tab can rest in; walkthroughs are `Test: …`
 * stories kept out of the sidebar. State lives in memory.
 */
export default {
    title: 'Screens/Admin/Students/Overview',
    component: StudentsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        onDecide: fn(),
        onUndo: fn(),
        onAdd: fn(),
        onAskTeacher: fn(),
        onExport: fn(),
        onRetry: fn(),
        onTabChange: fn(),
        onInbox: fn(),
    },
};

/** Everyone on a roster, across the supervisor's schools. */
export const AllStudents = {
    name: 'All students',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = within(await canvas.findByRole('table', { name: 'Students' }));
        await expect(table.getByRole('link', { name: 'Ana Silva, Mr. Osei, Grade 7' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Add student' })).toBeInTheDocument();
    },
};

/** One student in the Panel, with the request that waits on them. */
export const StudentOpen = {
    name: 'Student open',
    args: { studentsView: { defaultSelectedId: 'jose-delgado' } },
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement, 'Student');
        await expect(panel.getByRole('heading', { name: 'Jose Delgado' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Open request' })).toBeInTheDocument();
    },
};

/** One teacher's roster: when they last checked it, and the email that asks them to. */
export const OneTeachersRoster = {
    name: 'One teacher’s roster',
    args: { studentsView: { defaultFilters: { classId: 'lopez-8' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Ms. Lopez has not checked this roster yet.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Email it to Ms. Lopez' })).toBeInTheDocument();
    },
};

/** Ms. Whitaker's roster, the one her roster check and requests are about. */
export const WhitakersRoster = {
    name: 'Ms. Whitaker’s roster',
    args: { studentsView: { defaultFilters: { classId: 'whitaker-7' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: /Email it to Ms. Whitaker/ })).toBeInTheDocument();
    },
};

/** What waits for a decision, the longest waiting first, and what was decided lately below it. */
export const RosterRequests = {
    name: 'Roster requests',
    args: { defaultTab: 'requests' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 2, name: 'To decide' });
        await expect(queue(canvas).getAllByRole('link')).toHaveLength(REQUESTS.length);
        await expect(decidedList(canvas).getAllByRole('button', { name: /^Undo/ })).toHaveLength(3);
        await expect(decidedList(canvas).getByText(/Final after 14 days/)).toBeInTheDocument();
    },
};

/** Roster requests filtered to possible duplicates. */
export const DuplicateRequests = {
    name: 'Roster requests: possible duplicates',
    args: { defaultTab: 'requests', requestsView: { defaultFilters: { type: 'duplicate' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 2, name: 'To decide' });
        await expect(canvas.getByText(/^1 of \d+ requests$/)).toBeInTheDocument();
    },
};

/** A move, before and after, with nothing saved yet. */
export const MoveRequest = {
    name: 'Move to another class',
    args: openAt('move-jose'),
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await expect(panel.getByText('Mr. Grant, Grade 7')).toBeInTheDocument();
        await expect(panel.getByText('Mr. Osei, Grade 7')).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    },
};

/** A student who left the school. */
export const LeftTheSchool = { name: 'Left the school', args: openAt('left-ava') };

/** Declining, which asks why. */
export const DeclineRequest = {
    name: 'Decline a request',
    args: openAt('remove-priya'),
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await userEvent.click(panel.getByRole('button', { name: 'Decline' }));
        await waitFor(() => expect(panel.getByRole('textbox', { name: 'Why not?' })).toHaveFocus());
        await userEvent.click(panel.getByRole('button', { name: 'Decline request' }));
        await expect(await panel.findByText('Write why, so they know what to do next')).toBeInTheDocument();
    },
};

/** A tutor who is not sure: the supervisor picks the class, or emails the teacher first. */
export const ConfirmTheClass = {
    name: 'Confirm the class',
    args: openAt('confirm-sam'),
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await expect(panel.getByRole('button', { name: 'Email Ms. Lopez to check' })).toBeInTheDocument();
        await expect(panel.queryByRole('radio', { checked: true })).toBeNull();
    },
};

/** A student added in session, still missing a group. */
export const MissingDetails = { name: 'Missing details', args: openAt('details-mateo') };

/** A preferred name, kept or put back. */
export const PreferredName = { name: 'Preferred name', args: openAt('name-mia') };

/** Two records of one student side by side, and what the one that stays ends up with. */
export const DuplicateStudents = {
    name: 'Duplicate students',
    args: openAt('duplicate-luis'),
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await expect(panel.getByRole('radio', { name: 'Luis Morales' })).toBeChecked();
        await expect(panel.getByText(/ends up with 12 sessions and 5 notes/)).toBeInTheDocument();
    },
};

/** Two school IDs: only the data team can tell. */
export const DuplicateWithTwoSchoolIds = {
    name: 'Duplicate with two school IDs',
    args: { ...openAt('duplicate-aziz'), requests: [TWO_ID_DUPLICATE, ...REQUESTS] },
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await expect(panel.queryByRole('button', { name: 'Combine' })).toBeNull();
        await expect(panel.getByRole('button', { name: 'Email data team' })).toBeInTheDocument();
    },
};

/** What a school's system sent, a change at a time, before any of it reaches the roster. */
export const SchoolUpdate = {
    name: 'School update',
    args: openAt('update-carver'),
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await expect(panel.getByRole('group', { name: 'Join (3)' })).toBeInTheDocument();
        await expect(panel.getByText(/Also approves Jordan Diaz’s request/)).toBeInTheDocument();
        await expect(panel.getByRole('radiogroup', { name: 'Is this the Mateo Ruiz in PLUS?' })).toBeInTheDocument();
        await expect(panel.getByRole('button', { name: 'Apply 6 changes' })).toBeInTheDocument();
    },
};

/** An update that takes most students off: likely a broken file, so nobody leaves unless the supervisor says so. */
export const SchoolUpdateThatLooksBroken = {
    name: 'School update that looks broken',
    args: { ...openAt('update-hawthorne'), requests: [BROKEN_UPDATE, ...REQUESTS] },
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await expect(panel.getByText('This takes off 5 of 6 students')).toBeInTheDocument();
        await expect(panel.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    },
};

/** Several moves ticked: the head row counts the ones that can be approved together. */
export const SeveralMovesPicked = {
    name: 'Several moves picked',
    args: { defaultTab: 'requests', requests: BUSY_WEEK, requestsView: { defaultPickedIds: FOUR_MOVES } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('button', { name: 'Approve, 3' })).toBeInTheDocument();
        await expect(queue(canvas).getByText('4 selected')).toBeInTheDocument();
    },
};

/** What each move changes, in one list, before any of it is saved. The one a school update speaks against stays behind. */
export const ApproveSeveralMoves = {
    name: 'Approve several moves',
    args: { ...SeveralMovesPicked.args, requestsView: { defaultPickedIds: FOUR_MOVES, defaultIsApproving: true } },
    play: async ({ canvasElement }) => {
        const dialog = within(await bodyOf(canvasElement).findByRole('dialog', { name: 'Approve 3 moves?' }));
        await expect(within(dialog.getByRole('list', { name: 'Moves to approve' })).getAllByRole('listitem')).toHaveLength(3);
        await expect(within(dialog.getByRole('list', { name: 'Not included' })).getByText('Carver Middle’s update says something else')).toBeInTheDocument();
    },
};

/** Nothing waits: only what was decided. */
export const NothingToDecide = {
    name: 'Nothing to decide',
    args: { defaultTab: 'requests', requests: [] },
    play: async ({ canvasElement }) => {
        await expect(await within(canvasElement).findByRole('heading', { name: 'Nothing to decide' })).toBeInTheDocument();
    },
};

/** Two records combined: the Flag offers Undo, and Recently decided lists it with its own. */
export const DuplicateCombined = {
    name: 'Duplicate students combined',
    args: openAt('duplicate-luis'),
    play: async ({ canvasElement }) => {
        await userEvent.click((await panelOf(canvasElement)).getByRole('button', { name: 'Combine' }));
        await within(canvasElement).findByRole('button', { name: /^Undo: Combined/ });
        const flag = (await bodyOf(canvasElement).findByRole('button', { name: 'Undo' })).closest('.plus-flag');
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(flag);
    },
};

/** The school's row in To decide, below the other requests. */
export const SchoolUpdateRow = {
    name: 'Roster requests: the school’s row',
    args: { defaultTab: 'requests' },
    play: async ({ canvasElement }) => {
        const row = await requestRow(within(canvasElement), 'Carver Middle, 6 roster changes');
        row.scrollIntoView({ block: 'center' });
    },
};

/** A school update applied as one decision, with one Undo on its Flag and under Recently decided. */
export const SchoolUpdateApplied = {
    name: 'School update applied',
    args: openAt('update-carver'),
    play: async ({ canvasElement }) => {
        const panel = await panelOf(canvasElement);
        await userEvent.click(panel.getByRole('radio', { name: 'Same student' }));
        await userEvent.click(panel.getByRole('button', { name: 'Apply 6 changes' }));
        await within(canvasElement).findByRole('button', { name: /^Undo: Applied/ });
        const flag = (await bodyOf(canvasElement).findByRole('button', { name: 'Undo' })).closest('.plus-flag');
        await userEvent.hover(flag);
    },
};

/** Someone PLUS has, added to a roster: they show in All students, with a Flag and Undo. */
export const StudentAdded = {
    name: 'Student added',
    args: { addStudent: {}, studentsView: { defaultSearch: 'Brooks' } },
    play: async ({ canvasElement }) => {
        const body = bodyOf(canvasElement);
        const dialog = within(await body.findByRole('dialog', { name: 'Add student' }));
        await userEvent.type(dialog.getByRole('searchbox'), 'leah');
        await userEvent.click(await dialog.findByRole('radio', { name: 'Leah Brooks' }));
        await userEvent.click(dialog.getByRole('button', { name: 'Add student' }));
        const flag = (await body.findByText('Added Leah Brooks to Mr. Banks’s class')).closest('.plus-flag');
        const table = within(within(canvasElement).getByRole('table', { name: 'Students' }));
        await expect(table.getByRole('link', { name: /^Leah Brooks/ })).toBeInTheDocument();
        await userEvent.hover(flag);
    },
};

/** Add student, before a search. */
export const AddStudent = {
    name: 'Add student',
    args: { addStudent: {} },
    play: async ({ canvasElement }) => {
        const dialog = within(await bodyOf(canvasElement).findByRole('dialog', { name: 'Add student' }));
        await expect(dialog.queryByRole('radio')).toBeNull();
        await expect(dialog.getByText('Search first. They may already be in PLUS at another school.')).toBeInTheDocument();
    },
};

/** The search found someone: they can be moved, not made twice. */
export const AddStudentFound = {
    name: 'Add student, found',
    args: { addStudent: { defaultSearch: 'Grace', defaultPick: 'grace-liu' } },
    play: async ({ canvasElement }) => {
        const dialog = within(await bodyOf(canvasElement).findByRole('dialog', { name: 'Add student' }));
        await expect(dialog.getByRole('radio', { name: 'Grace Liu' })).toBeChecked();
        await expect(dialog.getByRole('button', { name: 'Move student' })).toBeInTheDocument();
    },
};

/** No one matches: the new student's form, with the name that was searched. */
export const AddStudentNew = {
    name: 'Add student, new',
    args: { addStudent: { defaultSearch: 'Tessa Quill', defaultPick: 'new' } },
    play: async ({ canvasElement }) => {
        const dialog = within(await bodyOf(canvasElement).findByRole('dialog', { name: 'Add student' }));
        await expect(dialog.getByRole('textbox', { name: 'First name' })).toHaveValue('Tessa');
        await expect(dialog.getByRole('textbox', { name: 'Last name' })).toHaveValue('Quill');
    },
};

/** The records on their way: the tabs, title and filters stay. */
export const Loading = { args: { status: 'loading' } };

/** The records didn't load. */
export const CouldntLoad = {
    name: 'Couldn’t load',
    args: { status: 'error' },
    play: async ({ args, canvasElement }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
    },
};

/** No student in PLUS yet. */
export const NoStudents = { name: 'No students', args: { students: [], requests: [], decided: [] } };

/** Filters and search that hold no one. */
export const NoMatch = { name: 'No match', args: { studentsView: { defaultSearch: 'Zebra' } } };

/** What a teacher opens from the email: their roster, everyone at No issue. */
export const TeacherRosterCheck = {
    name: 'Teacher’s roster check',
    render: () => <RosterCheckPage onSend={fn()} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Check your PLUS roster' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Roster is right' })).toBeInTheDocument();
        // The link needs no log-in, so it names Mia only by the name they go by.
        await expect(canvas.getByText('Mia Granger')).toBeInTheDocument();
        await expect(canvasElement).not.toHaveTextContent(/legal name|Hermione/i);
    },
};

/** After the teacher sends it: who reads it, and where they hear back. */
export const TeacherRosterCheckSent = { name: 'Teacher’s roster check, sent', render: () => <RosterCheckPage defaultSent /> };

/** The link ran out. */
export const TeacherRosterCheckExpired = { name: 'Teacher’s roster check, link expired', render: () => <RosterCheckPage status="expired" /> };

/** A student a teacher says is missing: looked for before they are added. */
export const MissingStudent = { name: 'Missing from the roster', args: openAt('missing-nora') };

/* ---------- Walkthroughs ---------- */

/** A move is approved, shows on the roster, and Undo puts it back in the queue. */
export const TestApproveAndUndo = {
    name: 'Test: approve a request and undo it',
    tags: TEST,
    args: { defaultTab: 'requests', onDecide: fn(), onUndo: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await requestRow(canvas, 'Jose Delgado, Move to Mr. Osei’s class'));
        await userEvent.click((await panelOf(canvasElement)).getByRole('button', { name: 'Approve' }));
        await expect(args.onDecide).toHaveBeenCalledTimes(1);
        await expect(args.onDecide.mock.calls[0][1]).toMatchObject({ outcome: 'approved', by: 'Sam Rivera' });
        await waitFor(() => expect(queue(canvas).queryByRole('link', { name: /^Jose Delgado/ })).toBeNull());
        await userEvent.click(canvas.getByRole('button', { name: 'Undo: Approved, Move to Mr. Osei’s class, Jose Delgado' }));
        const row = await requestRow(canvas, 'Jose Delgado, Move to Mr. Osei’s class');
        await waitFor(() => expect(row).toHaveFocus());
        await waitFor(() => expect(args.onUndo).toHaveBeenCalledTimes(1));
    },
};

/** Three moves approved with one press: each is saved, one Flag speaks for them, and its Undo puts all of them back. */
export const TestApproveSeveralAndUndo = {
    name: 'Test: approve several moves and undo them',
    tags: TEST,
    args: { defaultTab: 'requests', requests: BUSY_WEEK, onDecide: fn(), onUndo: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        await pickMoves(canvas, [/^Dev Patil/, /^Caleb Moore/, /^Ruby Hayes/, /^Theo Lambert/]);
        await userEvent.click(await canvas.findByRole('button', { name: 'Approve, 3' }));
        const dialog = within(await body.findByRole('dialog', { name: 'Approve 3 moves?' }));
        await expect(args.onDecide).not.toHaveBeenCalled();
        await userEvent.click(dialog.getByRole('button', { name: 'Approve 3 moves' }));
        await waitFor(() => expect(args.onDecide).toHaveBeenCalledTimes(3));
        await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
        const next = await requestRow(canvas, /^Theo Lambert/);
        await waitFor(() => expect(next).toHaveFocus());
        await expect(queue(canvas).queryByRole('link', { name: /^Dev Patil/ })).toBeNull();
        // One taken back on its own leaves the Flag speaking for the other two.
        await userEvent.click(decidedList(canvas).getByRole('button', { name: /^Undo: Approved.*Ruby Hayes/ }));
        await expect(await body.findByText('Approved 2 moves')).toBeInTheDocument();
        await userEvent.click(within(body.getByText('Approved 2 moves').closest('[role="listitem"], li, .plus-flag')).getByRole('button', { name: 'Undo' }));
        const back = await requestRow(canvas, /^Dev Patil/);
        await waitFor(() => expect(back).toHaveFocus());
        await waitFor(() => expect(args.onUndo).toHaveBeenCalledTimes(3));
        await expect(body.queryByText(/^Approved \d moves?$/)).toBeNull();
    },
};

/** Two of three don't save: those come back under one Flag, and Try again sends only them. */
export const TestSomeMovesDidNotSave = {
    name: 'Test: some moves did not save',
    tags: TEST,
    args: { ...ApproveSeveralMoves.args, onDecide: fn() },
    beforeEach: quietReports,
    play: async ({ args, canvasElement }) => {
        const fail = () => Promise.reject(new Error('offline'));
        args.onDecide.mockImplementationOnce(fail).mockImplementationOnce(fail);
        const canvas = within(canvasElement);
        const body = bodyOf(canvasElement);
        await userEvent.click(within(await body.findByRole('dialog', { name: 'Approve 3 moves?' })).getByRole('button', { name: 'Approve 3 moves' }));
        await expect(await body.findByText('2 moves didn’t save')).toBeInTheDocument();
        await expect(body.getByText('Dev Patil, Caleb Moore: back in the list.')).toBeInTheDocument();
        await expect(body.getByText('Approved 1 move')).toBeInTheDocument();
        await expect(await requestRow(canvas, /^Dev Patil/)).toBeInTheDocument();
        await userEvent.click(body.getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(args.onDecide).toHaveBeenCalledTimes(5));
        await waitFor(() => expect(queue(canvas).queryByRole('link', { name: /^Caleb Moore/ })).toBeNull());
    },
};

/** Someone else decides a move while the list is open: it drops out, and the list says so. */
export const TestMovesDecidedMeanwhile = {
    name: 'Test: moves decided by someone else while asking',
    tags: TEST,
    args: ApproveSeveralMoves.args,
    render: function Taken(args) {
        const [requests, setRequests] = React.useState(BUSY_WEEK);
        return (
            <>
                <Button text="Decide one" onClick={() => setRequests((all) => all.filter((r) => r.id !== 'move-dev'))} />
                <Button text="Decide the rest" onClick={() => setRequests((all) => all.filter((r) => !FOUR_MOVES.includes(r.id)))} />
                <StudentsPage {...args} requests={requests} students={STUDENTS} />
            </>
        );
    },
    play: async ({ canvasElement }) => {
        const body = bodyOf(canvasElement);
        await body.findByRole('dialog', { name: 'Approve 3 moves?' });
        within(canvasElement).getByRole('button', { name: 'Decide one', hidden: true }).click();
        const dialog = await body.findByRole('dialog', { name: 'Approve 2 moves?' });
        await expect(within(dialog).getByText('1 request already decided')).toBeInTheDocument();
        within(canvasElement).getByRole('button', { name: 'Decide the rest', hidden: true }).click();
        await body.findByRole('dialog', { name: 'No moves left to approve' });
        await waitFor(() => expect(body.getByRole('button', { name: 'Back to requests' })).toHaveFocus());
    },
};

/** Combining two records adds up what they hold, and Undo brings both back. */
export const TestCombineAndUndo = {
    name: 'Test: combine two records and undo it',
    tags: TEST,
    args: { ...openAt('duplicate-luis'), onUndo: fn() },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click((await panelOf(canvasElement)).getByRole('button', { name: 'Combine' }));
        await userEvent.click(canvas.getByRole('tab', { name: 'All students' }));
        await userEvent.type(await canvas.findByRole('searchbox', { name: 'Search students' }), 'Morales');
        await waitFor(() => expect(within(canvas.getByRole('table', { name: 'Students' })).getAllByRole('link')).toHaveLength(1));
        await userEvent.click(canvas.getByRole('tab', { name: 'Roster requests' }));
        await userEvent.click(canvas.getByRole('button', { name: /^Undo: Combined/ }));
        await userEvent.click(canvas.getByRole('tab', { name: 'All students' }));
        await waitFor(() => expect(within(canvas.getByRole('table', { name: 'Students' })).getAllByRole('link')).toHaveLength(2));
    },
};

/** An update asks who a joining student is, then answers a tutor's request on its way; one Undo puts all of it back. */
export const TestApplyASchoolUpdate = {
    name: 'Test: apply a school update and undo it',
    tags: TEST,
    args: { ...openAt('update-carver'), onDecide: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const panel = await panelOf(canvasElement);
        await userEvent.click(panel.getByRole('button', { name: 'Apply 6 changes' }));
        await expect(await panel.findByText('Say if they are the same student')).toBeInTheDocument();
        await expect(args.onDecide).not.toHaveBeenCalled();
        await userEvent.click(panel.getByRole('radio', { name: 'Same student' }));
        await userEvent.click(panel.getByRole('button', { name: 'Apply 6 changes' }));
        await expect(args.onDecide.mock.calls[0][1]).toMatchObject({ outcome: 'applied', settles: ['move-jose'] });
        await waitFor(() => expect(queue(canvas).queryByRole('link', { name: /^Jose Delgado/ })).toBeNull());
        await userEvent.click(canvas.getByRole('button', { name: /^Undo: Applied/ }));
        await expect(await requestRow(canvas, 'Jose Delgado, Move to Mr. Osei’s class')).toBeInTheDocument();
        await expect(await requestRow(canvas, 'Carver Middle, 6 roster changes')).toBeInTheDocument();
    },
};

/** A decision that doesn't save comes back, says so, and goes out again. */
export const TestDecisionDidNotSave = {
    name: 'Test: a decision that did not save',
    tags: TEST,
    args: { ...openAt('left-ava'), onDecide: fn() },
    beforeEach: quietReports,
    play: async ({ args, canvasElement }) => {
        args.onDecide.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        const canvas = within(canvasElement);
        await userEvent.click((await panelOf(canvasElement)).getByRole('button', { name: 'Approve' }));
        await expect(await bodyOf(canvasElement).findByText('The decision on Ava Brooks didn’t save')).toBeInTheDocument();
        await expect(await requestRow(canvas, 'Ava Brooks, Left the school')).toBeInTheDocument();
        await userEvent.click(bodyOf(canvasElement).getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(args.onDecide).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(queue(canvas).queryByRole('link', { name: /^Ava Brooks/ })).toBeNull());
    },
};

/** Searching first: someone PLUS has is moved, not made twice. */
export const TestAddAStudentWhoExists = {
    name: 'Test: add a student who is already in PLUS',
    tags: TEST,
    args: { onAdd: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Add student' }));
        const body = bodyOf(canvasElement);
        const dialog = within(await body.findByRole('dialog', { name: 'Add student' }));
        await userEvent.type(dialog.getByRole('searchbox'), 'leah');
        await userEvent.click(await dialog.findByRole('radio', { name: 'Leah Brooks' }));
        await userEvent.click(dialog.getByRole('button', { name: 'Add student' }));
        await waitFor(() => expect(args.onAdd).toHaveBeenCalledTimes(1));
        await expect(args.onAdd.mock.calls[0][0]).toMatchObject({ outcome: 'added', classId: 'banks-8', request: { studentId: 'leah-brooks' } });
        await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
        await expect(await body.findByText('Added Leah Brooks to Mr. Banks’s class')).toBeInTheDocument();
    },
};

/** A teacher named a missing student: finding or adding them settles the request, and Undo brings it back. */
export const TestAddAMissingStudent = {
    name: 'Test: add a student a teacher is missing',
    tags: TEST,
    args: { ...openAt('missing-nora'), onAdd: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click((await panelOf(canvasElement)).getByRole('button', { name: 'Find or add' }));
        const body = bodyOf(canvasElement);
        const dialog = within(await body.findByRole('dialog', { name: 'Add student' }));
        await userEvent.click(await dialog.findByRole('radio', { name: 'Add a new student' }));
        await userEvent.click(dialog.getByRole('button', { name: 'Add student' }));
        await waitFor(() => expect(args.onAdd).toHaveBeenCalledTimes(1));
        await expect(args.onAdd.mock.calls[0][0]).toMatchObject({ classId: 'whitaker-7', student: { name: 'Nora Bell' }, settles: ['missing-nora'] });
        await waitFor(() => expect(queue(canvas).queryByRole('link', { name: /^Nora Bell/ })).toBeNull());
        await expect(body.queryByRole('heading', { name: 'Someone else decided this' })).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: /^Undo: Added/ }));
        await expect(await requestRow(canvas, 'Nora Bell, Missing from the roster')).toBeInTheDocument();
    },
};

/** A teacher marks one student and names another, then sees who reads it. */
export const TestTeacherReports = {
    name: 'Test: a teacher reports what is wrong',
    tags: TEST,
    args: { onAdd: fn() },
    render: ({ onAdd }) => <RosterCheckPage onSend={onAdd} />,
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('combobox', { name: 'Ava Brooks: anything wrong?' }));
        await userEvent.click(await bodyOf(canvasElement).findByRole('option', { name: 'Left the school' }));
        await userEvent.type(canvas.getByRole('textbox', { name: /^Students in your class/ }), 'Nora Bell');
        await userEvent.click(canvas.getByRole('button', { name: 'Send 2 notes' }));
        await waitFor(() => expect(args.onAdd).toHaveBeenCalledWith({ classId: 'whitaker-7', issues: [{ studentId: 'ava-brooks', issue: 'left' }], missing: ['Nora Bell'], more: '' }));
        await expect(await canvas.findByRole('heading', { name: 'Thanks, we have it' })).toBeInTheDocument();
    },
};

/** Someone else decides the request while it is open. */
export const TestDecidedBySomeoneElse = {
    name: 'Test: decided by someone else while open',
    tags: TEST,
    args: openAt('move-jose'),
    render: function Taken(args) {
        const [requests, setRequests] = React.useState(REQUESTS);
        return (
            <>
                <Button text="Decide elsewhere" onClick={() => setRequests((all) => all.filter((r) => r.id !== 'move-jose'))} />
                <StudentsPage {...args} requests={requests} students={STUDENTS} />
            </>
        );
    },
    play: async ({ canvasElement }) => {
        await panelOf(canvasElement);
        within(canvasElement).getByRole('button', { name: 'Decide elsewhere', hidden: true }).click();
        await expect(await bodyOf(canvasElement).findByRole('heading', { name: 'Someone else decided this' })).toBeInTheDocument();
    },
};
