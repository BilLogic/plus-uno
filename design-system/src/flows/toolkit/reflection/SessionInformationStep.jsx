import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Avatar, Fieldset, FileItem, FileUpload, Heading, Icon, Select, Tile, Toggle } from '@/components';
import { Card } from '@/templates';

import { ATTENDANCE_OPTIONS, ENGAGEMENT_OPTIONS } from '../fixtures.js';
import { SESSION_INFORMATION_FIXTURES } from './SessionInformationStep.fixtures.js';

/**
 * Step 1, Session information: the tutor verifies the carried-over attendance
 * and engagement and adds the Zoom recording. The step contract is in
 * `steps.js`.
 *
 * The recording's answer is `{ state, percent }`. `state` is `none` (nothing
 * added), `uploading`, `failed` (one file stopped), `uploaded` or
 * `not-recorded` (the tutor said there is no recording); `percent` is the
 * overall upload percent. Uploading, uploaded and not recorded let the tutor
 * go on: uploads finish while they answer the rest.
 */

const { upload: UPLOAD, avatarColors: AVATAR_COLORS } = SESSION_INFORMATION_FIXTURES;

/** The recording states that let the tutor go on. */
const RECORDING_RESOLVED = ['uploading', 'uploaded', 'not-recorded'];

/** The DOM id of the recording's file field, where its gap's link moves focus. */
const RECORDING_FIELD_ID = 'session-information-recording';
const RECORDING_TITLE_ID = 'session-information-recording-title';
const STUDENTS_TITLE_ID = 'session-information-students';

const attendanceId = (studentId) => `session-information-attendance-${studentId}`;
const engagementId = (studentId) => `session-information-engagement-${studentId}`;

const firstName = (session, studentId) => session.students.find((s) => s.id === studentId)?.firstName ?? studentId;

/** Students missing attendance, then present or late students missing engagement. */
const attendanceGaps = (session, attendance = {}) => {
    const noAttendance = session.students.filter((s) => !attendance[s.id]?.attendance);
    const noEngagement = session.students.filter((s) => {
        const row = attendance[s.id];
        return row?.attendance && row.attendance !== 'Absent' && !row.engagement;
    });
    return { noAttendance, noEngagement };
};

/** Who is missing what, as the missing-values board names it: "attendance for Wren and engagement for Iris". */
const missingPhrase = (session, attendance) => {
    const { noAttendance, noEngagement } = attendanceGaps(session, attendance);
    const names = (list) => list.map((s) => firstName(session, s.id)).join(', ');
    return [
        noAttendance.length ? `attendance for ${names(noAttendance)}` : '',
        noEngagement.length ? `engagement for ${names(noEngagement)}` : '',
    ].filter(Boolean).join(' and ');
};

/** The one line under the rows: "Mark attendance for Wren." */
const attendanceMessage = (session, attendance) => {
    const phrase = missingPhrase(session, attendance);
    return phrase ? `Mark ${phrase}.` : '';
};

const recordingMessage = (state) => (state === 'failed'
    ? "The recording didn't upload. Retry it to continue."
    : 'Add the Zoom folder, or say you did not record.');

/** "3 present · 1 late · 1 absent", counting only marked students. */
const attendanceCount = (session, attendance) => [['Present', 'present'], ['Late', 'late'], ['Absent', 'absent']]
    .map(([value, word]) => {
        const n = session.students.filter((s) => attendance[s.id]?.attendance === value).length;
        return n ? `${n} ${word}` : '';
    })
    .filter(Boolean)
    .join(' · ');

/** A section's header: its icon in a Tile, the title and the line under it, and a check once the section is done. */
const SectionHead = ({ icon, title, titleId, line, done = false }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
        <Tile icon={icon} size={32} />
        <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minInlineSize: 0 }}>
            <Heading as="h2" size="xs" id={titleId}>{title}</Heading>
            <p className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{line}</p>
        </div>
        {done ? <Icon name="circle-check" iconStyle="solid" color="success" label="Uploaded" /> : null}
    </div>
);

SectionHead.propTypes = {
    icon: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    titleId: PropTypes.string,
    line: PropTypes.node,
    done: PropTypes.bool,
};

/** The list as the boards draw it: a blank "Select" row first, so a value can be taken back. */
const toOptions = (values) => [{ value: '', label: 'Select' }, ...values.map((value) => ({ value, label: value }))];

const gridColumns = {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) var(--width-1000) var(--width-1000)',
    gap: 'var(--inline-lg)',
    alignItems: 'center',
};

