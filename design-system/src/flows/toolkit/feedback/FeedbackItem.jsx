import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';

import {
    Accordion,
    Avatar,
    Button,
    Comment,
    EvidenceBlock,
    FeedbackRating,
    Heading,
    Icon,
    StatusTag,
    Tag,
    TextArea,
    useBlockedSubmit,
} from '@/components';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Indicators', 'Overflow'];

/** The words each rating takes on the folded item's tag, keyed as `FeedbackRating` reports them. */
const RATED_AS = { helpful: 'Helpful', 'not-helpful': 'Not helpful', inaccurate: 'Inaccurate' };

const KIND_ICON = {
    well: { name: 'circle-check', color: 'success' },
    try: { name: 'lightbulb', color: 'warning' },
};

const stack = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });
const subtle = { color: 'var(--ds-text-subtle)', margin: 0 };

/** One segment per session, filled for the sessions the item was seen in, with the count beside it. Doing well draws no bar. */
const Meter = ({ meter, kind }) => {
    const showBar = kind !== 'well';
    const fill = (meter.tone ?? kind) === 'well' ? 'var(--ds-background-brand-bold)' : 'var(--chart-warning)';
    return (
        <span role="img" aria-label={meter.label} data-testid="feedback-item-meter" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', flex: 'none' }}>
            {showBar && (
                <span aria-hidden="true" data-testid="feedback-item-meter-bar" style={{ display: 'inline-flex', gap: 'var(--border-width-selected)' }}>
                    {Array.from({ length: meter.of }, (_, index) => (
                        <span
                            key={index}
                            style={{
                                inlineSize: 'var(--inline-sm)',
                                blockSize: 'var(--stack-lg)',
                                borderRadius: 'var(--radius-full)',
                                background: index < meter.filled ? fill : 'var(--ds-background-neutral-hovered)',
                                printColorAdjust: 'exact',
                            }}
                        />
                    ))}
                </span>
            )}
            <span aria-hidden="true" className="body-sm" style={{ color: 'var(--ds-text-subtlest)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {meter.text}
            </span>
        </span>
    );
};

Meter.propTypes = {
    meter: PropTypes.shape({ filled: PropTypes.number, of: PropTypes.number, text: PropTypes.string, label: PropTypes.string }).isRequired,
    kind: PropTypes.oneOf(['well', 'try']).isRequired,
};

/** The closed row: the sentence, then the meter, the Example tag, who wrote it, the approval and the rating given. */
const ItemRow = ({ item, supervisor, ratedAs }) => (
    <span style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--inline-md)', font: 'var(--body-default)', letterSpacing: 'var(--body-default-tracking)', color: 'var(--ds-text)' }}>
        <span data-testid="feedback-item-text" style={{ flex: '1 1 0', minInlineSize: '40%' }}>{item.text}</span>
        {item.meter && <Meter meter={item.meter} kind={item.kind} />}
        {item.isExample && <Tag>Example</Tag>}
        {item.source === 'ai'
            ? <Tag type="agent">AI</Tag>
            : <Tag type="person">{supervisor}</Tag>}
        {item.approvedBy && !item.isExample && (
            <Icon name="user-check" color="success" label={`Approved by ${item.approvedBy}`} />
        )}
        {ratedAs && <StatusTag>{`Rated ${RATED_AS[ratedAs]}`}</StatusTag>}
    </span>
);

ItemRow.propTypes = {
    item: PropTypes.object.isRequired,
    supervisor: PropTypes.string.isRequired,
    ratedAs: PropTypes.string,
};

/** What the reply field says when Send reply is pressed with nothing in it, worded as the Forms pattern words a missing field. */
export const REPLY_MISSING = 'Enter a reply';

/** An item nobody has answered yet: the replies sent, the one being written (`null` while the field is closed), and the rating and comment before and after it is sent. */
export const UNANSWERED = { replies: [], draft: null, rating: null, comment: '', ratedAs: null };

/**
 * The supervisor's note, the tutor's replies under it, then Reply or the
 * reply field. Send reply stays enabled: pressed empty, it marks the field
 * and moves focus into it. Opening the field focuses it; Send reply and
 * Cancel hand focus back to Reply, and the reply sent is announced. The replies
 * and the one being written are the item's, so folding it keeps them.
 */
const Thread = ({ item, supervisor, tutorName, replies, draft, onWorkChange, onReply }) => {
    const isReplying = draft !== null;
    const [isMissing, setMissing] = useState(false);
    const rootRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(rootRef);
    const hasToggled = useRef(false);
    const notes = item.thread ?? [];

    // The field takes focus when it opens; Reply gets it back when the field closes.
    useEffect(() => {
        if (!hasToggled.current) return;
        const root = rootRef.current;
        if (isReplying) root?.querySelector('textarea')?.focus();
        else [...(root?.querySelectorAll('button') ?? [])].find((b) => b.textContent.trim() === 'Reply')?.focus();
    }, [isReplying]);

    const change = (work) => {
        hasToggled.current = true;
        onWorkChange(work);
    };

    const close = (work) => {
        setMissing(false);
        change({ draft: null, ...work });
    };

    const send = () => {
        const text = draft.trim();
        if (!text) {
            setMissing(true);
            showFirstField();
            return;
        }
        announce(text);
        close({ replies: [...replies, { id: `reply-${replies.length + 1}`, text }] });
        onReply(item, text);
    };

    const replyComments = replies.map((reply) => (
        <Comment key={reply.id} avatar={<Avatar name={tutorName} size={24} />} author={tutorName} content={reply.text} />
    ));

    return (
        <div ref={rootRef} style={stack('--stack-lg')}>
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
                    <TextArea
                        label={`Reply to ${supervisor}`}
                        value={draft}
                        invalid={isMissing}
                        errorMessage={REPLY_MISSING}
                        onChange={(event) => {
                            onWorkChange({ draft: event.target.value });
                            if (event.target.value.trim()) setMissing(false);
                        }}
                    />
                    <div style={{ display: 'flex', gap: 'var(--inline-md)' }}>
                        <Button appearance="primary" text="Send reply" onClick={send} data-agent-confirm={`Sends your reply to ${supervisor}`} />
                        <Button appearance="subtle" text="Cancel" onClick={() => close()} />
                    </div>
                </div>
            ) : (
                <div>
                    <Button appearance="link" text="Reply" onClick={() => change({ draft: '' })} />
                </div>
            )}
        </div>
    );
};

