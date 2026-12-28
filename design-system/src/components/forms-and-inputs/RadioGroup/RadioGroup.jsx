import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { RadioGroup as SdkRadioGroup } from '@ui-sdk/react/radio';
import Fieldset from '../Fieldset';
import Radio from '../Radio';
import useFieldId from '../useFieldId';
import './RadioGroup.scss';

/** An option as `{ value, label, ... }`, whether it was given as a string or an object. */
const normalize = (option) => (
    typeof option === 'object' && option !== null
        ? option
        : { value: option, label: String(option) }
);

/**
 * RadioGroup — one question and its radio answers.
 *
 * A `Fieldset` (legend plus grouped fields) holding one real ui-sdk
 * `RadioGroup`, which carries the `role="radiogroup"`, the keyboard roving
 * tabindex across options, and `aria-required`/`aria-readonly`; the Fieldset
 * only draws the legend and the error, which name and describe the group: it
 * is no group itself, so neither is read twice. Lays them out stacked or
 * inline, can put scale ends either side (`leadingText`, `trailingText`: see
 * the "Linear scale" story). On a scale the answers stay on one row and the
 * words at the ends wrap. It shows one error for the group. `disabled` on the group
 * overrides every `Radio`'s own.
 *
 * The value is the chosen option's value, or `null`/`undefined` while
 * unanswered — a radio group does not fall back to its first option, so a
 * response of `1` can be told apart from no response.
 */
const RadioGroup = ({
    id,
    name,
    legend,
    orientation = 'stacked',
    options = [],
    value,
    defaultValue,
    onValueChange,
    leadingText,
    trailingText,
    appearance = 'plain',
    shouldFitContainer = false,
    minOptionWidth,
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
    'aria-describedby': ariaDescribedBy,
    ...props
}) => {

    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(defaultValue !== undefined ? defaultValue : null);
    const answer = isControlled ? value : internalValue;

    const fieldId = useFieldId(id);
    const groupName = name || fieldId;
    const leadingId = leadingText ? `${fieldId}-leading` : undefined;
    const trailingId = trailingText ? `${fieldId}-trailing` : undefined;

    const isInvalid = invalid ?? Boolean(error);

    const normalizedOptions = useMemo(() => options.map(normalize), [options]);
    const valueMap = useMemo(() => {
        const map = new Map();
        for (const opt of normalizedOptions) {
            map.set(String(opt.value), opt.value);
        }
        return map;
    }, [normalizedOptions]);

    const handleValueChange = (nextStr, details) => {
        const original = nextStr === null ? null : (valueMap.get(nextStr) ?? nextStr);
        if (!isControlled) setInternalValue(original);
        onValueChange?.(original, details);
    };

    const renderOption = (opt, index) => {
        const {
            value: optionValue,
            label,
            description,
            illustration,
            tooltip,
            disabled: optionDisabled = false,
            id: optionId,
            reveal,
        } = opt;
        const checked = answer === optionValue;
        return (
            <div key={optionId || `${optionValue}`} className="plus-radio-group-item">
                <Radio
                    grouped
                    id={optionId || `${fieldId}-option-${index}`}
                    value={optionValue}
                    label={label}
                    description={description}
                    illustration={illustration}
                    tooltip={tooltip}
                    appearance={appearance}
                    disabled={disabled || optionDisabled}
                    readOnly={readOnly}
                    invalid={isInvalid}
                    required={required}
                />
                {reveal && checked && (
                    <div className="plus-radio-group-reveal">{reveal}</div>
                )}
            </div>
        );
    };

    // Fieldset computes this same id internally for the error it renders;
    // repeated here so the real `role="radiogroup"`, the inner ui-sdk group
    // and not the `<fieldset>`, points at it.
    const errorId = error ? `${fieldId}-error` : undefined;
    const describedBy = [ariaDescribedBy, leadingId, trailingId, errorId].filter(Boolean).join(' ') || undefined;

    const legendId = legend ? `${fieldId}-legend` : undefined;
    const groupLabelledBy = ariaLabelledBy ?? (ariaLabel ? undefined : legendId);

    const classes = [
        'plus-radio-group',
        `plus-radio-group-${orientation}`,
        appearance === 'card' ? 'plus-radio-group-card' : '',
        appearance === 'soft' ? 'plus-radio-group-soft' : '',
        appearance === 'tile' ? 'plus-radio-group-tile' : '',
        appearance === 'tile' && shouldFitContainer ? 'plus-radio-group-fit' : '',
        minOptionWidth ? 'plus-radio-group-columns' : '',
        className,
    ].filter(Boolean).join(' ');

    const options_ = (
        <div className="plus-radio-group-options">
            {normalizedOptions.map(renderOption)}
        </div>
    );

    const sdkValue = value === undefined ? undefined : value === null ? null : String(value);
    const sdkDefaultValue = defaultValue === undefined ? undefined : defaultValue === null ? null : String(defaultValue);

    return (
        <Fieldset
            role="presentation"
            id={fieldId}
            legend={legend}
            labelMarker={labelMarker}
            disabled={disabled}
            required={required}
            error={error}
            className={classes}
            style={minOptionWidth ? { '--_option-min': minOptionWidth, ...style } : style}
            {...props}
        >
            <SdkRadioGroup
                name={groupName}
                value={sdkValue}
                defaultValue={sdkDefaultValue}
                onValueChange={handleValueChange}
                disabled={disabled}
                readOnly={readOnly}
                required={required}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                aria-label={ariaLabel}
                aria-labelledby={groupLabelledBy}
            >
                {leadingText || trailingText ? (
                    <div className="plus-radio-group-scale-box">
                        <div className="plus-radio-group-scale">
                            {leadingText && (
                                <span id={leadingId} className="plus-radio-group-scale-end">{leadingText}</span>
                            )}
                            {options_}
                            {trailingText && (
                                <span id={trailingId} className="plus-radio-group-scale-end">{trailingText}</span>
                            )}
                        </div>
                    </div>
                ) : options_}
            </SdkRadioGroup>
        </Fieldset>
    );
};

