import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { CheckboxGroup as SdkCheckboxGroup } from '@ui-sdk/react/checkbox';
import Fieldset from '../Fieldset';
import Checkbox from '../Checkbox';
import useFieldId from '../useFieldId';
import { resolveLegacyProps } from '@/lib/legacyProps';
import './CheckboxGroup.scss';

/** An option as `{ value, label, ... }`, whether it was given as a string or an object. */
const normalize = (option) => (
    typeof option === 'object' && option !== null
        ? option
        : { value: option, label: String(option) }
);

/**
 * CheckboxGroup — one question and its checkbox answers, any number of which
 * may be chosen.
 *
 * Built on ui-sdk's `CheckboxGroup` rendered as `Fieldset`: a `<fieldset>`
 * named by `legend`, stacked or inline (wrapping 224px tiles when
 * `appearance` is `tile`), with an array `value`, `onValueChange(nextArray, details)`,
 * and one group `error` announced via `Fieldset`. `disabled` on the group
 * overrides every `Checkbox`'s own.
 */
const CheckboxGroup = (rawProps) => {
    const {
        id,
        name,
        legend,
        orientation = 'stacked',
        options = [],
        value,
        defaultValue,
        onValueChange,
        onChange,
        appearance = 'plain',
        labelMarker,
        required = false,
        disabled = false,
        readOnly = false,
        invalid,
        error,
        className = '',
        style,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
        ...props
    } = resolveLegacyProps('CheckboxGroup', rawProps);

    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(() => (Array.isArray(defaultValue) ? defaultValue : []));
    const answers = isControlled ? (Array.isArray(value) ? value : []) : internalValue;

    const fieldId = useFieldId(id);
    const groupName = name || fieldId;
    const isInvalid = invalid ?? Boolean(error);

    const normalizedOptions = useMemo(() => options.map(normalize), [options]);
    const valueMap = useMemo(() => {
        const map = new Map();
        for (const opt of normalizedOptions) {
            map.set(String(opt.value), opt.value);
        }
        return map;
    }, [normalizedOptions]);
    const allValues = useMemo(
        () => normalizedOptions.map((opt) => String(opt.value)),
        [normalizedOptions],
    );

    const handleValueChange = (nextStrings, details) => {
        const nextValues = nextStrings.map((s) => valueMap.get(s) ?? s);
        if (!isControlled) setInternalValue(nextValues);
        onValueChange?.(nextValues, details);
        onChange?.(nextValues);
    };

    const renderOption = (opt, index) => {
        const {
            value: optionValue,
            label,
            description,
            illustration,
            disabled: optionDisabledProp,
            isDisabled: optionLegacyDisabled,
            id: optionId,
            reveal,
        } = opt;
        const optionDisabled = optionDisabledProp ?? optionLegacyDisabled;
        const checked = answers.includes(optionValue);
        return (
            <div key={optionId || `${optionValue}`} className="plus-checkbox-group-item">
                <Checkbox
                    grouped
                    id={optionId || `${fieldId}-option-${index}`}
                    value={optionValue}
                    label={label}
                    description={description}
                    illustration={illustration}
                    appearance={appearance}
                    disabled={disabled || optionDisabled}
                    readOnly={readOnly}
                    invalid={isInvalid}
                />
                {reveal && checked && (
                    <div className="plus-checkbox-group-reveal">{reveal}</div>
                )}
            </div>
        );
    };

    const legendId = legend ? `${fieldId}-legend` : undefined;
    const groupLabelledBy = ariaLabelledBy ?? (ariaLabel ? undefined : legendId);

    const classes = [
        'plus-checkbox-group',
        `plus-checkbox-group-${orientation}`,
        appearance === 'card' ? 'plus-checkbox-group-card' : '',
        appearance === 'soft' ? 'plus-checkbox-group-soft' : '',
        appearance === 'tile' ? 'plus-checkbox-group-tile' : '',
        className,
    ].filter(Boolean).join(' ');

    const sdkValue = value === undefined ? undefined : (Array.isArray(value) ? value.map(String) : []);
    const sdkDefaultValue = defaultValue === undefined ? undefined : (Array.isArray(defaultValue) ? defaultValue.map(String) : []);

    return (
        <SdkCheckboxGroup
            name={groupName}
            value={sdkValue}
            defaultValue={sdkDefaultValue}
            allValues={allValues}
            onValueChange={handleValueChange}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            aria-label={ariaLabel}
            aria-labelledby={groupLabelledBy}
            render={(
                <Fieldset
                    id={fieldId}
                    legend={legend}
                    labelMarker={labelMarker}
                    disabled={disabled}
                    required={required}
                    error={error}
                    className={classes}
                    style={style}
                    {...props}
                />
            )}
        >
            <div className="plus-checkbox-group-options">
                {normalizedOptions.map(renderOption)}
            </div>
        </SdkCheckboxGroup>
    );
};

const optionValueType = PropTypes.oneOfType([PropTypes.string, PropTypes.number]);

CheckboxGroup.propTypes = {
    /** Base for every id in the group. Generated when omitted. */
    id: PropTypes.string,
    /** The form key the choices submit under. Defaults to the group's id. */
    name: PropTypes.string,
    /** The question. Names the group. */
    legend: PropTypes.node,
    /** `stacked` (default) puts one option per line; `inline` lays them in a row. */
    orientation: PropTypes.oneOf(['stacked', 'inline']),
    /**
     * The choices. A string is its own value and label. An object can add a
     * `description` under the label, a decorative `illustration` (for `tile`),
     * `disabled`, an `id`, and `reveal`: content shown under the option while
     * it is selected.
     */
    options: PropTypes.arrayOf(PropTypes.oneOfType([
        optionValueType,
        PropTypes.shape({
            value: optionValueType.isRequired,
            label: PropTypes.node.isRequired,
            description: PropTypes.node,
            illustration: PropTypes.node,
            disabled: PropTypes.bool,
            /** Deprecated alias for `disabled`. */
            isDisabled: PropTypes.bool,
            id: PropTypes.string,
            reveal: PropTypes.node,
        }),
    ])).isRequired,
    /** Controlled selected option values. Pair with `onValueChange`. */
    value: PropTypes.arrayOf(optionValueType),
    /** Option values selected at the start when uncontrolled. Defaults to `[]`. */
    defaultValue: PropTypes.arrayOf(optionValueType),
    /** Called with `(value, details)` when a box is toggled. */
    onValueChange: PropTypes.func,
    /** Deprecated. Receives the next array of selected option values when a box is toggled; use `onValueChange`. */
    onChange: PropTypes.func,
    /** Passed to every Checkbox. `card` draws each as a bordered row; `soft` draws each as a neutral row without a checkbox; `tile` draws centered pictured tiles with a Checkbox at the top end. */
    appearance: PropTypes.oneOf(['plain', 'card', 'soft', 'tile']),
    /** Marks the form's minority case in plain text after the legend: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Announces the group as required to assistive technology. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Deprecated alias for `required`. */
    isRequired: PropTypes.bool,
    /** Overrides every Checkbox's own `disabled`. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Shown and focusable, not changeable. */
    readOnly: PropTypes.bool,
    /** Deprecated alias for `readOnly`. */
    isReadOnly: PropTypes.bool,
    /** Marks every unselected Checkbox as failing validation. Defaults to whether `error` is set. */
    invalid: PropTypes.bool,
    /** Deprecated alias for `invalid`. */
    isInvalid: PropTypes.bool,
    /** One error for the group, announced when it appears. */
    error: PropTypes.node,
    /** Extra class names added to the fieldset beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the fieldset. */
    style: PropTypes.object,
};

export default CheckboxGroup;
