import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import {
    GET_READY_TIPS,
    GOAL_EXEMPT_ROSTER,
    GOAL_REPORT_TIME,
    JOIN_AND_RECORD_STEPS,
    MATCH_RECORDS,
    NAME_SAVED_TIME,
    PEAK_RECORDED,
    PEAK_ROSTER,
    PRE_SESSION_ROSTER,
    REFLECTION_SESSION,
    REPORT_SENT_TIME,
    ROSTER_OUTCOMES,
    WALK_IN,
    WORKING_RECORDED,
} from '@/flows/toolkit/fixtures.js';
import { alpha, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { pressKey, pressTwice, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { NOTE_SAVED_FOR_MS } from '@/flows/toolkit/session/StudentModal.jsx';
import { attendanceOf, drawsNothing, engagementOf, pick as pickIn } from '@/flows/toolkit/session/studentRowsTesting.js';

/**
 * Toolkit › Session view: the tutor's view of one session, from Get ready to
 * Reflect. The Sidebar's inner mode has Back to Sessions, the session
 * switcher listing the sessions the tutor signed up for today, in time
 * order, and the stages Get ready, Work with students and Reflect. Every
 * stage can be pressed at any time, and each one the tutor has moved past
 * shows a tick. The foot has Save and exit, then Back and Next named after
 * the stage each leads to. Get ready opens on a tip from the tutor's last
 * feedback, then Join and record, four steps in Zoom, one of which checks
 * itself; once all four are checked the view goes on by itself. Work with
 * students marks attendance and engagement from tag menus, beside each goal
 * status and Notes and goals; what is marked arrives in Reflect's Session
 * information. Notes and goals opens a pop-up with tips, All notes, Goals
 * and Today's note, which saves as it is typed and reaches Reflect as the
 * Session note. Start goal check-in switches the pop-up to the goal
 * check-in, safe to share with the student; Finish returns to Goals and
 * turns the row's Goals tag to Checked. The pop-up's More menu edits the
 * preferred name in place, with Undo on its Flag, and reports a change of
 * class for approval in the same Modal; the row shows it pending until then.
 * A walk-in gets a tag and a usual-class question under the list, and the
 * next session shows each decision. Reflect's wrap-up lists what changed.
 * Each stage's title row has Need help?, which opens: where to ask first, and a way
 * to post the request; once sent, a "Lead tutor requested" tag with its time
 * takes the menu's place. Reflect opens the Reflection flow at Session
 * information, with the same stages in the Sidebar and no Need help?.
 * Choosing another session in the switcher shows it where the tutor left
 * it. Data lives in memory and resets on reload.
 *
 * One story per drawn board (5.1 Get ready, 6.1 Work with students, 6.2 the
 * tutor's session switcher), per Get ready state (first session, a
 * supervisor's tip, assignments ready), per Work with students state (before
 * attendance, a list open, no students, loading, the load failed, the peak),
 * per student pop-up board (the pop-up opened from a row, the note field
 * empty, typing, saved) and state (no notes yet, a tip open, All notes, the
 * save failed, too long), per goal check-in preset (review, update, set,
 * check, plan), per Need help? state (the menu open, the request popup, the request
 * sent), and per roster board (walk-in, the pop-up's More menu, editing and
 * saving a preferred name, the report moved and same student, sent, and the
 * next session's outcome), per goal-exempt, wrong goal data and few students
 * state, each ending on its state, and the whole flow. A story with a play is a
 * test: `SessionView.test.jsx` runs each one on jsdom, and the Storybook run
 * in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/session-view/SessionView.stories.jsx
 */
export default {
    title: 'Screens/Toolkit/Sessions/Detail',
    component: SessionFlow,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        onLeave: fn(),
        onRequestLead: fn(),
        onLearnMore: fn(),
        onOpenStudent: fn(),
        onSaveNote: fn(() => Promise.resolve()),
        onRetryRoster: fn(),
    },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <SessionFlow {...args} />
        </div>
    ),
};

const pageTitle = (canvas, name) => canvas.findByRole('heading', { level: 1, name });
const nav = (canvas) => canvas.getByRole('navigation', { name: 'Main' });
const stage = (canvas, name) => within(within(nav(canvas)).getByRole('list', { name: 'Session stages' }))
    .getByRole('button', { name: new RegExp(`^${name}`) });
const footer = (canvas) => canvas.getByRole('group', { name: 'Session stages' });
/** Menus and popups draw in the page's layer, outside the story's canvas. */
const page = (canvasElement) => within(canvasElement.ownerDocument.body);

/** Presses Need help? beside the stage's title: the popup of that name. */
const openNeedHelp = async (canvasElement) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Need help?' }));
    return page(canvasElement).findByRole('dialog', { name: 'Need help?' });
};

/**
 * The whole flow: the session opens on Get ready with no Back; Next
 * moves through Work with students to Reflect, which is the reflection at
 * Session information; Get ready and Work with students show their ticks; a
 * stage pressed in the Sidebar goes straight there.
 */
export const WholeFlow = {
    name: 'Whole flow',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(stage(canvas, 'Get ready')).toHaveAttribute('aria-current', 'page');
        await expect(within(footer(canvas)).queryByRole('button', { name: /^Back/ })).toBeNull();

        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Work with students' }));
        await pageTitle(canvas, 'Work with students');
        await expect(stage(canvas, 'Get ready')).toHaveTextContent('Done');
        await expect(within(footer(canvas)).getByRole('button', { name: 'Back: Get ready' })).toBeEnabled();

        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Reflect' }));
        await pageTitle(canvas, 'Session information');
        await expect(stage(canvas, 'Work with students')).toHaveTextContent('Done');
        await expect(canvas.queryByRole('button', { name: 'Need help?' }), 'Reflect has no Need help?').toBeNull();

        await userEvent.click(stage(canvas, 'Get ready'));
        await pageTitle(canvas, 'Get ready');
        await expect(stage(canvas, 'Get ready')).toHaveAttribute('aria-current', 'page');
    },
};

const checklist = (canvas) => canvas.getByRole('region', { name: 'Join and record' });
const step = (canvas, n) => within(checklist(canvas)).getByRole('checkbox', { name: JOIN_AND_RECORD_STEPS[n].text });
const checkedStates = (canvas) => within(checklist(canvas)).getAllByRole('checkbox').map((box) => box.getAttribute('aria-checked'));

/**
 * Board 5.1, Get ready. The tip from the tutor's last feedback, its source
 * in the tooltip, with Learn more; then Join and record, nothing checked yet.
 */
export const GetReady = {
    name: 'Get ready',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(canvas.getByText(GET_READY_TIPS.lastFeedback.text)).toHaveAccessibleDescription(GET_READY_TIPS.lastFeedback.source);
        await expect(canvas.getByRole('button', { name: 'Learn more' })).toHaveAccessibleDescription(GET_READY_TIPS.lastFeedback.learnMore.holds);
        await expect(checkedStates(canvas)).toEqual(['false', 'false', 'false', 'false']);
        await expect(within(footer(canvas)).getByRole('button', { name: 'Next: Work with students' })).toBeEnabled();
    },
};

/** Get ready, first session: no earlier session to recall, so the tip is a general one, with Learn more. */
export const GetReadyFirstSession = {
    name: 'Get ready: first session',
    args: { tip: GET_READY_TIPS.firstSession },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(canvas.getByText(GET_READY_TIPS.firstSession.text)).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Learn more' })).toBeInTheDocument();
    },
};

/** Get ready, tip from a supervisor item: the supervisor's item, its source in the tooltip, and no Learn more. */
export const GetReadySupervisorTip = {
    name: 'Get ready: tip from a supervisor item',
    args: { tip: GET_READY_TIPS.supervisorItem },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(canvas.getByText(GET_READY_TIPS.supervisorItem.text)).toHaveAccessibleDescription(GET_READY_TIPS.supervisorItem.source);
        await expect(canvas.queryByRole('button', { name: 'Learn more' })).toBeNull();
    },
};

/** Get ready, assignments ready: the lead finished assignments, so the room range step checked itself. */
export const GetReadyAssignmentsReady = {
    name: 'Get ready: assignments ready',
    args: { initialChecked: ['room-range'] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(checkedStates(canvas)).toEqual(['false', 'false', 'true', 'false']);
    },
};

/**
 * Test: the tutor checks all four steps by hand; a beat later the view is on
 * Work with students with focus on its title, and Get ready shows done.
 */
export const TestChecklistWalk = {
    name: 'Test: check every step and move on',
    tags: ['!dev'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await userEvent.click(step(canvas, 0));
        await userEvent.click(step(canvas, 1));
        await userEvent.click(step(canvas, 2));
        await userEvent.click(step(canvas, 3));
        await expect(checkedStates(canvas)).toEqual(['true', 'true', 'true', 'true']);

        const work = await canvas.findByRole('heading', { level: 1, name: 'Work with students' }, { timeout: 3000 });
        await waitFor(() => expect(work).toHaveFocus());
        await expect(stage(canvas, 'Get ready')).toHaveTextContent('Done');

        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Back: Get ready' }));
        await pageTitle(canvas, 'Get ready');
        await expect(checkedStates(canvas), 'the checklist is kept').toEqual(['true', 'true', 'true', 'true']);
    },
};

/**
 * The fault in a switcher line, or null: the text from its start to the end of the
 * teacher must sit inside every clipping box around it (an ellipsis or overflow
 * cuts it otherwise). Widths are only real in a browser, so jsdom reports none.
 */
const teacherFault = (el) => {
    if (navigator.userAgent.includes('jsdom')) return null;
    const doc = el.ownerDocument;
    const label = el.textContent.trim();
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const at = node.textContent.indexOf(' · ');
        if (at < 0) continue;
        const range = doc.createRange();
        range.setStart(node, 0);
        range.setEnd(node, at);
        const end = range.getBoundingClientRect().right;
        for (let box = node.parentElement; box; box = box === el ? null : box.parentElement) {
            const clips = box === el || getComputedStyle(box).overflowX !== 'visible';
            if (clips && end > box.getBoundingClientRect().right + 0.5) return `teacher cut: ${label}`;
        }
        return null;
    }
    return `no teacher in: ${label}`;
};
/** A session on another day than today, for the switcher's other-day line. */
const OTHER_DAY = { id: 'lincoln-nov-18', school: 'Lincoln Middle', teacher: 'Ms. Whitaker', startLabel: 'Wed Nov 18 3:30 PM' };

/**
 * Board 6.2, Session switcher: tutor. On Work with students, the switcher is
 * open on the sessions the tutor signed up for today, in time order, today's
 * Lincoln Middle session chosen.
 */
export const SessionSwitcherTutor = {
    name: 'Session switcher: tutor',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const switcher = within(nav(canvas)).getByRole('button', { name: 'Switch session: 3:30 PM · Ms. Whitaker' });
        await userEvent.click(switcher);
        const options = await page(canvasElement).findAllByRole('menuitem');
        await expect(options.map((o) => o.textContent)).toEqual([
            '2:15 PM · Mr. Okafor',
            '3:30 PM · Ms. Whitaker',
        ]);
        // The teacher reads whole in the button and in every row.
        await expect(teacherFault(switcher), 'the button').toBeNull();
        await expect(options.map(teacherFault).filter(Boolean), 'the rows').toEqual([]);
    },
};

/** Session switcher for a session on another day: its day and time follow the teacher. */
export const SessionSwitcherOtherDay = {
    name: 'Session switcher: another day',
    args: { initialStage: 'work-with-students', session: { ...REFLECTION_SESSION, ...OTHER_DAY } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const switcher = within(nav(canvas)).getByRole('button', { name: /^Switch session: / });
        await expect(switcher).toHaveAccessibleName('Switch session: Wed Nov 18 3:30 PM · Ms. Whitaker');
        await userEvent.click(switcher);
        const options = await page(canvasElement).findAllByRole('menuitem');
        await expect(options.map((o) => o.textContent)).toContain('Wed Nov 18 3:30 PM · Ms. Whitaker');
        await expect(teacherFault(switcher), 'the button').toBeNull();
        await expect(options.map(teacherFault).filter(Boolean), 'the rows').toEqual([]);
    },
};

/** Another of today's sessions picked in the switcher: it opens where the tutor left it, here on Get ready. */
export const SessionSwitched = {
    name: 'Session switcher: another session opened',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(within(nav(canvas)).getByRole('button', { name: /^Switch session/ }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: '2:15 PM · Mr. Okafor' }));
        await pageTitle(canvas, 'Get ready');
        await waitFor(() => expect(page(canvasElement).queryByRole('menu')).toBeNull());
        await expect(within(nav(canvas)).getByRole('button', { name: 'Switch session: 2:15 PM · Mr. Okafor' })).toBeInTheDocument();
    },
};

/** Test: choosing Westview K-8 shows it on Get ready; Lincoln Middle comes back on Work with students. */
export const TestSwitchSessions = {
    name: 'Test: switch sessions and back',
    tags: ['!dev'],
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(within(nav(canvas)).getByRole('button', { name: /^Switch session/ }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: '2:15 PM · Mr. Okafor' }));
        await pageTitle(canvas, 'Get ready');
        await expect(stage(canvas, 'Get ready')).not.toHaveTextContent('Done');
        // The first menu has finished closing before the switcher opens again.
        await waitFor(() => expect(page(canvasElement).queryByRole('menu')).toBeNull());

        await userEvent.click(within(nav(canvas)).getByRole('button', { name: /^Switch session/ }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: '3:30 PM · Ms. Whitaker' }));
        await pageTitle(canvas, 'Work with students');
        await expect(stage(canvas, 'Get ready')).toHaveTextContent('Done');
    },
};

const studentsTable = (canvas) => canvas.getByRole('table', { name: 'Students' });
/** Picks a value from a row's tag menu and waits for the menu to close. */
const pick = (canvasElement, trigger, value) => pickIn(userEvent, page(canvasElement), trigger, value);

/**
 * Board 6.1, Work with students. The tutor's five students partway through
 * the session: Iris and Mateo present, Wren not marked, Tobias late, Lena
 * absent with no engagement; each with their goal status and Notes and goals.
 */
export const WorkWithStudents = {
    name: 'Work with students',
    args: { initialStage: 'work-with-students', initialRecorded: WORKING_RECORDED },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(attendanceOf(canvas, 'Iris Calloway')).toHaveAccessibleName('Attendance for Iris Calloway: Present');
        await expect(attendanceOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Attendance for Wren Haddad: Not set');
        await expect(engagementOf(canvas, 'Lena Duarte')).toBeNull();
        await expect(within(studentsTable(canvas)).getAllByRole('button', { name: /^Notes and goals, / })).toHaveLength(5);
        await expect(within(footer(canvas)).getByRole('button', { name: 'Next: Reflect' })).toBeInTheDocument();
        // The Students heading names the list but draws nothing: the page title says enough.
        await expect(drawsNothing(canvas.getByRole('heading', { level: 2, name: 'Students' }))).toBe(true);
    },
};

/** Work with students, before attendance: no one marked yet, so every engagement waits. */
export const WorkBeforeAttendance = {
    name: 'Work with students: before attendance',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const engagements = within(studentsTable(canvas)).getAllByRole('button', { name: /^Engagement for .*: Not set$/ });
        await expect(engagements).toHaveLength(5);
        engagements.forEach((tag) => expect(tag).toBeDisabled());
    },
};

