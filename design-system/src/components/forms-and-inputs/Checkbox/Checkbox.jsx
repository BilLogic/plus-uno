import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Checkbox as SdkCheckbox, CheckboxIndicator } from '@ui-sdk/react/checkbox';
import useFieldId from '../useFieldId';
import { choiceClasses, activateChoiceTile } from '../choiceItem';
import { FieldFrame, FieldLabel, FieldCaption, toneProps, fieldDescription } from '@/lib/field';
import { resolveLegacyProps } from '@/lib/legacyProps';
import './Checkbox.scss';

/**
 * Checkbox — single boolean control with optional indeterminate state.
 * Supports controlled (`checked`) and uncontrolled (`defaultChecked`) usage.
 *
 * Built on ui-sdk's Checkbox: a `role="checkbox"` button with a hidden native
 * input beside it for form submission, wrapped in `FieldFrame` (A7) for the
 * label and the description caption. `invalid` marks the unselected box
 * only, through `aria-invalid` scoped off `data-checked` in the stylesheet.
 */
const Checkbox = (rawProps) => {
    const {
        id,
        name,
        label,
        value,
        checked,
        defaultChecked,
        isIndeterminate = false,
        /** Marks the unselected box as failing validation. A selected box does not change. */
        invalid = false,
        disabled = false,
        /**
         * Shown and announced, not changeable. Unlike `disabled` the box stays in
         * the tab order and keeps full contrast, so the answer can still be read.
         */
        readOnly = false,
        labelMarker,
        required = false,
        /** Secondary text under the label. It describes the box; it does not name it. */
        description,
        /** Decorative picture shown above the label when `appearance` is `tile`. */
        illustration,
        /** `card` draws the choice as a bordered row that a click anywhere on it toggles; `soft` draws a neutral row without a checkbox; `tile` draws a centered pictured tile with the checkbox at its top end. */
        appearance = 'plain',
        /** Set by `CheckboxGroup`: takes state from the ambient ui-sdk CheckboxGroup. Not for direct use. */
        grouped = false,
        onCheckedChange,
        onChange,
        onFocus,
        onBlur,
        onClick,
        className = '',
        style,
        testId,
        ref,
        ...props
    } = resolveLegacyProps('Checkbox', rawProps);

    const fieldId = useFieldId(id);
    const isControlled = checked !== undefined;
    const [internalChecked, setInternalChecked] = useState(() => Boolean(defaultChecked));
    const isTile = appearance === 'tile';
    const isSoft = appearance === 'soft';
    const isCard = appearance === 'card';
    const tone = invalid ? 'invalid' : undefined;
    const { control } = toneProps(tone);
    const { 'aria-describedby': describedBy, ...inputRest } = props;
    const { messageId, describedBy: computedDescribedBy } = fieldDescription({
        fieldId, message: description, describedBy,
    });

    const currentChecked = isIndeterminate
        ? 'indeterminate'
        : (isControlled ? Boolean(checked) : internalChecked);

    const checkedProps = grouped
        ? (isIndeterminate ? { checked: 'indeterminate' } : {})
        : {
            checked: currentChecked,
            ...(isControlled ? {} : { defaultChecked: Boolean(defaultChecked) }),
        };

    const handleCheckedChange = (nextChecked, details) => {
        if (!grouped && !isControlled) {
            setInternalChecked(Boolean(nextChecked));
        }
        onCheckedChange?.(nextChecked, details);
        onChange?.({ target: { name, value, checked: nextChecked } });
    };

    const wrapperClasses = [
        'plus-form-checkbox-wrapper',
        isIndeterminate ? 'plus-form-checkbox-indeterminate' : '',
        invalid ? 'plus-form-checkbox-invalid' : '',
        choiceClasses({ appearance, readOnly }),
        className,
    ].filter(Boolean).join(' ');

    return (
        <FieldFrame
            disabled={disabled}
            invalid={invalid}
            className={wrapperClasses}
            style={style}
            onClick={isTile || isSoft || isCard ? activateChoiceTile : undefined}
        >
            {isTile && illustration && (
                <div className="plus-choice-tile-illustration" aria-hidden="true">
                    {illustration}
                </div>
            )}
            <div className="plus-form-checkbox-row">
                <SdkCheckbox
                    ref={ref}
                    id={fieldId}
                    name={grouped ? undefined : name}
                    value={value !== undefined ? String(value) : undefined}
                    disabled={disabled}
                    readOnly={readOnly}
                    required={required}
                    onCheckedChange={handleCheckedChange}
                    onFocus={onFocus}
                    onBlur={onBlur}
                    onClick={onClick}
                    className="plus-form-checkbox"
                    aria-describedby={computedDescribedBy}
                    data-testid={testId}
                    {...checkedProps}
                    {...control}
                    {...inputRest}
                >
                    <CheckboxIndicator keepMounted className="plus-form-checkbox-indicator" />
                </SdkCheckbox>
                <FieldLabel htmlFor={fieldId} labelMarker={labelMarker} isRequired={required} name={name} className="plus-form-checkbox-label">
                    {label}
                </FieldLabel>
                {isSoft && (
                    <i
                        className={`fa-solid ${isIndeterminate ? 'fa-minus' : 'fa-check'} plus-choice-soft-check`}
                        aria-hidden="true"
                    />
                )}
            </div>
            <FieldCaption messageId={messageId} message={description} tone="help" />
        </FieldFrame>
    );
};

