import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { CheckboxGroup, Heading, RadioGroup, TextArea, Tile, Tooltip } from '@/components';
import { Card } from '@/templates';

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

/** The DOM ids a gap's link moves focus to: a group's first option, or the field. */
export const FIELD_IDS = {
    reasons: 'report-reasons',
    whatHappened: 'report-what-happened',
    hasRecording: 'report-has-recording',
    recording: 'report-recording',
};
const firstOption = (groupId) => `${groupId}-option-0`;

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

/** Yes to the recording with no Zoom folder added (or one whose upload failed). */
export const recordingMissing = (a) => a.hasRecording === 'yes' && !RECORDING_ADDED.includes(a.recording.state);

const recordingMessage = (state) => (state === 'failed'
    ? "The recording didn't upload. Retry it to submit."
    : 'Attach the Zoom recording to submit.');

/** Whether the focused control was reached by keyboard. */
const focusVisible = (node) => {
    try {
        return node.matches(':focus-visible');
    } catch {
        return true;
    }
};

/**
 * Reasons whose label carries its example in a Tooltip, as the boards draw
 * them. Hover opens it, and so does keyboard focus on the reason's own
 * checkbox, as the Students step's option tips do: the label is not a focus
 * stop, so the group around it opens the tooltip of the option that has
 * focus. Spread `handlers` on an element around the group.
 */
const useReasonTips = () => {
    const [focused, setFocused] = useState(null);
    const handlers = {
        onFocus: (event) => {
            if (event.target.getAttribute?.('role') !== 'checkbox' || !focusVisible(event.target)) {
                setFocused(null);
                return;
            }
            // The nearest ancestor holding a reason label is the focused reason's own item.
            let node = event.target;
            while (node && node !== event.currentTarget && !node.querySelector('[data-option]')) node = node.parentElement;
            setFocused(node && node !== event.currentTarget ? node.querySelector('[data-option]').dataset.option : null);
        },
        onBlur: () => setFocused(null),
    };
    const option = (label) => {
        const tip = REPORT_FIXTURES.reasonTips[label];
        return {
            value: label,
            label: tip
                ? <Tooltip text={tip} show={focused === label ? true : undefined}><span data-option={label}>{label}</span></Tooltip>
                : <span data-option={label}>{label}</span>,
        };
    };
    return [option, handlers];
};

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
const ReportCard = ({ session, answers, onAnswersChange, showErrors, showRecordingError }) => {
    const [reasonOption, tipHandlers] = useReasonTips();
    const change = (patch) => onAnswersChange({ ...answers, ...patch });
    const a = answers;

    return (
        <Card
            data-testid="report-form"
            surface="default"
            header={(
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                    <Tile icon="calendar-xmark" size={32} />
                    <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minInlineSize: 0 }}>
                        <Heading as="h2" size="xs">Report what happened</Heading>
                        <p className="body-sm" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>{session.date}</p>
                    </div>
                </div>
            )}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                <div {...tipHandlers}>
                    <CheckboxGroup
                        id={FIELD_IDS.reasons}
                        legend={reasonsLegend}
                        orientation="inline"
                        options={REPORT_FIXTURES.reasons.map(reasonOption)}
                        value={a.reasons}
                        onChange={(reasons) => change({ reasons })}
                        error={showErrors && !a.reasons.length ? 'Select at least one option.' : undefined}
                    />
                </div>
                <TextArea
                    id={FIELD_IDS.whatHappened}
                    label="What happened?"
                    rows={3}
                    placeholder="Say what happened"
                    value={a.whatHappened}
                    onChange={(event) => change({ whatHappened: event.target.value })}
                    isInvalid={showErrors && blank(a.whatHappened)}
                    errorMessage="Say what happened"
                />
                <TextArea
                    id="report-anything-to-add"
                    label="Anything to add?"
                    labelMarker="optional"
                    rows={3}
                    value={a.anythingToAdd}
                    onChange={(event) => change({ anythingToAdd: event.target.value })}
                />
                <RadioGroup
                    id={FIELD_IDS.hasRecording}
                    legend="Is there a recording?"
                    appearance="soft"
                    orientation="inline"
                    options={RECORDING_OPTIONS}
                    value={a.hasRecording}
                    onChange={(hasRecording) => change({ hasRecording })}
                    error={showErrors && !a.hasRecording ? 'Choose one' : undefined}
                />
                {a.hasRecording === 'yes' ? (
                    <RecordingUploadSection
                        id={FIELD_IDS.recording}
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
