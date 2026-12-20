import React from 'react';
import PropTypes from 'prop-types';
import { Radio as SdkRadio, RadioGroup as SdkRadioGroup, RadioIndicator } from '@ui-sdk/react/radio';
import useFieldId from '../useFieldId';
import { choiceClasses, activateChoiceTile } from '../choiceItem';
import { FieldFrame, FieldLabel, FieldCaption, toneProps, fieldDescription } from '@/lib/field';
import { resolveLegacyProps } from '@/lib/legacyProps';
import './Radio.scss';

/**
 * Radio — single option within a named radio group.
 * Supports controlled (`checked`) and uncontrolled (`defaultChecked`) usage.
 *
 * Built on ui-sdk's Radio, wrapped in `FieldFrame` (A7) for the label and
 * the description caption. ui-sdk's Radio has no standalone `checked`
 * prop — selection lives on a `RadioGroup` ancestor.
 *
 * `RadioGroup` renders one real, shared ui-sdk `RadioGroup` around all of
 * its options and passes each one `grouped`, so the group gets ui-sdk's
 * native roving-tabindex keyboard nav across options for free, same as
 * `ChoiceGrid`'s radio-type rows. A `Radio` used on its own (no `grouped`,
 * the default) owns a private, single-item group wrapping `FieldFrame`, so
 * the radio button itself joins `FieldFrame` (keeping `id`, `htmlFor`, and
 * `aria-describedby` on the button) while the private group is named by the
 * radio's own label id (or caller `aria-label` / `aria-labelledby`).
 */
const Radio = (rawProps) => {
    const {
        id,
        name,
        label,
        value,
        checked,
        defaultChecked,
        /** Marks the unselected radio as failing validation. A selected radio does not change. */
        invalid = false,
        disabled = false,
        /**
         * Shown, focusable, not changeable. ARIA allows `aria-readonly` on a
         * radiogroup and not on a radio, so a lone Radio carries the behavior and
         * the group (RadioGroup) carries the announcement.
         */
        readOnly = false,
        labelMarker,
        required = false,
        /** Secondary text under the label. It describes the option; it does not name it. */
        description,
        /** Decorative picture shown above the label when `appearance` is `tile`. */
        illustration,
        /** `card` draws the option as a bordered row; `soft` draws a neutral row without a radio dot; `tile` draws a centered pictured tile. */
        appearance = 'plain',
        /** Set by `RadioGroup`: renders bare inside its ambient ui-sdk RadioGroup instead of a private one. Not for direct use. */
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
    } = resolveLegacyProps('Radio', rawProps);

    const fieldId = useFieldId(id);
    const labelId = label ? `${fieldId}-label` : undefined;
    const isControlled = checked !== undefined;
    // `on` is what a native radio submits when it has no value.
    const stringValue = String(value ?? 'on');
    const isTile = appearance === 'tile';
    const isSoft = appearance === 'soft';
    const tone = invalid ? 'invalid' : undefined;
    const { control } = toneProps(tone);
    const {
        'aria-describedby': describedBy,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
        ...inputRest
    } = props;
    const { messageId, describedBy: computedDescribedBy } = fieldDescription({
        fieldId, message: description, describedBy,
    });

    const handleValueChange = (nextStr, details) => {
        const nextChecked = nextStr !== null;
        onCheckedChange?.(nextChecked, details);
        if (nextChecked) {
            onChange?.({ target: { name, value, checked: true } });
        }
    };

    const wrapperClasses = [
        'plus-form-radio-wrapper',
        required ? 'plus-form-radio-required' : '',
        invalid ? 'plus-form-radio-invalid' : '',
        choiceClasses({ appearance, readOnly }),
        className,
    ].filter(Boolean).join(' ');

    const groupValueProps = isControlled
        // `null`, not `undefined`: ui-sdk reads `undefined` as uncontrolled
        // and would keep the radio checked after `checked` turns false.
        ? { value: checked ? stringValue : null }
        : { defaultValue: defaultChecked ? stringValue : undefined };

    const radioControl = (
        <SdkRadio
            ref={ref}
            id={fieldId}
            value={stringValue}
            disabled={disabled}
            onFocus={onFocus}
            onBlur={onBlur}
            onClick={onClick}
            className="plus-form-radio"
            aria-describedby={computedDescribedBy}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            data-testid={testId}
            {...control}
            {...inputRest}
        >
            <RadioIndicator keepMounted className="plus-form-radio-indicator" />
        </SdkRadio>
    );

    const frame = (
        <FieldFrame
            disabled={disabled}
            invalid={invalid}
            className={wrapperClasses}
            style={style}
            onClick={isTile || isSoft ? activateChoiceTile : undefined}
        >
            {isTile && illustration && (
                <div className="plus-choice-tile-illustration" aria-hidden="true">
                    {illustration}
                </div>
            )}
            <div className="plus-form-radio-row">
                {radioControl}
                <FieldLabel
                    id={labelId}
                    htmlFor={fieldId}
                    labelMarker={labelMarker}
                    isRequired={required}
                    name={name}
                    className="plus-form-radio-label"
                >
                    {label}
                </FieldLabel>
                {isSoft && <i className="fa-solid fa-check plus-choice-soft-check" aria-hidden="true" />}
            </div>
            <FieldCaption messageId={messageId} message={description} tone="help" />
        </FieldFrame>
    );

    if (grouped) {
        return frame;
    }

    return (
        <SdkRadioGroup
            className="plus-form-radio-alone"
            name={name}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            onValueChange={handleValueChange}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy ?? (ariaLabel ? undefined : labelId)}
            {...groupValueProps}
        >
            {frame}
        </SdkRadioGroup>
    );
};