Checkbox.propTypes = {
    /** The `id` of the checkbox; the label points at it. Generated when omitted. */
    id: PropTypes.string,
    /** The form key the box submits under, and sent in the `onChange` payload. */
    name: PropTypes.string,
    /** The text that names the checkbox. */
    label: PropTypes.node,
    /** The value submitted with a form when the box is selected, and sent in the `onChange` payload. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Whether the box is selected. Pass it, with `onCheckedChange`, to control the checkbox. */
    checked: PropTypes.bool,
    /** Deprecated alias for `checked`. */
    isChecked: PropTypes.bool,
    /** Whether the box starts selected, when `checked` is not controlling it. */
    defaultChecked: PropTypes.bool,
    /** Shows the mixed state, for a parent whose children are only partly selected. */
    isIndeterminate: PropTypes.bool,
    /** Draws the error state, for a choice that fails validation. */
    invalid: PropTypes.bool,
    /** Deprecated alias for `invalid`. */
    isInvalid: PropTypes.bool,
    /** Prevents interaction and dims the checkbox. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Shows the state without letting the user change it. */
    readOnly: PropTypes.bool,
    /** Deprecated alias for `readOnly`. */
    isReadOnly: PropTypes.bool,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets the required constraint (`aria-required`) on the checkbox. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Deprecated alias for `required`. */
    isRequired: PropTypes.bool,
    /** Secondary text under the label. It describes the box and does not name it. */
    description: PropTypes.node,
    /** Decorative picture shown above the label when `appearance` is `tile`. */
    illustration: PropTypes.node,
    /** `plain` (default) draws the box and label inline; `card` draws a bordered row that a click anywhere on it toggles; `soft` draws a neutral row without a checkbox; `tile` draws a centered pictured tile with the checkbox at its top end. */
    appearance: PropTypes.oneOf(['plain', 'card', 'soft', 'tile']),
    /** Set by `CheckboxGroup`. Not for direct use. */
    grouped: PropTypes.bool,
    /** Called with `(checked, details)` when the box is toggled. */
    onCheckedChange: PropTypes.func,
    /** Deprecated. Called with `{ target: { name, value, checked } }` when the box is toggled; use `onCheckedChange`. */
    onChange: PropTypes.func,
    /** Called with the focus event when the checkbox gains focus. */
    onFocus: PropTypes.func,
    /** Called with the blur event when the checkbox loses focus. */
    onBlur: PropTypes.func,
    /** Called with the click event on the checkbox. */
    onClick: PropTypes.func,
    /** Extra class names added to the field wrapper beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the field wrapper. */
    style: PropTypes.object,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default Checkbox;
