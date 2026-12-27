import React from 'react';
import PropTypes from 'prop-types';

import { Avatar, Fieldset, Heading, Select, Tile, Card } from '@/components';
import { useWindowNarrow } from '@/lib/pageWidth';

import { ATTENDANCE_OPTIONS, ENGAGEMENT_OPTIONS } from '../fixtures.js';

export const STUDENTS_TITLE_ID = 'session-information-students';

export const attendanceId = (studentId) => `session-information-attendance-${studentId}`;
export const engagementId = (studentId) => `session-information-engagement-${studentId}`;

export const firstName = (session, studentId) => session.students.find((s) => s.id === studentId)?.firstName ?? studentId;

/** Students missing attendance, then present or late students missing engagement. */
export const attendanceGaps = (session, attendance = {}) => {
    const noAttendance = session.students.filter((s) => !attendance[s.id]?.attendance);
    const noEngagement = session.students.filter((s) => {
        const row = attendance[s.id];
        return row?.attendance && row.attendance !== 'Absent' && !row.engagement;
    });
    return { noAttendance, noEngagement };
};

/** Who is missing what, as the missing-values board names it: "attendance for Wren and engagement for Iris". */
export const missingPhrase = (session, attendance) => {
    const { noAttendance, noEngagement } = attendanceGaps(session, attendance);
    const names = (list) => list.map((s) => firstName(session, s.id)).join(', ');
    return [
        noAttendance.length ? `attendance for ${names(noAttendance)}` : '',
        noEngagement.length ? `engagement for ${names(noEngagement)}` : '',
    ].filter(Boolean).join(' and ');
};

/** The one line under the rows: "Mark attendance for Wren." */
export const attendanceMessage = (session, attendance) => {
    const phrase = missingPhrase(session, attendance);
    return phrase ? `Mark ${phrase}.` : '';
};

/** "3 present · 1 late · 1 absent", counting only marked students. */
export const attendanceCount = (session, attendance) => [['Present', 'present'], ['Late', 'late'], ['Absent', 'absent']]
    .map(([value, word]) => {
        const n = session.students.filter((s) => attendance[s.id]?.attendance === value).length;
        return n ? `${n} ${word}` : '';
    })
    .filter(Boolean)
    .join(' · ');

/** The list as the boards draw it: a blank "Select" row first, so a value can be taken back. */
export const toOptions = (values) => [{ value: '', label: 'Select' }, ...values.map((value) => ({ value, label: value }))];

export const gridColumns = {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) var(--width-1000) calc(var(--width-1000) * 1.1)',
    gap: 'var(--inline-lg)',
    alignItems: 'center',
};

/**
 * Under 768 three columns have no room: the name takes its own line, over its
 * two fields. A field too narrow for its longest value wraps onto its own line.
 */
const phoneColumns = { display: 'flex', flexWrap: 'wrap', columnGap: 'var(--inline-lg)', rowGap: 'var(--stack-sm)', alignItems: 'center' };
const wholeLine = { flexBasis: '100%' };
/** The room each field needs to show "Present" and "Partially engaged" whole. */
const attendanceRoom = { flex: '2 1 calc(var(--width-500) * 1.25)', minInlineSize: 0 };
const engagementRoom = { flex: '3 1 calc(var(--width-500) * 2.1)', minInlineSize: 0 };

/**
 * The students section on Session information: double-checks attendance and
 * engagement carried over from the session, counting present, late and absent.
 */
