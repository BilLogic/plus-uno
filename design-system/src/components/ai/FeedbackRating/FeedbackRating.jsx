import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';
import Button from '../../buttons/Button';
import Toggle from '../../buttons/Toggle';
import ToggleGroup from '../../buttons/ToggleGroup';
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
 * THREE TOGGLES in a ToggleGroup, at most one chosen. The group is one tab stop
 * and arrow keys move between them; a second press on the chosen one clears it
 * (`rating: null`). It is separate from `AiFeedback`, which stays the thumbs on
 * a chat answer.
 *
 * A FOLLOW-UP IN PLACE. Not helpful and Inaccurate open a TextArea under the
 * buttons, marked optional, with a primary Send: "What would have helped?" or
 * "What is inaccurate?" Focus moves into it. Send reports the comment (empty if
 * left blank), closes the follow-up and hands focus back to the chosen button.
 * Helpful asks nothing. The comment stays through a change of rating until it
 * is sent: the new question opens with the same words and focus in the field.
 *
 * `onFeedback` hears `{ rating }` on every press and `{ rating, comment }` on
 * Send. Pass `value` to control the rating, or let the component hold it.
 * A page that shows a rating already sent says so with `defaultSent`, and
 * nothing is asked again until another rating is pressed.
 * A page that takes the rating away before it is sent keeps the comment with
 * `onCommentChange` and starts it again with `defaultComment`.
 */
const FeedbackRating = ({ value, defaultValue = null, defaultSent = false, onFeedback, defaultComment = '', onCommentChange, label = 'Rate this item', className = '' }) => {
    const controlled = value !== undefined;
    const [own, setOwn] = useState(defaultValue);
    const rating = controlled ? value : own;
    const [sent, setSent] = useState(defaultSent);
    const [comment, setComment] = useState(defaultComment);
    const rootRef = useRef(null);
    const returnFocus = useRef(null);
    const pressed = useRef(null);
    const asking = Boolean(RATINGS[rating]?.ask) && !sent;

    // The follow-up takes focus when a press opens it or changes its question, never when a saved rating arrives; the chosen button gets it back when it closes on Send.
    useEffect(() => {
        const wasPressed = pressed.current === rating;
        pressed.current = null;
        if (asking) {
            // The page may take a moment to answer a press; by then the person can be typing elsewhere.
            const active = document.activeElement;
            const isStillHere = !active || active === document.body || rootRef.current?.contains(active);
            if (wasPressed && isStillHere) rootRef.current?.querySelector('textarea')?.focus();
        } else if (returnFocus.current) {
            const name = returnFocus.current;
            returnFocus.current = null;
            [...rootRef.current.querySelectorAll('button')].find((b) => b.textContent.trim() === name)?.focus();
        }
    }, [asking, rating]);

    // Said once the rating shows: a page that refuses it changed nothing.
    const toSay = useRef(null);
    useEffect(() => {
        if (toSay.current && toSay.current === rating) announce(RATINGS[rating].heard);
        toSay.current = null;
    }, [rating]);

    const rate = (chosen) => {
        // An agent sets the group's value by name, so a name that is not a rating can arrive here.
        if (chosen !== null && !RATINGS[chosen]) return;
        pressed.current = chosen;
        if (!controlled) setOwn(chosen);
        setSent(false);
        onFeedback?.({ rating: chosen });
        toSay.current = chosen;
    };

    const send = () => {
        onFeedback?.({ rating, comment: comment.trim() });
        returnFocus.current = RATINGS[rating].label;
        setComment('');
        setSent(true);
    };

    return (
        <div ref={rootRef} className={['plus-feedback-rating', className].filter(Boolean).join(' ')}>
            <ToggleGroup
                label={label}
                value={rating ? [rating] : []}
                onValueChange={([next = null]) => rate(next)}
                data-agent-confirm={'Rates this item in your name\nReplaces any rating you gave it'}
            >
                {FEEDBACK_RATINGS.map((key) => (
                    <Toggle key={key} value={key} text={RATINGS[key].label} appearance="subtle" spacing="compact" />
                ))}
            </ToggleGroup>
            {asking && (
                <div className="plus-feedback-rating__ask">
                    <TextArea
                        label={RATINGS[rating].ask}
                        labelMarker="optional"
                        rows={2}
                        value={comment}
                        onChange={(event) => {
                            setComment(event.target.value);
                            onCommentChange?.(event.target.value);
                        }}
                    />
                    <div className="plus-feedback-rating__actions">
                        <Button text="Send" appearance="primary" spacing="compact" onClick={send} data-agent-confirm={`Sends the comment\nAttaches your ${RATINGS[rating].label} rating`} />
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
    /** The rating it starts with was already sent, so its follow-up stays closed. */
    defaultSent: PropTypes.bool,
    /** Called with `{ rating }` on every press (null when cleared), and with `{ rating, comment }` when Send is pressed. */
    onFeedback: PropTypes.func,
    /** The comment to start with, for one the page kept before it was sent. */
    defaultComment: PropTypes.string,
    /** Called with the comment as it is typed, so a page can keep it until Send. */
    onCommentChange: PropTypes.func,
    /** The group's accessible name. */
    label: PropTypes.string,
    /** Extra class names added to the component beside its own. */
    className: PropTypes.string,
};

export default FeedbackRating;