/** Work with students, the attendance list open on Wren: Present, Late and Absent. */
export const WorkAttendanceOpen = {
    name: 'Work with students: attendance list open',
    args: { initialStage: 'work-with-students', initialRecorded: WORKING_RECORDED },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(attendanceOf(canvas, 'Wren Haddad'));
        const options = await page(canvasElement).findAllByRole('menuitem');
        await expect(options.map((o) => o.textContent)).toEqual(['Present', 'Late', 'Absent']);
    },
};

/** Work with students, the engagement list open on Iris: the level only. */
export const WorkEngagementOpen = {
    name: 'Work with students: engagement list open',
    parameters: {
        a11y: {
            context: {
                // The open trigger alone is left out: it draws on the warning tone's pressed ground, which Core's StatusTag gives too little contrast (4.11:1); a Core token fix, not this Part's.
                exclude: ['[data-cell="engagement"][aria-expanded="true"]'],
            },
        },
    },
    args: { initialStage: 'work-with-students', initialRecorded: WORKING_RECORDED },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(engagementOf(canvas, 'Iris Calloway'));
        const options = await page(canvasElement).findAllByRole('menuitem');
        await expect(options.map((o) => o.textContent)).toEqual(['Fully engaged', 'Partially engaged', 'Not engaged']);
    },
};

/** Work with students, no students yet: the lead assigns them before the session. */
export const WorkNoStudents = {
    name: 'Work with students: no students yet',
    args: { initialStage: 'work-with-students', roster: [] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(canvas.getByText('No students are assigned to you yet')).toBeInTheDocument();
        await expect(canvas.getByText('Your lead assigns them before the session, and they appear here with attendance, goals and notes.')).toBeInTheDocument();
    },
};

/** Work with students, loading: placeholder rows under the column heads. */
export const WorkLoading = {
    name: 'Work with students: loading',
    args: { initialStage: 'work-with-students', rosterStatus: 'loading' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(within(studentsTable(canvas)).getAllByRole('columnheader')).toHaveLength(5);
        await expect(studentsTable(canvas).querySelectorAll('.plus-skeleton').length).toBeGreaterThan(0);
    },
};

/** Work with students, the load failed: the picture, what happened and Try again under the column heads. */
export const WorkLoadError = {
    name: 'Work with students: load error',
    args: { initialStage: 'work-with-students', rosterStatus: 'error' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const message = canvas.getByRole('heading', { name: 'Students for this session didn’t load' }).closest('[role="alert"]');
        const tableWidth = studentsTable(canvas).getBoundingClientRect().width;
        // Measured where there is layout (the browser run); jsdom draws nothing.
        if (tableWidth > 0) await expect(message.getBoundingClientRect().width, 'the message spans the table').toBeGreaterThan(tableWidth * 0.9);
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await expect(args.onRetryRoster).toHaveBeenCalledTimes(1);
    },
};

/** Work with students, the peak: eleven students; the list grows and nothing else changes. */
export const WorkPeak = {
    name: 'Work with students: peak of 11',
    args: { initialStage: 'work-with-students', roster: PEAK_ROSTER, initialRecorded: PEAK_RECORDED },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(within(studentsTable(canvas)).getAllByRole('row')).toHaveLength(12);
    },
};

/** Test: the tutor marks Wren present, then engaged; Notes and goals hands her over. */
export const TestMarkAttendanceThenEngagement = {
    name: 'Test: mark attendance, then engagement',
    tags: ['!dev'],
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(engagementOf(canvas, 'Wren Haddad')).toBeDisabled();
        await pick(canvasElement, attendanceOf(canvas, 'Wren Haddad'), 'Present');
        await expect(attendanceOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Attendance for Wren Haddad: Present');
        await expect(engagementOf(canvas, 'Wren Haddad')).toBeEnabled();
        await pick(canvasElement, engagementOf(canvas, 'Wren Haddad'), 'Fully engaged');
        await expect(engagementOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Engagement for Wren Haddad: Fully engaged');
        await userEvent.click(canvas.getByRole('button', { name: 'Notes and goals, Wren Haddad' }));
        await expect(args.onOpenStudent).toHaveBeenCalledWith(expect.objectContaining({ id: 'wren-haddad' }));
    },
};

/** Test: marking Iris absent empties her engagement and clears it; her goal tag and Notes and goals stay. */
export const TestAbsentEmptiesEngagement = {
    name: 'Test: absent empties engagement',
    tags: ['!dev'],
    args: { initialStage: 'work-with-students', initialRecorded: WORKING_RECORDED },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await pick(canvasElement, attendanceOf(canvas, 'Iris Calloway'), 'Absent');
        await expect(engagementOf(canvas, 'Iris Calloway')).toBeNull();
        const row = within(studentsTable(canvas)).getByRole('row', { name: /Iris Calloway/ });
        await expect(within(row).getByText('Update due')).toBeInTheDocument();
        await expect(within(row).getByRole('button', { name: 'Notes and goals, Iris Calloway' })).toBeInTheDocument();
        await pick(canvasElement, attendanceOf(canvas, 'Iris Calloway'), 'Present');
        await expect(engagementOf(canvas, 'Iris Calloway'), 'the earlier engagement was cleared').toHaveAccessibleName('Engagement for Iris Calloway: Not set');
    },
};

/** Test: Next: Reflect opens Session information with what was marked; Wren, not marked, stays blank. */
export const TestReflectCarriesRecorded = {
    name: 'Test: Reflect shows what was marked',
    tags: ['!dev'],
    args: { initialStage: 'work-with-students', initialRecorded: WORKING_RECORDED },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Reflect' }));
        await pageTitle(canvas, 'Session information');
        await expect(canvas.getByText('2 present · 1 late · 1 absent')).toBeInTheDocument();
        await expect(canvas.getByRole('combobox', { name: 'Attendance for Tobias Kerr' })).toHaveTextContent('Late');
        await expect(canvas.getByRole('combobox', { name: 'Engagement for Mateo Brandt' })).toHaveTextContent('Fully engaged');
        await expect(canvas.getByRole('combobox', { name: 'Attendance for Wren Haddad' })).not.toHaveTextContent(/Present|Late|Absent/);
    },
};

/* ---------- The student pop-up ---------- */

/** Test stories: run by the test runners, kept out of the sidebar. */
const TEST = ['!dev'];
/** A story that needs a real browser: jsdom lays nothing out and has no real mouse. */
const MEASURES = { tags: [...TEST, 'measures-layout'] };
const POPUP_ARGS = { initialStage: 'work-with-students', initialRecorded: WORKING_RECORDED };

/** Presses a row's Notes and goals on Work with students; resolves to the pop-up it opens. */
const openPopup = async (canvasElement, name) => {
    const canvas = within(canvasElement);
    await pageTitle(canvas, 'Work with students');
    await userEvent.click(canvas.getByRole('button', { name: `Notes and goals, ${name}` }));
    return page(canvasElement).findByRole('dialog', { name });
};
const noteOf = (dialog) => within(dialog).getByRole('textbox', { name: 'Today’s note' });

/** The focus ring of a focused control, drawn by it or by its field wrapper, shows whole inside the pop-up's scrolling body. */
const expectWholeFocusRing = async (dialog, control) => {
    let ringed = control;
    while (ringed && getComputedStyle(ringed).outlineStyle === 'none') ringed = ringed.parentElement;
    await expect(ringed, 'something draws a focus ring').toBeTruthy();
    const style = getComputedStyle(ringed);
    const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset));
    const ring = ringed.getBoundingClientRect();
    const body = dialog.querySelector('.plus-dialog-body').getBoundingClientRect();
    // Measured where there is layout (the browser run); jsdom draws nothing.
    if (!body.width) return;
    await expect(ring.left - reach, 'the ring\'s left edge shows').toBeGreaterThanOrEqual(body.left - 0.5);
    await expect(ring.right + reach, 'the ring\'s right edge shows').toBeLessThanOrEqual(body.right + 0.5);
};

/**
 * Student pop-up board 1: Notes and goals pressed on Iris's row opens one
 * 8-column Modal on Tips and notes, her goal status and sessions left in
 * the header, the page behind it inert.
 */
export const StudentPopupOpened = {
    name: 'Student pop-up: opened from a row',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        const popup = within(dialog);
        await expect(popup.getByRole('heading', { level: 1, name: 'Iris Calloway' })).toBeInTheDocument();
        await expect(popup.getByText('Update due').closest('.plus-status')).toHaveClass('plus-status--warning');
        await expect(popup.getByText('3 sessions left')).toBeInTheDocument();
        await expect(popup.getByRole('tab', { name: 'Tips and notes' })).toHaveAttribute('aria-selected', 'true');
        await expect(popup.getByText('AI summary of 14 notes from 5 tutors · Updated Nov 12')).toBeInTheDocument();
        await expect(page(canvasElement).getAllByRole('dialog')).toHaveLength(1);
        await expect(canvasElement.querySelector('nav').closest('[inert]'), 'the page behind is inert').not.toBeNull();
    },
};

/** Student pop-up board 2: Today's note empty and focused, with "Notes save as you type". */
export const StudentPopupNoteEmpty = {
    name: 'Student pop-up: note empty',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        await waitFor(() => expect(noteOf(dialog)).toHaveFocus());
        await expect(noteOf(dialog)).toHaveAttribute('placeholder', 'Add notes about this student. They show up in your session reflection.');
        const caption = within(dialog).getByText('Notes save as you type');
        await expect(caption).toBeInTheDocument();
        await expectWholeFocusRing(dialog, noteOf(dialog));
        // The caption is under the pop-up's fold; the body scrolls to it.
        caption.scrollIntoView({ block: 'nearest' });
    },
};

/** Student pop-up board 3: typing; the caption stays, so nothing under the note moves. */
export const StudentPopupTyping = {
    name: 'Student pop-up: typing',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        await userEvent.type(noteOf(dialog), 'Quiet during word problems');
        await expect(noteOf(dialog)).toHaveValue('Quiet during word problems');
        const caption = within(dialog).getByText('Notes save as you type');
        await expect(caption).toBeInTheDocument();
        // The caption is under the pop-up's fold; the body scrolls to it.
        caption.scrollIntoView({ block: 'nearest' });
    },
};

/** Student pop-up board 4: saved; "Saved" with a check once typing stops. */
export const StudentPopupSaved = {
    name: 'Student pop-up: saved',
    args: POPUP_ARGS,
    play: async ({ args, canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        // "Saved" leaves after a moment: the story drops that one timer, so the screen stays on it.
        const { setTimeout: wait } = window;
        window.setTimeout = (run, ms, ...rest) => (ms === NOTE_SAVED_FOR_MS ? 0 : wait.call(window, run, ms, ...rest));
        try {
            await userEvent.type(noteOf(dialog), 'Quiet during word problems.');
            const saved = await within(dialog).findByText('Saved', {}, { timeout: 3000 });
            await expect(args.onSaveNote).toHaveBeenCalledWith('iris-calloway', 'Quiet during word problems.');
            saved.scrollIntoView({ block: 'nearest' });
        } finally {
            window.setTimeout = wait;
        }
    },
};

/** Student pop-up, no notes yet: Wren, whom no tutor has written a note about. */
export const StudentPopupNoNotes = {
    name: 'Student pop-up: no notes yet',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const popup = within(await openPopup(canvasElement, 'Wren Haddad'));
        await expect(popup.getByRole('heading', { name: 'First time with Wren' })).toBeInTheDocument();
        await expect(popup.getByText('Say hi to Wren by name and ask how their day is going.')).toBeInTheDocument();
        await expect(popup.queryByText('No tips yet')).toBeNull();
        await expect(popup.queryByRole('button', { name: 'See all notes' })).toBeNull();
    },
};

/** Student pop-up, a tip open: why it works, and its confidence tag, whose tooltip names the evidence. */
export const StudentPopupTipOpen = {
    name: 'Student pop-up: tip open',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const popup = within(await openPopup(canvasElement, 'Iris Calloway'));
        await userEvent.click(popup.getByRole('button', { name: /^Try\s?Have her explain/ }));
        const confidence = await popup.findByText('High confidence');
        await expect(confidence.closest('[tabindex="0"]')).toHaveAccessibleDescription('3 tutors, 5 sessions · last seen Nov 12');
        // The open row grows to hold its reason: nothing is cut off or drawn over the next row.
        const item = confidence.closest('.plus-accordion-item');
        if (!item.getBoundingClientRect().width) return;
        await waitFor(() => expect(confidence.getBoundingClientRect().bottom, 'the open tip holds all of its reason')
            .toBeLessThanOrEqual(item.getBoundingClientRect().bottom + 0.5));
        const next = item.nextElementSibling;
        await expect(confidence.getBoundingClientRect().bottom, 'the reason is not drawn over the next tip')
            .toBeLessThanOrEqual(next.getBoundingClientRect().top + 0.5);
    },
};

/** Student pop-up, All notes: the same Modal, every tutor's notes newest first, with Back. */
export const StudentPopupAllNotes = {
    name: 'Student pop-up: all notes',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const popup = within(await openPopup(canvasElement, 'Iris Calloway'));
        await userEvent.click(popup.getByRole('button', { name: 'See all notes' }));
        await expect(await popup.findByRole('heading', { name: 'All notes' })).toBeInTheDocument();
        await expect(popup.getAllByRole('article')).toHaveLength(14);
        await expect(popup.getByRole('button', { name: 'Back' })).toHaveFocus();
        await expect(page(canvasElement).getAllByRole('dialog')).toHaveLength(1);
    },
};