/** Students: each student's attendance and engagement, carried over from the session and correctable here. */
const AttendanceSection = ({ session, attendance, onChange, showErrors }) => {
    const message = showErrors ? attendanceMessage(session, attendance) : '';
    const setRow = (studentId, next) => onChange({ ...attendance, [studentId]: next });

    const pickAttendance = (student, value) => {
        const row = attendance[student.id] ?? {};
        if (value === 'Absent') {
            setRow(student.id, { attendance: value, engagement: null });
            return;
        }
        // Back from Absent, engagement starts again from what the session recorded; a first mark leaves it blank.
        const engagement = row.attendance === 'Absent' ? (student.engagement ?? null) : row.engagement;
        setRow(student.id, { attendance: value || null, engagement: value ? engagement : null });
    };

    return (
        <Card surface="default" header={<SectionHead icon="users" title="Students" titleId={STUDENTS_TITLE_ID} line={attendanceCount(session, attendance)} />}>
            <Fieldset aria-labelledby={STUDENTS_TITLE_ID} error={message || undefined}>
                <div className="body-sm" style={{ ...gridColumns, color: 'var(--ds-text-subtle)' }} aria-hidden="true">
                    <span>Student</span>
                    <span>Attendance</span>
                    <span>Engagement</span>
                </div>
                {session.students.map((student) => {
                    const row = attendance[student.id] ?? {};
                    const absent = row.attendance === 'Absent';
                    const engagementOff = absent || !row.attendance;
                    return (
                        <div key={student.id} style={{ ...gridColumns, paddingBlock: 'var(--stack-sm)' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                <Avatar initials={student.initials} size={32} color={AVATAR_COLORS[student.id]} />
                                <span className="body-default" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{student.name}</span>
                            </span>
                            <Select
                                id={attendanceId(student.id)}
                                aria-label={`Attendance for ${student.name}`}
                                options={toOptions(ATTENDANCE_OPTIONS)}
                                value={row.attendance ?? null}
                                placeholder="Select"
                                isSearchable={false}
                                clearable={false}
                                spacing="compact"
                                isInvalid={showErrors && !row.attendance}
                                onChange={(value) => pickAttendance(student, value)}
                            />
                            <Select
                                id={engagementId(student.id)}
                                aria-label={`Engagement for ${student.name}`}
                                options={toOptions(ENGAGEMENT_OPTIONS)}
                                value={engagementOff ? null : (row.engagement ?? null)}
                                placeholder={absent ? 'Not applicable' : 'Select'}
                                isSearchable={false}
                                clearable={false}
                                spacing="compact"
                                isDisabled={engagementOff}
                                isInvalid={showErrors && !engagementOff && !row.engagement}
                                onChange={(value) => setRow(student.id, { ...row, engagement: value || null })}
                            />
                        </div>
                    );
                })}
            </Fieldset>
        </Card>
    );
};

AttendanceSection.propTypes = {
    session: PropTypes.object.isRequired,
    attendance: PropTypes.object.isRequired,
    onChange: PropTypes.func.isRequired,
    showErrors: PropTypes.bool,
};

/** Each file's row: its percent while uploading, the one failed file, or its size once uploaded. */
const fileRows = (files, recording) => {
    const at = UPLOAD.percents.find((p) => p.overall === recording.percent) ?? UPLOAD.percents[0];
    return files.map((file, i) => {
        if (recording.state === 'uploaded') return { file, status: 'done', meta: file.size };
        if (recording.state === 'failed' && i === UPLOAD.failedFile) return { file, status: 'error', error: 'Upload failed' };
        return { file, status: 'uploading', progress: at.files[i] };
    });
};

/**
 * Recording: the Zoom folder goes in through the file field (pick or drop),
 * or the tutor says there is no recording; then every file is listed with its
 * own status, and the error, when there is one, comes last. The upload is
 * simulated: a pick walks the fixture's percents to done. The answer keeps
 * where it is, so an upload left mid-way picks up again when the step shows.
 * Remove on any file takes the whole recording out.
 */
const RecordingSection = ({ session, recording, onChange, showErrors }) => {
    const latest = useRef(onChange);
    useEffect(() => {
        latest.current = onChange;
    });
    const { state, percent } = recording;

    useEffect(() => {
        if (state !== 'uploading' || UPLOAD.paused) return undefined;
        const timer = setTimeout(() => {
            const index = UPLOAD.percents.findIndex((p) => p.overall === percent);
            const next = UPLOAD.percents[index + 1];
            latest.current(next ? { state: 'uploading', percent: next.overall } : { state: 'uploaded', percent: 100 });
        }, UPLOAD.tickMs);
        return () => clearTimeout(timer);
    }, [state, percent]);

    const pick = (event) => {
        if (!event?.target?.files?.length) return;
        onChange({ state: 'uploading', percent: UPLOAD.percents[0].overall });
    };
    const remove = () => onChange({ state: 'none', percent: 0 });
    const notRecorded = state === 'not-recorded';
    const hasFiles = ['uploading', 'failed', 'uploaded'].includes(state);
    const invalid = showErrors && !RECORDING_RESOLVED.includes(state);

    return (
        <Card
            surface="default"
            header={(
                <SectionHead
                    icon="video"
                    title="Recording"
                    titleId={RECORDING_TITLE_ID}
                    line="Zoom saves the files in one folder a few minutes after the meeting ends."
                    done={state === 'uploaded'}
                />
            )}
        >
            <Fieldset aria-labelledby={RECORDING_TITLE_ID} error={invalid ? recordingMessage(state) : undefined}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    <FileUpload
                        id={RECORDING_FIELD_ID}
                        aria-labelledby={RECORDING_TITLE_ID}
                        description="Upload the whole Zoom folder so video, audio and chat come in together."
                        allowFolders
                        isDisabled={notRecorded}
                        validation={invalid ? 'invalid' : 'none'}
                        onChange={pick}
                    />
                    <Toggle
                        label="I did not record this session"
                        isChecked={notRecorded}
                        onChange={(event) => onChange(event.target.checked ? { state: 'not-recorded', percent: 0 } : { state: 'none', percent: 0 })}
                    />
                    {hasFiles ? (
                        <div role="group" aria-label="Files in this folder" style={{ display: 'flex', flexDirection: 'column' }}>
                            {fileRows(session.recording.files, recording).map(({ file, ...row }) => (
                                <FileItem
                                    key={file.name}
                                    name={file.name}
                                    fileType={file.kind === 'transcript' || file.kind === 'chat' ? 'text' : file.kind}
                                    removal="remove"
                                    onRemove={remove}
                                    onRetry={() => onChange({ state: 'uploaded', percent: 100 })}
                                    {...row}
                                />
                            ))}
                        </div>
                    ) : null}
                </div>
            </Fieldset>
        </Card>
    );
};

RecordingSection.propTypes = {
    session: PropTypes.object.isRequired,
    recording: PropTypes.shape({ state: PropTypes.string, percent: PropTypes.number }).isRequired,
    onChange: PropTypes.func.isRequired,
    showErrors: PropTypes.bool,
};

const SessionInformationScreen = ({ session, answers, onAnswersChange, showErrors }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
        <AttendanceSection
            session={session}
            attendance={answers.attendance ?? {}}
            onChange={(attendance) => onAnswersChange({ ...answers, attendance })}
            showErrors={showErrors}
        />
        <RecordingSection
            session={session}
            recording={answers.recording ?? { state: 'none', percent: 0 }}
            onChange={(recording) => onAnswersChange({ ...answers, recording })}
            showErrors={showErrors}
        />
    </div>
);

SessionInformationScreen.propTypes = {
    session: PropTypes.object.isRequired,
    answers: PropTypes.object.isRequired,
    onAnswersChange: PropTypes.func.isRequired,
    showErrors: PropTypes.bool,
};

const SessionInformationStep = {
    id: 'session-information',
    label: 'Session information',
    title: 'Session information',
    help: 'Double-check attendance and engagement, then add the Zoom recording. Follow-up questions use its transcript.',
    /** Attendance and engagement carried over from the session, by student id, and where the recording upload starts. */
    initialAnswers: (session) => ({
        attendance: Object.fromEntries(session.students.map((student) => [
            student.id,
            { attendance: student.attendance, engagement: student.engagement },
        ])),
        recording: { state: session.recording.state, percent: 0 },
    }),
    Screen: SessionInformationScreen,
    /** Blank attendance or engagement, then a recording that is neither added nor declined. */
    validate: (answers = {}, { session }) => {
        const gaps = [];
        const attendance = answers.attendance ?? {};
        const { noAttendance, noEngagement } = attendanceGaps(session, attendance);
        if (noAttendance.length || noEngagement.length) {
            gaps.push({
                id: noAttendance.length ? attendanceId(noAttendance[0].id) : engagementId(noEngagement[0].id),
                label: `Students: mark ${missingPhrase(session, attendance)}`,
            });
        }
        if (!RECORDING_RESOLVED.includes(answers.recording?.state)) {
            gaps.push({ id: RECORDING_FIELD_ID, label: 'Recording: attach the Zoom recording' });
        }
        return gaps;
    },
};

export default SessionInformationStep;
