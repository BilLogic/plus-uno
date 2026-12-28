import React, { useLayoutEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { FieldBox, FieldCaption, FieldFrame, FieldLabel, fieldDescription, toneProps, useMissing } from '@/lib/field';
import useFieldId from '../useFieldId';
import fieldMessage from './fieldMessage';
import './SegmentedField.scss';

/** The language a bound in a message is written in: the field's own, which is the page's when none is named. */
export const fieldLocale = (locale) => locale || document.documentElement.lang || undefined;

/** Languages written right to left. */
const RIGHT_TO_LEFT = /^(ar|dv|fa|he|ps|sd|ug|ur|yi)\b/;

/** The value ui-sdk refuses, or `null`, told to the field so the message under the box can follow. */
const Report = ({ refused, onChange }) => {
    useLayoutEffect(() => { onChange(refused); }, [refused, onChange]);
    return null;
};
Report.propTypes = { refused: PropTypes.string, onChange: PropTypes.func.isRequired };

/**
 * The part DateInput and TimeInput share: a PLUS field (label, box, message) around ui-sdk's
 * segmented input, which owns the typing, the stepping, the locale's order, the form value and
 * the agent actions.
 */
const SegmentedField = ({
    root: Root,
    segment: Segment,
    rootProps,
    outOfRange,
    id,
    className,
    style,
    label,
    labelMarker,
    required = false,
    isLabelHidden = false,
    info,
    caption,
    spacing = 'default',
    disabled = false,
    readOnly = false,
    invalid = false,
    errorMessage,
    warningMessage,
    successMessage,
    onValueChange,
    'aria-describedby': describedBy,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    dir,
    ...props
}) => {
    const fieldId = useFieldId(id);
    const labelId = label ? `${fieldId}-label` : undefined;
    const [refused, setRefused] = useState(null);
    const { missing, handlers } = useMissing({ required });
    const { tone, message } = fieldMessage({
        invalid: invalid || missing || refused !== null,
        errorMessage: errorMessage || (refused !== null ? outOfRange?.(refused) : undefined),
        warningMessage,
        successMessage,
        caption,
    });
    const { messageId, describedBy: description } = fieldDescription({ fieldId, message, describedBy });

    return (
        <FieldFrame disabled={disabled} invalid={tone === 'invalid'} className={['plus-segmented-field', className].filter(Boolean).join(' ')} style={style}>
            <FieldLabel id={labelId} htmlFor={fieldId} labelMarker={labelMarker} required={required} info={info} hidden={isLabelHidden}>
                {label}
            </FieldLabel>
            <FieldBox
                spacing={spacing}
                disabled={disabled}
                readOnly={readOnly}
                {...toneProps(tone).field}
                invalidIcon
                // The hidden input inside is the one a blocked submit finds empty.
                onInvalid={handlers.onInvalid}
            >
                <Root
                    {...props}
                    {...rootProps}
                    id={fieldId}
                    className="plus-segmented-field__segments"
                    // A named locale sets the order the parts read in, whichever way the page runs:
                    // an American date stays month, day, year on a right-to-left page.
                    dir={dir ?? (rootProps.locale ? (RIGHT_TO_LEFT.test(rootProps.locale) ? 'rtl' : 'ltr') : undefined)}
                    disabled={disabled}
                    readOnly={readOnly}
                    required={required}
                    aria-label={ariaLabel}
                    aria-labelledby={ariaLabelledBy ?? labelId}
                    aria-describedby={description}
                    onValueChange={(next, details) => {
                        handlers.onValueChange(details);
                        onValueChange?.(next, details);
                    }}
                >
                    {(state) => (
                        <>
                            {state.segments.map((part) => (
                                <Segment
                                    key={part.key}
                                    segment={part}
                                    className="plus-segmented-field__segment"
                                    aria-invalid={part.editable && tone === 'invalid' ? true : undefined}
                                />
                            ))}
                            <Report refused={state.invalid ? state.value : null} onChange={setRefused} />
                        </>
                    )}
                </Root>
            </FieldBox>
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>
    );
};

SegmentedField.propTypes = {
    /** Id of the group of parts. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Submits the value with a form. */
    name: PropTypes.string,
    /** Visible label above the field. It names the group, and a press on it focuses the first part. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** A form does not submit while the field is empty or half typed. */
    required: PropTypes.bool,
    /** Hides the label visually. It still names the field. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help under the field. A message takes its place. */
    caption: PropTypes.node,
    /** The language whose order, separators and clock it shows. The page's when left out. */
    locale: PropTypes.string,
    /** `default` is 40; `compact` is 32. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Dims the field and takes it out of the tab order and the form. */
    disabled: PropTypes.bool,
    /** Shows the value without letting it change. */
    readOnly: PropTypes.bool,
    /** Draws the error border; `errorMessage` says why. A value outside `min` and `max` does this by itself. */
    invalid: PropTypes.bool,
    /** Why the value is not accepted, under the box. */
    errorMessage: PropTypes.node,
    /** A caution under the box; the value still stands. */
    warningMessage: PropTypes.node,
    /** Confirmation under the box. */
    successMessage: PropTypes.node,
    /** `(value, details)`: a whole value once every part is filled, and `null` once one is emptied. `details.cancel()` keeps the old one. */
    onValueChange: PropTypes.func,
    /** Extra class on the field's wrapper. */
    className: PropTypes.string,
    /** Inline style on the field's wrapper. */
    style: PropTypes.object,
    root: PropTypes.elementType.isRequired,
    segment: PropTypes.elementType.isRequired,
    rootProps: PropTypes.object.isRequired,
    /** `(value)`: what to say when ui-sdk refuses that value. */
    outOfRange: PropTypes.func,
};

export default SegmentedField;