/** Student pop-up, the save failed: the note kept, with Try again. */
export const StudentPopupSaveFailed = {
    name: 'Student pop-up: save failed',
    args: { ...POPUP_ARGS, fails: ['note'] },
    play: async ({ canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        await userEvent.type(noteOf(dialog), 'Quiet during word problems.');
        await expect(await within(dialog).findByText('Didn’t save. Your note is safe here.', {}, { timeout: 3000 })).toBeInTheDocument();
        await expect(noteOf(dialog)).toHaveValue('Quiet during word problems.');
    },
};

/** Try again saves the note, kept as typed. */
export const TestStudentPopupSaveRetry = {
    name: 'Test: student pop-up, try again after the save failed',
    tags: ['!dev'],
    args: StudentPopupSaveFailed.args,
    play: async (context) => {
        await StudentPopupSaveFailed.play(context);
        const { canvasElement } = context;
        const dialog = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        const retry = within(dialog).getByRole('button', { name: 'Try again' });
        await userEvent.click(retry);
        await waitFor(() => expect(within(dialog).queryByText('Didn’t save. Your note is safe here.')).toBeNull());
        await expect(within(dialog).getByText('Saved')).toBeInTheDocument();
        await expect(noteOf(dialog)).toHaveValue('Quiet during word problems.');
    },
};

/** Student pop-up, too long: over 500 characters, the note waits to be shortened. */
export const StudentPopupTooLong = {
    name: 'Student pop-up: too long',
    args: { ...POPUP_ARGS, onSaveNote: fn(() => Promise.resolve()) },
    play: async ({ args, canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        await userEvent.click(noteOf(dialog));
        await userEvent.paste('Quiet during word problems, then '.repeat(16).trim());
        await expect(within(dialog).getByText('Shorten to 500 characters to save')).toBeInTheDocument();
        await expect(noteOf(dialog)).toHaveAttribute('aria-invalid', 'true');
        await expect(args.onSaveNote).not.toHaveBeenCalled();
    },
};

/* ---------- The goal check-in ---------- */

/** Opens a student's pop-up and presses Start goal check-in; resolves to the pop-up, now the check-in. */
const startCheckin = async (canvasElement, name) => {
    const dialog = await openPopup(canvasElement, name);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start goal check-in' }));
    const [first, last] = name.split(' ');
    return page(canvasElement).findByRole('dialog', { name: `${first} ${last[0]}.` });
};
const stepsOf = (dialog) => within(within(dialog).getByRole('navigation', { name: 'Goal check-in steps' })).getAllByRole('listitem')
    .map((li) => li.textContent.replace('Completed', '').trim());
const currentStep = (dialog) => dialog.querySelector('[aria-current="step"]').closest('li').textContent.replace('Completed', '').trim();
const press = (dialog, name) => userEvent.click(within(dialog).getByRole('button', { name }));
/** Picks an option in one of the Strategy step's Selects; the list draws in the page's layer. */
const choose = async (canvasElement, dialog, field, option) => {
    await userEvent.click(within(dialog).getByRole('combobox', { name: field }));
    await userEvent.click(await page(canvasElement).findByRole('option', { name: option }));
};

/**
 * Goal check-in, review: Iris's Goals tab before her check-in. Effort and
 * Progress with this week's goal and a bullet chart of the weeks so far, the
 * same history as a table for screen readers, no strategy set yet, and Start
 * goal check-in.
 */
export const GoalCheckinReview = {
    name: 'Goal check-in: review',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        const popup = within(dialog);
        await userEvent.click(popup.getByRole('tab', { name: 'Goals' }));
        await expect(await popup.findByText('Goal this week: 25 min')).toBeInTheDocument();
        await expect(popup.getByText('Goal this week: 2 skills')).toBeInTheDocument();
        await expect(popup.getByRole('table', { name: 'Goal history: achieved and target each week' })).toBeInTheDocument();
        await expect(popup.getByText('No strategy set yet')).toBeInTheDocument();
        await expect(popup.queryByText('Eligible for reward')).toBeNull();
        await expect(popup.getByRole('button', { name: 'Start goal check-in' })).toBeInTheDocument();
    },
};

/**
 * Goal check-in, update: Start goal check-in switches Iris's pop-up to the
 * check-in in the same Modal, named "Iris C.": the share message, the steps
 * Progress, Effort and Strategy, and her progress goal with last week. The
 * page behind is covered, so no classmate's name shows on a shared screen.
 */
export const GoalCheckinUpdate = {
    name: 'Goal check-in: update',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Iris Calloway');
        const checkin = within(dialog);
        await expect(page(canvasElement).getAllByRole('dialog')).toHaveLength(1);
        await expect(checkin.getByText('Share your screen now. Iris can safely see this view.')).toBeInTheDocument();
        await expect(stepsOf(dialog)).toEqual(['Progress', 'Effort', 'Strategy']);
        await expect(checkin.getByRole('textbox', { name: 'Progress goal, skills a week' })).toHaveValue('2');
        await expect(checkin.getByText('Last week: 2 of 3 skills')).toBeInTheDocument();
    },
};

/** Goal check-in, set: Wren's first goals, the same three steps, starting values and no last week. */
export const GoalCheckinSet = {
    name: 'Goal check-in: set',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Wren Haddad');
        await expect(stepsOf(dialog)).toEqual(['Progress', 'Effort', 'Strategy']);
        await expect(within(dialog).getByRole('textbox', { name: 'Progress goal, skills a week' })).toHaveValue('2');
        await expect(within(dialog).queryByText(/Last week/)).toBeNull();
    },
};

/** Goal check-in, check: Tobias's two read-only steps, this week's goal and last week's bar. */
export const GoalCheckinCheck = {
    name: 'Goal check-in: check',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Tobias Kerr');
        const checkin = within(dialog);
        await expect(stepsOf(dialog)).toEqual(['Progress', 'Effort']);
        await expect(checkin.getByText("This week, you'll finish 3 skills")).toBeInTheDocument();
        await expect(checkin.getByRole('progressbar', { name: 'Progress goal, last week' })).toBeInTheDocument();
        await expect(checkin.queryByRole('textbox')).toBeNull();
    },
};

/** Goal check-in, plan: Iris's Strategy step, both choices made and the plan read back, ready to finish. */
export const GoalCheckinPlan = {
    name: 'Goal check-in: plan',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Iris Calloway');
        await press(dialog, 'Next');
        await press(dialog, 'Next');
        await expect(currentStep(dialog)).toBe('Strategy');
        await choose(canvasElement, dialog, 'If I…', 'get distracted by people or noise around me');
        await choose(canvasElement, dialog, 'Then I will…', 'move to a quieter spot or put on headphones');
        await expect(within(dialog).getByText('If I get distracted by people or noise around me, then I will move to a quieter spot or put on headphones.')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Finish goal check-in' })).toBeInTheDocument();
    },
};

/** Test: Finish goal check-in returns to the pop-up's Goals tab and marks Tobias Checked, in the header and on his row. */
export const TestFinishGoalCheckin = {
    name: 'Test: finish a goal check-in',
    tags: ['!dev'],
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Tobias Kerr');
        await press(dialog, 'Next');
        await press(dialog, 'Finish goal check-in');
        const popup = within(await page(canvasElement).findByRole('dialog', { name: 'Tobias Kerr' }));
        await expect(popup.getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'true');
        await expect(popup.getByText('Checked').closest('.plus-status')).toHaveClass('plus-status--success');
        await waitFor(() => expect(popup.getByRole('button', { name: 'Edit goals' })).toHaveFocus());
        await userEvent.click(popup.getByRole('button', { name: 'Close' }));
        const row = within(canvasElement).getByRole('row', { name: /Tobias Kerr/ });
        await waitFor(() => expect(within(row).getByText('Checked')).toBeInTheDocument());
    },
};

/** Goal check-in save failed: danger SectionMessage, choices kept, and Try again. */
export const GoalCheckinSaveFailed = {
    name: 'Goal check-in: save failed',
    args: { ...POPUP_ARGS, fails: ['goal'] },
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Tobias Kerr');
        await press(dialog, 'Next');
        await press(dialog, 'Finish goal check-in');
        const checkin = within(dialog);
        await expect(checkin.getByText('Goal check-in didn’t save')).toBeInTheDocument();
        await expect(checkin.getByText('Your choices are kept. Check your connection, then Try again.')).toBeInTheDocument();
    },
};

/** Try again saves the goal check-in and returns to Goals. */
export const TestGoalCheckinSaveRetry = {
    name: 'Test: goal check-in, try again after the save failed',
    tags: ['!dev'],
    args: GoalCheckinSaveFailed.args,
    play: async (context) => {
        await GoalCheckinSaveFailed.play(context);
        const { canvasElement } = context;
        const checkin = within((await page(canvasElement).findByText('Goal check-in didn’t save')).closest('[role="dialog"]'));
        const retry = checkin.getByRole('button', { name: 'Try again' });
        await userEvent.click(retry);
        await waitFor(() => expect(checkin.queryByText('Goal check-in didn’t save')).toBeNull());
        const popup = within(await page(canvasElement).findByRole('dialog', { name: 'Tobias Kerr' }));
        await expect(popup.getByRole('tab', { name: 'Goals' })).toHaveAttribute('aria-selected', 'true');
        await expect(popup.getByText('Checked').closest('.plus-status')).toHaveClass('plus-status--success');
        await waitFor(() => expect(popup.getByRole('button', { name: 'Edit goals' })).toHaveFocus());
    },
};

/** The Blanket behind the pop-up: how far it has faded in, how opaque its fill is, whether that is the page's own Blanket fill, and whether it covers the whole session view. */
const blanketOf = (canvasElement, dialog, pageFill) => {
    const blanket = dialog.closest('.plus-modal-blanket');
    const { backgroundColor, opacity } = getComputedStyle(blanket);
    const box = blanket.getBoundingClientRect();
    const view = canvasElement.querySelector('.plus-frame').getBoundingClientRect();
    const isWhole = box.left <= view.left && box.top <= view.top && box.right >= view.right && box.bottom >= view.bottom;
    return {
        opacity: Number(opacity),
        alpha: alpha(backgroundColor),
        isPageFill: backgroundColor === pageFill,
        isWhole,
    };
};
// Both wait for the fade in to end: on its way in, any fill is see-through.
const COVERED = { opacity: 1, alpha: 1, isWhole: true };
const SEEN_THROUGH = { opacity: 1, isPageFill: true, isWhole: true };

/**
 * Test: the page and every classmate's name stay covered at each step of a
 * check-in, whichever way it opens, and the Blanket is see-through again
 * however the tutor leaves it.
 */
export const TestCheckinCoversPage = {
    name: 'Test: a goal check-in covers the page',
    tags: ['!dev'],
    args: { ...POPUP_ARGS, fails: ['goal'] },
    play: async ({ canvasElement }) => {
        const named = (name) => page(canvasElement).findByRole('dialog', { name });
        // Read once, outside `waitFor`: the probe changes the page, which would set `waitFor` off again.
        const pageFill = tokenColor(canvasElement, '--ds-blanket');
        const expectBlanket = async (name, expected, when) => {
            const dialog = await named(name);
            // Read where there is layout (the browser run); jsdom draws nothing.
            if (dialog.getBoundingClientRect().width) {
                await waitFor(() => expect(blanketOf(canvasElement, dialog, pageFill), when).toMatchObject(expected));
            }
            return dialog;
        };
        const start = async (name, text = 'Start goal check-in') => {
            await press(await named(name), text);
            const [first, last] = name.split(' ');
            return expectBlanket(`${first} ${last[0]}.`, COVERED, `${text}: the first step`);
        };

        await openPopup(canvasElement, 'Iris Calloway');
        await expectBlanket('Iris Calloway', SEEN_THROUGH, 'the pop-up before a check-in');
        let checkin = await start('Iris Calloway');
        await press(checkin, 'Next');
        await expectBlanket('Iris C.', COVERED, 'the Effort step');
        await press(checkin, 'Next');
        await expect(currentStep(checkin)).toBe('Strategy');
        await expectBlanket('Iris C.', COVERED, 'the Strategy step');
        for (const step of ['Effort', 'Progress']) {
            await press(checkin, 'Back');
            await expect(currentStep(checkin)).toBe(step);
        }
        await press(checkin, 'Back');
        await expectBlanket('Iris Calloway', SEEN_THROUGH, 'after Back on the first step');

        await start('Iris Calloway');
        await userEvent.keyboard('{Escape}');
        await expectBlanket('Iris Calloway', SEEN_THROUGH, 'after Escape');

        checkin = await start('Iris Calloway');
        await press(checkin, 'Close check-in');
        const popup = await expectBlanket('Iris Calloway', SEEN_THROUGH, 'after Close');
        await press(popup, 'Close');
        await waitFor(() => expect(page(canvasElement).queryByRole('dialog')).toBeNull());

        await openPopup(canvasElement, 'Tobias Kerr');
        checkin = await start('Tobias Kerr');
        await press(checkin, 'Next');
        await press(checkin, 'Finish goal check-in');
        await within(checkin).findByText('Goal check-in didn’t save');
        await expectBlanket('Tobias K.', COVERED, 'the save failed');
        await press(checkin, 'Try again');
        await expectBlanket('Tobias Kerr', SEEN_THROUGH, 'after Finish');
        await start('Tobias Kerr', 'Edit goals');
    },
};

/** Test: Back on the first step returns to the pop-up, focus on Start goal check-in. */
export const TestCheckinBack = {
    name: 'Test: Back leaves the goal check-in',
    tags: ['!dev'],
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Iris Calloway');
        await press(dialog, 'Back');
        const popup = within(await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' }));
        await expect(popup.getByRole('tab', { name: 'Tips and notes' })).toBeInTheDocument();
        await waitFor(() => expect(popup.getByRole('button', { name: 'Start goal check-in' })).toHaveFocus());
    },
};

/** Test: a double press on Back at the second step goes back one step, and the check-in stays open. */
export const TestCheckinDoubleBack = {
    name: 'Test: a double press on Back stays in the goal check-in',
    ...MEASURES,
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Iris Calloway');
        await newPress();
        await press(dialog, 'Next');
        await newPress();
        const { left, top, width, height } = within(dialog).getByRole('button', { name: 'Back' }).getBoundingClientRect();
        // Plain Storybook has no real mouse to press with.
        if (!(await pressTwice('mouse', 150, left + width / 2, top + height / 2))) return;
        // A key after it: the browser then draws focus rings again, which later stories here measure.
        await pressKey('Tab');
        await newPress();
        await expect(currentStep(dialog)).toBe(stepsOf(dialog)[0]);
        await expect(within(dialog).getByRole('button', { name: 'Close check-in' })).toBeInTheDocument();
    },
};

/** Test: Finish with the strategy missing turns the caption into an error and marks both choices. */
export const TestStrategyMissing = {
    name: 'Test: the strategy is missing',
    tags: ['!dev'],
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Iris Calloway');
        await press(dialog, 'Next');
        await press(dialog, 'Next');
        await press(dialog, 'Finish goal check-in');
        const first = within(dialog).getByRole('combobox', { name: 'If I…' });
        await waitFor(() => expect(first, 'focus goes to the first choice missing').toHaveFocus());
        await waitFor(() => expect(first, 'which reads the error').toHaveAccessibleDescription('Pick one for each to finish'));
        await expect(within(dialog).getByRole('combobox', { name: 'If I…' })).toHaveAttribute('aria-invalid', 'true');
        await expect(within(dialog).getByRole('combobox', { name: 'Then I will…' })).toHaveAttribute('aria-invalid', 'true');
        await expect(currentStep(dialog), 'it stays on Strategy').toBe('Strategy');
    },
};

/** Need help?, the button: beside the stage's title until the tutor asks. */
export const NeedHelpButton = {
    name: 'Need help?: the button',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(canvas.getByRole('button', { name: 'Need help?' })).toHaveAttribute('aria-expanded', 'false');
    },
};

/** Need help?, the request popup: under the title, where to ask first and Request lead tutor, with Not now. */
export const NeedHelpRequest = {
    name: 'Need help?: request',
    args: { initialStage: 'work-with-students' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const help = await openNeedHelp(canvasElement);
        await expect(help).toHaveTextContent('Ask in the room first');
        await expect(help).toHaveTextContent('Ask the lead in the main room or in the Zoom chat. They can see you there.');
        await expect(help).toHaveTextContent('Need another tutor for a student?');
        await expect(help).toHaveTextContent('Ask the lead: they can move the student to another tutor.');
        await expect(help).toHaveTextContent('This posts to #in-session-support in Slack. Leads and supervisors read it.');
        await expect(within(help).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(help).getByRole('button', { name: 'Request lead tutor' })).toBeInTheDocument();
        await expect(args.onRequestLead).not.toHaveBeenCalled();
        // The buttons sit 8px apart, so the focus ring on one does not touch the other.
        const notNow = within(help).getByRole('button', { name: 'Not now' }).getBoundingClientRect();
        const request = within(help).getByRole('button', { name: 'Request lead tutor' }).getBoundingClientRect();
        // jsdom lays nothing out, so it has no gap to measure.
        if (request.width > 0) await expect(request.left - notNow.right).toBeGreaterThanOrEqual(8);
    },
};

/** Test: Not now closes Need help? with nothing sent, and focus back on Need help?. */
export const TestNotNow = {
    name: 'Test: Not now sends nothing',
    tags: ['!dev'],
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        const help = await openNeedHelp(canvasElement);
        await userEvent.click(within(help).getByRole('button', { name: 'Not now' }));
        await waitFor(() => expect(page(canvasElement).queryByRole('dialog', { name: 'Need help?' })).toBeNull());
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Need help?' })).toHaveFocus());
        await expect(canvas.queryByText(/Lead tutor requested/)).toBeNull();
        await expect(args.onRequestLead).not.toHaveBeenCalled();
    },
};