Radio.propTypes = {
    /** Id of the radio button, which the label points at. A generated id is used when omitted. */
    id: PropTypes.string,
    /** Form key of the radio group. Options that belong together share it, and it is reported in `onChange`. */
    name: PropTypes.string.isRequired,
    /** The text that names this option. */
    label: PropTypes.node,
    /** Form value of this option, and the `target.value` that `onChange` reports when it is chosen. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** Controlled selected state. Pair it with `onCheckedChange`; when it is set, `defaultChecked` is ignored. */
    checked: PropTypes.bool,
    /** Deprecated alias for `checked`. */
    isChecked: PropTypes.bool,
    /** Whether an uncontrolled radio starts selected. */
    defaultChecked: PropTypes.bool,
    /** Draws the error state, for an option that fails validation. */
    invalid: PropTypes.bool,
    /** Deprecated alias for `invalid`. */
    isInvalid: PropTypes.bool,
    /** Prevents interaction and dims this option. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Shows the option without letting the user change it. */
    readOnly: PropTypes.bool,
    /** Deprecated alias for `readOnly`. */
    isReadOnly: PropTypes.bool,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets the required constraint (`aria-required`) on a standalone radio. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Deprecated alias for `required`. */
    isRequired: PropTypes.bool,
    /** Secondary text under the label. It describes the option; it does not name it. */
    description: PropTypes.node,
    /** Decorative picture shown above the label when `appearance` is `tile`. */
    illustration: PropTypes.node,
    /** `plain` (default) is a radio beside its label; `card` draws a bordered row; `soft` draws a neutral row without a radio dot; `tile` draws a centered pictured tile. */
    appearance: PropTypes.oneOf(['plain', 'card', 'soft', 'tile']),
    /** Set by `RadioGroup`. Not for direct use. */
    grouped: PropTypes.bool,
    /** Called with `(checked, details)` when the option's checked state changes. */
    onCheckedChange: PropTypes.func,
    /** Deprecated. Called with `{ target: { name, value, checked: true } }` when the option is chosen; use `onCheckedChange`. */
    onChange: PropTypes.func,
    /** Called with the focus event when the radio gains focus. */
    onFocus: PropTypes.func,
    /** Called with the blur event when the radio loses focus. */
    onBlur: PropTypes.func,
    /** Called with the click event on the radio button. */
    onClick: PropTypes.func,
    /** Extra class on the wrapper around the radio and its label. */
    className: PropTypes.string,
    /** Inline style on the wrapper around the radio and its label. */
    style: PropTypes.object,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default Radio;
