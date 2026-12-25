import React from 'react';
import PropTypes from 'prop-types';

import { Fieldset, Heading, Icon, Tile, Switch, Card } from '@/components';

import RecordingUploadSection from './RecordingUploadSection.jsx';
import SessionInfoCard, {
    STUDENTS_TITLE_ID,
    attendanceGaps,
    attendanceId,
    engagementId,
    missingPhrase,
} from './SessionInfoCard.jsx';
import DidNotHappenTick from '../../shared/DidNotHappenTick.jsx';

/**
 * Step 1, Session information: the tutor verifies the carried-over attendance
 * and engagement and adds the Zoom recording. The step contract is in
 * `steps.js`.
 *
 * The recording's answer is `{ state, percent }`. `state` is `none` (nothing
 * added), `uploading`, `failed` (one file stopped), `uploaded` or
 * `not-recorded` (the tutor said there is no recording); `percent` is the
 * overall upload percent. Uploading, uploaded and not recorded let the tutor
 * go on: uploads finish while they answer the rest. While it is not recorded,
 * `kept` holds the upload it hides, which comes back if the tutor changes
 * their mind.
 */

/** The recording states that let the tutor go on. */
const RECORDING_RESOLVED = ['uploading', 'uploaded', 'not-recorded'];

const NOT_RECORDED = { state: 'not-recorded', percent: 0 };

/** The DOM id of the recording's file field, where its gap's link moves focus. */
const RECORDING_FIELD_ID = 'session-information-recording';
const RECORDING_TITLE_ID = 'session-information-recording-title';

const recordingMessage = (state) => (state === 'failed'
    ? "The recording didn't upload. Retry it to continue."
    : 'Add the Zoom folder, or say you did not record.');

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

/**
 * Recording: the Zoom folder goes in through the upload group (pick or drop),
 * or the tutor says there is no recording. The group lists every file with
 * its own status; the error, when there is one, comes last.
 */
const RecordingSection = ({ session, recording, onChange, showErrors }) => {
    const { state } = recording;
    const notRecorded = state === NOT_RECORDED.state;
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
                <RecordingUploadSection
                    id={RECORDING_FIELD_ID}
                    aria-labelledby={RECORDING_TITLE_ID}
                    files={session.recording.files}
                    recording={recording}
                    onChange={onChange}
                    disabled={notRecorded}
                    validation={invalid ? 'invalid' : 'none'}
                >
                    <Switch
                        label="I did not record this session"
                        checked={notRecorded}
                        onCheckedChange={(checked) => onChange(checked ? { ...NOT_RECORDED, kept: recording } : recording.kept ?? { state: 'none', percent: 0 })}
                    />
                </RecordingUploadSection>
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
        <DidNotHappenTick
            checked={Boolean(answers.didNotHappen)}
            onChange={(didNotHappen) => onAnswersChange({ ...answers, didNotHappen })}
        />
        <SessionInfoCard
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
    /** The patterns this step adds to the flow's own, declared for its agent view. */
    patterns: [],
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
    /** Not sent: the files "I did not record this session" hides, and the engagement an Absent student keeps. */
    sent: ({ attendance, ...answers }) => ({
        ...answers,
        ...(attendance && {
            attendance: Object.fromEntries(Object.entries(attendance).map(([id, { kept, ...row }]) => [id, row])),
        }),
        ...(answers.recording?.state === NOT_RECORDED.state && { recording: NOT_RECORDED }),
    }),
    /** Blank attendance or engagement, then a recording that is neither added nor declined. */
    validate: (answers = {}, { session, submitTried } = {}) => {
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
        if (!submitTried) {
            return gaps.map((gap) => ({ ...gap, summary: false }));
        }
        return gaps;
    },
};

export default SessionInformationStep;
