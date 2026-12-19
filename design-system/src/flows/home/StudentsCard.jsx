import React from 'react';
import PropTypes from 'prop-types';

import { Avatar, EmptyState, Heading, Illustration, LinkButton, ProgressBar, Skeleton, useHeadingLevel } from '@/components';
import { Card } from '@/templates';

export const PART_PATTERNS = ['Empty', 'Overflow'];

const STUDENT_COLORS = ['blue', 'green', 'purple', 'yellow'];

/** A link Button's own padding and edge, taken back so its label, not its box, sits on the card's content edge. */
const LINK_OUTDENT = 'calc(-1 * (var(--pad-x-md) + var(--border-width-default)))';

/**
 * Centers the All students link on the title's first line. The cell is one
 * title line tall (`1lh` of the card title), so a taller link centers on that
 * line and the caption stays on the line under the title.
 */
const TITLE_LINE_LINK = {
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
    font: 'var(--heading-xs)',
    blockSize: '1lh',
    minBlockSize: 0,
    marginInlineEnd: LINK_OUTDENT,
};

/**
 * Students card: the group card in the side column of tutor Home: who is in the tutor's group and how each is doing this session.
 */
const StudentsCard = ({
    title,
    caption = 'Next session',
    isLikely = true,
    students = [],
    moreCount = 0,
    onAllStudents,
    onMoreGroup,
    onSelectStudent,
    status = 'ready',
}) => {
    const titleLevel = useHeadingLevel() + 1;
    const titleTag = `h${Math.min(6, Math.max(1, titleLevel))}`;

    if (status === 'loading') {
        return (
            <Card
                surface="sunken"
                data-testid="students-card"
                aria-busy="true"
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Skeleton shape="text" width="var(--width-1000)" height="var(--height-125)" />
                            <Skeleton shape="text" width="var(--width-500)" height="var(--height-100)" />
                        </div>
                        <Skeleton shape="rect" width="var(--width-500)" height="var(--height-125)" radius="element-radius-sm" />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        {[0, 1, 2, 3].map((i) => (
                            <Skeleton key={i} shape="rect" width="100%" height="var(--height-300)" radius="element-radius-md" />
                        ))}
                    </div>

                    <Skeleton shape="text" width="var(--width-1000)" height="var(--height-100)" />
                </div>
            </Card>
        );
    }

    const hasStudents = students && students.length > 0;

    const description = (caption || isLikely) ? (
        <span>
            {caption}
            {isLikely && (
                <>
                    {caption ? ' · ' : ''}
                    <span data-testid="likely-label">Likely</span>
                </>
            )}
        </span>
    ) : undefined;

    const header = (
        <div
            style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--card-inline-md)',
            }}
        >
            <div className="plus-template-card-heading">
                {title ? <Heading as={titleTag} size="xs">{title}</Heading> : null}
                {description ? (
                    <p className="plus-template-card-description">{description}</p>
                ) : null}
            </div>
            <div style={TITLE_LINE_LINK}>
                <LinkButton
                    appearance="link"
                    text="All students"
                    onClick={onAllStudents}
                    data-testid="all-students-link"
                />
            </div>
        </div>
    );

    return (
        <Card
            surface="sunken"
            data-testid="students-card"
            header={header}
        >
            {hasStudents ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {students.map((student, index) => {
                        const minutesPct = student.minutesGoal
                            ? Math.round((student.minutesDone / student.minutesGoal) * 100)
                            : 0;
                        const skillsPct = student.skillsGoal
                            ? Math.round((student.skillsDone / student.skillsGoal) * 100)
                            : 0;
                        const avatarColor = student.color || STUDENT_COLORS[index % STUDENT_COLORS.length];

                        return (
                            <div
                                key={student.id}
                                data-testid={`student-row-${student.id}`}
                                style={{
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: 'var(--inline-md)',
                                    minInlineSize: 0,
                                }}
                            >
                                <Avatar
                                    size={24}
                                    initials={student.initials}
                                    name={student.name}
                                    color={avatarColor}
                                />
                                <div
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: 'var(--stack-sm)',
                                        flex: 1,
                                        minInlineSize: 0,
                                    }}
                                >
                                    <div
                                        style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            minInlineSize: 0,
                                        }}
                                    >
                                        <span
                                            style={{
                                                font: 'var(--body-default)',
                                                letterSpacing: 'var(--body-default-tracking)',
                                                fontWeight: 'var(--type-weight-medium)',
                                                color: 'var(--ds-text)',
                                            }}
                                        >
                                            {student.name}
                                        </span>
                                        {student.note && (
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    letterSpacing: 'var(--body-sm-tracking)',
                                                    color: 'var(--ds-text-subtle)',
                                                }}
                                            >
                                                {student.note}
                                            </span>
                                        )}
                                    </div>

                                    <div
                                        style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(2, 1fr)',
                                            gap: 'var(--inline-md)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    letterSpacing: 'var(--body-sm-tracking)',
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
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                            <span
                                                style={{
                                                    font: 'var(--body-sm)',
                                                    letterSpacing: 'var(--body-sm-tracking)',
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
                            </div>
                        );
                    })}

                    {moreCount > 0 && (
                        <div style={{ marginInlineStart: LINK_OUTDENT }}>
                            <LinkButton
                                appearance="link"
                                text={`+${moreCount} more in this group`}
                                onClick={onMoreGroup}
                                data-testid="students-more-link"
                            />
                        </div>
                    )}
                </div>
            ) : (
                <EmptyState
                    spacing="compact"
                    image={<Illustration scene="add-students" size={160} />}
                    header="No students with you yet"
                    description="Your lead tutor assigns students when the session starts."
                />
            )}
        </Card>
    );
};

StudentsCard.propTypes = {
    /** Status of the students card: 'ready' or 'loading'. */
    status: PropTypes.oneOf(['ready', 'loading']),
    /** Card heading text. */
    title: PropTypes.string,
    /** Caption text under title. */
    caption: PropTypes.string,
    /** Whether Likely label appears beside caption. */
    isLikely: PropTypes.bool,
    /** Array of student objects. */
    students: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        initials: PropTypes.string,
        name: PropTypes.string.isRequired,
        note: PropTypes.string,
        color: PropTypes.string,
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