/** Test: Request lead tutor sends the request; the tag takes the button's place and focus. */
export const TestRequestLead = {
    name: 'Test: request a lead tutor',
    tags: ['!dev'],
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        const help = await openNeedHelp(canvasElement);
        await userEvent.click(within(help).getByRole('button', { name: 'Request lead tutor' }));
        await waitFor(() => expect(page(canvasElement).queryByRole('dialog', { name: 'Need help?' })).toBeNull());
        const tag = canvas.getByText('Lead tutor requested · 3:58 PM').closest('[tabindex="0"]');
        await waitFor(() => expect(tag).toHaveFocus());
        await expect(tag).toHaveAccessibleDescription('Posted to #in-session-support at 3:58 PM.');
        await expect(canvas.queryByRole('button', { name: 'Need help?' })).toBeNull();
        await expect(args.onRequestLead).toHaveBeenCalledTimes(1);
    },
};

/** Need help?, the request sent: "Lead tutor requested" with its time beside the title, in place of the button. */
export const NeedHelpRequested = {
    name: 'Need help?: lead tutor requested',
    args: { initialStage: 'work-with-students', initialLeadRequestedAt: '3:58 PM' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const tag = canvas.getByText('Lead tutor requested · 3:58 PM').closest('[tabindex="0"]');
        await expect(tag).toHaveAccessibleDescription('Posted to #in-session-support at 3:58 PM.');
        await expect(canvas.queryByRole('button', { name: 'Need help?' })).toBeNull();
    },
};

/** The lines an element's visible text runs to: the distinct line boxes its text sits on, hidden text left out. */
const linesOf = (el) => {
    const doc = el.ownerDocument;
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const tops = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim() || node.parentElement.closest('.visually-hidden')) continue;
        const range = doc.createRange();
        range.selectNodeContents(node);
        [...range.getClientRects()].filter((r) => r.width > 0).forEach((r) => tops.add(Math.round(r.top)));
    }
    return tops.size;
};

/** What the page gets wrong: a footer action clipped or on more than one line, a title row that wraps, a page wider than the screen. */
const pageFaults = (canvasElement, canvas) => {
    const actions = within(footer(canvas)).getAllByRole('button');
    const clipped = actions
        .filter((el) => el.scrollWidth > el.clientWidth || linesOf(el) > 1)
        .map((el) => `action: ${el.textContent.trim()}`);
    const title = canvas.getByRole('heading', { level: 1 });
    const beside = canvas.queryByRole('button', { name: 'Need help?' }) ?? canvas.queryByText(/^Lead tutor requested/);
    const top = (el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2);
    const row = beside && Math.abs(top(beside) - top(title)) > 4 ? [`title row wraps: ${beside.textContent.trim()}`] : [];
    const surface = canvasElement.querySelector('.plus-frame__surface');
    const wide = surface && surface.scrollWidth > surface.clientWidth ? ['page wider than the screen'] : [];
    // Get ready: each step reads whole inside its row, and the tip's Learn more on one line.
    const steps = canvas.queryByRole('region', { name: 'Join and record' });
    const rows = steps
        ? [...steps.querySelectorAll('.plus-choice-card')]
            .filter((row) => row.scrollWidth > row.clientWidth)
            .map((row) => `step clipped: ${row.textContent.trim()}`)
        : [];
    const learn = canvas.queryByRole('button', { name: 'Learn more' });
    const learnFaults = learn && (learn.scrollWidth > learn.clientWidth || linesOf(learn) > 1) ? ['Learn more clipped'] : [];
    return [...clipped, ...row, ...wide, ...rows, ...learnFaults, ...(linesOf(title) > 1 ? ['title on more than one line'] : [])];
};

/** Measures on a 1280 screen, in the page's own fonts, once the Sidebar is docked open beside the page. */
const AT_1280 = {
    tags: [...TEST, 'measures-layout'],
    render: (args) => (
        <div style={{ inlineSize: 1280, blockSize: 800 }}>
            <SessionFlow {...args} />
        </div>
    ),
};

const readyToMeasure = async (canvasElement, name) => {
    const canvas = within(canvasElement);
    await pageTitle(canvas, name);
    await canvasElement.ownerDocument.fonts?.ready;
    await expect(nav(canvas).closest('[inert]'), 'the Sidebar is live').toBeNull();
    await expect(within(nav(canvas)).getByRole('button', { name: 'Sessions' }), 'the Sidebar is open, Back to Sessions showing').toBeVisible();
    return canvas;
};

/**
 * On a 1280 screen with the Sidebar open: on each stage before Reflect, the
 * title row stays one line with More beside it, and again with the
 * "Lead tutor requested" tag; every action in the foot reads whole on one
 * line; on Get ready, each step reads whole in its row and the tip's Learn
 * more stays on one line.
 */
export const TestFitsAt1280 = {
    ...AT_1280,
    name: 'Test: the session view fits at 1280',
    play: async ({ canvasElement }) => {
        let canvas = await readyToMeasure(canvasElement, 'Get ready');
        await expect(canvas.getByRole('region', { name: 'Join and record' }), 'Get ready is drawn').toBeVisible();
        await expect(pageFaults(canvasElement, canvas), 'Get ready').toEqual([]);
        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Work with students' }));
        canvas = await readyToMeasure(canvasElement, 'Work with students');
        await expect(pageFaults(canvasElement, canvas), 'Work with students').toEqual([]);
        const help = await openNeedHelp(canvasElement);
        await userEvent.click(within(help).getByRole('button', { name: 'Request lead tutor' }));
        await canvas.findByText('Lead tutor requested · 3:58 PM');
        await expect(pageFaults(canvasElement, canvas), 'Lead tutor requested').toEqual([]);
    },
};


/** What the Students table gets wrong: the table wider than its box, a tag's label clipped, a name cut short. */
const tableFaults = (canvas) => {
    const table = studentsTable(canvas);
    const box = table.closest('.plus-dynamic-table');
    const wide = table.getBoundingClientRect().width > box.getBoundingClientRect().width + 1 ? ['table wider than its box'] : [];
    const clipped = [...table.querySelectorAll('.plus-status__label, [data-student-name]')]
        .filter((el) => el.scrollWidth > el.clientWidth)
        .map((el) => `clipped: ${el.textContent.trim()}`);
    return [...wide, ...clipped];
};

/**
 * On a 1280 screen with the Sidebar open, Work with students at its peak of
 * eleven students: the table fits its box with no sideways scroll, every
 * name and tag reads whole, and the page is no wider than the screen.
 */
export const TestStudentRowsFitAt1280 = {
    ...AT_1280,
    name: 'Test: Work with students fits at 1280',
    args: { initialStage: 'work-with-students', roster: PEAK_ROSTER, initialRecorded: PEAK_RECORDED },
    play: async ({ canvasElement }) => {
        const canvas = await readyToMeasure(canvasElement, 'Work with students');
        await expect(studentsTable(canvas), 'the rows are drawn').toBeVisible();
        await expect(tableFaults(canvas), 'Students').toEqual([]);
        await expect(pageFaults(canvasElement, canvas), 'Work with students').toEqual([]);
    },
};

/**
 * At 768 by 1024, Work with students at its peak of eleven students: every
 * name reads whole and each row's Notes and goals button sits inside the
 * table's visible box, with no sideways scroll.
 */
export const TestStudentRowsFitAt768 = {
    name: 'Test: Work with students fits at 768',
    ...MEASURES,
    args: { initialStage: 'work-with-students', roster: PEAK_ROSTER, initialRecorded: PEAK_RECORDED },
    play: async ({ canvasElement }) => {
        await withTestViewport(768, 1024, async () => {
            const canvas = within(canvasElement);
            await pageTitle(canvas, 'Work with students');
            await canvasElement.ownerDocument.fonts?.ready;
            const table = await canvas.findByRole('table', { name: 'Students' });
            const box = table.closest('.plus-dynamic-table');
            await waitFor(() => expect(tableFaults(canvas), 'Students').toEqual([]));
            const names = [...table.querySelectorAll('[data-student-name]')];
            await expect(names.length, 'every student drawn').toBe(PEAK_ROSTER.length);
            names.forEach((name) => expect(name.scrollWidth, `name whole: ${name.textContent}`).toBeLessThanOrEqual(name.clientWidth));
            await expect(box.scrollWidth, 'no sideways scroll').toBeLessThanOrEqual(box.clientWidth);
            const visible = box.getBoundingClientRect();
            within(table).getAllByRole('button', { name: /^Notes and goals, / }).forEach((button) => {
                const at = button.getBoundingClientRect();
                expect(at.left, `${button.getAttribute('aria-label')} inside the table`).toBeGreaterThanOrEqual(visible.left);
                expect(at.right, `${button.getAttribute('aria-label')} inside the table`).toBeLessThanOrEqual(visible.right + 0.5);
            });
        });
    },
};

/** Measures on a 1280 by 900 screen, the size the student pop-up is drawn for: bare, since a drawn browser bar would take its height from the screen. */
const AT_1280_900 = {
    tags: [...TEST, 'measures-layout'],
    parameters: { browserFrame: 'none' },
    render: (args) => (
        <div style={{ inlineSize: 1280, blockSize: 900 }}>
            <SessionFlow {...args} />
        </div>
    ),
};

/** Two boxes overlap by more than a hairline. */
const overlaps = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

/**
 * What is cut or crowded on the Goals tab: each chart's week labels and
 * "x of y" lines whole inside their Section, apart from each other, and the
 * two Sections apart.
 */
const goalsTabFaults = (dialog) => {
    const faults = [];
    const sections = [...dialog.querySelectorAll('[data-testid^="student-popup-goal-"]')];
    if (sections.length === 2 && overlaps(sections[0].getBoundingClientRect(), sections[1].getBoundingClientRect())) faults.push('Effort and Progress overlap');
    for (const section of sections) {
        const box = section.getBoundingClientRect();
        const labels = [...section.querySelectorAll('.highcharts-xaxis-labels text, .highcharts-xaxis-labels span')].map((el) => [el, el.getBoundingClientRect()]);
        if (!labels.length) faults.push(`${section.dataset.testid}: no week labels drawn`);
        labels.forEach(([el, r], i) => {
            // The chart shortens a label too long for its column with an ellipsis, or wraps it: each week keeps its drawn lines.
            if (el.textContent.includes('…')) faults.push(`${section.dataset.testid}: "${el.textContent}" is shortened`);
            const lines = new Set([...el.querySelectorAll('tspan')].map((t) => Math.round(t.getBoundingClientRect().top))).size;
            const drawn = el.textContent.includes('so far') ? 3 : 2;
            if (lines > drawn) faults.push(`${section.dataset.testid}: "${el.textContent}" wraps onto ${lines} lines`);
            if (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5) faults.push(`${section.dataset.testid}: "${el.textContent}" is cut`);
            labels.slice(i + 1).forEach(([other, o]) => { if (overlaps(r, o)) faults.push(`${section.dataset.testid}: "${el.textContent}" overlaps "${other.textContent}"`); });
        });
    }
    return faults;
};

/** Whether the pop-up's body holds everything without scrolling. */
const bodyScrolls = (dialog) => {
    const body = dialog.querySelector('.plus-dialog-body');
    return body.scrollHeight > body.clientHeight + 1;
};

/**
 * On a 1280 by 900 screen, the full-height pop-up holds Iris's Goals tab
 * and every step of each cycle (update, set and check), the Strategy step
 * with its plan read back and with its error, without the body scrolling.
 */
export const TestGoalCheckinFitsAt1280 = {
    ...AT_1280_900,
    name: 'Test: the goal check-in fits at 1280 by 900',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        await canvasElement.ownerDocument.fonts?.ready;
        const faults = [];
        const note = (dialog, where) => { if (bodyScrolls(dialog)) faults.push(where); };

        let dialog = await openPopup(canvasElement, 'Iris Calloway');
        await userEvent.click(within(dialog).getByRole('tab', { name: 'Goals' }));
        await within(dialog).findByText('Goal this week: 25 min');
        await waitFor(() => expect(dialog.querySelectorAll('.highcharts-container')).toHaveLength(2));
        note(dialog, 'Goals tab');
        await waitFor(() => expect(goalsTabFaults(dialog), 'nothing on the Goals tab is cut or overlapping').toEqual([]));

        await userEvent.click(within(dialog).getByRole('button', { name: 'Start goal check-in' }));
        dialog = await page(canvasElement).findByRole('dialog', { name: 'Iris C.' });
        note(dialog, 'update: Progress');
        await press(dialog, 'Next');
        note(dialog, 'update: Effort');
        await press(dialog, 'Next');
        await press(dialog, 'Finish goal check-in');
        note(dialog, 'update: Strategy, missing');
        await choose(canvasElement, dialog, 'If I…', 'get distracted by videos, games, or other apps');
        await choose(canvasElement, dialog, 'Then I will…', 'set a short timer and just start for 10 minutes');
        note(dialog, 'update: Strategy, chosen');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close check-in' }));
        const irisPopup = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        await userEvent.click(within(irisPopup).getByRole('button', { name: 'Close' }));

        for (const [name, short, steps] of [['Wren Haddad', 'Wren H.', 3], ['Tobias Kerr', 'Tobias K.', 2]]) {
            const popup = await openPopup(canvasElement, name);
            await userEvent.click(within(popup).getByRole('button', { name: 'Start goal check-in' }));
            const checkin = await page(canvasElement).findByRole('dialog', { name: short });
            for (let at = 1; at <= steps; at += 1) {
                note(checkin, `${name}: step ${at}`);
                if (at < steps) await press(checkin, 'Next');
            }
            await userEvent.click(within(checkin).getByRole('button', { name: 'Close check-in' }));
            const left = await page(canvasElement).findByRole('dialog', { name });
            await userEvent.click(within(left).getByRole('button', { name: 'Close' }));
        }
        await expect(faults, 'each view fits the pop-up without scrolling').toEqual([]);
    },
};

/** Puts focus on a control by keyboard, so it draws its focus ring: from the control before it, Tab. */
const focusByKeyboard = async (control) => {
    control.focus();
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    await expect(control).toHaveFocus();
};

/** Puts focus on a control by keyboard from the control after it, Shift+Tab: for the pop-up's header, where nothing comes before. */
const focusByKeyboardBack = async (control) => {
    control.focus();
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    await expect(control).toHaveFocus();
};

/** The focus ring of a focused control, drawn by it or a wrapper, shows whole on every side inside `box`. */
const expectRingInside = async (control, box, what) => {
    let ringed = control;
    while (ringed && getComputedStyle(ringed).outlineStyle === 'none') ringed = ringed.parentElement;
    await expect(ringed, `${what}: something draws a focus ring`).toBeTruthy();
    const style = getComputedStyle(ringed);
    const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset));
    const ring = ringed.getBoundingClientRect();
    const edge = box.getBoundingClientRect();
    await expect(ring.left - reach, `${what}: the ring's left edge shows`).toBeGreaterThanOrEqual(edge.left - 0.5);
    await expect(ring.right + reach, `${what}: the ring's right edge shows`).toBeLessThanOrEqual(edge.right + 0.5);
    await expect(ring.top - reach, `${what}: the ring's top edge shows`).toBeGreaterThanOrEqual(edge.top - 0.5);
    await expect(ring.bottom + reach, `${what}: the ring's bottom edge shows`).toBeLessThanOrEqual(edge.bottom + 0.5);
};

/**
 * On a 1280 by 900 screen, in the goal check-in: the number field, the
 * slider, both Strategy Selects and the footer's Back and Next each show
 * their whole focus ring, none cut by the body or the footer.
 */