Thread.propTypes = {
    item: PropTypes.object.isRequired,
    supervisor: PropTypes.string.isRequired,
    tutorName: PropTypes.string.isRequired,
    replies: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, text: PropTypes.string })).isRequired,
    draft: PropTypes.string,
    onWorkChange: PropTypes.func.isRequired,
    onReply: PropTypes.func.isRequired,
};

const LEARN_ICON = { lesson: 'graduation-cap', clip: 'video' };

/** The excerpt's header: who and when, then the time in the recording, as plain text. */
const excerptTitle = ({ title, time }) => [title, time].filter(Boolean).join(' · ');

/**
 * Feedback item: one Doing well or Try next item. Closed, it is one line:
 * the sentence, the meter on an AI item, who wrote it and whether the
 * supervisor approved it. Open, it says why it matters, then the excerpt
 * behind an AI item and its rating, or the supervisor's note and a Reply,
 * and Learn more when the item has a lesson or a clip. The rating is Core
 * `FeedbackRating`: Helpful, or Send after Not helpful or Inaccurate, folds
 * the item to a "Rated …" tag and puts focus on its row. Each item is its
 * own Accordion container; the page opens one at a time through `open`
 * and `onOpenChange`. What the tutor did in it (`work`) stays when it folds.
 * The page holds it, so it stays when the item leaves the page too, and an
 * item rated once is not rated again.
 */
