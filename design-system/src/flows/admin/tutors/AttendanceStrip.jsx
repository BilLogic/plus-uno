import React from 'react';
import PropTypes from 'prop-types';

import { Tooltip } from '@/components';

/**
 * Weekly attendance mark types:
 * - attended: A filled box (--ds-text-subtle)
 * - missed / unexcused: A hatched box with a warning outline (--ds-background-warning-bold)
 * - excused: A dashed outline, no fill (--ds-border-bold)
 * - no-session: A pale box for a week with nothing booked (--ds-background-neutral)
 */
export const MARK_STATUS_LABELS = {
    attended: 'Attended',
    missed: 'Missed',
    unexcused: 'Missed',
    excused: 'Excused',
    'no-session': 'No session',
};

const getMarkStyle = (status) => {
    switch (status) {
        case 'missed':
        case 'unexcused':
            return {
                backgroundColor: 'var(--ds-background-warning-bold)',
                border: 'var(--border-width-default) solid var(--ds-border-warning)',
                backgroundImage: 'repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.4) 0, rgba(255, 255, 255, 0.4) var(--border-width-default), transparent var(--border-width-default), transparent var(--inline-sm))',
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
                backgroundColor: 'var(--ds-text-subtle)',
                border: 'var(--border-width-default) solid transparent',
            };
    }
};

/**
 * AttendanceStrip: A flow-local component rendering a 10-week attendance strip.
 * One box per week, oldest first. Every box is 8px by 16px with radius 2px and gap 4px.
 * Accompanied by a tooltip breakdown and an accessible group label.
 */
const AttendanceStrip = ({
    weeks = [],
    windowWeeks = 10,
    tooltipText,
    className = '',
}) => {
    // Standardize weeks to windowWeeks items
    const normalizedWeeks = Array.from({ length: windowWeeks }, (_, i) => weeks[i] || 'no-session');

    // Counts for text alternative if tooltipText not explicitly provided
    const missedCount = normalizedWeeks.filter((w) => w === 'missed' || w === 'unexcused').length;
    const excusedCount = normalizedWeeks.filter((w) => w === 'excused').length;
    const attendedCount = normalizedWeeks.filter((w) => w === 'attended').length;

    let computedBreakdown = tooltipText;
    if (!computedBreakdown) {
        if (attendedCount === 0 && missedCount === 0 && excusedCount === 0) {
            computedBreakdown = `Attendance, last ${windowWeeks} weeks: no sessions yet`;
        } else if (missedCount === 0 && excusedCount === 0) {
            computedBreakdown = `Attendance, last ${windowWeeks} weeks: all ${attendedCount} attended`;
        } else {
            const parts = [];
            if (missedCount > 0) parts.push(`${missedCount} missed`);
            if (excusedCount > 0) parts.push(`${excusedCount} excused`);
            computedBreakdown = `Attendance, last ${windowWeeks} weeks: ${parts.join(', ')}`;
        }
    }

    return (
        <Tooltip text={computedBreakdown}>
            <div
                role="group"
                aria-label={computedBreakdown}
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
    /** List of weekly attendance statuses ('attended' | 'missed' | 'excused' | 'no-session') */
    weeks: PropTypes.arrayOf(PropTypes.string),
    /** Total number of weeks in the window (default 10) */
    windowWeeks: PropTypes.number,
    /** Breakdown tooltip text override */
    tooltipText: PropTypes.string,
    /** Extra class name */
    className: PropTypes.string,
};

export default AttendanceStrip;
