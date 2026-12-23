import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    ButtonItem,
    DynamicTable,
    EmptyState,
    IconButton,
    Illustration,
    Skeleton,
    StatusTag,
    VisuallyHidden,
    Table,
} from '@/components';

import { useWindowNarrow } from '@/lib/pageWidth';

import { ReviewChange, ReviewDecision, ReviewHeader, ReviewName, ReviewReason } from '../../shared/agentReview/AgentReview.jsx';
import { ATTENDANCE_OPTIONS, ENGAGEMENT_OPTIONS, GOAL_STATUSES } from '../fixtures.js';
import { TipTag } from '@/flows/shared/describedControls.jsx';
import { ATTENDANCE_TONE, withAttendance } from './attendanceReview.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Loading', 'Errors'];

/** Each recorded value's tone; "Not set" is neutral. */
const TONE = {
    ...ATTENDANCE_TONE,
    'Fully engaged': 'success',
    'Partially engaged': 'warning',
    'Not engaged': 'danger',
};

/** Checked is done (success); every other goal status is due (warning). The student pop-up's header uses it too. */
export const goalTone = (status) => (status === 'Checked' ? 'success' : 'warning');

const NOT_SET = 'Not set';

// Every column but Student sets a width, so the name takes the room left. The two tag columns fit their widest tag and its caret ("Partially engaged"; "Present", "Absent").
const WIDTH = {
    attendance: 'calc(var(--width-1000) * 0.75)',
    engagement: 'var(--width-1000)',
    goals: 'calc(var(--width-1000) * 0.9)',
    action: 'var(--control-md)',
};

const HEAD = {
    cells: [
        { key: 'student', content: 'Student' },
        { key: 'attendance', content: 'Attendance', width: WIDTH.attendance },
        { key: 'engagement', content: 'Engagement', width: WIDTH.engagement },
        { key: 'goals', content: 'Goals', width: WIDTH.goals },
        { key: 'action', content: 'Notes and goals', isLabelHidden: true, width: WIDTH.action },
    ],
};

const changeAndWhy = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-sm)', paddingBlock: 'var(--stack-md)' };

/** While an agent's changes are reviewed here, the reason and the two buttons take the place of Engagement, Goals and the row action. */
const REVIEW_HEAD = {
    cells: [
        { key: 'student', content: 'Student', width: 'calc(var(--width-1000) * 1.25)' },
        { key: 'attendance', content: 'Attendance', width: 'calc(var(--width-1000) * 1.4)' },
        { key: 'why', content: 'Why', minWidth: 'var(--width-1000)' },
        { key: 'decision', content: 'Keep or undo', isLabelHidden: true, width: 'var(--width-500)' },
    ],
};

/** Where a page is as narrow as its screen, the reason sits under the change and the avatar drops out, so Keep and Undo stay in view beside them. */
const REVIEW_HEAD_NARROW = {
    cells: [
        { ...REVIEW_HEAD.cells[0], width: 'calc(var(--width-1000) * 0.6)' },
        { key: 'attendance', content: 'Attendance and why', minWidth: 'calc(var(--width-1000) * 0.9)' },
        REVIEW_HEAD.cells[3],
    ],
};

const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)', minWidth: 0, maxWidth: '100%' };
const truncate = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 };
const nameAndTag = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 'var(--inline-md)', rowGap: 'var(--stack-sm)', minWidth: 0 };

/**
 * A field's StatusTag menu: the value in its tone, or "Not set", opening the
 * field's choices, each drawn as the tag it stands for.
 */
const FieldMenu = ({ field, student, value, options, disabled = false, onPick, cell, confirmFor }) => (
    <StatusTag
        appearance={TONE[value] ?? 'neutral'}
        aria-label={`${field} for ${student.name}: ${value ?? NOT_SET}`}
        disabled={disabled}
        data-cell={cell}
        menu={options.map((option) => (
            <ButtonItem key={option} isSelected={option === value} onClick={() => onPick(option)} data-agent-confirm={confirmFor?.(option)}>
                <StatusTag appearance={TONE[option]}>{option}</StatusTag>
            </ButtonItem>
        ))}
    >
        {value ?? NOT_SET}
    </StatusTag>
);

