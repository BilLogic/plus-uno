import React from 'react';
import { expect, within } from 'storybook/test';

import AttendanceStrip from './AttendanceStrip.jsx';
import {
    ATTENDANCE_STRIP_ALL_ATTENDED,
    ATTENDANCE_STRIP_BEN_CARTER,
    ATTENDANCE_STRIP_EXCUSED,
    ATTENDANCE_STRIP_MISSED,
    ATTENDANCE_STRIP_NO_SESSIONS,
} from './fixtures.js';

/**
 * Attendance strip: a ten-week indicator under Attended this term on the
 * tutor record. Flow-local, not a design-system element.
 *
 * One story per drawn state on the Part sheet (The part / Ben Carter,
 * All attended, Missed weeks, Excused week, No sessions yet).
 */
export default {
    title: 'Flows/Admin/Tutors/Attendance strip',
    component: AttendanceStrip,
    tags: ['!autodocs'],
    parameters: { layout: 'centered' },
};

/** Default state: Ben Carter (2 missed and 1 excused in the last 10 weeks). */
export const Default = {
    name: 'Ben Carter',
    args: {
        weeks: ATTENDANCE_STRIP_BEN_CARTER.weeks,
        tooltipText: ATTENDANCE_STRIP_BEN_CARTER.tooltipText,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('group', { name: /attendance breakdown/i });
        await expect(group).toBeInTheDocument();
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        await expect(marks[4]).toHaveAttribute('aria-label', 'Week 5: Missed');
        await expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Excused');
    },
};

/** All attended: ten filled marks. */
export const AllAttended = {
    name: 'All attended',
    args: {
        weeks: ATTENDANCE_STRIP_ALL_ATTENDED.weeks,
        tooltipText: ATTENDANCE_STRIP_ALL_ATTENDED.tooltipText,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        for (const mark of marks) {
            await expect(mark).toHaveAttribute('aria-label', expect.stringMatching(/Attended/));
        }
    },
};

/** Missed weeks: hatched marks where the tutor was absent without excuse. */
export const MissedWeeks = {
    name: 'Missed weeks',
    args: {
        weeks: ATTENDANCE_STRIP_MISSED.weeks,
        tooltipText: ATTENDANCE_STRIP_MISSED.tooltipText,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        await expect(marks[3]).toHaveAttribute('aria-label', 'Week 4: Missed');
        await expect(marks[7]).toHaveAttribute('aria-label', 'Week 8: Missed');
    },
};

/** Excused week: dashed mark where an absence was excused. */
export const ExcusedWeek = {
    name: 'Excused week',
    args: {
        weeks: ATTENDANCE_STRIP_EXCUSED.weeks,
        tooltipText: ATTENDANCE_STRIP_EXCUSED.tooltipText,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        await expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Excused');
    },
};

/** No sessions yet: pale marks for an unstarted tutor. */
export const NoSessionsYet = {
    name: 'No sessions yet',
    args: {
        weeks: ATTENDANCE_STRIP_NO_SESSIONS.weeks,
        tooltipText: ATTENDANCE_STRIP_NO_SESSIONS.tooltipText,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        for (const mark of marks) {
            await expect(mark).toHaveAttribute('aria-label', expect.stringMatching(/No session/));
        }
    },
};
