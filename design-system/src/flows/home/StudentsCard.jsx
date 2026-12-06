import React from 'react';
import PropTypes from 'prop-types';

import { Avatar, EmptyState, Heading, LinkButton, ProgressBar, Tooltip } from '@/components';
import { Card } from '@/templates';
import { DEFAULT_STUDENTS } from './fixtures.js';

export const PART_PATTERNS = ['Indicators', 'Navigation'];

/**
 * Students card: the group card in the side column of tutor Home: who is in the tutor's group and how each is doing this session.
 */
const StudentsCard = ({
    title = '6 students in your group',
    caption = 'Next session',
    isLikely = true,
    students = DEFAULT_STUDENTS,
    moreCount = 2,
    onAllStudents,
    onMoreGroup,
    onSelectStudent,
}) => {
    const hasStudents = students && students.length > 0;

    return (
        <Card surface="raised" data-testid="students-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                {/* Header */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 'var(--inline-md)',
                    }}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <Heading as="h2" size="xs">
                            {title}
                        </Heading>
                        <span
                            style={{
                                font: 'var(--body-sm)',
                                color: 'var(--ds-text-subtle)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--inline-sm)',
                            }}
                        >
                            {caption}
                            {isLikely && (
                                <>
                                    {' · '}
                                    <Tooltip text="Says the group comes from past pairings and is set when the session starts">
                                        <span
                                            tabIndex={0}
                                            style={{
                                                cursor: 'help',
                                                borderBlockEnd: 'var(--border-width-default) dotted var(--ds-border)',
                                            }}
                                        >
                                            Likely
                                        </span>
                                    </Tooltip>
                                </>
                            )}
                        </span>
                    </div>
                    <LinkButton
                        appearance="link"
                        href="#"
                        text="All students"
                        onClick={(e) => {
                            e.preventDefault();
                            onAllStudents?.();
                        }}
                    />
                </div>

                {/* List or Empty State */}
                {hasStudents ? (
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {students.map((student, index) => {
                            const minutesPct = student.minutesGoal
                                ? Math.round((student.minutesDone / student.minutesGoal) * 100)
                                : 0;
                            const skillsPct = student.skillsGoal
                                ? Math.round((student.skillsDone / student.skillsGoal) * 100)
                                : 0;

                            return (
                                <div
                                    key={student.id}
                                    data-testid={`student-row-${student.id}`}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: 'var(--inline-md)',
                                        paddingBlock: 'var(--stack-md)',
                                        borderBlockEnd: index < students.length - 1
                                            ? 'var(--border-width-default) solid var(--ds-border)'
                                            : 'none',
                                    }}
                                >
                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--inline-md)',
                                            minInlineSize: 0,
                                            flex: '1 1 auto',
                                        }}
                                    >
                                        <Avatar
                                            size={24}
                                            initials={student.initials}
                                            name={student.name}
                                        />
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                minInlineSize: 0,
                                            }}
                                        >
                                            <LinkButton
                                                appearance="link"
                                                href="#"
                                                text={student.name}
                                                style={{
                                                    font: 'var(--body-default)',
                                                    fontWeight: 'var(--type-weight-medium)',
                                                    color: 'var(--ds-text)',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                    padding: 0,
                                                    textAlign: 'start',
                                                }}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    onSelectStudent?.(student);
                                                }}
                                            />
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {student.note}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Progress Meters */}
                                    <div
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--inline-md)',
                                            flexShrink: 0,
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 'var(--stack-sm)',
                                                inlineSize: 'var(--width-1000)',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {`${student.minutesDone} of ${student.minutesGoal} min`}
                                            </span>
                                            <ProgressBar
                                                value={minutesPct}
                                                ariaLabel={`${student.minutesDone} of ${student.minutesGoal} min`}
                                            />
                                        </div>

                                        <div
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: 'var(--stack-sm)',
                                                inlineSize: 'var(--width-1000)',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    color: 'var(--ds-text-subtle)',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {`${student.skillsDone} of ${student.skillsGoal} skills`}
                                            </span>
                                            <ProgressBar
                                                value={skillsPct}
                                                ariaLabel={`${student.skillsDone} of ${student.skillsGoal} skills`}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {moreCount > 0 && (
                            <div style={{ paddingBlockStart: 'var(--stack-md)' }}>
                                <LinkButton
                                    appearance="link"
                                    href="#"
                                    text={`+${moreCount} more in this group`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        onMoreGroup?.();
                                    }}
                                />
                            </div>
                        )}
                    </div>
                ) : (
                    <EmptyState
                        spacing="compact"
                        header="No students with you yet"
                        description="Your lead tutor assigns students when the session starts."
                    />
                )}
            </div>
        </Card>
    );
};

StudentsCard.propTypes = {
    /** Card heading text. */
    title: PropTypes.string,
    /** Caption text under title. */
    caption: PropTypes.string,
    /** Whether Likely label with tooltip appears beside caption. */
    isLikely: PropTypes.bool,
    /** Array of student objects. */
    students: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        initials: PropTypes.string,
        name: PropTypes.string.isRequired,
        note: PropTypes.string,
        minutesDone: PropTypes.number,
        minutesGoal: PropTypes.number,
        skillsDone: PropTypes.number,
        skillsGoal: PropTypes.number,
    })),
    /** Count of additional students in this group. */
    moreCount: PropTypes.number,
    /** Called when All students is clicked. */
    onAllStudents: PropTypes.func,
    /** Called when +N more in this group is clicked. */
    onMoreGroup: PropTypes.func,
    /** Called when a student row is clicked. */
    onSelectStudent: PropTypes.func,
};

export default StudentsCard;
