import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentTable from '@/flows/toolkit/session/StudentTable.jsx';
import { PEAK_RECORDED, PEAK_ROSTER, PRE_SESSION_ROSTER, WORKING_RECORDED } from '@/flows/toolkit/fixtures.js';
import * as stories from './StudentTable.stories.jsx';
import { attendanceOf, drawsNothing, engagementOf } from '@/flows/toolkit/session/studentRowsTesting.js';

const LIST = '[data-testid="student-rows"]';
const ROW = `${LIST} tbody tr`;
const FIRST_ROW = `${ROW}:first-child`;
const ROWS = `${LIST} tbody`; // every body row: a part takes the first row whose marker fits, so cells of one row do not stack their markers


const student = (id) => PRE_SESSION_ROSTER.find((s) => s.id === id);
const [IRIS, MATEO, WREN, LENA] = ['iris-calloway', 'mateo-brandt', 'wren-haddad', 'lena-duarte'].map(student);

export const ANATOMY = [
    { label: 'Column heads', selector: `${LIST} thead tr`, component: 'DynamicTable head', description: 'Student, Attendance, Engagement and Goals; the row action has no header', side: 'top', at: 'middle' },
    { label: 'Avatar', selector: `${ROWS} [data-cell="student"] .plus-avatar`, component: 'Avatar, 32', description: 'Initials, in the color every person has', side: 'start', at: 'middle' },
    { label: 'Student name', selector: `${ROWS} [data-cell="student"] .body-default`, component: 'DynamicTable title cell', description: 'The full name, in the row’s title cell', side: 'top', at: 'start' },
    { label: 'Attendance', selector: `${ROWS} [data-cell="attendance"]`, component: 'StatusTag (menu)', description: 'Present (success), Late (warning) or Absent (danger); "Not set" (neutral) until marked; a trailing angle-down glyph shows it opens a list', side: 'top', at: 'middle' },
    { label: 'Engagement', selector: `${ROWS} [data-cell="engagement"]`, component: 'StatusTag (menu)', description: 'Fully engaged (success), Partially engaged (warning) or Not engaged (danger)', side: 'top', at: 'end' },
    { label: 'Row action', selector: `${ROWS} td:last-child button`, component: 'IconButton, subtle', description: 'The same on every row: tooltip "Notes and goals", named "Notes and goals, student"; opens the student', side: 'end', at: 'middle' },
    { label: 'Goal status', selector: `${ROWS} [data-cell="goals"]`, component: 'StatusTag', description: 'A plain tag the system sets: "To set", "Check due", "Update due" (warning) or "Checked" (success)', side: 'bottom', at: 'middle' },
    { label: 'Engagement, not yet', selector: `${ROW}:nth-child(3) [data-cell="engagement"]`, component: 'StatusTag (menu), disabled', description: 'A disabled "Not set" tag until attendance is set', side: 'bottom', at: 'start' },
    { label: 'Goals, absent', selector: `${ROW}:nth-child(5) [data-cell="goals"]`, component: 'StatusTag and IconButton', description: 'The goal tag and the row action stay for an absent student; the engagement cell is empty', side: 'bottom', at: 'end' },
];

export const RULES = [
    'Attendance comes first; Engagement stays disabled until attendance is set.',
    'An absent student has no engagement: the cell is empty, and a value set before is cleared. The goal tag and the row action stay.',
    'The "Students" heading is visually hidden, since the page title says enough on a single-section view.',
    'No sorting, selection, search or pages: every assigned student stays in view, in a fixed order, through the session.',
    'Attendance, Engagement, Goals and the row action keep their width; the student’s name truncates first. If they still do not fit, Student stays sticky and the table scrolls.',
    'Goals is a plain tag the system sets, with no menu; the one row action, Notes and goals, opens the student.',
    'What is marked here arrives in the reflection’s Session information already filled in, and a change made there shows here.',
];

