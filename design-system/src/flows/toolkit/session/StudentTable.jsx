import React, { useLayoutEffect, useRef, useState } from 'react';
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

import { ATTENDANCE_OPTIONS, ENGAGEMENT_OPTIONS, GOAL_STATUSES } from '../fixtures.js';
import { TipTag } from '@/flows/shared/describedControls.jsx';
import { borrowFocus } from '@/lib/focusable';
import './StudentTable.scss';

/** Each attendance value's tone; "Not set" is neutral. */
export const ATTENDANCE_TONE = { Present: 'success', Late: 'warning', Absent: 'danger' };

/** The student's record with this attendance. An absent student has no engagement; marked again after Absent, engagement starts over. */
export const withAttendance = ({ attendance = null, engagement = null, helped }, value) => ({
    ...(helped && value !== 'Absent' ? { helped } : null),
    attendance: value,
    engagement: value === 'Absent' || attendance === 'Absent' ? null : engagement,
});

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Loading', 'Errors'];

/** Each recorded value's tone; "Not set" is neutral. */
const TONE = {
    ...ATTENDANCE_TONE,
    'Fully engaged': 'success',
    'Partially engaged': 'warning',
    'Not engaged': 'danger',
    Helped: 'success',
};

/** Checked is done (success); every other goal status is due (warning). The student pop-up's header uses it too. */
export const goalTone = (status) => (status === 'Checked' ? 'success' : 'warning');

const NOT_SET = 'Not set';

/** What the Goals column offers a student who is not part of goal setting. */
export const GOAL_EXEMPT = 'Goal-exempt';
export const HELPED = 'Helped';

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

const inline = { display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)', minWidth: 0, maxWidth: '100%' };
// The box clips at its padding edge, so it reaches past the name by the ring of
// a name that is a link and takes the same back as margin: nothing moves.
const ringRoom = 'calc(var(--focus-ring-width) + var(--focus-ring-offset))';
const truncate = { padding: ringRoom, margin: `calc(-1 * ${ringRoom})`, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 };
const nameAndTag = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 'var(--inline-md)', rowGap: 'var(--stack-sm)', minWidth: 0 };

/**
 * A field's StatusTag menu: the value in its tone, or "Not set", opening the
 * field's choices, each drawn as the tag it stands for.
 */
