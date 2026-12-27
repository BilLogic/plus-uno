import React, { useId } from 'react';
import PropTypes from 'prop-types';

import { Heading, Select, TextArea } from '@/components';
import { MISSED_SESSION } from '../fixtures.js';
import { sessionLine } from '../../shared/sessionTimes.js';
import { NO_SHOW_REASONS } from './NoShowFlow.fixtures.js';
import SentConfirmation from './SentConfirmation.jsx';

export const REASON_ID = 'no-show-reason';
export const WHAT_HAPPENED_ID = 'no-show-what-happened';
export const NOTES_ID = 'no-show-notes';

export const OTHER = 'Other';
export const REASON_OPTIONS = NO_SHOW_REASONS.map((reason) => ({ value: reason, label: reason }));
export const EMPTY_NO_SHOW_ANSWERS = { reason: '', other: '', notes: '' };

/** What Submit sends: what happened stays out unless the reason is Other, which asks for it. */
export const sentAnswers = (answers) => (answers.reason === OTHER ? answers : { ...answers, other: '' });

/**
 * Short explanation form shown when a tutor was not marked present for a session.
 */
const NoShowModal = ({
    session = MISSED_SESSION,
    supervisor: supervisorProp,
    answers = EMPTY_NO_SHOW_ANSWERS,
    onAnswersChange,
    gaps = [],
    sent = false,
    onLeave,
    showHeader = true,
    reasonOpen = false,
}) => {
    const supervisor = supervisorProp ?? session?.supervisor?.name ?? 'Sam R.';
    // Each copy's own ids: on the docs page the modal is drawn several times, and each label must reach its own field.
    const copy = useId();
    const fieldId = (key) => `${key}-${copy}`;

    const isOther = answers.reason === OTHER;

    const set = (patch) => {
        onAnswersChange?.({ ...answers, ...patch });
    };

    const body = (
        <>
            <p data-testid="no-show-prompt" className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                {`You weren't marked present. Tell ${supervisor} what happened.`}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                <Select
                    id={fieldId(REASON_ID)}
                    label="Reason"
                    options={REASON_OPTIONS}
                    value={answers.reason || null}
                    placeholder="Choose a reason"
                    required
                    isSearchable={false}
                    clearable={false}
                    invalid={gaps.includes(REASON_ID)}
                    errorMessage="Choose one"
                    open={reasonOpen ? true : undefined}
                    defaultOpen={reasonOpen}
                    onValueChange={(reason) => set({ reason: reason ?? '' })}
                />
                {isOther ? (
                    <TextArea
                        id={fieldId(WHAT_HAPPENED_ID)}
                        label="What happened?"
                        required
                        rows={2}
                        value={answers.other}
                        invalid={gaps.includes(WHAT_HAPPENED_ID)}
                        errorMessage="Say what happened"
                        onChange={(event) => set({ other: event.target.value })}
                    />
                ) : null}
                <TextArea
                    id={fieldId(NOTES_ID)}
                    label="Anything to add?"
                    labelMarker="optional"
                    rows={3}
                    value={answers.notes}
                    onChange={(event) => set({ notes: event.target.value })}
                />
            </div>
            {sent ? <SentConfirmation supervisor={supervisor} onLeave={onLeave} /> : null}
        </>
    );

    if (!showHeader) {
        return body;
    }

    return (
        <div
            data-testid="no-show-form"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--page-stack-md)',
                inlineSize: '100%',
                maxInlineSize: 'var(--content-max-width-reading)',
            }}
        >
            <div data-testid="no-show-title" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <Heading size="xxl">Missed session</Heading>
                <span className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>
                    {sessionLine(session)}
                </span>
            </div>
            {body}
        </div>
    );
};

NoShowModal.propTypes = {
    /** The session the tutor was not marked present for. */
    session: PropTypes.shape({
        school: PropTypes.string,
        teacher: PropTypes.string,
        date: PropTypes.string,
        time: PropTypes.string,
        supervisor: PropTypes.shape({ name: PropTypes.string }),
    }),
    /** Who the explanation goes to. The session’s supervisor when left out. */
    supervisor: PropTypes.string,
    /** The answers so far: the `reason`, `other` for what happened, and `notes`. */
    answers: PropTypes.shape({
        reason: PropTypes.string,
        other: PropTypes.string,
        notes: PropTypes.string,
    }),
    /** Called with all the answers after a change. */
    onAnswersChange: PropTypes.func,
    /** The ids of the fields still missing, marked as invalid. */
    gaps: PropTypes.arrayOf(PropTypes.string),
    /** Shows the confirmation that it was sent. */
    sent: PropTypes.bool,
    /** Called to leave once it is sent. */
    onLeave: PropTypes.func,
    /** False where the page already has the title, leaving only the form. */
    showHeader: PropTypes.bool,
    /** Opens the reason list at first. */
    reasonOpen: PropTypes.bool,
};

export { NoShowModal, NoShowModal as NoShowForm };
export default NoShowModal;
