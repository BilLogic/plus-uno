import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import IconButton from '@/components/buttons/IconButton';
import Button from '@/components/buttons/Button';
import TextArea from '@/components/forms-and-inputs/TextArea';
import Popup from '@/components/containers/Popup';
import Icon from '../../images-and-icons/Icon';
import './AiMessage.scss';

const thumb = (direction, selected) => (
    <Icon name={`thumbs-${direction}`} iconStyle={selected ? 'solid' : 'regular'} />
);

/**
 * Thumbs up and down on an AI answer. Two buttons, at most one chosen: a press reports `{ rating }` through `onFeedback`, a second press
 * on the same thumb clears it (`rating: null`). Thumbs down also opens a
 * popup for an optional comment, sent as `{ rating: 'down', comment }`.
 * Both thumbs are plain toggle buttons and report `aria-pressed`, true on the
 * chosen one. Thumbs down is not the popup's trigger: the popup opens after the
 * pick, anchored to the thumb, takes focus, and hands it back to the thumb on close.
 * A rating is confirmed quietly, in words a screen reader hears, and a
 * change of rating is announced as well.
 */
export const AiFeedback = ({ value, defaultValue = null, onFeedback, className = '' }) => {
    const controlled = value !== undefined;
    const [own, setOwn] = useState(defaultValue);
    const rating = controlled ? value : own;
    const [asking, setAsking] = useState(false);
    const [comment, setComment] = useState('');
    const downRef = useRef(null);
    const returnFocus = useRef(false);

    // Every way the popup closes (Skip, Send, Escape, an outside press) hands focus back
    // to Bad answer, unless it has already moved to another control on purpose. The popup
    // itself may hold focus, so the check is on its surface, not only on what is in it.
    useEffect(() => {
        if (asking || !returnFocus.current) return;
        returnFocus.current = false;
        const active = document.activeElement;
        const parked = !active || active === document.body || active.closest?.('.plus-ai-feedback__popup');
        if (parked) downRef.current?.focus();
    }, [asking]);

    const close = () => {
        returnFocus.current = true;
        setAsking(false);
    };

    const rate = (next) => {
        const chosen = rating === next ? null : next;
        if (!controlled) setOwn(chosen);
        onFeedback?.({ rating: chosen });
        setAsking(chosen === 'down');
        setComment('');
    };

    const send = () => {
        const text = comment.trim();
        if (text) onFeedback?.({ rating: 'down', comment: text });
        close();
    };

    return (
        <div className={['plus-ai-feedback', className].filter(Boolean).join(' ')}>
            <div role="group" aria-label="Rate this answer" data-agent-confirm="Rates this answer in your name and replaces any rating you gave it" className="plus-ai-feedback__buttons">
                <IconButton
                    icon={thumb('up', rating === 'up')}
                    label="Good answer"
                    appearance="subtle"
                    spacing="compact"
                    isSelected={rating === 'up'}
                    onClick={() => rate('up')}
                />
                <IconButton
                    ref={downRef}
                    icon={thumb('down', rating === 'down')}
                    label="Bad answer"
                    appearance="subtle"
                    spacing="compact"
                    isSelected={rating === 'down'}
                    onClick={() => rate('down')}
                />
                <Popup
                    triggerType="manual"
                    open={asking}
                    onOpenChange={(open) => { if (!open) close(); }}
                    placement="bottom-start"
                    title="What went wrong?"
                    anchor={downRef}
                    className="plus-ai-feedback__popup"
                    rootClose
                    finalFocus={() => downRef.current}
                >
                    <div className="plus-ai-feedback__ask">
                        <TextArea
                            label="What went wrong?"
                            isLabelHidden
                            caption="Optional. It helps the AI get better."
                            rows={2}
                            value={comment}
                            onChange={(event) => setComment(event.target.value)}
                        />
                        <div className="plus-ai-feedback__actions">
                            <Button text="Skip" appearance="subtle" spacing="compact" onClick={close} />
                            <Button text="Send" appearance="primary" spacing="compact" onClick={send} data-agent-confirm="Sends the comment and attaches your Bad answer rating" />
                        </div>
                    </div>
                </Popup>
            </div>
            <span role="status" className="plus-ai-feedback__thanks">
                {/* Each rating has its own words, so a change of mind is announced too. */}
                {rating === 'up' && 'Thanks. Marked as a good answer.'}
                {rating === 'down' && 'Thanks. Marked as a bad answer.'}
            </span>
        </div>
    );
};

AiFeedback.propTypes = {
    /** The rating, owned by the page: `up`, `down` or null. */
    value: PropTypes.oneOf(['up', 'down', null]),
    /** The first rating when the component holds its own. */
    defaultValue: PropTypes.oneOf(['up', 'down', null]),
    /** Called with `{ rating }` on a press, and `{ rating: 'down', comment }` when a comment is sent. */
    onFeedback: PropTypes.func,
    className: PropTypes.string,
};

export default AiFeedback;