FieldMenu.propTypes = {
    field: PropTypes.string.isRequired,
    student: PropTypes.shape({ name: PropTypes.string.isRequired }).isRequired,
    value: PropTypes.string,
    options: PropTypes.arrayOf(PropTypes.string).isRequired,
    disabled: PropTypes.bool,
    onPick: PropTypes.func.isRequired,
    cell: PropTypes.string.isRequired,
    /** What picking a value does, where only a person may let an agent do it. */
    confirmFor: PropTypes.func,
};

/** What changing attendance does to what is already recorded for this session. */
const attendanceConfirm = (student, { attendance, engagement }, value) => {
    if (value === 'Absent' && engagement) return `Marks ${student.name} ${value}\nClears “${engagement}” from engagement`;
    if (attendance && attendance !== value) return `Marks ${student.name} ${value}\nReplaces “${attendance}”`;
    return `Marks ${student.name} ${value}\nAdds it to this session’s record`;
};

const Attendance = ({ student, row, onRecord }) => (
    <FieldMenu
        field="Attendance"
        cell="attendance"
        student={student}
        value={row.attendance}
        options={ATTENDANCE_OPTIONS}
        onPick={(value) => onRecord?.(student.id, withAttendance(row, value))}
        confirmFor={(value) => attendanceConfirm(student, row, value)}
    />
);

Attendance.propTypes = {
    student: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired }).isRequired,
    row: PropTypes.shape({ attendance: PropTypes.string }).isRequired,
    onRecord: PropTypes.func,
};

/** A student's row while an agent's changes are reviewed: the old value, still theirs to change, the new one, why, and Keep and Undo. */
const reviewRow = (student, row, { onRecord, review, isNarrow }) => {
    const change = review.changes.find((each) => each.record === student.id);
    const isLeft = change?.state === 'open';
    const attendance = <Attendance student={student} row={row} onRecord={onRecord} />;
    const value = change ? <ReviewChange review={review} change={change} current={attendance} /> : attendance;
    const why = change && review.reasonOf(change) ? <ReviewReason review={review} change={change} /> : null;
    return {
        key: student.id,
        cells: [
            {
                key: 'student',
                content: (
                    <span style={inline} data-cell="student">
                        {!isNarrow && <Avatar initials={student.initials} size={32} color={student.color} />}
                        {change ? <ReviewName review={review} change={change} className="body-default" /> : <span className="body-default">{student.name}</span>}
                    </span>
                ),
            },
            ...(isNarrow
                ? [{ key: 'attendance', content: <span style={changeAndWhy}>{value}{why}</span> }]
                : [{ key: 'attendance', content: value }, { key: 'why', content: why }]),
            { key: 'decision', align: 'end', content: isLeft ? <ReviewDecision review={review} change={change} /> : null },
        ],
    };
};

/** The students with a change that needs a look first, then the rest in their own order. */
const inReviewOrder = (students, { changes }) => {
    const needsLook = (student) => changes.some((change) => change.record === student.id && change.needsLook);
    return [...students.filter(needsLook), ...students.filter((student) => !needsLook(student))];
};

/**
 * A student's row: avatar and full name (with its roster tag, when it has
 * one, which says more on hover and focus), attendance, engagement, goal status
 * and the Notes and goals button. Engagement waits for attendance and drops
 * out for an absent student; the goal tag and the button always stay.
 */
