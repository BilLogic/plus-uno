import React, { useId } from 'react';
import PropTypes from 'prop-types';

import {
    CheckboxGroup,
    Heading,
    RadioGroup,
    TextArea,
    Tile,
    Card,
} from '@/components';

import RecordingUploadSection, { RECORDING_ADDED } from '../reflection/RecordingUploadSection.jsx';
import { REPORT_FIXTURES } from './ReportFlow.fixtures.js';

/**
 * The report's questions: why the session did not happen (one or more
 * reasons), what happened, anything to add, and whether there is a
 * recording; Yes opens the Zoom folder upload under the question.
 *
 * Answers: `reasons` (option list), `whatHappened`, `anythingToAdd`,
 * `hasRecording` (`yes`, `no` or null) and `recording` (`{ state, percent }`,
 * the upload group's answer).
 */

export const EMPTY_ANSWERS = {
    reasons: [],
    whatHappened: '',
    anythingToAdd: '',
    hasRecording: null,
    recording: { state: 'none', percent: 0 },
};

const fieldIds = (id) => ({
    reasons: `${id}-reasons`,
    whatHappened: `${id}-what-happened`,
    anythingToAdd: `${id}-anything-to-add`,
    hasRecording: `${id}-has-recording`,
    recording: `${id}-recording`,
});

/** The `id` a Report page gives its card, and the DOM ids it makes, which name the questions left. */
export const REPORT_ID = 'report';
const FIELD_IDS = fieldIds(REPORT_ID);
const firstOption = (groupId) => `${groupId}-option-0`;

/** What Submit sends: a recording added under Yes stays out once the answer is No. */
export const sentAnswers = (a) => (a.hasRecording === 'yes' ? a : { ...a, recording: EMPTY_ANSWERS.recording });

const blank = (text) => !(text ?? '').trim();

/**
 * The required questions left, in form order, each with the control its
 * gap's link focuses. "What happened?" is required for every reason, and the
 * recording question is asked for every reason.
 */
export const questionsLeft = (a) => [
    a.reasons.length ? null : firstOption(FIELD_IDS.reasons),
    blank(a.whatHappened) ? FIELD_IDS.whatHappened : null,
    a.hasRecording ? null : firstOption(FIELD_IDS.hasRecording),
].filter(Boolean);

/** The question a gap's id belongs to, as its link names it. */
export const questionLabel = (id) => ({
    [firstOption(FIELD_IDS.reasons)]: 'Why didn\u2019t it happen?',
    [FIELD_IDS.whatHappened]: 'What happened?',
    [firstOption(FIELD_IDS.hasRecording)]: 'Is there a recording?',
})[id];

/** Yes to the recording with no Zoom folder added (or one whose upload failed). */
export const recordingMissing = (a) => a.hasRecording === 'yes' && !RECORDING_ADDED.includes(a.recording.state);

const recordingMessage = (state) => (state === 'failed'
    ? "The recording didn't upload. Retry it to submit."
    : 'Attach the Zoom recording to submit.');

/**
 * A reason whose label carries its example in a Tooltip, as the boards draw
 * them. The tip belongs to the reason's own checkbox: hovering the label or
 * focusing the checkbox opens it.
 */
const reasonOption = (label) => ({ value: label, label, tooltip: REPORT_FIXTURES.reasonTips[label] });

const reasonsLegend = (
    <>
        Why didn&apos;t it happen?
        <span className="body-sm" style={{ display: 'block', color: 'var(--ds-text-subtle)' }}>Select all that apply.</span>
    </>
);

const RECORDING_OPTIONS = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }];

/**
 * The form opened when no attendance was recorded and the session did not happen:
 * why it missed, what happened, and whether there is a recording to upload.
 */
const ReportCard = ({ id, session, answers, onAnswersChange, showErrors, showRecordingError }) => {
    const change = (patch) => onAnswersChange({ ...answers, ...patch });
    const a = answers;
    const ownId = useId();
    const ids = fieldIds(id ?? ownId);

    return (
        <Card
            data-testid="report-form"
            surface="default"
            header={(
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                    <Tile icon="calendar-xmark" size={32} />
                    <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minInlineSize: 0 }}>
                        <Heading as="h2" size="xs">{session.date}</Heading>
                    </div>
                </div>
            )}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                <CheckboxGroup
                    id={ids.reasons}
                    legend={reasonsLegend}
                    orientation="inline"
                    options={REPORT_FIXTURES.reasons.map(reasonOption)}
                    value={a.reasons}
                    onValueChange={(reasons) => change({ reasons })}
                    error={showErrors && !a.reasons.length ? 'Select at least one option.' : undefined}
                />
                <TextArea
                    id={ids.whatHappened}
                    label="What happened?"
                    rows={3}
                    placeholder="Say what happened"
                    value={a.whatHappened}
                    onChange={(event) => change({ whatHappened: event.target.value })}
                    invalid={showErrors && blank(a.whatHappened)}
                    errorMessage="Say what happened"
                />
                <TextArea
                    id={ids.anythingToAdd}
                    label="Anything to add?"
                    labelMarker="optional"
                    rows={3}
                    value={a.anythingToAdd}
                    onChange={(event) => change({ anythingToAdd: event.target.value })}
                />
                <RadioGroup
                    id={ids.hasRecording}
                    legend="Is there a recording?"
                    appearance="soft"
                    orientation="inline"
                    options={RECORDING_OPTIONS}
                    value={a.hasRecording}
                    onValueChange={(hasRecording) => change({ hasRecording })}
                    error={showErrors && !a.hasRecording ? 'Choose one' : undefined}
                />
                {a.hasRecording === 'yes' ? (
                    <RecordingUploadSection
                        id={ids.recording}
                        aria-label="Zoom recording"
                        files={session.recording.files}
                        recording={a.recording}
                        onChange={(recording) => change({ recording })}
                        validation={showRecordingError && recordingMissing(a) ? 'invalid' : 'none'}
                        validationMessage={recordingMessage(a.recording.state)}
                    />
                ) : null}
            </div>
        </Card>
    );
};

ReportCard.propTypes = {
    /** What its fields' ids are built from. Generated when omitted. */
    id: PropTypes.string,
    /** The session reported on: its date and the recording's files. */
    session: PropTypes.object.isRequired,
    /** The report's answers, with every field present. */
    answers: PropTypes.object.isRequired,
    /** Receives the next answers. */
    onAnswersChange: PropTypes.func.isRequired,
    /** True once Submit found questions left: each is marked in place. */
    showErrors: PropTypes.bool,
    /** True once Submit found Yes with no recording added: the upload says so. */
    showRecordingError: PropTypes.bool,
};

export { ReportCard, ReportCard as ReportForm };
export default ReportCard;