const FeedbackItem = ({
    item,
    supervisor = 'Sam R.',
    tutorName = 'Jordan Diaz',
    open: openProp,
    defaultOpen = false,
    ratedAs: ratedAsProp,
    onOpenChange = () => {},
    work: workProp,
    onWorkChange = () => {},
    onRate = () => {},
    onReply = () => {},
    onLearnMore = () => {},
}) => {
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const [ownWork, setOwnWork] = useState(UNANSWERED);
    const { replies, draft, rating, comment, ratedAs: workRatedAs } = workProp ?? ownWork;
    const rootRef = useRef(null);
    const justRated = useRef(false);
    const open = openProp ?? ownOpen;
    const ratedAs = ratedAsProp !== undefined ? ratedAsProp : (workRatedAs ?? null);
    const kindIcon = KIND_ICON[item.kind];

    const setOpen = (next) => {
        if (openProp === undefined) setOwnOpen(next);
        onOpenChange(next);
    };

    const changeWork = (change) => {
        if (workProp === undefined) setOwnWork((before) => ({ ...before, ...change }));
        onWorkChange(change);
    };

    // Once rated, the rating leaves with the closing body, so the row takes focus and reads its "Rated …" tag.
    // Mounting with an item already rated does not move focus.
    useEffect(() => {
        if (justRated.current && ratedAs) {
            justRated.current = false;
            rootRef.current?.querySelector('[aria-expanded]')?.focus();
        }
    }, [ratedAs]);

    // FeedbackRating reports every press, and Send with the comment. Helpful asks nothing, so its press is the rating;
    // Not helpful and Inaccurate count once Send reports `comment`. A cleared rating (null) is not one.
    const rate = (result) => {
        if (ratedAs) return;
        if (!result.rating || (result.rating !== 'helpful' && !('comment' in result))) {
            changeWork({ rating: result.rating });
            return;
        }
        justRated.current = true;
        changeWork({ rating: null, comment: '', ratedAs: result.rating });
        setOpen(false);
        onRate(item, result);
    };

    const canRate = item.isRateable && !item.isExample && !ratedAs;

    return (
        <div ref={rootRef}>
            <Accordion
                data-testid="feedback-item"
                value={open ? [item.id] : []}
                onValueChange={(key) => setOpen(key === item.id)}
            >
                <Accordion.Item
                    value={item.id}
                    elemBefore={<Icon name={kindIcon.name} color={kindIcon.color} />}
                    header={<ItemRow item={item} supervisor={supervisor} ratedAs={ratedAs} />}
                >
                    <div style={stack('--stack-xl')}>
                        <p data-testid="feedback-item-why" className="body-default" style={subtle}>{item.why}</p>
                        {item.excerpt && <EvidenceBlock title={excerptTitle(item.excerpt)} lines={item.excerpt.lines} />}
                        {item.source === 'supervisor' && (
                            <Thread
                                item={item}
                                supervisor={supervisor}
                                tutorName={tutorName}
                                replies={replies}
                                draft={draft}
                                onWorkChange={changeWork}
                                onReply={onReply}
                            />
                        )}
                        {canRate && (
                            <FeedbackRating
                                defaultValue={rating}
                                defaultComment={comment}
                                onCommentChange={(text) => changeWork({ comment: text })}
                                onFeedback={rate}
                            />
                        )}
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
        </div>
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
        meter: PropTypes.shape({ filled: PropTypes.number, of: PropTypes.number, text: PropTypes.string, label: PropTypes.string }),
        /** `title` is who and when; `time` is where in the recording the lines start, shown last in the header. */
        excerpt: PropTypes.shape({ title: PropTypes.string, time: PropTypes.string, lines: PropTypes.arrayOf(LINE) }),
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
    open: PropTypes.bool,
    /** Whether the item starts open, when it holds its own state. */
    defaultOpen: PropTypes.bool,
    /** How the tutor rated this item: 'helpful', 'not-helpful', or 'inaccurate'. */
    ratedAs: PropTypes.oneOf(['helpful', 'not-helpful', 'inaccurate']),
    /** Called with the next open state when the row is pressed. */
    onOpenChange: PropTypes.func,
    /** What the tutor did in the item, when the page holds it: `replies` sent, the `draft` of one (null when none is being written), a `rating` and `comment` not sent yet, and `ratedAs` once it is. */
    work: PropTypes.shape({
        replies: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, text: PropTypes.string })),
        draft: PropTypes.string,
        rating: PropTypes.oneOf(Object.keys(RATED_AS)),
        comment: PropTypes.string,
        ratedAs: PropTypes.oneOf(Object.keys(RATED_AS)),
    }),
    /** Called with the parts of `work` that changed. */
    onWorkChange: PropTypes.func,
    /** A rating on an AI item: called with the item and `{ rating }` for Helpful, or `{ rating, comment }` on Send after Not helpful or Inaccurate. */
    onRate: PropTypes.func,
    /** Send reply on a supervisor item: called with the item and the reply text. */
    onReply: PropTypes.func,
    /** A Learn more lesson or clip: called with the item and the link. */
    onLearnMore: PropTypes.func,
};

export default FeedbackItem;
