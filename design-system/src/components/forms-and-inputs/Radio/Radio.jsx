import React from 'react';
import PropTypes from 'prop-types';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import useFieldId from '../useFieldId';
import { choiceClasses, activateChoiceTile } from '../choiceItem';
import { FieldFrame, FieldLabel, FieldCaption, toneProps, fieldDescription, useLegacyFieldBridge } from '@/lib/field';
import './Radio.scss';

/**
 * Radio — single option within a named radio group.
 * Supports controlled (`isChecked`) and uncontrolled (`defaultChecked`) usage.
 *
 * Built on Base UI's Radio, wrapped in `FieldFrame` (A7) for the label and
 * the description caption. Base UI's Radio has no standalone `checked`
 * prop — selection lives on a `RadioGroup` ancestor.
 *
 * `RadioGroup` renders one real, shared Base UI `RadioGroup` around all of
 * its options and passes each one `grouped`, so the group gets Base UI's
 * native roving-tabindex keyboard nav across options for free, same as
 * `ChoiceGrid`'s radio-type rows. A `Radio` used on its own (no `grouped`,
 * the default) — a lone question, a `ChoiceGrid` cell, or sibling Radios
 * sharing a bare `name` the way the "Group" story composes them — owns a
 * private, single-item group instead, so it stays independently
 * controllable exactly like the native input it replaces. That private
 * group keeps its own `role="radiogroup"` (axe rejects `aria-readonly`/
 * `aria-required` on a role-less `div`) but drops the `aria-labelledby` it
 * would otherwise inherit from an ambient Fieldset legend it has no
 * business naming itself after.
 */
const Radio = ({
    id,
    name,
    label,
    value,
    isChecked,
    defaultChecked,
    /** Marks the unselected radio as failing validation. A selected radio does not change. */
    isInvalid = false,
    isDisabled = false,
    /**
     * Shown, focusable, not changeable. ARIA allows `aria-readonly` on a
     * radiogroup and not on a radio, so a lone Radio carries the behavior and
     * the group (RadioGroup) carries the announcement.
     */
    isReadOnly = false,
    labelMarker,
    isRequired = false,
    /** Secondary text under the label. It describes the option; it does not name it. */
    description,
    /** Decorative picture shown above the label when `appearance` is `tile`. */
    illustration,
    /** `card` draws the option as a bordered row; `soft` draws a neutral row without a radio dot; `tile` draws a centered pictured tile. */
    appearance = 'plain',
    /** Set by `RadioGroup`: renders bare inside its ambient Base UI RadioGroup instead of a private one. Not for direct use. */
    grouped = false,
    onChange,
    onFocus,
    onBlur,
    onClick,
    className = '',
    style,
    testId,
    ...props
}) => {
    const fieldId = useFieldId(id);
    // Bridge for Base UI Radio inside ui-sdk FieldFrame/Fieldset; remove when Radio leaves Base UI.
    const bridge = useLegacyFieldBridge();
    const disabled = isDisabled || bridge.disabled;
    const invalid = isInvalid || bridge.invalid;
    const isControlled = isChecked !== undefined;
    const isTile = appearance === 'tile';
    const isSoft = appearance === 'soft';
    const tone = invalid ? 'invalid' : undefined;
    const { control } = toneProps(tone);
    const { 'aria-describedby': describedBy, ...inputRest } = props;
    const { messageId, describedBy: computedDescribedBy } = fieldDescription({
        fieldId, message: description, describedBy,
    });

    const handleValueChange = () => {
        onChange?.({ target: { name, value, checked: true } });
    };

    const wrapperClasses = [
        'plus-form-radio-wrapper',
        isRequired ? 'plus-form-radio-required' : '',
        invalid ? 'plus-form-radio-invalid' : '',
        choiceClasses({ appearance, readOnly: isReadOnly }),
        className,
    ].filter(Boolean).join(' ');

    const groupValueProps = isControlled
        // `null`, not `undefined`: Base UI reads `undefined` as uncontrolled
        // and would keep the radio checked after `isChecked` turns false.
        ? { value: isChecked ? value : null }
        : { defaultValue: defaultChecked ? value : undefined };

    const radioControl = (
        <BaseRadio.Root
            id={fieldId}
            value={value}
            disabled={disabled}
            onFocus={onFocus}
            onBlur={onBlur}
            onClick={onClick}
            className="plus-form-radio"
            aria-describedby={computedDescribedBy}
            data-testid={testId}
            {...control}
            {...inputRest}
        >
            <BaseRadio.Indicator keepMounted className="plus-form-radio-indicator" />
        </BaseRadio.Root>
    );

    return (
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
                {grouped ? radioControl : (
                    <BaseRadioGroup
                        name={name}
                        disabled={disabled}
                        readOnly={isReadOnly}
                        required={isRequired}
                        onValueChange={handleValueChange}
                        aria-labelledby={undefined}
                        {...groupValueProps}
                    >
                        {radioControl}
                    </BaseRadioGroup>
                )}
                <FieldLabel htmlFor={fieldId} labelMarker={labelMarker} isRequired={isRequired} name={name} className="plus-form-radio-label">
                    {label}
                </FieldLabel>
                {isSoft && <i className="fa-solid fa-check plus-choice-soft-check" aria-hidden="true" />}
            </div>
            <FieldCaption messageId={messageId} message={description} tone="help" />
        </FieldFrame>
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
    /** Controlled selected state. Pair it with `onChange`; when it is set, `defaultChecked` is ignored. */
    isChecked: PropTypes.bool,
    /** Whether an uncontrolled radio starts selected. */
    defaultChecked: PropTypes.bool,
    /** Draws the error state, for an option that fails validation. */
    isInvalid: PropTypes.bool,
    /** Prevents interaction and dims this option. */
    isDisabled: PropTypes.bool,
    /** Shows the option without letting the user change it. */
    isReadOnly: PropTypes.bool,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets the required constraint (`aria-required`) on a standalone radio. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    isRequired: PropTypes.bool,
    /** Secondary text under the label. It describes the option; it does not name it. */
    description: PropTypes.node,
    /** Decorative picture shown above the label when `appearance` is `tile`. */
    illustration: PropTypes.node,
    /** `plain` (default) is a radio beside its label; `card` draws a bordered row; `soft` draws a neutral row without a radio dot; `tile` draws a centered pictured tile. */
    appearance: PropTypes.oneOf(['plain', 'card', 'soft', 'tile']),
    /** Set by `RadioGroup`. Not for direct use. */
    grouped: PropTypes.bool,
    /** Called with `{ target: { name, value, checked: true } }` when the option is chosen. A radio never reports being unchecked. */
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