export const TestGoalCheckinFocusRings = {
    ...AT_1280_900,
    name: 'Test: the goal check-in keeps whole focus rings',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Iris Calloway');
        // The body scrolls and so clips; the footer does not, so its buttons answer to the dialog, which clips at its edge.
        const body = dialog.querySelector('.plus-dialog-body');
        const checkin = within(dialog);

        const field = checkin.getByRole('textbox', { name: 'Progress goal, skills a week' });
        await focusByKeyboard(field);
        await expectRingInside(field, body, 'number field');
        const slider = checkin.getByRole('slider', { name: 'Progress goal' });
        await focusByKeyboard(slider);
        await expectRingInside(slider, body, 'slider');
        for (const name of ['Back', 'Next']) {
            const button = checkin.getByRole('button', { name });
            await focusByKeyboard(button);
            await expectRingInside(button, dialog, name);
        }

        await press(dialog, 'Next');
        await press(dialog, 'Next');
        for (const name of ['If I…', 'Then I will…']) {
            const select = checkin.getByRole('combobox', { name });
            await focusByKeyboard(select);
            await expectRingInside(select, body, name);
        }
    },
};

/* ---------------------------------------------------------------- roster changes */

const WALK_IN_ARGS = { ...POPUP_ARGS, walkIns: [WALK_IN], initialRecorded: { ...WORKING_RECORDED, [WALK_IN.student.id]: WALK_IN.recorded } };
const OUTCOME_ARGS = { ...POPUP_ARGS, roster: PRE_SESSION_ROSTER.filter((s) => s.id !== 'lena-duarte'), outcomes: ROSTER_OUTCOMES };

const MOVE = { change: 'moved', detail: "Mr. Osei's class", match: null, note: 'Her schedule changed this week.' };
const SAME = { change: 'same', detail: '', match: MATCH_RECORDS[0].id, note: '' };
const IZZY = { 'iris-calloway': { name: 'Izzy', was: 'Iris', at: NAME_SAVED_TIME } };

/** Opens a student's pop-up and its More menu; resolves to the pop-up and the menu's items. */
const openMore = async (canvasElement, name) => {
    const dialog = await openPopup(canvasElement, name);
    await userEvent.click(within(dialog).getByRole('button', { name: 'More' }));
    return { dialog, items: await page(canvasElement).findAllByRole('menuitem') };
};
/** Opens Edit preferred name on a student's pop-up; resolves to the pop-up. */
const editName = async (canvasElement, name) => {
    const { dialog, items } = await openMore(canvasElement, name);
    await userEvent.click(items.find((i) => i.textContent === 'Edit preferred name'));
    return dialog;
};
/** Opens Report a roster change on a student's pop-up; resolves to the report once it has put focus on its first choice, a frame after it opens. */
const openReport = async (canvasElement, name) => {
    const { items } = await openMore(canvasElement, name);
    await userEvent.click(items.find((i) => i.textContent === 'Report a roster change'));
    const report = await page(canvasElement).findByRole('dialog', { name: `Report a roster change: ${name}` });
    await waitFor(() => expect(within(report).getAllByRole('radio')[0]).toHaveFocus());
    return report;
};
const rowOf = (canvasElement, name) => within(canvasElement).getByRole('row', { name: new RegExp(name) });
const flagNamed = (canvasElement, title) => within(canvasElement).findByText(title).then((el) => el.closest('.plus-flag'));

/*
 * The eight boards are drawn from where each opens (the view's own opening
 * states), never by clicking through: the "Test:" stories below do that.
 */

/**
 * Roster board 1: Ana, added today, is listed last with an Added today tag
 * whose tooltip says who added her and when; under the list, the prompt asks
 * whether this is her usual class.
 */
export const RosterWalkIn = {
    name: 'Walk-in: is this their usual class?',
    args: WALK_IN_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const tag = within(rowOf(canvasElement, 'Ana Silva')).getByText('Added today');
        await expect(tag.closest('.plus-status')).toHaveClass('plus-status--info');
        await expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription('Jordan added Ana at 3:41 PM. Ana stays on this roster.');
        const prompt = canvas.getByRole('heading', { name: "Is this Ana's usual class?" }).closest('[role="alert"]');
        await expect(prompt).toHaveClass('info');
        await expect(prompt).toHaveTextContent("Helps your supervisor keep Ms. Whitaker's roster right.");
        const answers = within(prompt).getByRole('group', { name: "Is this Ana's usual class?" });
        await expect(within(answers).getAllByRole('button').map((b) => b.textContent)).toEqual(['Yes, usual class', 'Only visiting today', 'Not sure']);
    },
};

/** Add student: a name from Zoom finds who is here, and who else is at this school. */
export const AddStudentFound = {
    name: 'Add student: who it may be',
    args: { ...POPUP_ARGS, initialAdd: { defaultSearch: 'Lena' } },
    play: async ({ canvasElement }) => {
        const dialog = within(await page(canvasElement).findByRole('dialog', { name: 'Add student' }));
        await expect(within(dialog.getByRole('list', { name: 'In this session' })).queryByRole('button')).toBeNull();
        await expect(within(dialog.getByRole('list', { name: 'At this school' })).getAllByRole('button')).toHaveLength(2);
    },
};

/** Add student: a nickname finds the record it stands for. */
export const AddStudentPossible = {
    name: 'Add student: a possible match',
    args: { ...POPUP_ARGS, initialAdd: { defaultSearch: 'Bob Smith' } },
};

/** Add student: no one matches, so a new record, filled from the search. */
export const AddStudentNew = {
    name: 'Add student: someone new',
    args: { ...POPUP_ARGS, initialAdd: { defaultSearch: 'Zoe Quill', defaultIsNew: true } },
    play: async ({ canvasElement }) => {
        const dialog = within(await page(canvasElement).findByRole('dialog', { name: 'New student' }));
        await expect(dialog.getByRole('textbox', { name: 'Last name' })).toHaveValue('Quill');
    },
};

/** Roster board 2: the More menu open in Iris's pop-up header, with Edit preferred name, Report a roster change and Report goal data. */
export const RosterPopupMore = {
    name: 'Pop-up More: name and roster',
    args: { ...POPUP_ARGS, initialPopup: { studentId: 'iris-calloway', moreOpen: true } },
    play: async ({ canvasElement }) => {
        const items = await page(canvasElement).findAllByRole('menuitem');
        await expect(items.map((i) => i.textContent)).toEqual(['Edit preferred name', 'Report a roster change', 'Report goal data']);
    },
};