const studentRow = (student, row, { onRecord, onOpenStudent }) => {
    const { attendance = null, engagement = null } = row;
    const absent = attendance === 'Absent';
    return {
        key: student.id,
        cells: [
            {
                key: 'student',
                content: (
                    <span style={inline} data-cell="student">
                        <Avatar initials={student.initials} size={32} color={student.color} />
                        {student.tag ? (
                            // With a roster tag the name stays whole: the tag drops under it when the column is narrow.
                            <span style={nameAndTag}>
                                <span className="body-default">{student.name}</span>
                                <span data-roster-tag={student.id}>
                                    <TipTag id={`${student.id}-roster-tag`} tip={student.tag.tip} appearance={student.tag.appearance}>{student.tag.text}</TipTag>
                                </span>
                            </span>
                        ) : <span className="body-default" style={truncate}>{student.name}</span>}
                    </span>
                ),
            },
            {
                key: 'attendance',
                content: <Attendance student={student} row={row} onRecord={onRecord} />,
            },
            {
                key: 'engagement',
                content: absent ? null : (
                    <FieldMenu
                        field="Engagement"
                        cell="engagement"
                        student={student}
                        value={engagement}
                        options={ENGAGEMENT_OPTIONS}
                        disabled={!attendance}
                        onPick={(value) => onRecord?.(student.id, { attendance, engagement: value })}
                    />
                ),
            },
            {
                key: 'goals',
                content: student.goalStatus
                    ? <StatusTag appearance={goalTone(student.goalStatus)} data-cell="goals">{student.goalStatus}</StatusTag>
                    : null,
            },
            {
                key: 'action',
                align: 'end',
                content: (
                    <IconButton
                        icon="pen-to-square"
                        label={`Notes and goals, ${student.name}`}
                        tooltip="Notes and goals"
                        appearance="subtle"
                        spacing="compact"
                        onClick={() => onOpenStudent?.(student)}
                    />
                ),
            },
        ],
    };
};

/** The rows drawn while students load: a bar in each cell, nothing to press. */
const SKELETON_ROWS = Array.from({ length: 5 }, (_, index) => ({
    key: `loading-${index}`,
    cells: [
        {
            key: 'student',
            content: (
                <span style={inline}>
                    <Skeleton shape="circle" width="var(--control-md)" />
                    <Skeleton shape="text" width="var(--width-1000)" />
                </span>
            ),
        },
        { key: 'attendance', content: <Skeleton shape="text" width="var(--width-500)" /> },
        { key: 'engagement', content: <Skeleton shape="text" width="var(--width-500)" /> },
        { key: 'goals', content: <Skeleton shape="text" width="var(--width-500)" /> },
        { key: 'action', content: null },
    ],
}));

/** What is recorded for one student: attendance, and engagement once attendance is set (none when absent). */
export const recordedShape = PropTypes.shape({
    attendance: PropTypes.oneOf(ATTENDANCE_OPTIONS),
    engagement: PropTypes.oneOf(ENGAGEMENT_OPTIONS),
});

/** The load error, drawn across the whole table under the head row, and announced as it appears. */
const LoadError = ({ onRetry }) => (
    <EmptyState
        role="alert"
        spacing="compact"
        image={<Illustration scene="couldnt-load" size={160} />}
        header="Could not load students for this session"
        description="Try again, or reload the page."
        primaryAction={<Button appearance="primary" text="Try again" onClick={() => onRetry?.()} />}
    />
);

LoadError.propTypes = { onRetry: PropTypes.func };

/** What the status beside the list says: loading, then loaded once it has been loading; nothing for a list that opens loaded. */
const useLoadStatus = (isLoading) => {
    const [hasLoaded, setHasLoaded] = useState(false);
    const [wasLoading, setWasLoading] = useState(isLoading);
    if (isLoading !== wasLoading) {
        setWasLoading(isLoading);
        if (!isLoading) setHasLoaded(true);
    }
    if (isLoading) return 'Loading students…';
    return hasLoaded ? 'Students loaded' : '';
};

/**
 * The Students list in Work with students: one row per student to mark
 * attendance and engagement, with each student's goal status and the Notes
 * and goals button. Attendance comes first; engagement stays disabled until
 * it is set and is empty for an absent student. The list keeps the session's
 * fixed order: no sorting, selection, search or pages. Its "Students" heading
 * is hidden, since the page title says enough. The Student column stays put
 * when the table is too narrow and scrolls sideways. An agent's changes to
 * this list are reviewed in its own rows, through `review`.
 */
