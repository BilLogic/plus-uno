import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar, Button, Comment, EmptyState, Tag, TextArea, Toggle, useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { formatTime, initialsOf } from './clipTime.js';
import './Clip.scss';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Errors', 'Empty', 'Common actions'];

const NO_DRAFT = { text: '', at: null };

/**
 * Comments on a clip, each at a moment of it. The box comments at where the video is; the moment
 * is held once the person starts writing, so a clip that plays on does not move it. A comment
 * that does not post stays in the box. A person can delete their own.
 */
export const ClipComments = ({
    comments = [], time = 0, draft: draftProp, onDraftChange, onPost, onSeek, onLike, onDelete,
}) => {
    const formRef = useRef(null);
    const [own, setOwn] = useState(NO_DRAFT);
    const [status, setStatus] = useState('idle');
    const [isBlank, setBlank] = useState(false);
    const { showFirstField } = useBlockedSubmit(formRef);
    const draft = draftProp ?? own;
    const at = draft.at ?? time;

    const setDraft = (next) => {
        setOwn(next);
        onDraftChange?.(next);
    };
    const write = (text) => {
        if (text.trim()) setBlank(false);
        setDraft({ text, at: text ? at : null });
    };
    const post = async (event) => {
        // The rest of a double press would land on the box this one emptied, and call it blank.
        if (status === 'sending' || isSecondHalf(event)) return;
        const text = draft.text.trim();
        if (!text) {
            setBlank(true);
            showFirstField();
            return;
        }
        setStatus('sending');
        try {
            await onPost?.({ text, at });
            setDraft(NO_DRAFT);
            setStatus('idle');
            // The box is empty again and ready for the next one.
            formRef.current?.querySelector('textarea')?.focus();
        } catch {
            setStatus('failed');
            showFirstField();
        }
    };
    const remove = (comment) => {
        // Its button leaves with it, so focus goes to the box above the list.
        formRef.current?.querySelector('textarea')?.focus();
        onDelete?.(comment);
    };

    return (
        <div className="plus-clip-comments">
            <div ref={formRef} className="plus-clip-comments__form">
                <TextArea
                    label={`Comment at ${formatTime(at)}`}
                    rows={2}
                    maxLength={300}
                    value={draft.text}
                    onValueChange={write}
                    readOnly={status === 'sending'}
                    invalid={isBlank || status === 'failed'}
                    errorMessage={isBlank ? 'Write a comment first.' : 'Your comment didn’t post. Check your connection, then Try again.'}
                />
                <Button text={status === 'failed' ? 'Try again' : 'Post comment'} isLoading={status === 'sending'} onClick={post} />
            </div>
            {comments.length === 0 ? (
                <EmptyState spacing="compact" icon="comment" header="No comments yet" description="Say what you noticed, or what you will try." />
            ) : (
                <ul className="plus-clip-comments__list" aria-label="Comments">
                    {comments.map((comment) => (
                        <li key={comment.id}>
                            <Comment
                                avatar={<Avatar size={24} initials={initialsOf(comment.author)} />}
                                author={(
                                    <span className="plus-clip-comments__author">
                                        {comment.author}
                                        {comment.isLead ? <Tag text="Lead" /> : null}
                                    </span>
                                )}
                                time={comment.time}
                                content={(
                                    <span>
                                        <Button
                                            appearance="link"
                                            spacing="compact"
                                            className="plus-clip-time"
                                            text={formatTime(comment.at)}
                                            aria-label={`${formatTime(comment.at)}, go to this moment`}
                                            onClick={() => onSeek?.(comment.at)}
                                        />
                                        {' '}
                                        {comment.text}
                                    </span>
                                )}
                                actions={(
                                    <>
                                        {comment.isOwn ? null : (
                                            <Toggle
                                                appearance="subtle"
                                                spacing="compact"
                                                iconBefore="thumbs-up"
                                                text={String(comment.likes)}
                                                aria-label={`${comment.likes} ${comment.likes === 1 ? 'like' : 'likes'}, like ${comment.author}’s comment`}
                                                pressed={Boolean(comment.isLiked)}
                                                onPressedChange={(next) => onLike?.(comment, next)}
                                            />
                                        )}
                                        {comment.isOwn ? (
                                            <Button appearance="subtle" spacing="compact" text="Delete" onClick={() => remove(comment)} />
                                        ) : null}
                                    </>
                                )}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

ClipComments.propTypes = {
    /** The comments, oldest first. `isOwn` is the person's: it can be deleted. `isLiked` is their like, counted in `likes`. */
    comments: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        author: PropTypes.string.isRequired,
        isLead: PropTypes.bool,
        time: PropTypes.string.isRequired,
        at: PropTypes.number.isRequired,
        text: PropTypes.string.isRequired,
        likes: PropTypes.number.isRequired,
        isLiked: PropTypes.bool,
        isOwn: PropTypes.bool,
    })),
    /** Where the video is, in seconds: a new comment is about this moment. */
    time: PropTypes.number,
    /** What is written so far and the moment it is about. When omitted, the part holds its own. */
    draft: PropTypes.shape({ text: PropTypes.string.isRequired, at: PropTypes.number }),
    /** Called with the draft on every edit, and with an empty one once it posts. */
    onDraftChange: PropTypes.func,
    /** Called with `{ text, at }`. Return a promise: the box waits for it, and keeps the words if it fails. */
    onPost: PropTypes.func,
    /** Called with a comment's second when its time is pressed. */
    onSeek: PropTypes.func,
    /** Called with a comment and whether it is now liked. */
    onLike: PropTypes.func,
    /** Called with the person's own comment when they delete it. */
    onDelete: PropTypes.func,
};

export default ClipComments;