/** Roster board 3: the Preferred name field in place of Iris's name, Save and Cancel beside it, and under it that her legal name doesn’t change. */
export const RosterEditName = {
    name: 'Edit preferred name',
    args: { ...POPUP_ARGS, initialPopup: { studentId: 'iris-calloway', nameEdit: true } },
    play: async ({ canvasElement }) => {
        const dialog = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await expect(field).toHaveValue('Iris');
        await expect(field).toHaveAccessibleDescription('Their legal name doesn’t change.');
        await expect(within(dialog).getByRole('button', { name: 'Save' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
        await expect(page(canvasElement).queryByRole('menuitem')).toBeNull();
    },
};

/** Preferred name save failed: danger SectionMessage, name kept, and Try again. */
export const RosterNameSaveFailed = {
    name: 'Edit preferred name: save failed',
    args: { ...POPUP_ARGS, initialPopup: { studentId: 'iris-calloway', nameEdit: true }, fails: ['preferredName'] },
    play: async ({ canvasElement }) => {
        const dialog = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        const more = within(dialog).getByRole('button', { name: 'More' });
        const middle = (el) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2;
        // The pop-up is centered, so it moves as it grows: More is judged against the field, not the screen.
        const offset = () => middle(more) - middle(field);
        const before = offset();
        await expect(Math.abs(before), 'More level with the field').toBeLessThanOrEqual(1);
        await userEvent.clear(field);
        await userEvent.type(field, 'Izzy');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
        await expect(within(dialog).getByText('Preferred name didn’t save')).toBeInTheDocument();
        await expect(within(dialog).getByText('The name you typed is kept. Check your connection, then Try again.')).toBeInTheDocument();
        await expect(field).toHaveValue('Izzy');
        // The header stays steady: More and Close sit where they were, and the message sits under the field row.
        const message = within(dialog).getByRole('alert');
        await expect(Math.abs(offset() - before), 'More stays level with the field').toBeLessThanOrEqual(0.5);
        await expect(Math.abs(middle(within(dialog).getByRole('button', { name: 'Close' })) - middle(more)), 'Close level with More').toBeLessThanOrEqual(0.5);
        const retry = within(dialog).getByRole('button', { name: 'Try again' });
        await expect(message.getBoundingClientRect().top, 'message under the field row').toBeGreaterThanOrEqual(retry.getBoundingClientRect().bottom - 0.5);
        await expect(message.getBoundingClientRect().left, 'message starts at the field').toBeLessThanOrEqual(field.getBoundingClientRect().left + 0.5);
        await expect(retry).toHaveAccessibleDescription(/Preferred name didn’t save/);
    },
};

/** Try again saves the name, and its Flag and row show it. */
export const TestRosterNameSaveRetry = {
    name: 'Test: preferred name, try again after the save failed',
    tags: TEST,
    args: RosterNameSaveFailed.args,
    play: async (context) => {
        await RosterNameSaveFailed.play(context);
        const { canvasElement } = context;
        const dialog = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        const retry = within(dialog).getByRole('button', { name: 'Try again' });
        await userEvent.click(retry);
        await waitFor(() => expect(page(canvasElement).queryByText('Preferred name didn’t save')).toBeNull());
        const flag = await flagNamed(canvasElement, 'Preferred name saved');
        await expect(flag).toBeInTheDocument();
        await expect(rowOf(canvasElement, 'Izzy Calloway')).toBeInTheDocument();
    },
};

/** Roster board 4: Izzy saved. The row reads Izzy Calloway, and a Flag at the top right offers Undo. */
export const RosterNameSaved = {
    name: 'Name saved, with Undo',
    args: { ...POPUP_ARGS, initialNames: IZZY, initialFlag: { kind: 'name', studentId: 'iris-calloway' } },
    play: async ({ canvasElement }) => {
        const flag = await flagNamed(canvasElement, 'Preferred name saved');
        await expect(flag).toHaveTextContent('Iris shows as Izzy everywhere tutors see them.');
        await expect(within(flag).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
        await expect(rowOf(canvasElement, 'Izzy Calloway')).toBeInTheDocument();
        await expect(page(canvasElement).queryByRole('dialog')).toBeNull();
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(flag);
    },
};

/** Roster board 5: Lena's report, Moved to another class, with which class now under it and a note. */
export const RosterReportMoved = {
    name: 'Report a roster change: moved',
    args: { ...POPUP_ARGS, initialPopup: { studentId: 'lena-duarte', view: 'report', report: MOVE } },
    play: async ({ canvasElement }) => {
        const report = await page(canvasElement).findByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await expect(report).toHaveAccessibleDescription('Goes to Sam R. to approve. Lena stays on this roster until then.');
        const group = within(report).getByRole('radiogroup', { name: 'What changed?' });
        await expect(within(group).getByRole('radio', { name: 'Moved to another class' })).toHaveAttribute('aria-checked', 'true');
        await expect(within(group).getByRole('textbox', { name: 'Which class now?' })).toHaveValue("Mr. Osei's class");
        await expect(within(report).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(report).getByRole('button', { name: 'Send to Sam R.' })).toBeInTheDocument();
        await expect(page(canvasElement).getAllByRole('dialog')).toHaveLength(1);
    },
};

/** Roster report send failed: danger SectionMessage, choices kept, and Try again. */
export const RosterReportSendFailed = {
    name: 'Report: send failed',
    args: { ...POPUP_ARGS, initialPopup: { studentId: 'lena-duarte', view: 'report', report: MOVE }, fails: ['report'] },
    play: async ({ canvasElement }) => {
        const report = await page(canvasElement).findByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await userEvent.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        await expect(await within(report).findByText('Report wasn’t sent')).toBeInTheDocument();
        await expect(within(report).getByText('Your entries are kept. Check your connection, then Try again.')).toBeInTheDocument();
        const group = within(report).getByRole('radiogroup', { name: 'What changed?' });
        await expect(within(group).getByRole('radio', { name: 'Moved to another class' })).toHaveAttribute('aria-checked', 'true');
        await expect(within(group).getByRole('textbox', { name: 'Which class now?' })).toHaveValue("Mr. Osei's class");
    },
};

/** Try again sends the report, and the row shows it pending. */
export const TestRosterReportSendRetry = {
    name: 'Test: roster report, try again after the send failed',
    tags: TEST,
    args: RosterReportSendFailed.args,
    play: async (context) => {
        await RosterReportSendFailed.play(context);
        const { canvasElement } = context;
        const report = await page(canvasElement).findByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        const retry = within(report).getByRole('button', { name: 'Try again' });
        await userEvent.click(retry);
        await waitFor(() => expect(page(canvasElement).queryByText('Report wasn’t sent')).toBeNull());
        const flag = await flagNamed(canvasElement, 'Sent to Sam R.');
        await expect(flag).toBeInTheDocument();
        await expect(within(rowOf(canvasElement, 'Lena Duarte')).getByText('Move pending')).toBeInTheDocument();
    },
};

/** Roster board 6: Same student as another record, the matcher under it listing Lincoln Middle's students, one Selected. */
export const RosterReportSame = {
    name: 'Report: same student as another record',
    args: { ...POPUP_ARGS, initialPopup: { studentId: 'lena-duarte', view: 'report', report: SAME } },
    play: async ({ canvasElement }) => {
        const report = await page(canvasElement).findByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await expect(report).toHaveAccessibleDescription('Goes to Sam R. to approve. Only Lincoln Middle students show here.');
        const matcher = within(report).getByRole('radiogroup', { name: 'Which record?' });
        const [first, second] = within(matcher).getAllByRole('radio');
        await expect(first).toHaveAttribute('aria-checked', 'true');
        await expect(second).toHaveAccessibleName('Lena Ortiz Grade 8 · Ms. Park · last seen Oct 30');
        await expect(within(matcher).getAllByText('Selected')).toHaveLength(1);
    },
};

/** Roster board 7: sent. Lena stays on the roster, tagged Move pending, and a Flag says who it went to. */
export const RosterSent = {
    name: 'Sent: row tagged pending',
    args: { ...POPUP_ARGS, initialReports: { 'lena-duarte': { ...MOVE, at: REPORT_SENT_TIME } }, initialFlag: { kind: 'sent', studentId: 'lena-duarte' } },
    play: async ({ canvasElement }) => {
        const flag = await flagNamed(canvasElement, 'Sent to Sam R.');
        await expect(flag).toHaveTextContent("Lena stays on this roster until it's approved.");
        const tag = within(rowOf(canvasElement, 'Lena Duarte')).getByText('Move pending');
        await expect(tag.closest('.plus-status')).toHaveClass('plus-status--warning');
        await expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription("Sent to Sam R. at 3:52 PM. Lena stays here until it's approved.");
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(flag);
    },
};

/** Roster board 8: the next session. Above Students, Lena's move approved (she has left the roster) and a request for Wren declined, each with Dismiss. */
export const RosterOutcome = {
    name: 'Next session: the outcome',
    args: OUTCOME_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        const approved = canvas.getByText("Sam R. approved: Lena Duarte moved to Mr. Osei's class.").closest('[role="alert"]');
        await expect(approved).toHaveClass('success');
        const declined = canvas.getByText('Sam R. declined your request for Wren Haddad: "The schedule change starts in January."').closest('[role="alert"]');
        await expect(declined).toHaveClass('warning');
        await expect(within(approved).getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
        await expect(within(declined).getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
        await expect(canvas.queryByRole('row', { name: /Lena Duarte/ })).toBeNull();
    },
};

/** Test: Undo on the name's Flag puts Iris back on the row. */
export const TestUndoPreferredName = {
    name: 'Test: Undo puts the name back',
    tags: TEST,
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await editName(canvasElement, 'Iris Calloway');
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await userEvent.clear(field);
        await userEvent.type(field, 'Izzy');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
        const flag = await flagNamed(canvasElement, 'Preferred name saved');
        await userEvent.click(within(flag).getByRole('button', { name: 'Undo' }));
        await expect(rowOf(canvasElement, 'Iris Calloway')).toBeInTheDocument();
        await waitFor(() => expect(within(canvasElement).getByRole('button', { name: 'Notes and goals, Iris Calloway' })).toHaveFocus());
    },
};

/** Test: a student Zoom calls Bob is found as Robert and added in one press; Undo takes them off again and gives focus back. */
export const TestAddStudentAndUndo = {
    name: 'Test: add a student found by a nickname, then undo',
    tags: TEST,
    args: { ...POPUP_ARGS, onAddStudent: fn(), onRemoveStudent: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const body = page(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(canvas.getByRole('button', { name: 'Add student' }));
        const dialog = within(await body.findByRole('dialog', { name: 'Add student' }));
        const search = dialog.getByRole('searchbox', { name: 'Find a student by name' });
        await waitFor(() => expect(search).toHaveFocus());
        await expect(dialog.queryByRole('button', { name: /as a new student/ })).toBeNull();
        await userEvent.type(search, 'Bob Smith');
        await userEvent.click(await dialog.findByRole('button', { name: 'Add Robert Smith, Grade 7 · Mr. Osei' }));
        await waitFor(() => expect(args.onAddStudent).toHaveBeenCalledWith(expect.any(String), { studentId: 'robert-smith' }));
        await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
        const row = within(rowOf(canvasElement, 'Robert Smith'));
        await expect(row.getByText('Added today')).toBeInTheDocument();
        await waitFor(() => expect(row.getByRole('button', { name: /Notes and goals/ })).toHaveFocus());
        await expect(canvas.getByRole('heading', { name: "Is this Robert's usual class?" })).toBeInTheDocument();
        const flag = await flagNamed(canvasElement, 'Robert added');
        await userEvent.click(within(flag).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(canvas.queryByRole('row', { name: /Robert Smith/ })).toBeNull());
        await expect(args.onRemoveStudent).toHaveBeenCalledWith('robert-smith');
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Add student' })).toHaveFocus());
    },
};

/** An add that doesn't save keeps the Modal and the name; tried again it goes through, and the student can't be added twice. */
export const TestAddStudentDidNotSave = {
    name: 'Test: an add that did not save, tried again',
    tags: TEST,
    args: { ...POPUP_ARGS, onAddStudent: fn() },
    play: async ({ args, canvasElement }) => {
        args.onAddStudent.mockImplementationOnce(() => Promise.reject(new Error('offline')));
        const canvas = within(canvasElement);
        const body = page(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(canvas.getByRole('button', { name: 'Add student' }));
        const dialog = within(await body.findByRole('dialog', { name: 'Add student' }));
        await userEvent.type(dialog.getByRole('searchbox'), 'ivancito');
        const name = 'Add Ivancito Calderon Solorio, Grade 7 · Mr. Osei';
        await userEvent.click(await dialog.findByRole('button', { name }));
        await expect(await dialog.findByText('Ivancito wasn’t added')).toBeInTheDocument();
        await expect(canvas.queryByRole('row', { name: /Ivancito/, hidden: true })).toBeNull();
        await newPress();
        await userEvent.click(dialog.getByRole('button', { name }));
        await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
        await expect(rowOf(canvasElement, 'Ivancito Calderon Solorio')).toBeInTheDocument();
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Add student' }));
        const again = within(await body.findByRole('dialog', { name: 'Add student' }));
        await userEvent.type(again.getByRole('searchbox'), 'Alexander');
        await expect(await again.findByText('In session')).toBeInTheDocument();
        await expect(again.queryByRole('button', { name })).toBeNull();
        // The legal name found them, and nothing on the screen says what it is.
        await expect(canvasElement.ownerDocument.body).not.toHaveTextContent(/Alexander(?!” as)/i);
    },
};

/** A new student with no last name joins the list with a tag that says so. */
export const TestAddNewStudentWithoutLastName = {
    name: 'Test: a new student without a last name',
    tags: TEST,
    args: { ...POPUP_ARGS, initialAdd: { defaultSearch: 'Zoe', defaultIsNew: true, defaultNoLast: true } },
    play: async ({ canvasElement }) => {
        const body = page(canvasElement);
        const dialog = within(await body.findByRole('dialog', { name: 'New student' }));
        await userEvent.click(dialog.getByRole('button', { name: 'Add student' }));
        await waitFor(() => expect(body.queryByRole('dialog')).toBeNull());
        await expect(within(rowOf(canvasElement, 'Zoe')).getByText('Last name needed')).toBeInTheDocument();
    },
};

/** Test: answering the walk-in prompt sends it away and puts focus on Ana's Added today tag, which stays. */
export const TestAnswerWalkIn = {
    name: 'Test: an answer sends the walk-in prompt away',
    tags: TEST,
    args: WALK_IN_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(canvas.getByRole('button', { name: 'Yes, usual class' }));
        await waitFor(() => expect(canvas.queryByRole('heading', { name: "Is this Ana's usual class?" })).toBeNull());
        await expect(within(rowOf(canvasElement, 'Ana Silva')).getByText('Added today').closest('[tabindex="0"]')).toHaveFocus();
    },
};

/**
 * On a 1280 by 900 screen, the full-height pop-up holds the name editor in
 * place of Iris's name, and Lena's report moved, with its blocked send
 * marked, and same student with the matcher, each without the body
 * scrolling. Save and Cancel line up with the field's box, and each record's
 * detail line sits under its name, to the right of its initials.
 */
export const TestRosterViewsFitAt1280 = {
    ...AT_1280_900,
    name: 'Test: roster changes fit at 1280 by 900',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        await canvasElement.ownerDocument.fonts?.ready;
        const faults = [];
        const note = (dialog, where) => { if (bodyScrolls(dialog)) faults.push(where); };

        const named = await editName(canvasElement, 'Iris Calloway');
        note(named, 'name editor');
        const box = within(named).getByRole('textbox', { name: 'Preferred name' }).closest('.plus-field').getBoundingClientRect();
        for (const name of ['Save', 'Cancel']) {
            const button = within(named).getByRole('button', { name }).getBoundingClientRect();
            await expect(Math.abs(button.top - box.top), `${name} lines up with the field`).toBeLessThanOrEqual(1);
            await expect(Math.abs(button.bottom - box.bottom), `${name} is the field's height`).toBeLessThanOrEqual(1);
        }
        await userEvent.click(within(named).getByRole('button', { name: 'Close' }));

        const report = await openReport(canvasElement, 'Lena Duarte');
        note(report, 'report: nothing picked');
        await userEvent.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await userEvent.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        note(report, 'report: moved, class missing');
        await userEvent.type(within(report).getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
        await userEvent.type(within(report).getByRole('textbox', { name: /Anything to add\?/ }), 'Her schedule changed this week.');
        note(report, 'report: moved');
        await userEvent.click(within(report).getByRole('radio', { name: 'Same student as another record' }));
        const matcher = within(report).getByRole('radiogroup', { name: 'Which record?' });
        const record = within(matcher).getAllByRole('radio')[0];
        await userEvent.click(record);
        note(report, 'report: same student, record picked');
        const avatar = within(matcher).getByText('LD').getBoundingClientRect();
        const detail = within(matcher).getByText(/Grade 7/).getBoundingClientRect();
        const nameBox = within(matcher).getByText('Lena Duarte').getBoundingClientRect();
        await expect(detail.left, 'the detail line starts right of the initials').toBeGreaterThanOrEqual(avatar.right);
        await expect(Math.abs(detail.left - nameBox.left), 'the detail line starts under the name').toBeLessThanOrEqual(1);

        await expect(faults, 'each view fits the pop-up without scrolling').toEqual([]);
    },
};

/** On a 1280 by 900 screen, a tagged student's name shows whole: the tag drops under it rather than cut it short. */
export const TestRosterTagsKeepNamesWhole = {
    ...AT_1280_900,
    name: 'Test: roster tags keep names whole at 1280',
    args: WALK_IN_ARGS,
    play: async ({ canvasElement }) => {
        await canvasElement.ownerDocument.fonts?.ready;
        const cell = canvasElement.querySelector(`[data-roster-tag="${WALK_IN.student.id}"]`).closest('[data-cell="student"]');
        const name = within(cell).getByText(WALK_IN.student.name);
        await expect(name.scrollWidth, 'the name is not cut short').toBeLessThanOrEqual(name.clientWidth);
        await expect(name.getBoundingClientRect().right, 'the name stays inside its cell').toBeLessThanOrEqual(cell.closest('td, [role="cell"]').getBoundingClientRect().right);
    },
};

/**
 * On a 1280 by 900 screen: the More button, the Preferred name field, Save
 * and Cancel in the header; the report's first choice, the class field, a
 * matcher record and the footer's Not now and Send each show their whole
 * focus ring. The open More menu draws above the pop-up; the walk-in
 * prompt's answers show whole rings; and a Flag never covers the pop-up's
 * controls.
 */
export const TestRosterFocusRings = {
    ...AT_1280_900,
    name: 'Test: roster changes keep whole focus rings',
    args: WALK_IN_ARGS,
    play: async ({ canvasElement }) => {
        await canvasElement.ownerDocument.fonts?.ready;
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');

        const prompt = canvas.getByRole('heading', { name: "Is this Ana's usual class?" }).closest('[role="alert"]');
        for (const answer of within(prompt).getAllByRole('button')) {
            await focusByKeyboard(answer);
            await expectRingInside(answer, prompt, answer.textContent);
        }

        const { dialog, items } = await openMore(canvasElement, 'Iris Calloway');
        // The menu draws above the pop-up: what is under each item's middle is the item.
        for (const item of items) {
            const r = item.getBoundingClientRect();
            const hit = item.ownerDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            await expect(item.contains(hit), `${item.textContent} is on top`).toBe(true);
        }
        await userEvent.keyboard('{Escape}');
        // The closing menu leaves before it opens again.
        await waitFor(() => expect(page(canvasElement).queryByRole('menuitem')).toBeNull());
        const moreButton = within(dialog).getByRole('button', { name: 'More' });
        await focusByKeyboardBack(moreButton);
        await expectRingInside(moreButton, dialog, 'More');

        await userEvent.click(moreButton);
        await userEvent.click((await page(canvasElement).findAllByRole('menuitem'))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await focusByKeyboardBack(field);
        await expectRingInside(field, dialog, 'Preferred name');
        for (const name of ['Save', 'Cancel']) {
            const button = within(dialog).getByRole('button', { name });
            await focusByKeyboard(button);
            await expectRingInside(button, dialog, name);
        }
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

        const report = await openReport(canvasElement, 'Lena Duarte');
        const body = report.querySelector('.plus-dialog-body');
        const choice = within(report).getAllByRole('radio')[0];
        await focusByKeyboard(choice);
        await expectRingInside(choice, body, 'What changed?');
        await userEvent.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        const classField = within(report).getByRole('textbox', { name: 'Which class now?' });
        await focusByKeyboard(classField);
        await expectRingInside(classField, body, 'Which class now?');
        await userEvent.click(within(report).getByRole('radio', { name: 'Same student as another record' }));
        const record = within(within(report).getByRole('radiogroup', { name: 'Which record?' })).getAllByRole('radio')[0];
        await focusByKeyboard(record);
        await expectRingInside(record, body, 'record');
        for (const name of ['Not now', 'Send to Sam R.']) {
            const button = within(report).getByRole('button', { name });
            await focusByKeyboard(button);
            await expectRingInside(button, report, name);
        }

        // Sent: the Flag shows at the top right; opening a pop-up over it, it goes, so it covers none of its controls.
        await userEvent.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await userEvent.type(within(report).getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
        await userEvent.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        const flag = await flagNamed(canvasElement, 'Sent to Sam R.');
        const surface = canvasElement.querySelector('.plus-frame__surface').getBoundingClientRect();
        const box = flag.getBoundingClientRect();
        await expect(surface.right - box.right, 'the Flag sits at the right').toBeLessThan(box.width / 2);
        await expect(box.top - surface.top, 'the Flag sits at the top').toBeLessThan(box.height);
        const again = await openPopup(canvasElement, 'Iris Calloway');
        const flags = [...canvasElement.ownerDocument.querySelectorAll('.plus-flag')].map((f) => f.getBoundingClientRect());
        const covered = within(again).getAllByRole('button').filter((b) => flags.some((f) => overlaps(f, b.getBoundingClientRect())));
        await expect(covered.map((b) => b.getAttribute('aria-label') ?? b.textContent), 'no Flag covers the pop-up').toEqual([]);
    },
};

/*
 * Saves and drafts on a slow or failing connection: a save that lands late leaves what is open alone, one
 * that fails is said in the pop-up or by a Flag, and nothing half written is lost.
 */
const WORKING = { initialStage: 'work-with-students', initialRecorded: WORKING_RECORDED };

/** The whole document, where the pop-up and the Flags draw. */
const all = () => within(document.body);

/** A host that answers only when told: `land(n)` and `fail(n)` settle its nth call. */
const gate = (send) => {
    const calls = [];
    send.mockImplementation(() => new Promise((resolve, reject) => calls.push({ resolve, reject })));
    return { send, land: (index) => calls[index].resolve(), fail: (index) => calls[index].reject(new Error('offline')) };
};

const start = async () => {
    await all().findByRole('heading', { level: 1, name: 'Work with students' });
    return userEvent.setup();
};
const open = async (user, name) => {
    await user.click(all().getByRole('button', { name: `Notes and goals, ${name}` }));
    return all().findByRole('dialog', { name });
};
const close = (user, dialog) => user.click(within(dialog).getByRole('button', { name: 'Close' }));
const menu = async (user, dialog, item) => {
    await user.click(within(dialog).getByRole('button', { name: 'More' }));
    await user.click(await all().findByRole('menuitem', { name: item }));
};
const sendLeft = async (user, name) => {
    await menu(user, await open(user, name), 'Report a roster change');
    const report = all().getByRole('dialog', { name: `Report a roster change: ${name}` });
    await user.click(within(report).getByRole('radio', { name: 'Left the school' }));
    await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
    return report;
};
const flag = (text) => all().findByText(text);

/** A report that lands late leaves the next student’s pop-up open, with what was typed. */
export const TestAReportThatLandsLateLeavesTheNextStudentsPopupOpenWithWhatWasTyped = {
    name: 'Test: a report that lands late leaves the next student’s pop-up open, with what was typed',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSendReport);
    const user = await start();
    await close(user, await sendLeft(user, 'Lena Duarte'));
    const next = await open(user, 'Iris Calloway');
    const note = within(next).getByRole('textbox', { name: 'Today’s note' });
    await user.type(note, 'Half a thought');
    await host.land(0);
    expect(all().getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
    expect(note).toHaveValue('Half a thought');
    // The confirmation waits for the pop-up to close, so it never names one student over another.
    expect(all().queryByText('Sent to Sam R.')).toBeNull();
    await close(user, next);
    expect(await flag('Sent to Sam R.')).toBeInTheDocument();
    },
};

/** A report that fails after its pop-up closed raises a Flag with Try again, and keeps the report. */
export const TestAReportThatFailsAfterItsPopupClosedRaisesAFlagWithTryAgainAndKeepsTheReport = {
    name: 'Test: a report that fails after its pop-up closed raises a Flag with Try again, and keeps the report',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSendReport);
    const user = await start();
    await close(user, await sendLeft(user, 'Lena Duarte'));
    await host.fail(0);
    expect(await flag('Lena’s report wasn’t sent')).toBeInTheDocument();

    const again = await open(user, 'Lena Duarte');
    expect(all().queryByText('Lena’s report wasn’t sent')).toBeNull();
    await menu(user, again, 'Report a roster change');
    const report = all().getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
    expect(within(report).getByRole('radio', { name: 'Left the school' })).toHaveAttribute('aria-checked', 'true');
    expect(within(report).getByText('Report wasn’t sent')).toBeInTheDocument();
    await close(user, report);

    await user.click(all().getByRole('button', { name: 'Try again' }));
    expect(host.send).toHaveBeenCalledTimes(2);
    await host.land(1);
    expect(await flag('Sent to Sam R.')).toBeInTheDocument();
    expect(all().queryByText('Lena’s report wasn’t sent')).toBeNull();
    },
};

/** A note that fails after its pop-up closed is told, and opened again it says so. */
export const TestANoteThatFailsAfterItsPopupClosedIsToldAndOpenedAgainItSaysSo = {
    name: 'Test: a note that fails after its pop-up closed is told, and opened again it says so',
    tags: ['!dev'],
    args: { ...WORKING, onSaveNote: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSaveNote);
    const user = await start();
    const dialog = await open(user, 'Iris Calloway');
    await user.type(within(dialog).getByRole('textbox', { name: 'Today’s note' }), 'Added fractions');
    await close(user, dialog);
    await waitFor(() => expect(host.send).toHaveBeenCalledTimes(1));
    await host.fail(0);
    expect(await flag('Iris’s note didn’t save')).toBeInTheDocument();
    const again = await open(user, 'Iris Calloway');
    expect(within(again).getByRole('textbox', { name: 'Today’s note' })).toHaveValue('Added fractions');
    expect(within(again).getByText(/Didn’t save/)).toBeInTheDocument();
    },
};

/** Two saves of one note go one at a time, newest last. */
export const TestTwoSavesOfOneNoteGoOneAtATimeNewestLast = {
    name: 'Test: two saves of one note go one at a time, newest last',
    tags: ['!dev'],
    args: { ...WORKING, onSaveNote: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSaveNote);
    const user = await start();
    const dialog = await open(user, 'Iris Calloway');
    const note = within(dialog).getByRole('textbox', { name: 'Today’s note' });
    await user.type(note, 'One');
    await waitFor(() => expect(host.send).toHaveBeenCalledTimes(1), { timeout: 3000 });
    await user.type(note, ' two');
    await close(user, dialog);
    expect(host.send).toHaveBeenCalledTimes(1);
    await host.land(0);
    await waitFor(() => expect(host.send).toHaveBeenCalledTimes(2));
    expect(host.send.mock.calls[1]).toEqual(['iris-calloway', 'One two']);
    },
};

/** Undo on a preferred name is sent to everyone. */
export const TestUndoOnAPreferredNameIsSentToEveryone = {
    name: 'Test: Undo on a preferred name is sent to everyone',
    tags: ['!dev'],
    args: { ...WORKING, onSavePreferredName: fn() },
    play: async ({ args }) => {
    const save = args.onSavePreferredName;
    const user = await start();
    await menu(user, await open(user, 'Iris Calloway'), 'Edit preferred name');
    const field = all().getByRole('textbox', { name: 'Preferred name' });
    await user.clear(field);
    await user.type(field, 'Izzy{Enter}');
    await user.click(await all().findByRole('button', { name: 'Undo' }));
    expect(save.mock.calls).toEqual([['iris-calloway', 'Izzy'], ['iris-calloway', 'Iris']]);
    },
};

/** The Enter that finishes a composed word does not save the name. */
export const TestTheEnterThatFinishesAComposedWordDoesNotSaveTheName = {
    name: 'Test: the Enter that finishes a composed word does not save the name',
    tags: ['!dev'],
    args: { ...WORKING, onSavePreferredName: fn() },
    play: async ({ args }) => {
    const save = args.onSavePreferredName;
    const user = await start();
    await menu(user, await open(user, 'Iris Calloway'), 'Edit preferred name');
    const field = all().getByRole('textbox', { name: 'Preferred name' });
    await user.clear(field);
    await user.type(field, 'Izz');
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
    expect(save).not.toHaveBeenCalled();
    },
};

/** While a report is on its way, Not now takes no press and Send is not sent twice. */
export const TestWhileAReportIsOnItsWayNotNowTakesNoPressAndSendIsNotSentTwice = {
    name: 'Test: while a report is on its way, Not now takes no press and Send is not sent twice',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSendReport);
    const user = await start();
    const report = await sendLeft(user, 'Lena Duarte');
    expect(within(report).getByRole('button', { name: 'Not now' })).toBeDisabled();
    await close(user, report);
    const dialog = await open(user, 'Lena Duarte');
    await menu(user, dialog, 'Report a roster change');
    // A button that is loading takes no pointer, so the press is forced past that to show nothing is sent.
    await userEvent.setup({ pointerEventsCheck: 0 }).click(all().getByRole('button', { name: /Send to Sam R\./ }));
    expect(host.send).toHaveBeenCalledTimes(1);
    },
};

