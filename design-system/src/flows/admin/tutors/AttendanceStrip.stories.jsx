import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Heading } from '@/components';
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

const renderStatCell = ({ label = 'Attended this term', count, weeks, tooltipText }) => (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
        <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
            {label}
        </span>
        <Heading size="md" as="div">
            {count}
        </Heading>
        <AttendanceStrip weeks={weeks} tooltipText={tooltipText} />
    </div>
);

/** Default state: Ben Carter (2 missed and 1 excused in the last 10 weeks). */
export const Default = {
    name: 'Ben Carter',
    args: {
        weeks: ATTENDANCE_STRIP_BEN_CARTER.weeks,
        tooltipText: ATTENDANCE_STRIP_BEN_CARTER.tooltipText,
        count: `${ATTENDANCE_STRIP_BEN_CARTER.attendedCount} of ${ATTENDANCE_STRIP_BEN_CARTER.totalCount}`,
    },
    render: (args) => renderStatCell(args),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = await canvas.findByRole('group');
        await expect(group).toBeInTheDocument();
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        await expect(marks[4]).toHaveAttribute('aria-label', 'Week 5: Excused');
        await expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Missed');
        await expect(marks[8]).toHaveAttribute('aria-label', 'Week 9: Missed');

        // Tooltip text on focus or hover
        await userEvent.hover(group);
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: 2 missed, 1 excused')).toBeInTheDocument();
        });
    },
};

/** All attended: ten filled marks. */
export const AllAttended = {
    name: 'All attended',
    args: {
        weeks: ATTENDANCE_STRIP_ALL_ATTENDED.weeks,
        tooltipText: ATTENDANCE_STRIP_ALL_ATTENDED.tooltipText,
        count: `${ATTENDANCE_STRIP_ALL_ATTENDED.attendedCount} of ${ATTENDANCE_STRIP_ALL_ATTENDED.totalCount}`,
    },
    render: (args) => renderStatCell(args),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = await canvas.findByRole('group');
        await expect(group).toBeInTheDocument();
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        for (const mark of marks) {
            await expect(mark).toHaveAttribute('aria-label', expect.stringMatching(/Attended/));
        }

        // Tooltip on focus
        group.focus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: all 10 attended')).toBeInTheDocument();
        });
    },
};

/** Missed weeks: hatched marks where the tutor was absent without excuse. */
export const MissedWeeks = {
    name: 'Missed weeks',
    args: {
        weeks: ATTENDANCE_STRIP_MISSED.weeks,
        tooltipText: ATTENDANCE_STRIP_MISSED.tooltipText,
        count: `${ATTENDANCE_STRIP_MISSED.attendedCount} of ${ATTENDANCE_STRIP_MISSED.totalCount}`,
    },
    render: (args) => renderStatCell(args),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = await canvas.findByRole('group');
        await expect(group).toBeInTheDocument();
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        await expect(marks[3]).toHaveAttribute('aria-label', 'Week 4: Missed');
        await expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Missed');

        group.focus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: 2 missed')).toBeInTheDocument();
        });
    },
};

/** Excused week: dashed mark where an absence was excused. */
export const ExcusedWeek = {
    name: 'Excused week',
    args: {
        weeks: ATTENDANCE_STRIP_EXCUSED.weeks,
        tooltipText: ATTENDANCE_STRIP_EXCUSED.tooltipText,
        count: `${ATTENDANCE_STRIP_EXCUSED.attendedCount} of ${ATTENDANCE_STRIP_EXCUSED.totalCount}`,
    },
    render: (args) => renderStatCell(args),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = await canvas.findByRole('group');
        await expect(group).toBeInTheDocument();
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        await expect(marks[4]).toHaveAttribute('aria-label', 'Week 5: Excused');
        await expect(marks[7]).toHaveAttribute('aria-label', 'Week 8: Missed');

        group.focus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: 1 missed, 1 excused')).toBeInTheDocument();
        });
    },
};

/** No sessions yet: pale marks for an unstarted tutor. */
export const NoSessionsYet = {
    name: 'No sessions yet',
    args: {
        weeks: ATTENDANCE_STRIP_NO_SESSIONS.weeks,
        tooltipText: ATTENDANCE_STRIP_NO_SESSIONS.tooltipText,
        count: `${ATTENDANCE_STRIP_NO_SESSIONS.attendedCount} of ${ATTENDANCE_STRIP_NO_SESSIONS.totalCount}`,
    },
    render: (args) => renderStatCell(args),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = await canvas.findByRole('group');
        await expect(group).toBeInTheDocument();
        const marks = canvas.getAllByRole('img');
        await expect(marks).toHaveLength(10);
        for (const mark of marks) {
            await expect(mark).toHaveAttribute('aria-label', expect.stringMatching(/No session/));
        }

        group.focus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: no sessions yet')).toBeInTheDocument();
        });
    },
};