export const FieldMenu = ({ field, student, value, options, disabled = false, onPick, cell, confirmFor }) => (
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

/**
 * A student's row: avatar and full name (with its roster tag, when it has
 * one, which says more on hover and focus), attendance, engagement, goal status
 * and the Notes and goals button. Engagement waits for attendance and drops
 * out for an absent student; the goal tag and the button always stay.
 */
const studentRow = (student, row, { onRecord, onOpenStudent }) => {
    const { attendance = null, engagement = null } = row;
    const absent = attendance === 'Absent';
    // The name opens the student, as the pencil at the row's end does.
    const name = <Button appearance="link" text={student.name} onClick={() => onOpenStudent?.(student)} />;
    return {
        key: student.id,
        cells: [
            {
                key: 'student',
                content: (
                    <span style={inline} data-cell="student">
                        <Avatar initials={student.initials} size={32} />
                        {student.tag ? (
                            // With a roster tag the name stays whole: the tag drops under it when the column is narrow.
                            <span style={nameAndTag}>
                                <span data-student-name>{name}</span>
                                <span data-roster-tag={student.id}>
                                    <TipTag id={`${student.id}-roster-tag`} tip={student.tag.tip} appearance={student.tag.appearance}>{student.tag.text}</TipTag>
                                </span>
                            </span>
                        ) : <span style={truncate} data-student-name>{name}</span>}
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
                        onPick={(value) => onRecord?.(student.id, { ...row, attendance, engagement: value })}
                    />
                ),
            },
            {
                key: 'goals',
                content: student.goalExempt ? (
                    <FieldMenu
                        field="Help"
                        cell="goals"
                        student={student}
                        value={row.helped ? HELPED : GOAL_EXEMPT}
                        options={[GOAL_EXEMPT, HELPED]}
                        disabled={absent}
                        onPick={(value) => onRecord?.(student.id, { ...row, helped: value === HELPED })}
                    />
                ) : student.goalStatus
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
                        data-student-action={student.id}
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
    /** For a goal-exempt student: whether the tutor marked them helped today. */
    helped: PropTypes.bool,
});

/** The load error, drawn across the whole table under the head row, and announced as it appears. */
const LoadError = ({ onRetry }) => {
    const action = useRef(null);
    useLayoutEffect(() => {
        const node = action.current;
        // Runs before the message is taken out. Focus on its button stays with the list.
        return () => {
            if (node?.contains(document.activeElement)) borrowFocus(node.closest('table')).focus({ preventScroll: true });
        };
    }, []);
    return (
        <EmptyState
            role="alert"
            spacing="compact"
            image={<Illustration scene="couldnt-load" size={160} />}
            header="Students for this session didn’t load"
            description="Try again, or reload the page."
            primaryAction={(
                <span ref={action} style={{ display: 'contents' }}>
                    <Button appearance="primary" text="Try again" onClick={() => onRetry?.()} />
                </span>
            )}
        />
    );
};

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

const NO_STUDENTS = {
    header: 'No students are assigned to you yet',
    description: 'Your lead assigns them before the session, and they appear here with attendance, goals and notes.',
};

/**
 * The Students list in Work with students: one row per student to mark
 * attendance and engagement, with each student's goal status and the Notes
 * and goals button. Attendance comes first; engagement stays disabled until
 * it is set and is empty for an absent student. A student who is not part of
 * goal setting shows Goal-exempt there, a menu to mark them Helped. The list keeps the session's
 * fixed order: no sorting, selection, search or pages. Its "Students" heading
 * is hidden, since the page title says enough. The Student column stays put
 * when the table is too narrow and scrolls sideways.
 */
const StudentTable = ({
    students = [],
    recorded = {},
    status = 'ready',
    onRecord,
    onOpenStudent,
    onRetry,
    empty = NO_STUDENTS,
}) => {
    const isLoading = status === 'loading';
    const loadStatus = useLoadStatus(isLoading);
    let rows = [];
    if (isLoading) rows = SKELETON_ROWS;
    else if (status === 'ready') rows = students.map((s) => studentRow(s, recorded[s.id] ?? {}, { onRecord, onOpenStudent }));

    return (
        <>
            {/* The busy list's status sits beside it, not inside it, so it is read while the list is busy. */}
            <VisuallyHidden role="status">{loadStatus}</VisuallyHidden>
            <Table className="plus-student-rows" data-testid="student-rows" title="Students" isTitleHidden aria-busy={isLoading ? 'true' : undefined}>
                <DynamicTable
                    label="Students"
                    head={HEAD}
                    rows={rows}
                    isFrozen
                    state={status === 'error' ? 'error' : undefined}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            header={empty.header}
                            description={empty.description}
                        />
                    )}
                    errorView={<LoadError onRetry={onRetry} />}
                />
            </Table>
        </>
    );
};

const studentShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    initials: PropTypes.string.isRequired,
    goalStatus: PropTypes.oneOf(GOAL_STATUSES),
    /** Whether the student is not part of goal setting: Goals then holds Goal-exempt or Helped, for the tutor to mark. */
    goalExempt: PropTypes.bool,
    /** A tag beside the name, such as Added today or Move pending: `{ text, appearance, tip }`, the tip its tooltip and description. */
    tag: PropTypes.shape({
        text: PropTypes.string.isRequired,
        appearance: PropTypes.string,
        tip: PropTypes.string.isRequired,
    }),
});

StudentTable.propTypes = {
    /** The session's roster, in its fixed order: `{ id, name, initials, goalStatus, tag }` each. */
    students: PropTypes.arrayOf(studentShape),
    /** What is recorded so far, by student id: `{ attendance, engagement, helped }`; a student left out is not set. */
    recorded: PropTypes.objectOf(recordedShape),
    /** `ready`, or `loading` (placeholder rows) or `error` (the message with Try again) under the column heads. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called with a student's id and their new `{ attendance, engagement }` when the tutor picks a value. */
    onRecord: PropTypes.func,
    /** Notes and goals: called with the student. */
    onOpenStudent: PropTypes.func,
    /** Try again, when the students did not load. */
    onRetry: PropTypes.func,
    /** What the empty list says; by default, that the lead assigns students. */
    empty: PropTypes.shape({ header: PropTypes.string.isRequired, description: PropTypes.string.isRequired }),
};

export { StudentTable, StudentTable as StudentRows };
export default StudentTable;