/** Closing a check-in keeps the answers and the step reached. */
export const TestClosingACheckinKeepsTheAnswersAndTheStepReached = {
    name: 'Test: closing a check-in keeps the answers and the step reached',
    tags: ['!dev'],
    args: { ...WORKING },
    play: async () => {
    const user = await start();
    const dialog = await open(user, 'Iris Calloway');
    await user.click(within(dialog).getByRole('button', { name: 'Start goal check-in' }));
    const field = () => all().getByLabelText('Progress goal, skills a week');
    await user.clear(field());
    await user.type(field(), '4');
    await new Promise((resolve) => setTimeout(resolve, 600));
    await user.click(all().getByRole('button', { name: 'Next' }));
    await user.click(all().getByRole('button', { name: 'Close check-in' }));
    await close(user, all().getByRole('dialog', { name: 'Iris Calloway' }));
    const again = await open(user, 'Iris Calloway');
    await new Promise((resolve) => setTimeout(resolve, 600));
    await user.click(within(again).getByRole('button', { name: 'Start goal check-in' }));
    expect(all().getByRole('heading', { level: 2, name: /minutes/ })).toBeInTheDocument();
    await user.click(all().getByRole('button', { name: 'Back' }));
    expect(field()).toHaveDisplayValue('4');
    },
};

/** Try again sends the report as it stands now, not the one that failed. */
export const TestTryAgainSendsTheReportAsItStandsNowNotTheOneThatFailed = {
    name: 'Test: Try again sends the report as it stands now, not the one that failed',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSendReport);
    const user = await start();
    await close(user, await sendLeft(user, 'Lena Duarte'));
    await host.fail(0);
    await flag('Lena’s report wasn’t sent');
    const again = await open(user, 'Lena Duarte');
    await menu(user, again, 'Report a roster change');
    const report = all().getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
    await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
    await user.type(within(report).getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
    await close(user, report);
    await user.click(await all().findByRole('button', { name: 'Try again' }));
    expect(host.send.mock.calls[1][1]).toMatchObject({ change: 'moved', detail: "Mr. Osei's class" });
    },
};

/** Try again on a report no longer complete opens it instead of sending. */
export const TestTryAgainOnAReportNoLongerCompleteOpensItInsteadOfSending = {
    name: 'Test: Try again on a report no longer complete opens it instead of sending',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSendReport);
    const user = await start();
    await close(user, await sendLeft(user, 'Lena Duarte'));
    await host.fail(0);
    await flag('Lena’s report wasn’t sent');
    await menu(user, await open(user, 'Lena Duarte'), 'Report a roster change');
    const report = all().getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
    await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
    await close(user, report);
    await user.click(await all().findByRole('button', { name: 'Try again' }));
    expect(await all().findByRole('dialog', { name: 'Report a roster change: Lena Duarte' })).toBeInTheDocument();
    expect(host.send).toHaveBeenCalledTimes(1);
    },
};

/** Try again sends the goals as they stand now. */
export const TestTryAgainSendsTheGoalsAsTheyStandNow = {
    name: 'Test: Try again sends the goals as they stand now',
    tags: ['!dev'],
    args: { ...WORKING, onFinishGoalCheckin: fn() },
    play: async ({ args }) => {
    const host = gate(args.onFinishGoalCheckin);
    const user = await start();
    const pause = () => new Promise((resolve) => setTimeout(resolve, 600));
    const press = async (name) => { await pause(); await user.click(all().getByRole('button', { name })); };
    const field = () => all().getByLabelText('Progress goal, skills a week');
    await open(user, 'Iris Calloway');
    await press('Start goal check-in');
    await press('Next');
    await press('Next');
    const pick = async (label, option) => {
        await user.click(all().getByRole('combobox', { name: new RegExp(label) }));
        await user.click(await all().findByRole('option', { name: option }));
    };
    await pick('If I', 'feel tired or low on energy');
    await pick('Then I will', 'take a short break, then come back to it');
    await press('Finish goal check-in');
    await host.fail(0);
    await press('Back');
    await press('Back');
    await user.clear(field());
    await user.type(field(), '5');
    await press('Close check-in');
    await press('Close');
    await pause();
    await press('Try again');
    expect(host.send).toHaveBeenCalledTimes(2);
    expect(host.send.mock.calls[1][1]).toMatchObject({ progress: 5 });
    },
};

/** Over another student’s pop-up a failed save says only that a save failed, and names it once that closes. */
export const TestOverAnotherStudentsPopupAFailedSaveSaysOnlyThatASaveFailedAndNamesItOnceThatCloses = {
    name: 'Test: over another student’s pop-up a failed save says only that a save failed, and names it once that closes',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSendReport);
    const user = await start();
    await close(user, await sendLeft(user, 'Lena Duarte'));
    const next = await open(user, 'Iris Calloway');
    await host.fail(0);
    // Looked for inside the pop-up: the screen reader's announcement carries the same words.
    expect(await within(next).findByText('A save failed')).toBeInTheDocument();
    expect(all().queryByText(/Lena’s/)).toBeNull();
    await close(user, next);
    expect(await flag('Lena’s report wasn’t sent')).toBeInTheDocument();
    // The unnamed notice may still be leaving.
    await waitFor(() => expect(all().queryByRole('dialog')).toBeNull());
    },
};

/** A failure the open pop-up already says raises no second notice. */
export const TestAFailureTheOpenPopupAlreadySaysRaisesNoSecondNotice = {
    name: 'Test: a failure the open pop-up already says raises no second notice',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
    const host = gate(args.onSendReport);
    const user = await start();
    const report = await sendLeft(user, 'Lena Duarte');
    await host.fail(0);
    expect(await within(report).findByText('Report wasn’t sent')).toBeInTheDocument();
    expect(within(report).queryByText('A save failed')).toBeNull();
    },
};

/** A failure from elsewhere waits while a check-in is up, then says only that a save failed. */
export const TestAFailedSaveWaitsForTheCheckinToEnd = {
    name: 'Test: a failed save from elsewhere waits until the check-in ends',
    tags: ['!dev'],
    args: { ...WORKING, onSendReport: fn() },
    play: async ({ args }) => {
        const host = gate(args.onSendReport);
        const user = await start();
        await close(user, await sendLeft(user, 'Lena Duarte'));
        const next = await open(user, 'Iris Calloway');
        await user.click(within(next).getByRole('button', { name: 'Start goal check-in' }));
        await host.fail(0);
        await new Promise((resolve) => setTimeout(resolve, 600));
        expect(within(next).queryByText('A save failed')).toBeNull();
        await user.click(within(next).getByRole('button', { name: 'Close check-in' }));
        expect(await within(next).findByText('A save failed')).toBeInTheDocument();
    },
};

/** Waits until what is still sliding or fading in has stopped, so boxes read where they rest. */
const settled = () => waitFor(() => expect(document.getAnimations().filter((a) => a.playState === 'running')).toHaveLength(0), { timeout: 5000 });
const box = (el) => el.getBoundingClientRect();

/** Test: a tip about Iris shows in her class and not in another of today's sessions. */
export const TestTipBelongsToSession = {
    name: 'Test: the tip stays with its session',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(canvas.getByText(GET_READY_TIPS.lastFeedback.text)).toBeInTheDocument();
        await userEvent.click(within(nav(canvas)).getByRole('button', { name: /^Switch session/ }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: '2:15 PM · Mr. Okafor' }));
        await waitFor(() => expect(canvas.queryByText(GET_READY_TIPS.lastFeedback.text)).toBeNull());
    },
};

/** Test: Join Zoom sits with the step that asks for it, and calls the host with the session. */
export const TestJoinZoom = {
    name: 'Test: join Zoom from Get ready',
    tags: TEST,
    args: { onJoinZoom: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        const steps = canvas.getByRole('region', { name: 'Join and record' });
        await userEvent.click(within(steps).getByRole('button', { name: 'Join Zoom' }));
        await expect(args.onJoinZoom).toHaveBeenCalledTimes(1);
    },
};

/** Test: eleven minutes before the session, there is no Join Zoom yet. */
export const TestJoinZoomNotOpen = {
    name: 'Test: no Join Zoom before the room opens',
    tags: TEST,
    args: { now: '2026-11-19T15:19:00' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Get ready');
        await expect(canvas.queryByRole('button', { name: 'Join Zoom' })).toBeNull();
        await expect(canvas.getByText('Join Zoom opens at 3:20 PM')).toBeVisible();
    },
};

/** Test: a student's name opens the student, and Close puts focus back on the name. */
export const TestNameOpensStudent = {
    name: 'Test: a name opens the student',
    tags: TEST,
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await userEvent.click(canvas.getByRole('button', { name: 'Iris Calloway' }));
        const dialog = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Iris Calloway' })).toHaveFocus());
    },
};

/** Test: on a phone the tip stays beside its icon, the first stage has no Back, and Next reads whole. */
export const TestPhoneGetReady = {
    ...MEASURES,
    name: 'Test: Get ready on a phone',
    play: async ({ canvasElement }) => {
        await withTestViewport(375, 812, async () => {
            const canvas = within(canvasElement);
            await pageTitle(canvas, 'Get ready');
            await settled();
            const row = canvasElement.querySelector('[data-tip-row]');
            const [icon, words] = row.children;
            await expect(box(words).left, 'the line is beside the icon').toBeGreaterThan(box(icon).right - 1);
            await expect(box(words).top, 'and starts on its row').toBeLessThan(box(icon).bottom);
            await expect(within(footer(canvas)).queryByRole('button', { name: /^Back/ })).toBeNull();
            const next = await within(footer(canvas)).findByRole('button', { name: 'Next' });
            await expect(next.scrollWidth).toBeLessThanOrEqual(next.clientWidth);
            await userEvent.click(next);
            await pageTitle(canvas, 'Work with students');
            await expect(await within(footer(canvas)).findByRole('button', { name: 'Back' })).toBeInTheDocument();
        });
    },
};

