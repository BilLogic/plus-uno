import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import Button from '@/components/buttons/Button';
import Toggle from '@/components/buttons/Toggle';
import ToggleGroup from '@/components/buttons/ToggleGroup';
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
 * Both thumbs are Toggles in a ToggleGroup: one tab stop, with arrow keys
 * between them, and `aria-pressed` true on the chosen one. Thumbs down is not the popup's trigger: the popup opens after the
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

    const rate = (chosen) => {
        // An agent sets the group's value by name, so a name that is not a rating can arrive here.
        if (![null, 'up', 'down'].includes(chosen)) return;
        if (!controlled) setOwn(chosen);
        onFeedback?.({ rating: chosen });
        setAsking(chosen === 'down');
    };

    // Skip and Send are done with the comment; Escape or an outside press keeps it for next time.
    const finish = () => {
        setComment('');
        close();
    };

    const send = () => {
        const text = comment.trim();
        if (text) onFeedback?.({ rating: 'down', comment: text });
        finish();
    };

    return (
        <div className={['plus-ai-feedback', className].filter(Boolean).join(' ')}>
            <ToggleGroup
                label="Rate this answer"
                value={rating ? [rating] : []}
                onValueChange={([next = null]) => rate(next)}
                data-agent-confirm={'Rates this answer in your name\nReplaces any rating you gave it'}
            >
                <Toggle
                    value="up"
                    iconBefore={thumb('up', rating === 'up')}
                    aria-label="Good answer"
                    title="Good answer"
                    appearance="subtle"
                    spacing="compact"
                />
                <Toggle
                    ref={downRef}
                    value="down"
                    iconBefore={thumb('down', rating === 'down')}
                    aria-label="Bad answer"
                    title="Bad answer"
                    appearance="subtle"
                    spacing="compact"
                />
            </ToggleGroup>
            {/* Beside the group, not in it: the group's arrow keys must not reach the comment. */}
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
                        <Button text="Skip" appearance="subtle" spacing="compact" onClick={finish} />
                        <Button text="Send" appearance="primary" spacing="compact" onClick={send} data-agent-confirm={'Sends the comment\nAttaches your Bad answer rating'} />
                    </div>
                </div>
            </Popup>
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
