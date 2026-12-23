import React from 'react';
import PropTypes from 'prop-types';
import Icon from '@/components/images-and-icons/Icon';
import { ScrollRegion } from '@/lib/ScrollRegion';
import { useFieldsetDisabled } from './FieldFrame';
import './FieldBox.scss';

/**
 * FieldBox — the one box behind every text-like input.
 *
 * It owns the height, the border, the fill and the state. A host (Text field,
 * Text area) decides only what goes in its three slots: `elemBefore` (an icon, an affix, an addon), the content (`children`,
 * normally the control itself) and `elemAfter` (an icon, a caret, steppers,
 * "saving…").
 *
 * An invalid box draws a danger icon when its host opts in with `invalidIcon`, first in Trailing and before the
 * host's own parts (clear, caret, steppers), so the border is not the only
 * sign. It is decorative: the host's control already carries `aria-invalid`
 * and the caption says why. A disabled box draws none. Drawing it here, the
 * one box every field shares, is what keeps a field built from another
 * (Inline editable text field, the rename field in Tag input) from drawing it twice.
 * A read-only box keeps its danger edge but draws no icon, because its value
 * cannot be corrected in place.
 *
 * Hover and focus are live states, drawn from the pointer and from
 * `:focus-within`, so a host never tracks them. `state` exists only to draw
 * them still, for documentation; the Figma set has them as variants.
 *
 * One focus ring at a time. The box rings while the cursor is in its control.
 * While a tag, button or link inside it has keyboard focus, only that part
 * rings and the box looks as it does at rest.
 *
 * The chrome half of the field split (A7): label, caption and error live in
 * `FieldFrame` instead. It is a part: not exported from the barrel, never
 * placed on a screen alone.
 */
const FieldBox = ({
    spacing = 'default',
    subtle = false,
    disabled: disabledProp = false,
    readOnly = false,
    invalid = false,
    invalidIcon = false,
    valid = false,
    warning = false,
    busy = false,
    multiline = false,
    grow = false,
    state,
    scrollingProps,
    elemBefore,
    elemAfter,
    children,
    className = '',
    style,
    ...props
}) => {
    // Inside a disabled Fieldset the control is off, so its box looks off too.
    const fieldsetDisabled = useFieldsetDisabled();
    const disabled = disabledProp || fieldsetDisabled;
    const classes = [
        'plus-field',
        `plus-field--${spacing}`,
        subtle && 'plus-field--subtle',
        disabled && 'plus-field--disabled',
        readOnly && !disabled && 'plus-field--readonly',
        invalid && 'plus-field--invalid',
        warning && !invalid && 'plus-field--warning',
        valid && !invalid && !warning && 'plus-field--valid',
        busy && 'plus-field--busy',
        multiline && 'plus-field--multiline',
        grow && !multiline && 'plus-field--grow',
        state && state !== 'default' && `plus-field--${state}`,
        className,
    ].filter(Boolean).join(' ');

    /*
     * A press on the box's own padding puts the caret in the control, so the
     * whole box behaves as the field it looks like. Presses on a slot's own
     * controls (a stepper, an addon button) are theirs and are left alone.
     */
    const handleMouseDown = (event) => {
        if (event.target !== event.currentTarget) return;
        const control = event.currentTarget.querySelector('input, textarea');
        if (!control || control.disabled) return;
        event.preventDefault();
        control.focus();
    };

    const showInvalidIcon = invalidIcon && invalid && !disabled && !readOnly;

    return (
        <div
            className={classes}
            style={style}
            data-spacing={spacing}
            /* Marks the whole box inactive, so its affixes and icons are read
             * as part of a disabled control and not as text on their own. */
            aria-disabled={disabled || undefined}
            onMouseDown={handleMouseDown}
            {...props}
        >
            {elemBefore && <span className="plus-field__leading">{elemBefore}</span>}
            {scrollingProps
                ? <ScrollRegion as="span" className="plus-field__content" scrollingProps={scrollingProps}>{children}</ScrollRegion>
                : <span className="plus-field__content">{children}</span>}
            {(elemAfter || showInvalidIcon) && (
                <span className="plus-field__trailing">
                    {showInvalidIcon && <Icon name="circle-exclamation" iconStyle="solid" size={16} color="danger" className="plus-field__invalid-icon" />}
                    {elemAfter}
                </span>
            )}
        </div>
    );
};

FieldBox.propTypes = {
    /** `default` draws 40 and `compact` draws 32. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Borderless at rest, for editing in place. Editing looks the same as the standard field. */
    subtle: PropTypes.bool,
    disabled: PropTypes.bool,
    readOnly: PropTypes.bool,
    invalid: PropTypes.bool,
    /** Draws a danger icon first in Trailing while `invalid`. Only the single-line pickers and inputs opt in; Text area does not. */
    invalidIcon: PropTypes.bool,
    valid: PropTypes.bool,
    warning: PropTypes.bool,
    /** Something is happening in Trailing ("saving…"), so a subtle field keeps it on show. */
    busy: PropTypes.bool,
    /** The content is several lines (Textarea): slots align to the top, and the box starts at 80 and grows. */
    multiline: PropTypes.bool,
    /** The content wraps (tags in a Tag field): the box starts at its height and grows with each row. */
    grow: PropTypes.bool,
    /** Draws a live state still, for documentation. Live hover and focus need nothing. */
    state: PropTypes.oneOf(['default', 'hover', 'focus']),
    /** Pass it, `{}` included, when the content scrolls sideways: what the content also gets while it scrolls. With nothing in it to Tab to it is a tab stop then, so give it a role and a name. */
    scrollingProps: PropTypes.object,
    elemBefore: PropTypes.node,
    elemAfter: PropTypes.node,
    children: PropTypes.node,
    className: PropTypes.string,
    style: PropTypes.object,
};

export default FieldBox;
