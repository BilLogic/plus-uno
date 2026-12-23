import React from 'react';
import PropTypes from 'prop-types';

import { Select, Skeleton, Card, Section } from '@/components';
import { SEMESTER_ACTIVITY, SEMESTER_OPTIONS } from './fixtures.js';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F'];

const CELL_COLORS = [
    'var(--ds-surface)',
    'var(--ds-background-accent-teal-subtlest)',
    'var(--ds-background-accent-teal-subtle)',
    'var(--ds-background-accent-teal-bolder)',
];

/**
 * SemesterMap: displays tutor activity across weekdays of the semester
 * with a Semester select to switch fixture data, legend, and today's cell outlined.
 */
const SemesterMap = ({
    data,
    semester,
    options = SEMESTER_OPTIONS,
    onSemesterChange,
    status = 'ready',
}) => {
    if (status === 'loading') {
        return (
            <div data-testid="home-semester-map">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', marginBlockEnd: 'var(--stack-md)' }}>
                    <Skeleton shape="text" width="var(--width-2000)" height="var(--height-200)" />
                    <Skeleton shape="rect" width="var(--width-1400)" height="var(--control-md)" radius="element-radius-md" />
                </div>
                <Card surface="sunken" data-testid="semester-map-card" aria-busy="true">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                        <Skeleton shape="rect" width="100%" height="var(--height-750)" radius="element-radius-md" />
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Skeleton shape="text" width="var(--width-1000)" height="var(--height-100)" />
                        </div>
                    </div>
                </Card>
            </div>
        );
    }

    const resolvedData = data || (semester ? SEMESTER_ACTIVITY[semester] : undefined) || SEMESTER_ACTIVITY['2026-fall'];
    const resolvedSemester = semester || (data ? data.id : undefined) || '2026-fall';

    const handleSelectChange = (val) => {
        onSemesterChange?.(val);
    };

    return (
        <div data-testid="home-semester-map">
            <Section title={resolvedData.heading}>
                {/* Semester select directly under heading, button-like and left-aligned */}
                <div style={{ inlineSize: 'fit-content', marginBlockEnd: 'var(--stack-md)' }}>
                    <Select
                        id="home-semester-select"
                        aria-label="Semester"
                        options={options}
                        value={resolvedSemester}
                        isSearchable={false}
                        clearable={false}
                        spacing="compact"
                        onValueChange={handleSelectChange}
                    />
                </div>

                {/* Sunken map container */}
                <Card surface="sunken" data-testid="semester-map-card">
                    <div
                        role="img"
                        aria-label={`${resolvedData.heading}, ${resolvedData.months.join(' to ')}`}
                        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}
                    >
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
                                aria-hidden="true"
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    marginInlineStart: 'var(--inline-lg)',
                                    paddingInlineEnd: 'var(--inline-sm)',
                                }}
                            >
                                {resolvedData.months.map((m) => (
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
                                    aria-hidden="true"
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
                                    {resolvedData.weeks.map((week, weekIdx) => (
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
                                                    resolvedData.todayWeekIndex === weekIdx &&
                                                    resolvedData.todayDayIndex === dayIdx;
                                                const bgColor = CELL_COLORS[level] || CELL_COLORS[0];

                                                return (
                                                    <div
                                                        key={`cell-${weekIdx}-${dayIdx}`}
                                                        aria-hidden="true"
                                                        data-testid={isToday ? 'semester-map-today' : undefined}
                                                        style={{
                                                            inlineSize: 'var(--control-sm)',
                                                            blockSize: 'var(--control-sm)',
                                                            borderRadius: 'var(--radius-sm)',
                                                            backgroundColor: bgColor,
                                                            printColorAdjust: 'exact',
                                                            border: level === 0 ? 'var(--border-width-default) solid var(--ds-border)' : undefined,
                                                            boxSizing: 'border-box',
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
                            aria-hidden="true"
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
                                    aria-hidden="true"
                                    style={{
                                        inlineSize: 'var(--icon-md)',
                                        blockSize: 'var(--icon-md)',
                                        borderRadius: 'var(--radius-sm)',
                                        backgroundColor: bg,
                                        printColorAdjust: 'exact',
                                        border: idx === 0 ? 'var(--border-width-default) solid var(--ds-border)' : undefined,
                                        boxSizing: 'border-box',
                                    }}
                                />
                            ))}
                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                More
                            </span>
                        </div>
                    </div>
                </Card>
            </Section>
        </div>
    );
};

SemesterMap.propTypes = {
    /** Status of the semester map: 'ready' or 'loading'. */
    status: PropTypes.oneOf(['ready', 'loading']),
    /** Semester activity data object. */
    data: PropTypes.shape({
        heading: PropTypes.string.isRequired,
        months: PropTypes.arrayOf(PropTypes.string).isRequired,
        weeks: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.number)).isRequired,
        todayWeekIndex: PropTypes.number,
        todayDayIndex: PropTypes.number,
    }),
    /** Controlled semester value. */
    semester: PropTypes.string,
    /** Dropdown options for semester selector. */
    options: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
    })),
    /** Called when the semester is changed. */
    onSemesterChange: PropTypes.func,
};

export default SemesterMap;
