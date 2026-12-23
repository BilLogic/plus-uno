import React, { useState } from 'react';
import PropTypes from 'prop-types';
import * as SdkCode from '@ui-sdk/react/otp-input';
import { FieldCaption, FieldFrame, FieldLabel, fieldDescription, toneProps } from '@/lib/field';
import useFieldId from '../useFieldId';
import Spinner from '../../progress-and-loading/Spinner';
import { AgentLabel, useAgentLayer } from '../../../lib/agentLayer';
import './OneTimeCode.scss';

/** How many digits show: ui-sdk drops anything else, and what does not fit. */
const countDigits = (code, maxLength) => Math.min(String(code ?? '').replace(/\D/g, '').length, maxLength);

/**
 * Separate boxes for a short code sent by email or text.
 * One real input lies over drawn boxes; ui-sdk handles keyboard navigation,
 * paste cleanup, numeric filtering, and form participation.
 */
const OneTimeCode = ({
    id,
    name,
    label,
    labelMarker,
    isLabelHidden = false,
    info,
    caption,
    maxLength = 6,
    value: valueProp,
    defaultValue: defaultValueProp,
    onValueChange,
    onValueCommit,
    required = false,
    disabled = false,
    invalid = false,
    errorMessage,
    autoFocus,
    isLoading = false,
    loadingLabel = 'Checking',
    className = '',
    style,
    testId,
    ...props
}) => {
    const fieldId = useFieldId(id);
    // `null` is an empty value, as it is in every field.
    const value = valueProp === null ? '' : valueProp;
    const defaultValue = defaultValueProp ?? undefined;

    const [incomplete, setIncomplete] = useState(false);
    const [uncontrolledLength, setUncontrolledLength] = useState(countDigits(defaultValue, maxLength));
    const entered = value === undefined ? uncontrolledLength : countDigits(value, maxLength);

    let tone = 'help';
    let message = caption;
    if (invalid) {
        tone = 'invalid';
        message = errorMessage || caption;
    } else if (incomplete) {
        tone = 'invalid';
        message = `Enter all ${maxLength} digits.`;
    }

    const { messageId, describedBy } = fieldDescription({
        fieldId,
        message,
        describedBy: props['aria-describedby'],
    });

    const handleValueChange = (next, details) => {
        setIncomplete(false);
        if (value === undefined) {
            setUncontrolledLength(String(next ?? '').length);
        }
        onValueChange?.(next, details);
    };

    const groups = maxLength === 6
        ? [[0, 1, 2], [3, 4, 5]]
        : [Array.from({ length: maxLength }, (_, index) => index)];

    const boxesClassName = [
        'plus-one-time-code__boxes',
        tone === 'invalid' && 'plus-one-time-code__boxes--invalid',
        isLoading && 'plus-one-time-code__boxes--loading',
    ].filter(Boolean).join(' ');

    const field = typeof label === 'string' && label
        ? label
        : (props['aria-label'] || null);

    const boxes = (
        <SdkCode.OTPInput
            id={fieldId}
            name={name}
            maxLength={maxLength}
            value={value}
            defaultValue={defaultValue}
            onValueChange={handleValueChange}
            onValueCommit={onValueCommit}
            required={required}
            disabled={disabled}
            autoFocus={autoFocus}
            className={boxesClassName}
            data-testid={testId}
            {...props}
            readOnly={isLoading}
            aria-busy={isLoading || undefined}
            aria-required={required || undefined}
            aria-describedby={describedBy}
            onInvalidCapture={(event) => {
                setIncomplete(true);
                props.onInvalidCapture?.(event);
            }}
            {...toneProps(tone).control}
        >
            {/* An `aria-label` names the input over the visible label, so an agent lists the code by it too, in a hidden copy. */}
            {props['aria-label'] && <AgentLabel render={<span hidden>{props['aria-label']}</span>} />}
            {groups.map((slots, groupIndex) => (
                <React.Fragment key={groupIndex}>
                    {groupIndex > 0 && (
                        <SdkCode.OTPInputSeparator className="plus-one-time-code__dash" />
                    )}
                    <SdkCode.OTPInputGroup className="plus-one-time-code__group">
                        {slots.map((slotIndex) => (
                            <SdkCode.OTPInputSlot
                                key={slotIndex}
                                index={slotIndex}
                                className="plus-one-time-code__box"
                            />
                        ))}
                    </SdkCode.OTPInputGroup>
                </React.Fragment>
            ))}
        </SdkCode.OTPInput>
    );

    // The layer is the whole field, so the visible label is the name an agent lists it by.
    return useAgentLayer(
        {
            name: 'one-time-code',
            state: {
                field,
                length: maxLength,
                entered,
                required,
                invalid: tone === 'invalid',
                isLoading,
            },
        },
        <FieldFrame
            disabled={disabled}
            invalid={tone === 'invalid'}
            className={`plus-one-time-code ${className}`.trim()}
            style={style}
        >
            <FieldLabel
                htmlFor={fieldId}
                labelMarker={labelMarker}
                required={required}
                info={info}
                name={typeof label === 'string' ? label : undefined}
                hidden={isLabelHidden}
            >
                {label && (props['aria-label'] ? label : <AgentLabel render={<span>{label}</span>} />)}
            </FieldLabel>
            <div className="plus-one-time-code__row">
                {boxes}
                <div className="plus-one-time-code__status" role="status">
                    {isLoading && (
                        <>
                            <span aria-hidden="true" className="plus-one-time-code__spinner">
                                <Spinner size={16} label="" />
                            </span>
                            {loadingLabel}
                        </>
                    )}
                </div>
            </div>
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>,
    );
};

OneTimeCode.propTypes = {
    /** Visible label above the boxes. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Hides the label visually while keeping it in the DOM to name the input. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help shown under the boxes when no error message is active. */
    caption: PropTypes.node,
    /** Number of digits in the code, rendered as one box each. */
    maxLength: PropTypes.number,
    /** Controlled code value. */
    value: PropTypes.string,
    /** Starting value of an uncontrolled code input. */
    defaultValue: PropTypes.string,
    /** Called with `(value, details)` whenever the entered digits change. */
    onValueChange: PropTypes.func,
    /** Called with `(value, details)` when every box is filled. */
    onValueCommit: PropTypes.func,
    /** Form key used when submitting the code. */
    name: PropTypes.string,
    /** Id of the input, which the label points at. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Marks the code required so an empty or half-filled submit draws invalid. */
    required: PropTypes.bool,
    /** Disables the input and dims the boxes. */
    disabled: PropTypes.bool,
    /** Draws the error border and focus ring and sets `aria-invalid`. */
    invalid: PropTypes.bool,
    /** Error message shown under the boxes when `invalid` is true. */
    errorMessage: PropTypes.node,
    /** Focuses the input on mount. */
    autoFocus: PropTypes.bool,
    /** Keeps the digits visible and focused while blocking edits during verification. */
    isLoading: PropTypes.bool,
    /** Status text shown beside the spinner while `isLoading` is true. */
    loadingLabel: PropTypes.string,
    /** Extra class on the outer field wrapper, beside `plus-one-time-code`. */
    className: PropTypes.string,
    /** Inline style on the outer field wrapper. */
    style: PropTypes.object,
    /** Maps to `data-testid` on the root of the boxes. */
    testId: PropTypes.string,
    /** Accessible name for the input when no visible label is provided. */
    'aria-label': PropTypes.string,
    /** Extra element ids describing the input; the caption message id is appended. */
    'aria-describedby': PropTypes.string,
};

export default OneTimeCode;
