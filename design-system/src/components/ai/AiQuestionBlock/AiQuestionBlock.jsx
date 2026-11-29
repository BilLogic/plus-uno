import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import EmptyState from '../../messaging/EmptyState';
import TextArea from '../../forms-and-inputs/TextArea';
import AiIcon from '../AiIcon';
import GenerativeBorder from '../GenerativeBorder';
import Suggestion from '../Suggestion';
import Card from '@/templates/Card';
import './AiQuestionBlock.scss';

export const AI_QUESTION_STATUSES = ['offered', 'generating', 'ready', 'empty'];

/** How long the AI may spend writing before the block gives up quietly: 20 seconds. */
export const AI_QUESTION_TIMEOUT_MS = 20000;

/**
 * `AiQuestionBlock` — the AI's question inside a form, such as the reflection
 * question for a student. It is the form-level unit for an AI-written prompt
 * with an answer the person may leave blank.
 *
 * FOUR STATES, set by `status`:
 * - **offered**: a prompt Suggestion, "Ask me about Maya". Nothing is written
 *   until the person accepts it, and `onAccept` is the page's cue to start.
 * - **generating**: a Generative border around a Card, "Writing a question about
 *   Maya" and "This can take a few seconds." The ring shows only now.
 * - **ready**: a Card with the AI icon (ask) and one line of acknowledgment, the
 *   question and a TextArea, "Your answer", marked optional.
 * - **empty**: a compact Empty state, "No question for Maya". Never an error,
 *   never a retry.
 *
 * It never blocks Submit: the answer is not required, and a failure ends in the
 * empty state, so the form carries on. Generating ends there after `timeoutMs`
 * (20 seconds) and calls `onTimeout`. A ready block with no question shows it
 * too, without the call.
 *
 * Focus moves to the block when the offer is accepted, because the Suggestion
 * that held it has gone.
 */
const AiQuestionBlock = ({
    name,
    status = 'offered',
    question,
    acknowledgment,
    answer,
    defaultAnswer = '',
    onAnswerChange,
    onAccept,
    onTimeout,
    timeoutMs = AI_QUESTION_TIMEOUT_MS,
    className = '',
}) => {
    const [timedOut, setTimedOut] = useState(false);
    const [ownAnswer, setOwnAnswer] = useState(defaultAnswer);
    const rootRef = useRef(null);
    const before = useRef(status);
    const onTimeoutRef = useRef(onTimeout);
    onTimeoutRef.current = onTimeout;

    // Generating gives up after `timeoutMs`; a new status starts the clock again.
    useEffect(() => {
        setTimedOut(false);
        if (status !== 'generating') return undefined;
        const timer = setTimeout(() => {
            setTimedOut(true);
            onTimeoutRef.current?.();
        }, timeoutMs);
        return () => clearTimeout(timer);
    }, [status, timeoutMs]);

    // Accepting the offer unmounts the Suggestion that held focus: keep it on the block.
    useEffect(() => {
        const from = before.current;
        before.current = status;
        if (from === 'offered' && status !== 'offered') rootRef.current?.focus();
    }, [status]);

    let shown = status;
    if (status === 'generating' && timedOut) shown = 'empty';
    if (status === 'ready' && !question) shown = 'empty';

    const controlled = answer !== undefined;
    const value = controlled ? answer : ownAnswer;

    let body;
    if (shown === 'offered') {
        body = <Suggestion type="prompt" label={`Ask me about ${name}`} onAccept={onAccept} />;
    } else if (shown === 'generating') {
        body = (
            <GenerativeBorder isActive radius="radius-xl">
                <Card surface="default">
                    <div role="status" className="plus-ai-question__writing">
                        <span className="plus-ai-question__writing-title">{`Writing a question about ${name}`}</span>
                        <span className="plus-ai-question__writing-note">This can take a few seconds.</span>
                    </div>
                </Card>
            </GenerativeBorder>
        );
    } else if (shown === 'ready') {
        body = (
            <Card surface="default">
                <div className="plus-ai-question__ready">
                    <p className="plus-ai-question__ack">
                        <AiIcon name="ask" size={16} className="plus-ai-question__icon" />
                        <span>{acknowledgment}</span>
                    </p>
                    <p className="plus-ai-question__question">{question}</p>
                    <TextArea
                        label="Your answer"
                        labelMarker="optional"
                        rows={3}
                        value={value}
                        onChange={(event) => {
                            if (!controlled) setOwnAnswer(event.target.value);
                            onAnswerChange?.(event.target.value);
                        }}
                    />
                </div>
            </Card>
        );
    } else {
        body = (
            <EmptyState
                spacing="compact"
                header={`No question for ${name}`}
                description="A question shows up here when there is something worth asking."
            />
        );
    }

    return (
        <div
            ref={rootRef}
            role="group"
            aria-label={`AI question about ${name}`}
            tabIndex={-1}
            data-status={shown}
            className={['plus-ai-question', className].filter(Boolean).join(' ')}
        >
            {body}
        </div>
    );
};

AiQuestionBlock.propTypes = {
    /** Who the question is about: the student, "the session" or "yourself". It reads in the offer, in the wait and in the empty state. */
    name: PropTypes.string.isRequired,
    /** Where the block is: the offer, the wait, the question or the quiet empty state. */
    status: PropTypes.oneOf(AI_QUESTION_STATUSES),
    /** The AI's question, once ready. Ready with none shows the empty state. */
    question: PropTypes.string,
    /** One line of acknowledgment before the question. */
    acknowledgment: PropTypes.string,
    /** The answer, when the page owns it. Pair it with `onAnswerChange`. */
    answer: PropTypes.string,
    /** The answer to start with, when the block holds its own. */
    defaultAnswer: PropTypes.string,
    /** Called with the answer's text on each edit. */
    onAnswerChange: PropTypes.func,
    /** Called when the offer is accepted: the page's cue to start writing. */
    onAccept: PropTypes.func,
    /** Called when generating runs past `timeoutMs` and the block gives up. */
    onTimeout: PropTypes.func,
    /** How long generating may last, in milliseconds. */
    timeoutMs: PropTypes.number,
    /** Extra class names added to the block beside the component's own. */
    className: PropTypes.string,
};

export default AiQuestionBlock;
