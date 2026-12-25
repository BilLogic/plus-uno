import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/react/collapsible';
import Button from '../../buttons/Button';
import TextArea from '../../forms-and-inputs/TextArea';
import Tag from '../../tags/Tag';
import EmptyState from '../../messaging/EmptyState';
import { borrowFocus } from '@/lib/focusable';
import { isFocusNowhere } from '@/lib/personBusy';
import AiIcon from '../AiIcon';
import AiSourceTrail, { AI_SOURCE_SHAPE, AI_SOURCE_STEP_MS } from '../AiSourceTrail';
import Card from '../../containers/Card';
import './AiQuestionBlock.scss';

export const AI_QUESTION_STATUSES = ['generating', 'ready', 'empty'];

/** How long the AI may spend writing before the block gives up quietly: 20 seconds. */
export const AI_QUESTION_TIMEOUT_MS = 20000;

/** The least time one source stays on screen, so a fast read never flashes past: the trail's own step. */
export const AI_QUESTION_STEP_MS = AI_SOURCE_STEP_MS;

/** How long the finished trail takes to fade before the question takes its place. */
const AI_QUESTION_CLEAR_MS = 140;

/** "(optional)" sits at the end of the question, and is part of the answer field's name. */
const Optional = () => <span className="plus-ai-question__optional">(optional)</span>;

/**
 * The question, which is also the answer field's label. On reveal its words fade
 * in one after another, with the sentence intact for a screen reader.
 */
const Question = ({ id, text, reveal }) => {
    if (!reveal) return <p id={id} className="plus-ai-question__question">{text}{' '}<Optional /></p>;
    return (
        <p id={id} className="plus-ai-question__question plus-ai-question__question--reveal" style={{ '--ai-question-words': text.split(' ').length }}>
            <span className="visually-hidden">{text}</span>
            <span aria-hidden="true">
                {text.split(' ').map((word, index) => (
                    <React.Fragment key={index}>
                        {index > 0 && ' '}
                        <span className="plus-ai-question__word" style={{ '--ai-question-word': index }}>{word}</span>
                    </React.Fragment>
                ))}
            </span>
            {' '}
            <Optional />
        </p>
    );
};

Question.propTypes = { id: PropTypes.string.isRequired, text: PropTypes.string.isRequired, reveal: PropTypes.bool };

/**
 * `AiQuestionBlock` — the AI's follow-up question inside a form, such as the
 * reflection question for a student. The page adds it once there is enough to
 * ask about; nobody has to accept it, and the answer is optional.
 *
 * THREE STATES, set by `status`:
 * - **generating**: a sunken Card. The AI icon pulses, a status line names what
 *   is being read, and an AI source trail walks `sources` one at a time.
 * - **ready**: the trail clears, the question fades in word by word, then the
 *   answer field. "Thought through 4 sources" opens the trail again.
 * - **empty**: a compact Empty state, "No question for Maya". Never an error,
 *   never a retry.
 *
 * The trail follows real work: `read` says how many sources are finished, and
 * the block never moves faster than one source per `stepMs`. A question that
 * arrives early still waits for the trail to finish. Without `sources` the card
 * shows only its pulsing header while it writes.
 *
 * It never blocks Submit and never takes focus from someone elsewhere: it only gives
 * back what a rewrite took away. Generating ends in the empty
 * state after `timeoutMs` (20 seconds) and calls `onTimeout`; a question that
 * comes later is not shown. Setting `status` back to `generating`, or a new
 * `name`, starts over. A block that is ready when it mounts shows the question
 * at once, with no trail and no reveal.
 *
 * In the reflection form the page adds the card once Goal progress and Effort
 * are answered. The visible question labels the answer field, and a status line
 * that is always mounted announces the work, the question and the empty state.
 */
