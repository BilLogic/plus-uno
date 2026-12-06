import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Select, TextArea } from '@/components';
import { MISSED_SESSION } from '../fixtures.js';
import { NO_SHOW_REASONS } from './NoShowFlow.fixtures.js';
import SentConfirmation from './SentConfirmation.jsx';

export const REASON_ID = 'no-show-reason';
export const WHAT_HAPPENED_ID = 'no-show-what-happened';
export const NOTES_ID = 'no-show-notes';

const OTHER = 'Other';
const REASON_OPTIONS = NO_SHOW_REASONS.map((reason) => ({ value: reason, label: reason }));
export const EMPTY_NO_SHOW_ANSWERS = { reason: '', other: '', notes: '' };

/**
 * Short explanation form shown when a tutor was not marked present for a session.
 * It records the reason and sends it to the tutor's supervisor, who decides if it is excused.
 */
const NoShowForm = ({
    session = MISSED_SESSION,
    supervisor: supervisorProp,
    answers = EMPTY_NO_SHOW_ANSWERS,
    onAnswersChange,
    gaps = [],
    sent = false,
    onLeave,
    showHeader = true,
}) => {
    const supervisor = supervisorProp ?? session?.supervisor?.name ?? 'Sam R.';
    const isOther = answers.reason === OTHER;

    const set = (patch) => {
        onAnswersChange?.({ ...answers, ...patch });
    };

    return (
        <div
            data-testid="no-show-form"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-xl)',
                inlineSize: '100%',
                maxInlineSize: 'var(--content-max-width-reading)',
            }}
        >
            {showHeader ? (
                <div data-testid="no-show-title" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <Heading size="xxl">Missed session</Heading>
                    <span className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>
                        {`${session.school} · ${session.teacher} · ${session.date}, ${session.time}`}
                    </span>
                </div>
            ) : null}
            <p data-testid="no-show-prompt" className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                {`You weren't marked present. Tell ${supervisor} what happened.`}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                <Select
                    id={REASON_ID}
                    label="Reason"
                    options={REASON_OPTIONS}
                    value={answers.reason || null}
                    placeholder="Choose a reason"
                    isRequired
                    isSearchable={false}
                    clearable={false}
                    isInvalid={gaps.includes(REASON_ID)}
                    errorMessage="Choose one"
                    onChange={(reason) => set({ reason: reason ?? '' })}
                />
                {isOther ? (
                    <TextArea
                        id={WHAT_HAPPENED_ID}
                        label="What happened?"
                        isRequired
                        rows={2}
                        value={answers.other}
                        isInvalid={gaps.includes(WHAT_HAPPENED_ID)}
                        errorMessage="Say what happened"
                        onChange={(event) => set({ other: event.target.value })}
                    />
                ) : null}
                <TextArea
                    id={NOTES_ID}
                    label="Anything to add?"
                    labelMarker="optional"
                    rows={3}
                    value={answers.notes}
                    onChange={(event) => set({ notes: event.target.value })}
                />
            </div>
            {sent ? <SentConfirmation supervisor={supervisor} onLeave={onLeave} /> : null}
        </div>
    );
};

NoShowForm.propTypes = {
    /** The missed session details (school, teacher, date, time). */
    session: PropTypes.shape({
        id: PropTypes.string,
        school: PropTypes.string,
        teacher: PropTypes.string,
        date: PropTypes.string,
        time: PropTypes.string,
        supervisor: PropTypes.shape({ name: PropTypes.string }),
    }),
    /** The supervisor to whom the explanation is sent. */
    supervisor: PropTypes.string,
    /** Form answers containing reason, other explanation, and notes. */
    answers: PropTypes.shape({
        reason: PropTypes.string,
        other: PropTypes.string,
        notes: PropTypes.string,
    }),
    /** Callback invoked when form answers change. */
    onAnswersChange: PropTypes.func,
    /** Array of field IDs that currently have validation errors. */
    gaps: PropTypes.arrayOf(PropTypes.string),
    /** Whether the explanation has been submitted, displaying the confirmation modal. */
    sent: PropTypes.bool,
    /** Callback invoked when leaving or dismissing the form. */
    onLeave: PropTypes.func,
    /** Whether to render the title and session meta header. */
    showHeader: PropTypes.bool,
};

export { NoShowForm };
export default NoShowForm;
