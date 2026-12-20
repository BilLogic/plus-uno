import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import { Heading } from '@/components';
import AttendanceStrip from '@/flows/admin/tutors/AttendanceStrip.jsx';
import {
    ATTENDANCE_STRIP_ALL_ATTENDED,
    ATTENDANCE_STRIP_BEN_CARTER,
    ATTENDANCE_STRIP_EXCUSED,
    ATTENDANCE_STRIP_MISSED,
    ATTENDANCE_STRIP_NO_SESSIONS,
} from '@/flows/admin/tutors/fixtures.js';
import * as stories from './AttendanceStrip.stories.jsx';

export const ANATOMY = [
    { label: 'Strip', selector: '[role="group"]', component: 'AttendanceStrip', description: 'Ten-week row of 8px by 16px marks, oldest first', side: 'top', at: 'start', holds: true },
];

export const RULES = [
    'One box per week, oldest first, over a 10-week window.',
    'Filled marks attended weeks; hatched warning marks missed or unexcused; dashed marks excused; pale marks no session yet.',
    'Hover or focus opens a tooltip summarizing missed and excused counts.',
];

const DEFAULT_PROPS = {
    weeks: ATTENDANCE_STRIP_BEN_CARTER.weeks,
    tooltipText: ATTENDANCE_STRIP_BEN_CARTER.tooltipText,
};

const renderPage = () => (
    <PartPage
        figmaNode="16388:5598"
        part="AttendanceStrip"
        statePicker
        flow="Admin"
        component={AttendanceStrip}
        stories={stories}
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Attendance strip: a ten-week indicator under Attended this term on the
 * tutor record. Flow-local, not a design-system element.
 *
 * One story per drawn state on the Part sheet (The part / Ben Carter,
 * All attended, Missed weeks, Excused week, No sessions yet).
 */
export default {
    title: 'Screens/Admin/Tutors/Attendance strip',
    component: AttendanceStrip,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'Attendance strip',
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [role="group"]');
        expect(livePart).not.toBeNull();
    },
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
    tags: ['!dev'],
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
    tags: ['!dev'],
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
        await userEvent.tab();
        await expect(group).toHaveFocus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: all 10 attended')).toBeInTheDocument();
        });
    },
};

/** Missed weeks: hatched marks where the tutor was absent without excuse. */
export const MissedWeeks = {
    tags: ['!dev'],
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

        await userEvent.tab();
        await expect(group).toHaveFocus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: 2 missed')).toBeInTheDocument();
        });
    },
};

/** Excused week: dashed mark where an absence was excused. */
export const ExcusedWeek = {
    tags: ['!dev'],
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

        await userEvent.tab();
        await expect(group).toHaveFocus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: 1 missed, 1 excused')).toBeInTheDocument();
        });
    },
};

/** No sessions yet: pale marks for an unstarted tutor. */
export const NoSessionsYet = {
    tags: ['!dev'],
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

        await userEvent.tab();
        await expect(group).toHaveFocus();
        await waitFor(() => {
            const body = within(canvasElement.ownerDocument.body);
            expect(body.getByText('Attendance, last 10 weeks: no sessions yet')).toBeInTheDocument();
        });
    },
};