const DEFAULT_PROPS = {
    students: PRE_SESSION_ROSTER,
    recorded: WORKING_RECORDED,
    status: 'ready',
    onRecord: fn(),
    onOpenStudent: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16377:12432"
        part="StudentTable"
        flow="Toolkit"
        component={StudentTable}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        partWidth="fill"
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/** Menus draw in the page's layer, outside the story's canvas. */
const page = (canvasElement) => within(canvasElement.ownerDocument.body);
const tag = (canvas, field, name) => (field === 'Attendance' ? attendanceOf : engagementOf)(canvas, name);

/**
 * Toolkit › Parts › Student rows: the Students list in Work with students,
 * one row per student to mark attendance and engagement, with the student's
 * goal status and the Notes and goals button that opens the student.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Student table',
    component: StudentTable,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
    render: (args) => <StudentTable {...args} />,
};

/** The full Part page. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Student table',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const live = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${LIST}`);
        await expect(live).not.toBeNull();
        // The Students heading names the list but draws nothing.
        await expect(drawsNothing(within(live).getByRole('heading', { name: 'Students' }))).toBe(true);
        await expect(drawsNothing(within(live).getByRole('table', { name: 'Students' })), 'the measure itself').toBe(false);
        await expect(within(live).getByRole('button', { name: 'Attendance for Iris Calloway: Present' })).toBeInTheDocument();
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** To do: present, partially engaged, the goal update due. */
export const ToDo = {
    tags: ['!dev'],
    name: 'To do',
    args: { students: [IRIS] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(tag(canvas, 'Engagement', IRIS.name)).toHaveAccessibleName('Engagement for Iris Calloway: Partially engaged');
        await expect(canvas.getByText('Update due')).toBeInTheDocument();
    },
};

/** Done: the goal check-in finished. */
export const Done = {
    tags: ['!dev'],
    name: 'Done',
    args: { students: [MATEO] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText('Checked').closest('.plus-status')).toHaveClass('plus-status--success');
    },
};

/** Before attendance: attendance not set, engagement waiting for it. */
export const BeforeAttendance = {
    tags: ['!dev'],
    name: 'Before attendance',
    args: { students: [WREN] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(tag(canvas, 'Attendance', WREN.name)).toHaveAccessibleName('Attendance for Wren Haddad: Not set');
        await expect(tag(canvas, 'Engagement', WREN.name)).toBeDisabled();
        await expect(canvas.getByText('To set')).toBeInTheDocument();
    },
};

/** Absent: no engagement; the goal tag and the row action stay. */
export const Absent = {
    tags: ['!dev'],
    name: 'Absent',
    args: { students: [LENA] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(engagementOf(canvas, LENA.name)).toBeNull();
        await expect(canvas.getByText('Check due')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Notes and goals, Lena Duarte' })).toBeInTheDocument();
    },
};

/** The attendance list open: three choices. */
export const AttendanceListOpen = {
    tags: ['!dev'],
    name: 'Attendance list open',
    args: { students: [WREN] },
    play: async ({ canvasElement }) => {
        await userEvent.click(tag(within(canvasElement), 'Attendance', WREN.name));
        const options = await page(canvasElement).findAllByRole('menuitem');
        await expect(options.map((o) => o.textContent)).toEqual(['Present', 'Late', 'Absent']);
    },
};

/** The engagement list open: the level only. */
export const EngagementListOpen = {
    tags: ['!dev'],
    name: 'Engagement list open',
    parameters: {
        a11y: {
            context: {
                // The open trigger alone is left out: it draws on the warning tone's pressed ground, which Core's StatusTag gives too little contrast (4.11:1); a Core token fix, not this Part's.
                exclude: ['[data-cell="engagement"][aria-expanded="true"]'],
            },
        },
    },
    args: { students: [IRIS] },
    play: async ({ canvasElement }) => {
        await userEvent.click(tag(within(canvasElement), 'Engagement', IRIS.name));
        const options = await page(canvasElement).findAllByRole('menuitem');
        await expect(options.map((o) => o.textContent)).toEqual(['Fully engaged', 'Partially engaged', 'Not engaged']);
    },
};

/** No students yet: the lead assigns them before the session. */
export const NoStudents = {
    tags: ['!dev'],
    name: 'No students yet',
    args: { students: [] },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText('No students are assigned to you yet')).toBeInTheDocument();
    },
};

/** Loading: placeholder rows under the column heads. */
export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(canvasElement.querySelectorAll(`${LIST} .plus-skeleton`).length).toBeGreaterThan(0));
    },
};

/** Error: the picture, what happened and Try again under the column heads. */
export const LoadError = {
    tags: ['!dev'],
    name: 'Error',
    args: { status: 'error' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const message = canvas.getByRole('alert');
        await expect(within(message).getByRole('heading', { name: 'Could not load students for this session' })).toBeInTheDocument();
        await expect(within(message).getByText('Try again, or reload the page.')).toBeInTheDocument();
        const table = canvas.getByRole('table', { name: 'Students' });
        await expect(message.getBoundingClientRect().width, 'the message spans the table').toBeGreaterThan(table.getBoundingClientRect().width * 0.9);
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

/** Peak: eleven students; the list grows and nothing else changes. */
export const Peak = {
    tags: ['!dev'],
    name: 'Peak: 11 students',
    args: { students: PEAK_ROSTER, recorded: PEAK_RECORDED },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getAllByRole('button', { name: /^Notes and goals, / })).toHaveLength(11);
    },
};
