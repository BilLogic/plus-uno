import React from 'react';
import PropTypes from 'prop-types';
import useFieldId from '../useFieldId';
import { FieldCaption, FieldFrame, FieldLabel, fieldDescription, toneProps } from '@/lib/field';

/**
 * `Field` -- the label, caption and error every PLUS field draws, around a
 * control PLUS has no field for, such as a list that stays open or a picker of
 * your own. `TextField`, `Select` and the rest already draw theirs.
 *
 * The one child gets `id`, `aria-labelledby`, `aria-describedby`,
 * `aria-invalid`, `aria-required` and `disabled`. A function child is called
 * with the same, to put them on the right element.
 */
const Field = ({
    id,
    label,
    labelMarker,
    isLabelHidden = false,
    info,
    caption,
    invalid = false,
    errorMessage,
    warningMessage,
    successMessage,
    required = false,
    disabled = false,
    className = '',
    children,
}) => {
    const fieldId = useFieldId(id);
    const labelId = `${fieldId}-label`;
    // One caption, the same way every PLUS field picks it: an error, else a warning, else a confirmation, else help.
    let tone = 'help';
    let message = caption;
    if (invalid) [tone, message] = ['invalid', errorMessage || caption];
    else if (warningMessage) [tone, message] = ['warning', warningMessage];
    else if (successMessage) [tone, message] = ['success', successMessage];
    const { field, control } = toneProps(tone);
    const own = typeof children === 'function' ? undefined : children?.props['aria-describedby'];
    const { messageId, describedBy } = fieldDescription({ fieldId, message, describedBy: own });
    const wiring = {
        id: fieldId,
        'aria-labelledby': labelId,
        'aria-describedby': describedBy,
        'aria-invalid': control['aria-invalid'],
        'aria-required': required || undefined,
        disabled: disabled || undefined,
        'aria-disabled': disabled || undefined,
    };
    // What the field has nothing to say about stays as the child set it.
    const said = Object.fromEntries(Object.entries(wiring).filter(([, value]) => value !== undefined));
    return (
        <FieldFrame disabled={disabled} invalid={field.invalid} className={className}>
            <FieldLabel id={labelId} htmlFor={fieldId} labelMarker={labelMarker} required={required} info={info} hidden={isLabelHidden}>
                {label}
            </FieldLabel>
            {typeof children === 'function' ? children(wiring) : children && React.cloneElement(children, said)}
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>
    );
};

Field.propTypes = {
    /** The control's id. One is made when you leave it out. */
    id: PropTypes.string,
    /** Names the control. */
    label: PropTypes.node.isRequired,
    /** Marks the form's minority case after the label. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Keeps the label for a screen reader and takes it out of sight. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help under the control. A message takes its place. */
    caption: PropTypes.node,
    /** Draws the error and sets `aria-invalid`; `errorMessage` says why, and is announced. */
    invalid: PropTypes.bool,
    /** Shown in place of `caption` when `invalid` is true. */
    errorMessage: PropTypes.node,
    /** A warning under the control. The value is accepted. */
    warningMessage: PropTypes.node,
    /** A confirmation under the control. */
    successMessage: PropTypes.node,
    /** Tells a screen reader the control has to be filled in. */
    required: PropTypes.bool,
    /** Greys the label and tells the control. */
    disabled: PropTypes.bool,
    /** Extra class names for the outer element. */
    className: PropTypes.string,
    /** The control, or a function called with the props to put on it. */
    children: PropTypes.oneOfType([PropTypes.element, PropTypes.func]).isRequired,
};

export default Field;
