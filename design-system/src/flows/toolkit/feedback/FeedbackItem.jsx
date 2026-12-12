import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Accordion,
    AiIcon,
    Avatar,
    Button,
    Comment,
    EvidenceBlock,
    Heading,
    Icon,
    RadioGroup,
    StatusTag,
    Tag,
    TextArea,
} from '@/components';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Indicators', 'Overflow'];

/** The three ratings an AI item takes, and the one question each asks next. */
export const RATINGS = [
    { value: 'helpful', label: 'Helpful', question: 'Will you try this in your next session?' },
    { value: 'not-helpful', label: 'Not helpful', question: 'What would make it useful?' },
    { value: 'inaccurate', label: 'Inaccurate', question: 'What did it miss?' },
];

/** The answers to "Will you try this in your next session?". */
const TRY_ANSWERS = [
    { value: 'yes', label: 'Yes' },
    { value: 'maybe', label: 'Maybe' },
    { value: 'no', label: 'No' },
];

/** The fewest characters a written answer takes. */
export const ANSWER_MINIMUM = 10;

const KIND_ICON = {
    well: { name: 'circle-check', color: 'success' },
    try: { name: 'lightbulb', color: 'warning' },
};

const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });
const subtle = { color: 'var(--ds-text-subtle)', margin: 0 };

