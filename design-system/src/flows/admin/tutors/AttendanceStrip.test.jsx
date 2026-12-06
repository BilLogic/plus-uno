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
                tooltipText={ATTENDANCE_STRIP_BEN_CARTER.tooltipText}
            />
        );

        const strip = screen.getByRole('group', { name: 'Attendance, last 10 weeks: 2 missed, 1 excused' });
        expect(strip).toBeInTheDocument();

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);

        // Ben Carter has: Excused in week 5 and Missed in weeks 7 and 9
        expect(marks[0]).toHaveAttribute('aria-label', 'Week 1: Attended');
        expect(marks[4]).toHaveAttribute('aria-label', 'Week 5: Excused');
        expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Missed');
        expect(marks[8]).toHaveAttribute('aria-label', 'Week 9: Missed');
    });

    it('provides accessible name stating counts in words', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_BEN_CARTER.weeks}
                tooltipText={ATTENDANCE_STRIP_BEN_CARTER.tooltipText}
            />
        );

        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 2 missed, 1 excused' })).toBeInTheDocument();
    });

    it('renders all-attended state with 10 attended marks', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_ALL_ATTENDED.weeks}
                tooltipText={ATTENDANCE_STRIP_ALL_ATTENDED.tooltipText}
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
                tooltipText={ATTENDANCE_STRIP_MISSED.tooltipText}
            />
        );

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);
        expect(marks[3]).toHaveAttribute('aria-label', 'Week 4: Missed');
        expect(marks[6]).toHaveAttribute('aria-label', 'Week 7: Missed');
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 2 missed' })).toBeInTheDocument();
    });

    it('renders excused-week state properly', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_EXCUSED.weeks}
                tooltipText={ATTENDANCE_STRIP_EXCUSED.tooltipText}
            />
        );

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);
        expect(marks[4]).toHaveAttribute('aria-label', 'Week 5: Excused');
        expect(marks[7]).toHaveAttribute('aria-label', 'Week 8: Missed');
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 1 missed, 1 excused' })).toBeInTheDocument();
    });

    it('renders no-sessions-yet state with 10 pale marks', () => {
        render(
            <AttendanceStrip
                weeks={ATTENDANCE_STRIP_NO_SESSIONS.weeks}
                tooltipText={ATTENDANCE_STRIP_NO_SESSIONS.tooltipText}
            />
        );

        const marks = screen.getAllByRole('img');
        expect(marks).toHaveLength(10);
        marks.forEach((mark, index) => {
            expect(mark).toHaveAttribute('aria-label', `Week ${index + 1}: No session`);
        });
        expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: no sessions yet' })).toBeInTheDocument();
    });
});
