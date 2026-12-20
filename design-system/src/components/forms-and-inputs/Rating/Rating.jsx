import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Rating as SdkRating, RatingItem } from '@ui-sdk/react/rating';
import { STAGGER } from '@/lib/listMotion';
import { useMotionReduced } from '@/lib/motionPreference';
import { resolveLegacyProps } from '@/lib/legacyProps';
import useFieldId from '../useFieldId';
import { LabelMarker } from '@/lib/field';
import Icon from '../../images-and-icons/Icon';
import './Rating.scss';

/** The scale, in order. Five is the whole of it — there is no other length. */
const RATING_VALUES = [1, 2, 3, 4, 5];

/**
 * How long the select stagger stays on the items after a pick: the last step's
 * delay plus the appearance transition. Past it the delay is gone, so a hover
 * or press that leaves an item returns without waiting.
 */
const STAGGER_WINDOW_MS = RATING_VALUES.length * STAGGER.gap + 400;

/**
 * Rating — one score out of five, in two types: icons with an optional
 * comments label under them, or icons with a number above each.
 *
 * Built on ui-sdk's Rating: a `radiogroup` of five `radio` buttons with one tab
 * stop, arrow keys that move the value and stop at the ends, and hidden inputs
 * that send it with its form under `name`. Each radio lies unseen over its
 * star; the star itself is a span that draws the circle and the icon. The label
 * is a `span` with an id, since there is no single control for a `<label for>`
 * to point at, and `id` lands on the group.
 */
const Rating = (rawProps) => {
    const {
        id,
        name,
        label,
        labelMarker,
        required = false,
        value = 0,
        type = 'comments', // 'comments' or 'numeric'
        showCommentsLabel = true,
        commentsLabel = 'Comments',
        disabled = false,
        onValueChange,
        onChange,
        className = '',
        style,
        icon = 'star',
        ...props
    } = resolveLegacyProps('Rating', rawProps);

    const fieldId = useFieldId(id);
    const hasLabel = Boolean(label);
    const labelId = hasLabel ? `${fieldId}-label` : undefined;
    const numericValue = Number.isFinite(value) ? value : 0;
    const checkedValue = RATING_VALUES.includes(numericValue) ? numericValue : null;
    const reduced = useMotionReduced();

    const prevValueRef = useRef(numericValue);
    const [staggerFrom, setStaggerFrom] = useState(numericValue);
    const [staggering, setStaggering] = useState(false);
    if (prevValueRef.current !== numericValue) {
        setStaggerFrom(prevValueRef.current);
        setStaggering(true);
        prevValueRef.current = numericValue;
    }
    useEffect(() => {
        if (!staggering) return undefined;
        const timer = setTimeout(() => setStaggering(false), STAGGER_WINDOW_MS);
        return () => clearTimeout(timer);
    }, [staggering, numericValue]);

    const handleValueChange = (next, details) => {
        onValueChange?.(next, details);
        onChange?.(next ?? 0);
    };

    // The icon fills every star up to the score; ARIA reports the one that is checked.
    const renderStar = ({ className: itemClass, style: itemStyle, ...item }, { index, disabled: off }) => {
        const selected = numericValue >= index;
        const stagger = selected && staggering && !reduced
            ? { '--plus-rating-stagger': `${Math.max(0, index - staggerFrom - 1) * STAGGER.gap}ms` }
            : undefined;
        return (
            <div className="plus-rating-star-group">
                <div className="plus-rating-item-wrapper">
                    {type === 'numeric' && <div className="plus-rating-item-label">{index}</div>}
                    <span
                        {...item}
                        className={[
                            itemClass,
                            selected ? 'plus-rating-item-selected' : 'plus-rating-item-unselected',
                            off ? 'plus-rating-item-disabled' : '',
                        ].filter(Boolean).join(' ')}
                        style={{ ...itemStyle, ...stagger }}
                    />
                </div>
            </div>
        );
    };

    const wrapperClasses = [
        'plus-rating-wrapper',
        disabled ? 'plus-rating-disabled' : '',
        className
    ].filter(Boolean).join(' ');

    return (
        <div className={wrapperClasses} style={style} {...props}>
            {hasLabel && (
                <span id={labelId} className="plus-rating-label">
                    {label}<LabelMarker marker={labelMarker} isRequired={required} />
                </span>
            )}
            <SdkRating
                className="plus-rating-container"
                id={fieldId}
                name={name}
                value={checkedValue}
                onValueChange={handleValueChange}
                disabled={disabled}
                required={required}
                // A hover tints the one star under the pointer; it does not fill the stars before it.
                previewOnHover={false}
                getValueLabel={(score) => `Rate ${score}`}
                aria-labelledby={labelId}
                aria-label={hasLabel ? undefined : 'Rating'}
            >
                <RatingItem className="plus-rating-item" render={renderStar}>
                    {({ index }) => <Icon name={icon} iconStyle={numericValue >= index ? 'solid' : undefined} size={16} />}
                </RatingItem>
            </SdkRating>
            {type === 'comments' && showCommentsLabel && (
                <div className="plus-rating-comments-label">
                    {commentsLabel}
                </div>
            )}
        </div>
    );
};

Rating.propTypes = {
    /** Id of the star group, which the label names. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Form key under which the chosen rating is sent with its form. */
    name: PropTypes.string,
    /** Visible label above the stars. It names the group; without one the group is named "Rating". */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Marks the radiogroup required (`aria-required`). Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Deprecated alias for `required`. */
    isRequired: PropTypes.bool,
    /** Current rating, 0 for none up to 5. Every star up to it is filled. Update it from `onValueChange`. */
    value: PropTypes.number,
    /** `comments` (default) shows the icons alone, with an optional comments label under them; `numeric` prints each number above its icon. */
    type: PropTypes.oneOf(['comments', 'numeric']),
    /** Shows `commentsLabel` under the stars. Applies to the `comments` type only. */
    showCommentsLabel: PropTypes.bool,
    /** Text under the stars in the `comments` type. Defaults to "Comments". */
    commentsLabel: PropTypes.node,
    /** Disables every icon so no rating can be picked. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Called with `(value, details)` when a different star is picked. `value` is 1 to 5, or `null` when the rating is cleared. */
    onValueChange: PropTypes.func,
    /** Deprecated. Called with the new rating, 1 to 5 or 0 when it is cleared; use `onValueChange`. */
    onChange: PropTypes.func,
    /** Extra class on the wrapper around the label and stars. */
    className: PropTypes.string,
    /** Inline style on the wrapper around the label and stars. */
    style: PropTypes.object,
    /** The glyph used for every choice: `star` (default) or `thumbs-up`. */
    icon: PropTypes.oneOf(['star', 'thumbs-up'])
};

export default Rating;
