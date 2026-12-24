import React from 'react';
import PropTypes from 'prop-types';

import { Tooltip } from '@/components';

/**
 * Weekly attendance mark types:
 * - attended: A filled box (--chart-neutral)
 * - unexcused: A hatched box with a warning outline (--ds-background-warning-bold)
 * - excused: A dashed outline, no fill (--ds-border-bold)
 * - no-session: A pale box for a week with nothing booked (--ds-background-neutral)
 *
 * Missed means every session the tutor wasn't at: excused and unexcused add up to it.
 */
export const MARK_STATUS_LABELS = {
    attended: 'Attended',
    unexcused: 'Missed, unexcused',
    excused: 'Missed, excused',
    'no-session': 'No session',
};

const getMarkStyle = (status) => {
    switch (status) {
        case 'unexcused':
            return {
                backgroundColor: 'var(--ds-background-warning-bold)',
                border: 'var(--border-width-default) solid var(--ds-border-warning)',
                backgroundImage: 'repeating-linear-gradient(-45deg, var(--ds-background-inverse-subtle) 0, var(--ds-background-inverse-subtle) var(--border-width-default), transparent var(--border-width-default), transparent var(--inline-sm))',
            };
        case 'excused':
            return {
                backgroundColor: 'transparent',
                border: 'var(--border-width-default) dashed var(--ds-border-bold)',
            };
        case 'no-session':
            return {
                backgroundColor: 'var(--ds-background-neutral)',
                border: 'var(--border-width-default) solid transparent',
            };
        case 'attended':
        default:
            return {
                backgroundColor: 'var(--chart-neutral)',
                border: 'var(--border-width-default) solid transparent',
            };
    }
};

/** How many were missed, and how many of those were excused, in words. */
const sentenceFor = (weeks) => {
    const count = (status) => weeks.filter((week) => week === status).length;
    const excused = count('excused');
    const missed = excused + count('unexcused');
    if (missed > 0) {
        if (excused === 0) return `${missed} missed`;
        return excused === missed ? `${missed} missed, excused` : `${missed} missed, ${excused} excused`;
    }
    const attended = count('attended');
    return attended > 0 ? `all ${attended} attended` : 'no sessions yet';
};

/**
 * AttendanceStrip: A flow-local component rendering a 10-week attendance strip.
 * One box per week, oldest first. Every box is 8px by 16px with radius 2px and gap 4px.
 * Accompanied by a tooltip breakdown and an accessible group label.
 */
const AttendanceStrip = ({
    weeks = [],
    windowWeeks = 10,
    className = '',
}) => {
    // Standardize weeks to windowWeeks items
    const normalizedWeeks = Array.from({ length: windowWeeks }, (_, i) => weeks[i] || 'no-session');

    const breakdown = `Attendance, last ${windowWeeks} weeks: ${sentenceFor(normalizedWeeks)}`;

    return (
        <Tooltip text={breakdown}>
            <div
                role="group"
                aria-label={breakdown}
                tabIndex={0}
                className={className}
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 'var(--inline-sm)',
                    outlineOffset: 'var(--focus-ring-offset)',
                    printColorAdjust: 'exact',
                }}
            >
                {normalizedWeeks.map((status, index) => {
                    const statusLabel = MARK_STATUS_LABELS[status] || 'No session';
                    const markStyle = getMarkStyle(status);
                    return (
                        <span
                            key={index}
                            role="img"
                            aria-label={`Week ${index + 1}: ${statusLabel}`}
                            style={{
                                display: 'inline-block',
                                width: 'var(--range-dot-size-8)',
                                height: 'var(--range-dot-size-16)',
                                borderRadius: 'var(--radius-sm)',
                                boxSizing: 'border-box',
                                ...markStyle,
                            }}
                        />
                    );
                })}
            </div>
        </Tooltip>
    );
};

AttendanceStrip.propTypes = {
    /** List of weekly attendance statuses ('attended' | 'excused' | 'unexcused' | 'no-session') */
    weeks: PropTypes.arrayOf(PropTypes.string),
    /** Total number of weeks in the window (default 10) */
    windowWeeks: PropTypes.number,
    /** Extra class name */
    className: PropTypes.string,
};

export default AttendanceStrip;
