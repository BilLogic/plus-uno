import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Heading, Select } from '@/components';
import { Card } from '@/templates';
import { SEMESTER_ACTIVITY, SEMESTER_OPTIONS } from './fixtures.js';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F'];

const CELL_COLORS = [
    'var(--ds-surface-sunken)',
    'var(--ds-background-brand-subtlest)',
    'var(--ds-background-selected-bold)',
    'var(--ds-background-brand-bold)',
];

/**
 * SemesterMap: displays tutor activity across weekdays of the semester
 * with a Semester select to switch fixture data, legend, and today's cell outlined.
 */
const SemesterMap = ({
    semester: semesterProp,
    onSemesterChange,
}) => {
    const isControlled = semesterProp !== undefined;
    const [internalSemester, setInternalSemester] = useState('2026-fall');
    const selectedSemester = isControlled ? semesterProp : internalSemester;

    const data = SEMESTER_ACTIVITY[selectedSemester] || SEMESTER_ACTIVITY['2026-fall'];

    const handleSelectChange = (val) => {
        if (!isControlled) {
            setInternalSemester(val);
        }
        onSemesterChange?.(val);
    };

    return (
        <Card surface="raised" data-testid="semester-map-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                {/* Header with Title and Semester Select */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 'var(--inline-md)',
                        flexWrap: 'wrap',
                    }}
                >
                    <Heading as="h2" size="xs">
                        {data.heading}
                    </Heading>
                    <div style={{ inlineSize: 'var(--width-1400)' }}>
                        <Select
                            id="home-semester-select"
                            options={SEMESTER_OPTIONS}
                            value={selectedSemester}
                            isSearchable={false}
                            clearable={false}
                            spacing="compact"
                            onChange={handleSelectChange}
                        />
                    </div>
                </div>

                {/* Calendar Heatmap Grid */}
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--stack-sm)',
                        overflowX: 'auto',
                        paddingBlock: 'var(--stack-sm)',
                    }}
                >
                    {/* Month labels */}
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            marginInlineStart: 'var(--inline-lg)',
                            paddingInlineEnd: 'var(--inline-sm)',
                        }}
                    >
                        {data.months.map((m) => (
                            <span
                                key={m}
                                style={{
                                    font: 'var(--body-sm)',
                                    color: 'var(--ds-text-subtle)',
                                }}
                            >
                                {m}
                            </span>
                        ))}
                    </div>

                    {/* Day rows (M to F) */}
                    <div style={{ display: 'flex', gap: 'var(--inline-sm)' }}>
                        {/* Day labels column */}
                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 'var(--stack-sm)',
                                paddingInlineEnd: 'var(--inline-sm)',
                            }}
                        >
                            {DAY_LABELS.map((dayLabel, idx) => (
                                <div
                                    key={`day-lbl-${idx}`}
                                    style={{
                                        blockSize: 'var(--control-sm)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <span
                                        style={{
                                            font: 'var(--body-sm)',
                                            color: 'var(--ds-text-subtle)',
                                            inlineSize: 'var(--inline-md)',
                                            textAlign: 'center',
                                        }}
                                    >
                                        {dayLabel}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Week columns */}
                        <div
                            style={{
                                display: 'flex',
                                gap: 'var(--inline-sm)',
                                flex: '1 1 auto',
                                justifyContent: 'space-between',
                            }}
                        >
                            {data.weeks.map((week, weekIdx) => (
                                <div
                                    key={`week-${weekIdx}`}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: 'var(--stack-sm)',
                                    }}
                                >
                                    {week.map((level, dayIdx) => {
                                        const isToday =
                                            data.todayWeekIndex === weekIdx &&
                                            data.todayDayIndex === dayIdx;
                                        const bgColor = CELL_COLORS[level] || CELL_COLORS[0];

                                        return (
                                            <div
                                                key={`cell-${weekIdx}-${dayIdx}`}
                                                data-testid={isToday ? 'semester-map-today' : undefined}
                                                style={{
                                                    inlineSize: 'var(--control-sm)',
                                                    blockSize: 'var(--control-sm)',
                                                    borderRadius: 'var(--radius-sm)',
                                                    backgroundColor: bgColor,
                                                    outline: isToday
                                                        ? 'var(--border-width-selected) solid var(--ds-border-selected)'
                                                        : undefined,
                                                    outlineOffset: isToday
                                                        ? 'var(--border-width-default)'
                                                        : undefined,
                                                }}
                                            />
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Legend */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: 'var(--inline-sm)',
                    }}
                >
                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                        Fewer
                    </span>
                    {CELL_COLORS.map((bg, idx) => (
                        <div
                            key={`legend-${idx}`}
                            style={{
                                inlineSize: 'var(--inline-sm)',
                                blockSize: 'var(--inline-sm)',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: bg,
                            }}
                        />
                    ))}
                    <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                        More
                    </span>
                </div>
            </div>
        </Card>
    );
};

SemesterMap.propTypes = {
    /** Controlled semester value. */
    semester: PropTypes.string,
    /** Called when the semester is changed. */
    onSemesterChange: PropTypes.func,
};

export default SemesterMap;