const optionValueType = PropTypes.oneOfType([PropTypes.string, PropTypes.number]);

RadioGroup.propTypes = {
    /** Base for every id in the group. Generated when omitted. */
    id: PropTypes.string,
    /** The form key the choices submit under. Defaults to the group's id. */
    name: PropTypes.string,
    /** The question. Names the group. */
    legend: PropTypes.node,
    /** `stacked` (default) puts one option per line; `inline` lays them in a row, for short labels or a scale. */
    orientation: PropTypes.oneOf(['stacked', 'inline']),
    /**
     * The answers. A string is its own value and label. An object can add a
     * `description` under the label, a decorative `illustration` (for `tile`),
     * `disabled`, an `id`, and `reveal`: content shown under the option while
     * it is chosen.
     */
    options: PropTypes.arrayOf(PropTypes.oneOfType([
        optionValueType,
        PropTypes.shape({
            value: optionValueType.isRequired,
            label: PropTypes.node.isRequired,
            description: PropTypes.node,
            illustration: PropTypes.node,
            /** One line of help about this option: it describes the option's control and opens over its label. */
            tooltip: PropTypes.node,
            disabled: PropTypes.bool,
            id: PropTypes.string,
            reveal: PropTypes.node,
        }),
    ])).isRequired,
    /** The answer: one option value, or `null`/`undefined` while unanswered. */
    value: optionValueType,
    /** The option value chosen at the start, when the group is uncontrolled. Leave it out for no answer. */
    defaultValue: optionValueType,
    /** Called with `(value, details)` when the chosen option changes. */
    onValueChange: PropTypes.func,
    /** Scale end before the options, e.g. "Not at all". Describes the group. The words wrap when the row is narrow. */
    leadingText: PropTypes.node,
    /** Scale end after the options, e.g. "Very". Describes the group. The words wrap when the row is narrow. */
    trailingText: PropTypes.node,
    /** Passed to every Radio. `card` draws each as a bordered row; `soft` draws each as a neutral row without a radio dot; `tile` draws centered pictured tiles. */
    appearance: PropTypes.oneOf(['plain', 'card', 'soft', 'tile']),
    /** For `tile`: the tiles share one row at equal widths and fill the group, instead of each holding the tile width. */
    shouldFitContainer: PropTypes.bool,
    /** Lays the answers in equal columns at least this wide (a CSS length, such as `var(--width-1000)`), as many as fit, so a narrow group stacks them. For the plain and card appearances; set it instead of styling the group's insides. */
    minOptionWidth: PropTypes.string,
    /** Marks the form's minority case in plain text after the legend: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets `aria-required` on the radiogroup. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Overrides every Radio's own `disabled`. */
    disabled: PropTypes.bool,
    /** Shown and focusable, not changeable. */
    readOnly: PropTypes.bool,
    /** Marks every Radio as failing validation. Defaults to whether `error` is set. */
    invalid: PropTypes.bool,
    /** One error for the group, announced when it appears. */
    error: PropTypes.node,
    /** Extra class names added to the fieldset beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the fieldset. */
    style: PropTypes.object,
};

export default RadioGroup;