const AiQuestionBlock = ({
    name,
    status = 'generating',
    sources = [],
    read = 0,
    stepMs = AI_QUESTION_STEP_MS,
    question,
    acknowledgment,
    answer,
    defaultAnswer = '',
    onAnswerChange,
    onTimeout,
    timeoutMs = AI_QUESTION_TIMEOUT_MS,
    className = '',
}) => {
    const [timedOut, setTimedOut] = useState(false);
    const [ownAnswer, setOwnAnswer] = useState(defaultAnswer);
    // Seen generating, so the trail and the reveal play. Otherwise the question is simply there.
    const [sawGenerating, setSawGenerating] = useState(status === 'generating');
    const [shownRead, setShownRead] = useState(status === 'generating' ? 0 : sources.length);
    const [height, setHeight] = useState(null);
    const onTimeoutRef = React.useRef(onTimeout);
    onTimeoutRef.current = onTimeout;
    const questionId = useId();

    // Back to generating, or about someone else: everything about the last run is dropped.
    const [run, setRun] = useState({ status, name, count: 0 });
    if (run.status !== status || run.name !== name) {
        const startsOver = run.name !== name || status === 'generating';
        setRun({ status, name, count: startsOver ? run.count + 1 : run.count });
        // An answer is about one person; it never follows the block to the next.
        if (run.name !== name) setOwnAnswer(defaultAnswer);
        if (startsOver) {
            setTimedOut(false);
            setSawGenerating(status === 'generating');
            setShownRead(status === 'generating' ? 0 : sources.length);
            setHeight(null);
        }
    }

    // Generating gives up after `timeoutMs`, and stays given up until the next run.
    useEffect(() => {
        if (status !== 'generating') return undefined;
        const timer = setTimeout(() => {
            setTimedOut(true);
            onTimeoutRef.current?.();
        }, timeoutMs);
        return () => clearTimeout(timer);
    }, [status, timeoutMs, run.count]);

    // When the source now on screen appeared: a step is measured from here, not from the last report.
    const appearedAt = React.useRef(0);
    const hasSources = sources.length > 0;
    useEffect(() => { appearedAt.current = Date.now(); }, [shownRead, hasSources, run.count]);

    // The trail catches up with the work, one source per step at most.
    const done = status === 'ready' ? sources.length : Math.min(read, sources.length);
    useEffect(() => {
        if (!sawGenerating || shownRead >= done) return undefined;
        const left = Math.max(0, appearedAt.current + stepMs - Date.now());
        const timer = setTimeout(() => setShownRead((count) => count + 1), left);
        return () => clearTimeout(timer);
    }, [sawGenerating, shownRead, done, stepMs, run.count]);

    // The card takes its body's height, so it grows and shrinks rather than jumps.
    const [body, setBody] = useState(null);
    useEffect(() => {
        if (!sawGenerating || !body || typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(() => setHeight(body.offsetHeight || null));
        observer.observe(body);
        return () => observer.disconnect();
    }, [sawGenerating, body]);

    // Every source read and the question in hand: the trail fades, then gives way.
    const trailDone = sawGenerating && status === 'ready' && sources.length > 0 && shownRead >= sources.length;
    const [cleared, setCleared] = useState(false);
    useEffect(() => {
        setCleared(false);
        if (!trailDone) return undefined;
        const timer = setTimeout(() => setCleared(true), AI_QUESTION_CLEAR_MS);
        return () => clearTimeout(timer);
    }, [trailDone]);
    const clearing = trailDone && !cleared;

    let shown = status;
    if (timedOut) shown = 'empty';
    if (status === 'ready' && !question) shown = 'empty';
    if (shown === 'ready' && sawGenerating && (shownRead < sources.length || clearing)) shown = 'generating';

    const controlled = answer !== undefined;
    const value = controlled ? answer : ownAnswer;

    let line = '';
    if (shown === 'generating') {
        line = sources[shownRead]?.status ?? `Writing a question about ${name}`;
    }

    // What the status line says. A question that was already there has not arrived, so it says nothing.
    let news = line;
    if (shown === 'empty') news = `There is no question for ${name}`;
    if (shown === 'ready' && sawGenerating) news = `A question about ${name} is ready`;
    // Writing again takes the answer field away. Whoever was on it waits on the block and
    // gets the field back, unless they have moved on or the block is about someone else.
    const root = useRef(null);
    const drawn = useRef({ shown, name });
    const owed = useRef(false);
    if (drawn.current.shown === 'ready' && shown !== 'ready' && typeof document !== 'undefined') {
        // Read while drawing: once drawn, the field is gone.
        owed.current = owed.current || Boolean(root.current?.contains(document.activeElement));
    }
    if (drawn.current.name !== name) owed.current = false;
    useLayoutEffect(() => {
        drawn.current = { shown, name };
        if (!owed.current) return;
        const waits = isFocusNowhere() || document.activeElement === root.current;
        if (shown !== 'ready') {
            if (isFocusNowhere()) borrowFocus(root.current).focus({ preventScroll: true });
            return;
        }
        owed.current = false;
        if (waits) root.current.querySelector('textarea')?.focus({ preventScroll: true });
    }, [shown, name]);

    // Filled after mounting, so the first words are a change the region announces.
    const [announcement, setAnnouncement] = useState('');
    useEffect(() => { setAnnouncement(news); }, [news]);

    return (
        <div
            ref={root}
            role="group"
            aria-label={`AI question about ${name}`}
            data-status={shown}
            className={['plus-ai-question', className].filter(Boolean).join(' ')}
        >
            {shown === 'empty' ? (
                <EmptyState
                    spacing="compact"
                    header={`No question for ${name}`}
                    description="A question shows up here when there is something worth asking."
                />
            ) : (
                <Card surface="sunken" className={sawGenerating ? 'plus-ai-question__card plus-ai-question__card--enter' : 'plus-ai-question__card'}>
                    <div className="plus-ai-question__room" style={height ? { height } : undefined}>
                        <div ref={setBody} className="plus-ai-question__body" aria-busy={shown === 'generating' || undefined}>
                            <div className="plus-ai-question__header">
                                <span className="plus-ai-question__icon" data-thinking={shown === 'generating' || undefined}>
                                    <AiIcon name="generate" size={16} />
                                </span>
                                <span className="plus-ai-question__title">Follow-up question</span>
                                <Tag text={`Written for ${name}`} color="purple" />
                                {/* Seen, not heard: the status line outside this busy body says it. */}
                                <span className="plus-ai-question__status" aria-hidden="true">
                                    <span key={line} className="plus-ai-question__status-text">{line}</span>
                                </span>
                            </div>
                            {shown === 'generating' ? (
                                sources.length > 0 && <AiSourceTrail className={clearing ? 'plus-ai-question__trail--clearing' : undefined} sources={sources} read={shownRead} stepMs={stepMs} />
                            ) : (
                                <div className="plus-ai-question__ready">
                                    {sources.length > 0 && (
                                        <Collapsible className="plus-ai-question__thought">
                                            <CollapsibleTrigger
                                                render={(triggerProps) => (
                                                    <Button
                                                        {...triggerProps}
                                                        appearance="subtle"
                                                        iconBefore="chevron-down"
                                                        text={`Thought through ${sources.length} ${sources.length === 1 ? 'source' : 'sources'}`}
                                                    />
                                                )}
                                            />
                                            <CollapsiblePanel className="plus-ai-question__panel">
                                                <ul className="plus-ai-question__findings">
                                                    {sources.map((source) => (
                                                        <li key={source.key}>
                                                            <span className="plus-ai-question__source">{source.label}</span>
                                                            {source.finding && <span>{source.finding}</span>}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </CollapsiblePanel>
                                        </Collapsible>
                                    )}
                                    {acknowledgment && <p className="plus-ai-question__ack">{acknowledgment}</p>}
                                    <Question id={questionId} text={question} reveal={sawGenerating} />
                                    <div className={sawGenerating ? 'plus-ai-question__answer plus-ai-question__answer--reveal' : 'plus-ai-question__answer'} style={{ '--ai-question-words': question.split(' ').length }}>
                                        <TextArea
                                            aria-labelledby={questionId}
                                            placeholder="Write what you noticed"
                                            rows={2}
                                            value={value}
                                            onChange={(event) => {
                                                if (!controlled) setOwnAnswer(event.target.value);
                                                onAnswerChange?.(event.target.value);
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </Card>
            )}
            {/* Mounted in every state, and outside anything `aria-busy`. A region of its own, not ui-sdk's shared
                one: several questions can be written at once, and the shared one keeps only the last words. */}
            <span className="visually-hidden" role="status">{announcement}</span>
        </div>
    );
};

AiQuestionBlock.propTypes = {
    /** Who the question is about: the student, "the session" or "yourself". */
    name: PropTypes.string.isRequired,
    /** Where the block is: being written, ready or quietly empty. */
    status: PropTypes.oneOf(AI_QUESTION_STATUSES),
    /** What the AI reads, in order. See AiSourceTrail. */
    sources: PropTypes.arrayOf(AI_SOURCE_SHAPE),
    /** How many sources the AI has finished reading. */
    read: PropTypes.number,
    /** The least time one source stays on screen, in milliseconds. */
    stepMs: PropTypes.number,
    /** The AI's question, once ready. Ready with none shows the empty state. */
    question: PropTypes.string,
    /** One optional line of acknowledgment before the question. */
    acknowledgment: PropTypes.string,
    /** The answer, when the page owns it. Pair it with `onAnswerChange`. */
    answer: PropTypes.string,
    /** The answer to start with, when the block holds its own. */
    defaultAnswer: PropTypes.string,
    /** Called with the answer's text on each edit. */
    onAnswerChange: PropTypes.func,
    /** Called when generating runs past `timeoutMs` and the block gives up. */
    onTimeout: PropTypes.func,
    /** How long generating may last, in milliseconds. */
    timeoutMs: PropTypes.number,
    /** Extra class names added to the block beside the component's own. */
    className: PropTypes.string,
};

export default AiQuestionBlock;