const StudentTable = ({
    students = [],
    recorded = {},
    status = 'ready',
    onRecord,
    onOpenStudent,
    onRetry,
    review,
}) => {
    const isLoading = status === 'loading';
    const inTable = status === 'ready' && review?.view === 'table';
    const isReviewing = inTable && review.isReviewing;
    const isNarrow = useWindowNarrow();
    const loadStatus = useLoadStatus(isLoading);
    const reviewHead = isReviewing ? (isNarrow ? REVIEW_HEAD_NARROW : REVIEW_HEAD) : null;
    let rows = [];
    if (isLoading) rows = SKELETON_ROWS;
    else if (isReviewing) rows = inReviewOrder(students, review).map((s) => reviewRow(s, recorded[s.id] ?? {}, { onRecord, review, isNarrow }));
    else if (status === 'ready') rows = students.map((s) => studentRow(s, recorded[s.id] ?? {}, { onRecord, onOpenStudent }));

    return (
        <>
            {/* The busy list's status sits beside it, not inside it, so it is read while the list is busy. */}
            <VisuallyHidden role="status">{loadStatus}</VisuallyHidden>
            {inTable && <ReviewHeader review={review} />}
            {/* Focus comes here when the review closes with it inside. */}
            <div {...(review && { ref: review.refFor('page'), tabIndex: -1, role: 'group', 'aria-label': 'Students', className: 'plus-agent-review-page' })}>
                <Table data-testid="student-rows" title="Students" isTitleHidden aria-busy={isLoading ? 'true' : undefined}>
                    <DynamicTable
                        label="Students"
                        head={reviewHead ?? HEAD}
                        wrap={isReviewing}
                        className={isReviewing && isNarrow ? 'plus-agent-review-table--narrow' : undefined}
                        rows={rows}
                        isFrozen
                        state={status === 'error' ? 'error' : undefined}
                        emptyView={(
                            <EmptyState
                                spacing="compact"
                                header="No students are assigned to you yet"
                                description="Your lead assigns them before the session, and they appear here with attendance, goals and notes."
                            />
                        )}
                        errorView={<LoadError onRetry={onRetry} />}
                    />
                </Table>
            </div>
        </>
    );
};

const studentShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    initials: PropTypes.string.isRequired,
    color: PropTypes.string,
    goalStatus: PropTypes.oneOf(GOAL_STATUSES),
    /** A tag beside the name, such as Added today or Move pending: `{ text, appearance, tip }`, the tip its tooltip and description. */
    tag: PropTypes.shape({
        text: PropTypes.string.isRequired,
        appearance: PropTypes.string,
        tip: PropTypes.string.isRequired,
    }),
});

StudentTable.propTypes = {
    /** The session's roster, in its fixed order: `{ id, name, initials, color, goalStatus, tag }` each. */
    students: PropTypes.arrayOf(studentShape),
    /** What is recorded so far, by student id: `{ attendance, engagement }`; a student left out is not set. */
    recorded: PropTypes.objectOf(recordedShape),
    /** `ready`, or `loading` (placeholder rows) or `error` (the message with Try again) under the column heads. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called with a student's id and their new `{ attendance, engagement }` when the tutor picks a value. */
    onRecord: PropTypes.func,
    /** Notes and goals: called with the student. */
    onOpenStudent: PropTypes.func,
    /** Try again, when the students did not load. */
    onRetry: PropTypes.func,
    /** An agent's changes to review, from `useAgentReview`. Drawn here only when every one is a row of this table. */
    review: PropTypes.shape({ view: PropTypes.oneOf(['table', 'list']), isReviewing: PropTypes.bool }),
};

export { StudentTable, StudentTable as StudentRows };
export default StudentTable;
