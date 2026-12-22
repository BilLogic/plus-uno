import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';
import { useAgentLayer } from '@/lib/agentLayer';
import Button from '../../buttons/Button';
import TextArea from '../../forms-and-inputs/TextArea';
import './FeedbackRating.scss';

export const FEEDBACK_RATINGS = ['helpful', 'not-helpful', 'inaccurate'];

/** Each rating's button label, announcement and, for the two that ask, its follow-up question. */
const RATINGS = {
    helpful: { label: 'Helpful', heard: 'Marked as helpful.' },
    'not-helpful': { label: 'Not helpful', heard: 'Marked as not helpful.', ask: 'What would have helped?' },
    inaccurate: { label: 'Inaccurate', heard: 'Marked as inaccurate.', ask: 'What is inaccurate?' },
};

/**
 * `FeedbackRating` — rate one item of AI-written or mixed-source feedback as
 * Helpful, Not helpful or Inaccurate.
 *
 * THREE TOGGLES, at most one chosen. Each is a compact subtle Button that
 * reports `aria-pressed`; a second press on the chosen one clears it
 * (`rating: null`). It is separate from `AiFeedback`, which stays the thumbs on
 * a chat answer.
 *
 * A FOLLOW-UP IN PLACE. Not helpful and Inaccurate open a TextArea under the
 * buttons, marked optional, with a primary Send: "What would have helped?" or
 * "What is inaccurate?" Focus moves into it. Send reports the comment (empty if
 * left blank), closes the follow-up and hands focus back to the chosen button.
 * Helpful asks nothing.
 *
 * `onFeedback` hears `{ rating }` on every press and `{ rating, comment }` on
 * Send. Pass `value` to control the rating, or let the component hold it.
 */
const FeedbackRating = ({ value, defaultValue = null, onFeedback, label = 'Rate this item', className = '' }) => {
    const controlled = value !== undefined;
    const [own, setOwn] = useState(defaultValue);
    const rating = controlled ? value : own;
    const [sent, setSent] = useState(false);
    const [comment, setComment] = useState('');
    const rootRef = useRef(null);
    const returnFocus = useRef(null);
    const asking = Boolean(RATINGS[rating]?.ask) && !sent;

    // The follow-up takes focus when it opens; the chosen button gets it back when it closes on Send.
    useEffect(() => {
        if (asking) {
            rootRef.current?.querySelector('textarea')?.focus();
        } else if (returnFocus.current) {
            const name = returnFocus.current;
            returnFocus.current = null;
            [...rootRef.current.querySelectorAll('button')].find((b) => b.textContent.trim() === name)?.focus();
        }
    }, [asking]);

    const rate = (next) => {
        const chosen = rating === next ? null : next;
        if (!controlled) setOwn(chosen);
        setSent(false);
        setComment('');
        onFeedback?.({ rating: chosen });
        if (chosen) announce(RATINGS[chosen].heard);
    };

    const send = () => {
        onFeedback?.({ rating, comment: comment.trim() });
        returnFocus.current = RATINGS[rating].label;
        setSent(true);
    };

    const buttons = useAgentLayer(
        {
            name: 'feedback-rating',
            state: { label, rating: rating ?? null, comment, asking },
            actions: {
                setRating: (next) => {
                    if (next !== null && !RATINGS[next]) return;
                    if (next === (rating ?? null)) return;
                    // A press on the chosen one clears it; any other press chooses it.
                    rate(next ?? rating);
                },
            },
        },
        <div
            role="group"
            aria-label={label}
            data-agent-confirm="Rates this item in your name and replaces any rating you gave it"
            className="plus-feedback-rating__buttons"
        >
            {FEEDBACK_RATINGS.map((key) => (
                <Button
                    key={key}
                    text={RATINGS[key].label}
                    appearance="subtle"
                    spacing="compact"
                    isSelected={rating === key}
                    onClick={() => rate(key)}
                />
            ))}
        </div>,
    );

    return (
        <div ref={rootRef} className={['plus-feedback-rating', className].filter(Boolean).join(' ')}>
            {buttons}
            {asking && (
                <div className="plus-feedback-rating__ask">
                    <TextArea
                        label={RATINGS[rating].ask}
                        labelMarker="optional"
                        rows={2}
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                    />
                    <div className="plus-feedback-rating__actions">
                        <Button text="Send" appearance="primary" spacing="compact" onClick={send} data-agent-confirm={`Sends the comment and attaches your ${RATINGS[rating].label} rating`} />
                    </div>
                </div>
            )}
        </div>
    );
};

FeedbackRating.propTypes = {
    /** The rating, when the page owns it: `helpful`, `not-helpful`, `inaccurate` or null. */
    value: PropTypes.oneOf(['helpful', 'not-helpful', 'inaccurate']),
    /** The rating to start with, when the component holds its own. */
    defaultValue: PropTypes.oneOf(['helpful', 'not-helpful', 'inaccurate']),
    /** Called with `{ rating }` on every press (null when cleared), and with `{ rating, comment }` when Send is pressed. */
    onFeedback: PropTypes.func,
    /** The group's accessible name. */
    label: PropTypes.string,
    /** Extra class names added to the component beside its own. */
    className: PropTypes.string,
};

export default FeedbackRating;