const SessionInfoCard = ({ session, attendance, onChange, showErrors }) => {
    const isNarrow = useWindowNarrow();
    const columns = isNarrow ? phoneColumns : gridColumns;
    const message = showErrors ? attendanceMessage(session, attendance) : '';
    const setRow = (studentId, next) => onChange({ ...attendance, [studentId]: next });

    const pickAttendance = (student, value) => {
        const row = attendance[student.id] ?? {};
        const wasOff = row.attendance === 'Absent' || !row.attendance;
        const kept = wasOff ? row.kept : row.engagement;
        if (value === 'Absent' || !value) {
            setRow(student.id, { attendance: value || null, engagement: null, kept });
            return;
        }
        // Turned on again, engagement is the tutor's own pick. With none, a student back from Absent starts from what the session recorded; a first mark leaves it blank.
        const fallback = row.attendance === 'Absent' ? (student.engagement ?? null) : null;
        setRow(student.id, { attendance: value, engagement: wasOff ? (kept ?? fallback) : row.engagement });
    };

    return (
        <Card
            data-testid="session-info-section"
            surface="default"
            header={(
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                    <Tile data-testid="session-info-icon" icon="users" size={32} />
                    <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minInlineSize: 0 }}>
                        <Heading testId="session-info-title" as="h2" size="xs" id={STUDENTS_TITLE_ID}>Students</Heading>
                        <p data-testid="session-info-count" className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                            {attendanceCount(session, attendance)}
                        </p>
                    </div>
                </div>
            )}
        >
            <Fieldset aria-labelledby={STUDENTS_TITLE_ID} error={message || undefined}>
                {/* Under 768 the headings have no columns to head: each menu keeps its own name. */}
                {isNarrow ? null : (
                    <div data-testid="session-info-columns" className="body-sm" style={{ ...columns, color: 'var(--ds-text-subtle)' }} aria-hidden="true">
                        <span>Student</span>
                        <span>Attendance</span>
                        <span>Engagement</span>
                    </div>
                )}
                {session.students.map((student) => {
                    const row = attendance[student.id] ?? {};
                    const absent = row.attendance === 'Absent';
                    const engagementOff = absent || !row.attendance;
                    return (
                        <div key={student.id} style={{ ...columns, paddingBlock: 'var(--stack-sm)' }}>
                            <span data-testid="session-info-student" style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0, ...(isNarrow ? wholeLine : null) }}>
                                <Avatar initials={student.initials} size={32} />
                                <span className="body-default" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{student.name}</span>
                            </span>
                            <div style={isNarrow ? attendanceRoom : undefined}>
                                <Select
                                    id={attendanceId(student.id)}
                                    aria-label={`Attendance for ${student.name}`}
                                    options={toOptions(ATTENDANCE_OPTIONS)}
                                    value={row.attendance ?? null}
                                    placeholder="Select"
                                    isSearchable={false}
                                    clearable={false}
                                    spacing="compact"
                                    invalid={showErrors && !row.attendance}
                                    onValueChange={(value) => pickAttendance(student, value)}
                                />
                            </div>
                            <div style={isNarrow ? engagementRoom : undefined}>
                                <Select
                                    id={engagementId(student.id)}
                                    aria-label={`Engagement for ${student.name}`}
                                    options={toOptions(ENGAGEMENT_OPTIONS)}
                                    value={engagementOff ? null : (row.engagement ?? null)}
                                    placeholder={absent ? 'Not applicable' : 'Select'}
                                    isSearchable={false}
                                    clearable={false}
                                    spacing="compact"
                                    disabled={engagementOff}
                                    invalid={showErrors && !engagementOff && !row.engagement}
                                    onValueChange={(value) => setRow(student.id, { ...row, engagement: value || null })}
                                />
                            </div>
                        </div>
                    );
                })}
            </Fieldset>
        </Card>
    );
};

SessionInfoCard.propTypes = {
    /** The session, with the `students` to mark. */
    session: PropTypes.object.isRequired,
    /** Each student’s `attendance` and `engagement`, by student id. */
    attendance: PropTypes.object.isRequired,
    /** Called with the whole attendance after a pick. */
    onChange: PropTypes.func.isRequired,
    /** Marks what is still missing. */
    showErrors: PropTypes.bool,
};

export { SessionInfoCard, SessionInfoCard as SessionInfoSection };
export default SessionInfoCard;