/** Test: the "Lead tutor requested" tag keeps 12px from the title. */
export const TestRequestedTagGap = {
    ...MEASURES,
    name: 'Test: the lead tutor tag has its own space',
    args: { initialStage: 'work-with-students', initialLeadRequestedAt: '3:58 PM' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const title = await pageTitle(canvas, 'Work with students');
        await settled();
        const tag = canvas.getByText('Lead tutor requested · 3:58 PM').closest('[tabindex="0"]');
        await expect(box(tag).left - box(title).right).toBeGreaterThanOrEqual(12);
    },
};

/** Test: beside Zoom at 720 wide, a tip reads whole and the goal charts stack. */
export const TestNarrowPopup = {
    ...MEASURES,
    name: 'Test: the pop-up in a narrow window',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        await withTestViewport(720, 800, async () => {
            const dialog = await openPopup(canvasElement, 'Iris Calloway');
            await settled();
            const words = dialog.querySelectorAll('[data-tip] > span:last-child');
            await expect(words.length).toBeGreaterThan(0);
            words.forEach((line) => expect(line.scrollWidth, line.textContent).toBeLessThanOrEqual(line.clientWidth));
            await userEvent.click(within(dialog).getByRole('tab', { name: 'Goals' }));
            const effort = await within(dialog).findByTestId('student-popup-goal-effort');
            const progress = within(dialog).getByTestId('student-popup-goal-progress');
            await settled();
            await expect(box(progress).top).toBeGreaterThanOrEqual(box(effort).bottom);
        });
    },
};

/** Test: in a short window, a note that can't save brings its message into view. */
export const TestNoteProblemInView = {
    ...MEASURES,
    name: 'Test: a note problem comes into view',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        await withTestViewport(1280, 720, async () => {
            const dialog = await openPopup(canvasElement, 'Iris Calloway');
            await settled();
            const note = noteOf(dialog);
            await userEvent.click(note);
            await userEvent.paste('a'.repeat(501));
            const message = await within(dialog).findByText('Shorten to 500 characters to save');
            const foot = within(dialog).queryByRole('button', { name: 'Start goal check-in' });
            await waitFor(() => expect(box(message).bottom).toBeLessThanOrEqual(foot ? box(foot).top : box(dialog).bottom));
        });
    },
};

/** Test: last week's words head their own bar in a check step. */
export const TestLastWeekHeadsItsBar = {
    ...MEASURES,
    name: 'Test: last week reads as last week',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await startCheckin(canvasElement, 'Tobias Kerr');
        await settled();
        const words = within(dialog).getByText(/^Last week:/);
        const bar = within(dialog).getByRole('progressbar', { name: /last week/ });
        await expect(box(words).bottom).toBeLessThanOrEqual(box(bar).top);
    },
};

/* ---------- A student who is not part of goal setting ---------- */

const EXEMPT_ARGS = { ...POPUP_ARGS, roster: GOAL_EXEMPT_ROSTER, initialRecorded: { ...WORKING_RECORDED, 'wren-haddad': { attendance: 'Present', engagement: 'Fully engaged' } } };
const helpOf = (canvas, name) => canvas.getByRole('button', { name: new RegExp(`^Help for ${name}`) });

/** Goal-exempt: Wren's Goals cell reads Goal-exempt, a menu to mark them helped, where the others show a goal status. */
export const GoalExempt = {
    name: 'Goal-exempt student',
    args: EXEMPT_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(helpOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Help for Wren Haddad: Goal-exempt');
        await expect(canvas.queryByRole('button', { name: /^Help for Iris/ })).toBeNull();
    },
};

/** Goal-exempt, the pop-up on Goals: why there are none, and Mark helped in place of the goal check-in. */
export const GoalExemptPopup = {
    name: 'Goal-exempt student: Goals tab',
    args: { ...EXEMPT_ARGS, initialPopup: { studentId: 'wren-haddad', tab: 'goals' } },
    play: async ({ canvasElement }) => {
        const dialog = await page(canvasElement).findByRole('dialog', { name: 'Wren Haddad' });
        await expect(within(dialog).getByText('Wren is goal-exempt')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Mark helped' })).toBeInTheDocument();
        await expect(within(dialog).queryByRole('button', { name: 'Start goal check-in' })).toBeNull();
    },
};

/** Goal-exempt, helped: the row's tag reads Helped. */
export const GoalExemptHelped = {
    name: 'Goal-exempt student: helped',
    args: { ...EXEMPT_ARGS, initialRecorded: { ...EXEMPT_ARGS.initialRecorded, 'wren-haddad': { attendance: 'Present', engagement: 'Fully engaged', helped: true } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(helpOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Help for Wren Haddad: Helped');
    },
};

/** Test: Mark helped in the pop-up shows on the row, and changing engagement or going to Reflect and back keeps it. */
export const TestMarkHelpedStays = {
    name: 'Test: Helped stays through other changes and Reflect',
    tags: TEST,
    args: EXEMPT_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await openPopup(canvasElement, 'Wren Haddad');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Mark helped' }));
        await expect(await within(dialog).findByRole('button', { name: 'Undo helped' })).toBeInTheDocument();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(page(canvasElement).queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(helpOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Help for Wren Haddad: Helped'));
        await pickIn(userEvent, page(canvasElement), engagementOf(canvas, 'Wren Haddad'), 'Partially engaged');
        await pickIn(userEvent, page(canvasElement), attendanceOf(canvas, 'Wren Haddad'), 'Late');
        await userEvent.click(within(footer(canvas)).getByRole('button', { name: 'Next: Reflect' }));
        await pageTitle(canvas, 'Session information');
        await userEvent.click(canvas.getByRole('combobox', { name: 'Attendance for Wren Haddad' }));
        await userEvent.click(await page(canvasElement).findByRole('option', { name: 'Present' }));
        await userEvent.click(stage(canvas, 'Work with students'));
        await pageTitle(canvas, 'Work with students');
        await expect(helpOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Help for Wren Haddad: Helped');
    },
};

/** Test: marked Absent, the student can't be helped: the tag takes no press and the pop-up has no Mark helped. */
export const TestAbsentIsNotHelped = {
    name: 'Test: an absent student can’t be marked helped',
    tags: TEST,
    args: GoalExemptHelped.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await pickIn(userEvent, page(canvasElement), attendanceOf(canvas, 'Wren Haddad'), 'Absent');
        await expect(helpOf(canvas, 'Wren Haddad')).toHaveAccessibleName('Help for Wren Haddad: Goal-exempt');
        await expect(helpOf(canvas, 'Wren Haddad')).toBeDisabled();
        const dialog = await openPopup(canvasElement, 'Wren Haddad');
        await expect(within(dialog).queryByRole('button', { name: 'Mark helped' })).toBeNull();
    },
};

/* ---------- Goal data that looks wrong ---------- */

const GOAL_REPORT = 'Report goal data: Iris Calloway';
const goalReportArgs = (expected) => ({ ...POPUP_ARGS, initialPopup: { studentId: 'iris-calloway', view: 'goal-report', expected } });

/** Report goal data: what PLUS shows for Iris, filled in, and what the tutor expected; where it posts, without the name. */
export const GoalReportForm = {
    name: 'Report goal data',
    args: goalReportArgs('IXL shows 45 minutes this week'),
    play: async ({ canvasElement }) => {
        const dialog = await page(canvasElement).findByRole('dialog', { name: GOAL_REPORT });
        await expect(dialog).toHaveAccessibleDescription('Posts to #plus-app-bug-reporting in Slack with a link, not Iris’s name. Keep working on math.');
        await expect(within(dialog).getByText('14 of 25 min, this week so far')).toBeInTheDocument();
        await expect(within(dialog).getByRole('textbox', { name: 'What did you expect?' })).toHaveValue('IXL shows 45 minutes this week');
    },
};

/** Report goal data, the send failed: what was typed is kept, and Send report reads Try again. */
export const GoalReportSendFailed = {
    name: 'Report goal data: send failed',
    args: { ...goalReportArgs('IXL shows 45 minutes this week'), fails: ['goalReport'] },
    play: async ({ canvasElement }) => {
        const dialog = await page(canvasElement).findByRole('dialog', { name: GOAL_REPORT });
        await userEvent.click(within(dialog).getByRole('button', { name: 'Send report' }));
        await expect(await within(dialog).findByText('Report wasn’t sent')).toBeInTheDocument();
        await expect(within(dialog).getByRole('textbox', { name: 'What did you expect?' })).toHaveValue('IXL shows 45 minutes this week');
        await expect(await within(dialog).findByRole('button', { name: 'Try again' })).toBeInTheDocument();
    },
};

/** Report goal data, sent: Goals says when, and who can see it. */
export const GoalReportSent = {
    name: 'Report goal data: sent',
    args: { ...POPUP_ARGS, initialGoalReports: { 'iris-calloway': { expected: 'IXL shows 45 minutes this week', at: GOAL_REPORT_TIME } }, initialPopup: { studentId: 'iris-calloway', tab: 'goals' } },
    play: async ({ canvasElement }) => {
        const dialog = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        await expect(within(dialog).getByText(`Goal data reported at ${GOAL_REPORT_TIME}`)).toBeInTheDocument();
    },
};

/** Test: from the More menu; empty it asks for what was expected, sent it comes back to Goals, and the menu offers no second one. */
export const TestReportGoalData = {
    name: 'Test: report goal data',
    tags: TEST,
    args: { ...POPUP_ARGS, onSendGoalReport: fn(() => Promise.resolve()) },
    play: async ({ canvasElement, args }) => {
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        await userEvent.click(within(dialog).getByRole('button', { name: 'More' }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: 'Report goal data' }));
        const form = await page(canvasElement).findByRole('dialog', { name: GOAL_REPORT });
        const field = within(form).getByRole('textbox', { name: 'What did you expect?' });
        await waitFor(() => expect(field).toHaveFocus());
        await userEvent.click(within(form).getByRole('button', { name: 'Send report' }));
        await expect(await within(form).findByText('Say what you expected to see')).toBeInTheDocument();
        await waitFor(() => expect(field).toHaveFocus());
        await expect(args.onSendGoalReport).not.toHaveBeenCalled();
        await userEvent.type(field, 'IXL shows 45 minutes');
        await newPress();
        await userEvent.click(within(form).getByRole('button', { name: 'Send report' }));
        const goals = await page(canvasElement).findByRole('dialog', { name: 'Iris Calloway' });
        await expect(await within(goals).findByText(`Goal data reported at ${GOAL_REPORT_TIME}`)).toBeInTheDocument();
        await expect(args.onSendGoalReport).toHaveBeenCalledTimes(1);
        await expect(args.onSendGoalReport).toHaveBeenCalledWith('iris-calloway', 'IXL shows 45 minutes');
        await waitFor(() => expect(within(goals).getByRole('button', { name: 'More' })).toHaveFocus());
        await userEvent.click(within(goals).getByRole('button', { name: 'More' }));
        const items = await page(canvasElement).findAllByRole('menuitem');
        await expect(items.map((i) => i.textContent)).toEqual(['Edit preferred name', 'Report a roster change']);
    },
};

/** Test: a goal report closed unsent is found again as it was typed. */
export const TestGoalReportDraftKept = {
    name: 'Test: a goal report not sent is kept',
    tags: TEST,
    args: goalReportArgs(''),
    play: async ({ canvasElement }) => {
        const form = await page(canvasElement).findByRole('dialog', { name: GOAL_REPORT });
        await userEvent.type(within(form).getByRole('textbox', { name: 'What did you expect?' }), 'Four skills');
        await userEvent.click(within(form).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(page(canvasElement).queryByRole('dialog')).toBeNull());
        const dialog = await openPopup(canvasElement, 'Iris Calloway');
        await userEvent.click(within(dialog).getByRole('button', { name: 'More' }));
        await userEvent.click(await page(canvasElement).findByRole('menuitem', { name: 'Report goal data' }));
        await expect(await page(canvasElement).findByRole('textbox', { name: 'What did you expect?' })).toHaveValue('Four skills');
    },
};

/* ---------- A lead short of students ---------- */

const FEW_ARGS = { initialStage: 'work-with-students', isLead: true, now: '2026-11-19T15:41:00', leadRequestTime: '3:41 PM', initialRecorded: { 'iris-calloway': { attendance: 'Present', engagement: null } } };

/** Few students: ten minutes in with one of five here, the lead is told, with Ask supervisors on the message. */
export const FewStudents = {
    name: 'Few students: ten minutes in',
    args: FEW_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(canvas.getByText('Only 1 of 5 students marked here after 10 minutes')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Ask supervisors' })).toBeInTheDocument();
    },
};

/** Need help?, a lead's popup: what to do when few students come, and Ask supervisors in place of Request lead tutor. */
export const NeedHelpLead = {
    name: 'Need help?: a lead asks supervisors',
    args: { ...FEW_ARGS, now: '2026-11-19T15:32:00' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(canvas.queryByText(/marked here after/), 'nothing is said before ten minutes').toBeNull();
        const help = await openNeedHelp(canvasElement);
        await expect(help).toHaveTextContent('Few or no students?');
        await expect(within(help).getByRole('button', { name: 'Ask supervisors' })).toBeInTheDocument();
        await expect(within(help).queryByRole('button', { name: 'Request lead tutor' })).toBeNull();
    },
};

/** Few students, asked: "Supervisors asked" with its time beside the title, and the message gone. */
export const SupervisorsAsked = {
    name: 'Few students: supervisors asked',
    args: { ...FEW_ARGS, initialLeadRequestedAt: '3:41 PM' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await expect(canvas.getByText('Supervisors asked · 3:41 PM')).toBeInTheDocument();
        await expect(canvas.queryByText(/marked here after/)).toBeNull();
    },
};

/** Test: Ask supervisors on the message asks once and moves focus to the title; and enough students marked ends the message with nothing sent. */
export const TestFewStudentsAsk = {
    name: 'Test: ask supervisors about few students',
    tags: TEST,
    args: { ...FEW_ARGS, onRequestLead: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const title = await pageTitle(canvas, 'Work with students');
        await userEvent.click(canvas.getByRole('button', { name: 'Ask supervisors' }));
        await expect(await canvas.findByText('Supervisors asked · 3:41 PM')).toBeInTheDocument();
        await expect(args.onRequestLead).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(title).toHaveFocus());
        await expect(canvas.queryByRole('button', { name: 'Need help?' })).toBeNull();
    },
};

/** Test: students who come late end the message with nothing sent. */
export const TestFewStudentsArrive = {
    name: 'Test: the few students message ends as students arrive',
    tags: TEST,
    args: { ...FEW_ARGS, onRequestLead: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await pageTitle(canvas, 'Work with students');
        await pickIn(userEvent, page(canvasElement), attendanceOf(canvas, 'Wren Haddad'), 'Late');
        await expect(canvas.getByText('Only 2 of 5 students marked here after 10 minutes')).toBeInTheDocument();
        await pickIn(userEvent, page(canvasElement), attendanceOf(canvas, 'Mateo Brandt'), 'Present');
        await waitFor(() => expect(canvas.queryByText(/marked here after/)).toBeNull());
        await expect(args.onRequestLead).not.toHaveBeenCalled();
    },
};

/** The kickoff's note: what the tutor learned from Wren, in Today's note, under the topics. */
export const FirstTimeNote = {
    name: 'Student pop-up: first time, note written',
    args: POPUP_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await openPopup(canvasElement, 'Wren Haddad');
        await userEvent.type(noteOf(dialog), 'Plays drums. Drawing the problem first helped.');
        await expect(await within(dialog).findByText('Saved')).toBeInTheDocument();
        await expect(within(dialog).getByRole('heading', { name: 'First time with Wren' })).toBeInTheDocument();
    },
};
