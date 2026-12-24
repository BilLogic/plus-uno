import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import AttendanceStrip from './AttendanceStrip.jsx';
import {
    ATTENDANCE_STRIP_ALL_ATTENDED,
    ATTENDANCE_STRIP_BEN_CARTER,
    ATTENDANCE_STRIP_EXCUSED,
    ATTENDANCE_STRIP_MISSED,
    ATTENDANCE_STRIP_NO_SESSIONS,
} from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('AttendanceStrip', () => {
    it('renders 10 weekly boxes for Ben Carter with accessible labels', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_BEN_CARTER.weeks}
            />
        );

        const strip = screen.getByRole('group', { name: 'Attendance, last 10 weeks: 3 missed, 1 excused' });
        expect(strip).toBeInTheDocument();

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);

        // Ben Carter missed three weeks: week 5 excused, weeks 7 and 9 unexcused
        expect(marks[0]).toHaveAttribute('aria-label', 'Week 1: Attended');
        expect(marks[4]).toHaveAttribute('aria-label', 'Week 5: Missed, excused');
        expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Missed, unexcused');
        expect(marks[8]).toHaveAttribute('aria-label', 'Week 9: Missed, unexcused');
    });

    it('provides accessible name stating counts in words', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_BEN_CARTER.weeks}
            />
        );

        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 3 missed, 1 excused' })).toBeInTheDocument();
    });

    it('renders all-attended state with 10 attended marks', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_ALL_ATTENDED.weeks}
            />
        );

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);
        marks.forEach((mark, index) => {
            expect(mark).toHaveAttribute('aria-label', `Week ${index + 1}: Attended`);
        });
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: all 10 attended' })).toBeInTheDocument();
    });

    it('renders missed-weeks state properly', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_MISSED.weeks}
            />
        );

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);
        expect(marks[3]).toHaveAttribute('aria-label', 'Week 4: Missed, unexcused');
        expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Missed, unexcused');
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 2 missed' })).toBeInTheDocument();
    });

    it('renders excused-week state properly', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_EXCUSED.weeks}
            />
        );

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);
        expect(marks[4]).toHaveAttribute('aria-label', 'Week 5: Missed, excused');
        expect(marks[7]).toHaveAttribute('aria-label', 'Week 8: Attended');
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 1 missed, excused' })).toBeInTheDocument();
    });

    it('counts a week with no session as neither missed nor attended', () => {
        render(<AttendanceStrip weeks={['attended', 'excused', 'no-session', 'unexcused']} />);
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 2 missed, 1 excused' })).toBeInTheDocument();
    });

    it('renders no-sessions-yet state with 10 pale marks', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_NO_SESSIONS.weeks}
            />
        );

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);
        marks.forEach((mark, index) => {
            expect(mark).toHaveAttribute('aria-label', `Week ${index + 1}: No session`);
        });
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: no sessions yet' })).toBeInTheDocument();
    });

    it('uses a chart fill token for attended and a token for the stripes', () => {
        render(<AttendanceStrip weeks={['attended', 'unexcused']} />);
        const marks = screen.getAllByRole('img');
        expect(marks[0].style.backgroundColor).toBe('var(--chart-neutral)');
        expect(marks[1].style.backgroundImage).toContain('var(--ds-background-inverse-subtle)');
        expect(marks[1].style.backgroundImage).not.toContain('rgba');
    });
});
