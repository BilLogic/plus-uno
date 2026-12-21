import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Textarea as SdkTextarea } from '@ui-sdk/react/textarea';
import Button from '../../buttons/Button/Button';
import useFieldId from '../useFieldId';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps, useInlineEdit } from '@/lib/field';
import { resolveLegacyProps } from '@/lib/legacyProps';

export const TEXT_AREA_APPEARANCES = ['standard', 'subtle'];
export const TEXT_AREA_SPACINGS = ['default', 'compact'];

/**
 * Text area — free text over several lines, on `_Field`.
 *
 * The field is 80 high at least, and `rows` grows it from there. With
 * `maxLength`, the caption counts characters on the right. With
 * `appearance="subtle"`, it reads as plain text until hovered or edited, shows
 * Save and Cancel while editing, and stays open when it loses focus.
 */
const TextArea = (rawProps) => {
    const {
        id,
        name,
        label,
        labelMarker,
        required = false,
        isLabelHidden = false,
        info,
        caption,
        value,
        defaultValue,
        placeholder,
        rows = 3,
        spacing = 'default',
        appearance = 'standard',
        disabled = false,
        readOnly = false,
        invalid = false,
        errorMessage,
        warningMessage,
        successMessage,
        maxLength,
        onSave,
        onValueChange,
        onChange,
        onFocus,
        onBlur,
        onKeyDown,
        className = '',
        style,
        ...props
    } = resolveLegacyProps('TextArea', rawProps);

    /** One id for the label and the control — see `useFieldId`. */
    const fieldId = useFieldId(id);
    const isSubtle = appearance === 'subtle';

    const edit = useInlineEdit({
        enabled: isSubtle && !disabled && !readOnly,
        multiline: true,
        value,
        defaultValue,
        onSave,
    });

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
    const { messageId, countId, describedBy } = fieldDescription({
        fieldId,
        message,
        counted: maxLength !== undefined,
        describedBy: props['aria-describedby'],
    });

    const handleValueChange = (next, details) => {
        setMissing(false);
        if (edit.enabled) edit.setDraft(next);
        else if (value === undefined) setTypedLength(next.length);
        onValueChange?.(next, details);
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

    const valueProps = edit.enabled ? { value: edit.draft } : { value, defaultValue };
    const showActions = edit.enabled && edit.editing;

    return (
        <FieldFrame disabled={disabled} invalid={tone === 'invalid'} className={`plus-text-area ${className}`.trim()} style={style}>
            <FieldLabel htmlFor={fieldId} labelMarker={labelMarker} isRequired={required} info={info} hidden={isLabelHidden}>
                {label}
            </FieldLabel>
            <FieldBox
                spacing={spacing}
                multiline
                subtle={isSubtle}
                disabled={disabled}
                readOnly={readOnly}
                {...toneProps(tone).field}
                busy={edit.enabled && edit.saving}
                elemAfter={edit.enabled && edit.saving
                    ? <span className="plus-field-saving" role="status">saving…</span>
                    : null}
            >
                <SdkTextarea
                    id={fieldId}
                    name={name}
                    placeholder={placeholder}
                    rows={rows}
                    {...valueProps}
                    ref={edit.enabled ? edit.controlRef : undefined}
                    disabled={disabled}
                    readOnly={readOnly}
                    required={required}
                    maxLength={maxLength}
                    className="plus-field__control plus-text-area__control"
                    onValueChange={handleValueChange}
                    onChange={onChange}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    aria-required={required || undefined}
                    {...props}
                    aria-describedby={describedBy}
                    onInvalid={(event) => {
                        if (required) setMissing(true);
                        props.onInvalid?.(event);
                    }}
                    {...toneProps(tone).control}
                />
            </FieldBox>
            {showActions && (
                <div className="plus-field-actions">
                    <Button
                        text="Cancel"
                        spacing="compact"
                        disabled={edit.saving}
                        onClick={edit.cancel}
                    />
                    <Button
                        text="Save"
                        spacing="compact"
                        appearance="primary"
                        disabled={edit.saving}
                        onClick={edit.save}
                    />
                </div>
            )}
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

TextArea.propTypes = {
    /** The `id` of the `textarea`; the label points at it. Generated when omitted. */
    id: PropTypes.string,
    /** The form key the text submits under. */
    name: PropTypes.string,
    /** The visible label above the field. Hide it with `isLabelHidden`. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Marks the textarea `required`: an empty field fails the form's own check, the browser blocks submit and the field draws itself invalid until it is typed in. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Deprecated alias for `required`. */
    isRequired: PropTypes.bool,
    /** Hides the label without removing it. */
    isLabelHidden: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help under the field. A message takes its place. */
    caption: PropTypes.node,
    /** The text. Pass it, with `onValueChange` or `onChange`, to control the field. */
    value: PropTypes.string,
    /** The text to start with when the field is uncontrolled. */
    defaultValue: PropTypes.string,
    /** Hint text shown while the field is empty. */
    placeholder: PropTypes.string,
    /** Visible lines of text. One row is the short textarea. */
    rows: PropTypes.number,
    /** `default` starts at 80 high with 10 corners; `compact` is the same box at the 10 radius, beside a 32 field. */
    spacing: PropTypes.oneOf(TEXT_AREA_SPACINGS),
    /** `subtle` is borderless until hovered or edited, with Save and Cancel while editing. */
    appearance: PropTypes.oneOf(TEXT_AREA_APPEARANCES),
    /** Dims the field and blocks focus and editing. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Shows the text and keeps it focusable, but it cannot be changed. */
    readOnly: PropTypes.bool,
    /** Deprecated alias for `readOnly`. */
    isReadOnly: PropTypes.bool,
    /** Draws the error border and sets `aria-invalid`; `errorMessage` says why. */
    invalid: PropTypes.bool,
    /** Deprecated alias for `invalid`. */
    isInvalid: PropTypes.bool,
    /** The caption shown under the field while `invalid` is set. It replaces `caption`. */
    errorMessage: PropTypes.node,
    /** Draws the warning border. Does not set `aria-invalid`: the value is accepted. */
    warningMessage: PropTypes.node,
    /** Draws the confirmation border. */
    successMessage: PropTypes.node,
    /** Limits the length and shows a count on the right of the caption. */
    maxLength: PropTypes.number,
    /** Subtle only: called by Save (or Ctrl/⌘+Enter). Throw or reject to keep the field open in `invalid`. */
    onSave: PropTypes.func,
    /** Called with `(value, details)` on each edit, reset, or clear. */
    onValueChange: PropTypes.func,
    /** Called with the change event on each edit. */
    onChange: PropTypes.func,
    /** Called with the focus event when the field gains focus. */
    onFocus: PropTypes.func,
    /** Called with the blur event when the field loses focus. */
    onBlur: PropTypes.func,
    /** Called with the keydown event. Call `preventDefault` to stop the subtle appearance's own key handling. */
    onKeyDown: PropTypes.func,
    /** Extra class names added to the field wrapper beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the field wrapper. */
    style: PropTypes.object
};

export default TextArea;