/** One segment per session, filled for the sessions the item was seen in, with the count beside it. */
const Meter = ({ meter, kind }) => {
    const fill = (meter.tone ?? kind) === 'well' ? 'var(--ds-background-brand-bold)' : 'var(--ds-icon-warning)';
    return (
        <span role="img" aria-label={meter.label} data-testid="feedback-item-meter" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', flex: 'none' }}>
            <span aria-hidden="true" style={{ display: 'inline-flex', gap: 'var(--border-width-selected)' }}>
                {Array.from({ length: meter.of }, (_, index) => (
                    <span
                        key={index}
                        style={{
                            inlineSize: 'var(--inline-sm)',
                            blockSize: 'var(--stack-lg)',
                            borderRadius: 'var(--radius-full)',
                            background: index < meter.filled ? fill : 'var(--ds-background-neutral)',
                        }}
                    />
                ))}
            </span>
            <span aria-hidden="true" className="body-sm" style={{ color: 'var(--ds-text-subtlest)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {meter.text}
            </span>
        </span>
    );
};

Meter.propTypes = {
    meter: PropTypes.shape({ filled: PropTypes.number, of: PropTypes.number, text: PropTypes.string, label: PropTypes.string, tone: PropTypes.oneOf(['well', 'try']) }).isRequired,
    kind: PropTypes.oneOf(['well', 'try']).isRequired,
};

/** The closed row: the sentence, then the meter, the Example tag, who wrote it, the approval and the rating given. */
const ItemRow = ({ item, supervisor, ratedAs }) => (
    <span style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--inline-md)', font: 'var(--body-default)', letterSpacing: 'var(--body-default-tracking)', color: 'var(--ds-text)' }}>
        <span data-testid="feedback-item-text" style={{ flex: '1 1 0', minInlineSize: '40%' }}>{item.text}</span>
        {item.meter && <Meter meter={item.meter} kind={item.kind} />}
        {item.isExample && <Tag>Example</Tag>}
        {item.source === 'ai'
            ? <Tag type="agent" avatar={<AiIcon name="generate" size={12} />}>AI</Tag>
            : <Tag type="person">{supervisor}</Tag>}
        {item.approvedBy && !item.isExample && (
            <Icon name="user-check" color="success" label={`Approved by ${item.approvedBy}`} />
        )}
        {ratedAs && <StatusTag>{`Rated ${RATINGS.find((r) => r.value === ratedAs).label}`}</StatusTag>}
    </span>
);

ItemRow.propTypes = {
    item: PropTypes.object.isRequired,
    supervisor: PropTypes.string.isRequired,
    ratedAs: PropTypes.string,
};

/** "Was this helpful?", then the one follow-up question for the rating picked, then Submit rating. */
const Rating = ({ onSubmit }) => {
    const [rating, setRating] = useState(null);
    const [answer, setAnswer] = useState('');
    const picked = RATINGS.find((r) => r.value === rating);
    const isWritten = rating === 'not-helpful' || rating === 'inaccurate';
    const isAnswered = isWritten ? answer.trim().length >= ANSWER_MINIMUM : Boolean(answer);

    const pick = (next) => {
        setRating(next);
        setAnswer('');
    };

    return (
        <div style={stack('--stack-md')}>
            <RadioGroup
                legend="Was this helpful?"
                orientation="inline"
                options={RATINGS.map(({ value, label }) => ({ value, label }))}
                value={rating}
                onChange={pick}
            />
            {picked && (
                <div style={stack('--stack-md')}>
                    {isWritten ? (
                        <TextArea
                            key={rating}
                            label={picked.question}
                            value={answer}
                            onChange={(event) => setAnswer(event.target.value)}
                            caption={`${answer.length} characters · ${ANSWER_MINIMUM} minimum`}
                        />
                    ) : (
                        <RadioGroup
                            legend={picked.question}
                            orientation="inline"
                            options={TRY_ANSWERS}
                            value={answer || null}
                            onChange={setAnswer}
                        />
                    )}
                    <div>
                        <Button appearance="primary" text="Submit rating" isDisabled={!isAnswered} onClick={() => onSubmit({ rating, answer })} />
                    </div>
                </div>
            )}
        </div>
    );
};

Rating.propTypes = {
    onSubmit: PropTypes.func.isRequired,
};

/** The supervisor's note, the tutor's replies under it, then Reply or the reply field. */
const Thread = ({ item, supervisor, tutorName, onReply }) => {
    const [replies, setReplies] = useState([]);
    const [isReplying, setReplying] = useState(false);
    const [draft, setDraft] = useState('');
    const notes = item.thread ?? [];

    const send = () => {
        const text = draft.trim();
        setReplies((list) => [...list, { id: `reply-${list.length + 1}`, text }]);
        setDraft('');
        setReplying(false);
        onReply(item, text);
    };

    const cancel = () => {
        setDraft('');
        setReplying(false);
    };

    const replyComments = replies.map((reply) => (
        <Comment key={reply.id} avatar={<Avatar name={tutorName} size={24} />} author={tutorName} content={reply.text} />
    ));

    return (
        <div style={stack('--stack-lg')}>
            {notes.map((note, index) => (
                <Comment
                    key={note.id}
                    avatar={<Avatar name={note.author} size={24} />}
                    author={note.author}
                    time={note.time}
                    content={note.text}
                    nestedReplies={index === notes.length - 1 && replyComments.length ? replyComments : undefined}
                />
            ))}
            {!notes.length && replyComments}
            {isReplying ? (
                <div style={stack('--stack-md')}>
                    <TextArea label={`Reply to ${supervisor}`} isLabelHidden value={draft} onChange={(event) => setDraft(event.target.value)} />
                    <div style={{ display: 'flex', gap: 'var(--inline-md)' }}>
                        <Button appearance="primary" text="Send reply" isDisabled={!draft.trim()} onClick={send} />
                        <Button appearance="subtle" text="Cancel" onClick={cancel} />
                    </div>
                </div>
            ) : (
                <div>
                    <Button appearance="link" text="Reply" onClick={() => setReplying(true)} />
                </div>
            )}
        </div>
    );
};

Thread.propTypes = {
    item: PropTypes.object.isRequired,
    supervisor: PropTypes.string.isRequired,
    tutorName: PropTypes.string.isRequired,
    onReply: PropTypes.func.isRequired,
};

const LEARN_ICON = { lesson: 'graduation-cap', clip: 'video' };

/**
 * Feedback item: one Doing well or Try next item. Closed, it is one line:
 * the sentence, the meter on an AI item, who wrote it and whether the
 * supervisor approved it. Open, it says why it matters, then the excerpt
 * behind an AI item and its rating, or the supervisor's note and a Reply,
 * and Learn more when the item has a lesson or a clip. Submit rating folds
 * the item to a "Rated …" tag. Each item is its own Accordion container;
 * the page opens one at a time through `isOpen` and `onOpenChange`.
 */
const FeedbackItem = ({
    item,
    supervisor = 'Sam R.',
    tutorName = 'Jordan Diaz',
    isOpen,
    defaultOpen = false,
    onOpenChange = () => {},
    onRate = () => {},
    onReply = () => {},
    onLearnMore = () => {},
}) => {
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const [ratedAs, setRatedAs] = useState(null);
    const open = isOpen ?? ownOpen;
    const kindIcon = KIND_ICON[item.kind];

    const setOpen = (next) => {
        if (isOpen === undefined) setOwnOpen(next);
        onOpenChange(next);
    };

    const submitRating = (result) => {
        setRatedAs(result.rating);
        setOpen(false);
        onRate(item, result);
    };

    const canRate = item.isRateable && !item.isExample && !ratedAs;

    return (
        <Accordion
            data-testid="feedback-item"
            activeKey={open ? [item.id] : []}
            onSelect={(key) => setOpen(key === item.id)}
        >
            <Accordion.Item
                eventKey={item.id}
                elemBefore={<Icon name={kindIcon.name} color={kindIcon.color} />}
                header={<ItemRow item={item} supervisor={supervisor} ratedAs={ratedAs} />}
            >
                <div style={stack('--stack-xl')}>
                    <p data-testid="feedback-item-why" className="body-default" style={subtle}>{item.why}</p>
                    {item.excerpt && <EvidenceBlock title={item.excerpt.title} lines={item.excerpt.lines} />}
                    {item.source === 'supervisor' && (
                        <Thread item={item} supervisor={supervisor} tutorName={tutorName} onReply={onReply} />
                    )}
                    {canRate && <Rating onSubmit={submitRating} />}
                    {item.learnMore?.length > 0 && (
                        <div data-testid="feedback-item-learn-more" style={stack('--stack-sm')}>
                            <Heading size="xxs">Learn more</Heading>
                            {item.learnMore.map((link) => (
                                <div key={link.id}>
                                    <Button appearance="link" iconBefore={LEARN_ICON[link.kind]} text={link.text} onClick={() => onLearnMore(item, link)} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </Accordion.Item>
        </Accordion>
    );
};

const LINE = PropTypes.shape({ speaker: PropTypes.string, time: PropTypes.string, text: PropTypes.string.isRequired, isClaim: PropTypes.bool });

FeedbackItem.propTypes = {
    /** The item: its `kind` (`well` or `try`), `source` (`ai` or `supervisor`), sentence, meter, why, excerpt, thread and Learn more links. */
    item: PropTypes.shape({
        id: PropTypes.string.isRequired,
        kind: PropTypes.oneOf(['well', 'try']).isRequired,
        source: PropTypes.oneOf(['ai', 'supervisor']).isRequired,
        text: PropTypes.string.isRequired,
        why: PropTypes.string.isRequired,
        /** `tone` fills the segments as Try next on a Doing well item that counts misses. */
        meter: PropTypes.shape({ filled: PropTypes.number, of: PropTypes.number, text: PropTypes.string, label: PropTypes.string, tone: PropTypes.oneOf(['well', 'try']) }),
        excerpt: PropTypes.shape({ title: PropTypes.string, lines: PropTypes.arrayOf(LINE) }),
        thread: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, author: PropTypes.string, time: PropTypes.string, text: PropTypes.string })),
        learnMore: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, kind: PropTypes.oneOf(['lesson', 'clip']), text: PropTypes.string })),
        isRateable: PropTypes.bool,
        isExample: PropTypes.bool,
        approvedBy: PropTypes.string,
    }).isRequired,
    /** The supervisor's name, as their source tag and the reply field say it. */
    supervisor: PropTypes.string,
    /** The tutor's name on a reply they send. */
    tutorName: PropTypes.string,
    /** Whether the item is open, when the page owns it. */
    isOpen: PropTypes.bool,
    /** Whether the item starts open, when it holds its own state. */
    defaultOpen: PropTypes.bool,
    /** Called with the next open state when the row is pressed. */
    onOpenChange: PropTypes.func,
    /** Submit rating on an AI item: called with the item and `{ rating, answer }`. */
    onRate: PropTypes.func,
    /** Send reply on a supervisor item: called with the item and the reply text. */
    onReply: PropTypes.func,
    /** A Learn more lesson or clip: called with the item and the link. */
    onLearnMore: PropTypes.func,
};

export default FeedbackItem;
