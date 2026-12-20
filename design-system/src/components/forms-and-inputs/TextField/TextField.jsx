import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Input as SdkInput } from '@ui-sdk/react/input';
import {
    NumberInput as SdkNumberInput,
    NumberInputControl,
    NumberInputDecrement,
    NumberInputIncrement,
} from '@ui-sdk/react/number-input';
import {
    PasswordInput as SdkPasswordInput,
    PasswordInputControl,
    PasswordInputToggle,
} from '@ui-sdk/react/password-input';
import Button from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import useFieldId from '../useFieldId';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps, useInlineEdit } from '@/lib/field';
import { resolveLegacyProps } from '@/lib/legacyProps';
import renderFieldElem from '../_internal/fieldSlots';

export const TEXT_FIELD_APPEARANCES = ['standard', 'subtle'];
export const TEXT_FIELD_SPACINGS = ['default', 'compact'];

const NUMBER_FORMAT = { useGrouping: false, maximumFractionDigits: 20 };

const toNumber = (value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

/**
 * Text field — a labeled single-line field on `_Field`, 40 high and 32 when
 * `spacing="compact"`.
 *
 * Label, field and caption: the caption shows a message (or standing help) on
 * the left and, when `maxLength` is set, a count on the right. `elemBeforeInput`
 * and `elemAfterInput` fill the slots on either side of the control; a string is a
 * text affix. With `appearance="subtle"`, the field reads as plain text until
 * it is hovered or edited, and saves on blur or Enter through `onSave`.
 *
 * `type="number"` renders ui-sdk's NumberInput with minus/plus PLUS Button
 * steppers (hidden when read-only). `type="password"` renders ui-sdk's
 * PasswordInput with a Show password toggle button.
 */
const TextField = (rawProps) => {
    const {
        id,
        name,
        label,
        labelMarker,
        required = false,
        /**
         * Hide the label visually. It is still rendered and still names the input —
         * see Accessibility in `TextField.mdx` for why it cannot remove it.
         */
        isLabelHidden = false,
        info,
        caption,
        placeholder,
        value,
        defaultValue,
        inputRef,
        spacing = 'default',
        appearance = 'standard',
        disabled = false,
        readOnly = false,
        invalid = false,
        errorMessage,
        warningMessage,
        successMessage,
        elemBeforeInput,
        elemAfterInput,
        type = 'text',
        maxLength,
        min,
        max,
        step = 1,
        autoComplete,
        onSave,
        className = '',
        style,
        onValueChange,
        onChange,
        onFocus,
        onBlur,
        onKeyDown,
        testId,
        ...props
    } = resolveLegacyProps('TextField', rawProps);

    /** One id for the label and the input — see `useFieldId`. */
    const fieldId = useFieldId(id);
    const isNumber = type === 'number';
    const isPassword = type === 'password';
    const isSubtle = appearance === 'subtle';

    const edit = useInlineEdit({
        enabled: isSubtle && !isNumber && !isPassword && !disabled && !readOnly,
        value,
        defaultValue,
        onSave,
    });

    // The count follows what is in the field, held or not.
    const [typedLength, setTypedLength] = useState(String(defaultValue ?? '').length);
    const currentValue = edit.enabled ? edit.draft : value;
    const length = currentValue !== undefined && currentValue !== null
        ? String(currentValue).length
        : typedLength;

    // A required field left empty on submit: the browser blocks the form and the field draws itself invalid.
    const [missing, setMissing] = useState(false);
    const failed = edit.enabled && edit.error;
    let tone = 'help';
    let message = caption;
    if (failed) {
        tone = 'invalid';
        message = edit.error;
    } else if (invalid || missing) {
        tone = 'invalid';
        message = errorMessage || caption;
    } else if (warningMessage) {
        tone = 'warning';
        message = warningMessage;
    } else if (successMessage) {
        tone = 'success';
        message = successMessage;
    }
    const counted = maxLength !== undefined;
    const { messageId, countId, describedBy } = fieldDescription({
        fieldId,
        message,
        counted,
        describedBy: props['aria-describedby'],
    });

    const handleValueChange = (next, details) => {
        setMissing(false);
        if (edit.enabled) edit.setDraft(next);
        else if (value === undefined) setTypedLength(next.length);
        onValueChange?.(next, details);
    };

    const handleNumberValueChange = (next, details) => {
        setMissing(false);
        if (value === undefined) setTypedLength(String(next ?? '').length);
        onValueChange?.(next, details);
        if (onChange) {
            onChange({ target: { name, value: next === null ? '' : String(next), type: 'number' } });
        }
    };

    const handleFocus = (event) => {
        if (edit.enabled) edit.handlers.onFocus(event);
        if (onFocus) onFocus(event);
    };
    const handleBlur = (event) => {
        if (edit.enabled) edit.handlers.onBlur(event);
        if (onBlur) onBlur(event);
    };
    const handleKeyDown = (event) => {
        if (onKeyDown) onKeyDown(event);
        if (edit.enabled && !event.defaultPrevented) edit.handlers.onKeyDown(event);
    };

    const setRefs = (node) => {
        if (edit.enabled) edit.controlRef.current = node;
        if (typeof inputRef === 'function') inputRef(node);
        else if (inputRef) inputRef.current = node;
    };

    const fieldName = typeof label === 'string' && label ? label : 'value';
    const after = edit.enabled && edit.saving
        ? <span className="plus-field-saving" role="status">saving…</span>
        : renderFieldElem(elemAfterInput);

    const sharedControlProps = {
        id: fieldId,
        placeholder,
        ref: setRefs,
        maxLength,
        className: 'plus-field__control plus-text-field__control',
        onFocus: handleFocus,
        onBlur: handleBlur,
        onKeyDown: handleKeyDown,
        'aria-required': required || undefined,
        'data-testid': testId,
        ...props,
        /* After the spread: this value already contains the
         * caller's, so letting the spread win would drop ours. */
        'aria-describedby': describedBy,
        onInvalid: (event) => {
            if (required) setMissing(true);
            props.onInvalid?.(event);
        },
        ...toneProps(tone).control,
    };

    const renderFieldBox = (control, trailing = after) => (
        <FieldBox
            spacing={spacing}
            subtle={isSubtle}
            disabled={disabled}
            readOnly={readOnly}
            {...toneProps(tone).field}
            invalidIcon
            busy={edit.enabled && edit.saving}
            elemBefore={renderFieldElem(elemBeforeInput)}
            elemAfter={trailing}
        >
            {control}
        </FieldBox>
    );

    const renderControl = () => {
        if (isNumber) {
            const steppers = !readOnly ? (
                <>
                    <NumberInputDecrement
                        render={({ disabled: stepDisabled, ...stepProps }) => (
                            <Button
                                {...stepProps}
                                appearance="default"
                                spacing={spacing}
                                iconBefore="minus"
                                className="plus-field-stepper"
                                isDisabled={disabled || stepDisabled}
                            >
                                <span className="visually-hidden">{`Decrease ${fieldName}`}</span>
                            </Button>
                        )}
                    />
                    <NumberInputIncrement
                        render={({ disabled: stepDisabled, ...stepProps }) => (
                            <Button
                                {...stepProps}
                                appearance="default"
                                spacing={spacing}
                                iconBefore="plus"
                                className="plus-field-stepper"
                                isDisabled={disabled || stepDisabled}
                            >
                                <span className="visually-hidden">{`Increase ${fieldName}`}</span>
                            </Button>
                        )}
                    />
                </>
            ) : null;

            return (
                <SdkNumberInput
                    name={name}
                    value={toNumber(value)}
                    defaultValue={toNumber(defaultValue)}
                    min={min}
                    max={max}
                    step={step}
                    format={NUMBER_FORMAT}
                    disabled={disabled}
                    readOnly={readOnly}
                    required={required}
                    onValueChange={handleNumberValueChange}
                >
                    {renderFieldBox(
                        <NumberInputControl {...sharedControlProps} />,
                        (after || steppers) ? <>{after}{steppers}</> : null,
                    )}
                </SdkNumberInput>
            );
        }

        if (isPassword) {
            const toggle = (
                <PasswordInputToggle
                    aria-label="Show password"
                    render={({ disabled: toggleDisabled, ...toggleProps }, toggleState) => (
                        <IconButton
                            {...toggleProps}
                            icon={toggleState.visible ? 'eye-slash' : 'eye'}
                            label="Show password"
                            appearance="subtle"
                            spacing={spacing}
                            isDisabled={toggleDisabled}
                            isSelected={toggleState.visible}
                            isTooltipDisabled
                            className="plus-text-field__password-toggle"
                        />
                    )}
                />
            );

            return (
                <SdkPasswordInput
                    name={name}
                    value={value}
                    defaultValue={defaultValue}
                    autoComplete={autoComplete}
                    disabled={disabled}
                    readOnly={readOnly}
                    required={required}
                    onValueChange={handleValueChange}
                >
                    {renderFieldBox(
                        <PasswordInputControl {...sharedControlProps} onChange={onChange} />,
                        <>{after}{toggle}</>,
                    )}
                </SdkPasswordInput>
            );
        }

        const valueProps = edit.enabled ? { value: edit.draft } : { value, defaultValue };
        return renderFieldBox(
            <SdkInput
                name={name}
                type={type}
                autoComplete={autoComplete}
                disabled={disabled}
                readOnly={readOnly}
                required={required}
                {...valueProps}
                onValueChange={handleValueChange}
                onChange={onChange}
                {...sharedControlProps}
            />,
        );
    };

    return (
        <FieldFrame disabled={disabled} invalid={tone === 'invalid'} className={`plus-text-field ${className}`.trim()} style={style}>
            <FieldLabel htmlFor={fieldId} labelMarker={labelMarker} isRequired={required} info={info} hidden={isLabelHidden}>
                {label}
            </FieldLabel>
            {renderControl()}
            <FieldCaption
                messageId={messageId}
                message={message}
                tone={tone}
                countId={countId}
                count={length}
                maxLength={maxLength}
            />
        </FieldFrame>
    );
};

TextField.propTypes = {
    /** Id of the input, which the label points at. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Form key of the input. Number steppers also report it in the `onChange` event. */
    name: PropTypes.string,
    /** Visible label above the field. A string label also names the number steppers, as "Increase" and "Decrease" followed by the label. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Marks the input `required`: an empty field fails the form's own check, the browser blocks submit and the field draws itself invalid until it is typed in. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Deprecated alias for `required`. */
    isRequired: PropTypes.bool,
    /** Hides the label visually. It is still rendered and still names the input. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help under the field. A message takes its place. */
    caption: PropTypes.node,
    /** Hint text shown while the input is empty. It does not replace a label. */
    placeholder: PropTypes.string,
    /** With `type="number"`, empty (`''` or `null`) stays empty; it is never read as 0. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Starting value of an uncontrolled field. Use `value` to control it instead. */
    defaultValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Ref to the underlying `<input>`, as a callback or a ref object. */
    inputRef: PropTypes.oneOfType([
        PropTypes.func,
        PropTypes.shape({ current: PropTypes.any })
    ]),
    /** `default` is 40; `compact` is 32. */
    spacing: PropTypes.oneOf(TEXT_FIELD_SPACINGS),
    /** `subtle` is borderless until hovered or edited, for editing in place. */
    appearance: PropTypes.oneOf(TEXT_FIELD_APPEARANCES),
    /** Disables the input and its number steppers and dims the field. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** With `type="number"`, also hides the steppers; the value can be read and copied. */
    readOnly: PropTypes.bool,
    /** Deprecated alias for `readOnly`. */
    isReadOnly: PropTypes.bool,
    /** Draws the error border and sets `aria-invalid`; `errorMessage` says why. */
    invalid: PropTypes.bool,
    /** Deprecated alias for `invalid`. */
    isInvalid: PropTypes.bool,
    /** Shown in the caption in place of `caption` when `invalid` is true. */
    errorMessage: PropTypes.node,
    /** Draws the warning border. Does not set `aria-invalid`: the value is accepted. */
    warningMessage: PropTypes.node,
    /** Draws the confirmation border. */
    successMessage: PropTypes.node,
    /** Before the control. A string is a text affix; a node is rendered as given. */
    elemBeforeInput: PropTypes.node,
    /** After the control. A string is a text affix; a node is rendered as given. */
    elemAfterInput: PropTypes.node,
    /** `number` shows steppers; `password` shows a visibility toggle. */
    type: PropTypes.string,
    /** Limits the length and shows a count on the right of the caption. */
    maxLength: PropTypes.number,
    /** `type="number"`: lower bound, and where the `step` grid starts (0 without it). A typed value below it is raised to it on blur or Enter. */
    min: PropTypes.number,
    /** `type="number"`: upper bound. A typed value above it is lowered to it on blur or Enter. */
    max: PropTypes.number,
    /** `type="number"`: the grid of allowed values, counted from `min` or 0. Steppers move to the next value on it, and a typed value is rounded to it on blur or Enter. Set `0.1` or `0.5` to allow decimals. */
    step: PropTypes.number,
    /** Subtle only: called on blur or Enter with the new value. Throw or reject to keep the field open in `invalid`. */
    onSave: PropTypes.func,
    /** Browser autofill token, e.g. `email`, `current-password`, `one-time-code`. */
    autoComplete: PropTypes.string,
    /** Extra class on the outer field wrapper, beside `plus-text-field`. */
    className: PropTypes.string,
    /** Inline style on the outer field wrapper. */
    style: PropTypes.object,
    /** Called with `(value, details)` when the value changes (a string, or a number or `null` for `type="number"`). */
    onValueChange: PropTypes.func,
    /** Called on every edit with the change event. `type="number"` calls it when the value changes, so not for half-typed text, with `{ target: { name, value, type: "number" } }`, the value as text. */
    onChange: PropTypes.func,
    /** Called with the focus event when the input gains focus. */
    onFocus: PropTypes.func,
    /** Called with the blur event when the input loses focus. A number field is first rounded to `step` and kept within `min` and `max`. */
    onBlur: PropTypes.func,
    /** Called with the keydown event before the field handles it. Call `event.preventDefault()` to skip a subtle field's own key handling. */
    onKeyDown: PropTypes.func,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default TextField;
