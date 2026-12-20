import React from 'react';
import PropTypes from 'prop-types';
import { Slider, SliderControl, SliderTrack, SliderIndicator, SliderThumb } from '@ui-sdk/react/slider';
import useFieldId from '../useFieldId';
import { FieldFrame, FieldLabel } from '@/lib/field';
import { resolveLegacyProps } from '@/lib/legacyProps';
import './Range.scss';

/**
 * Range — slider over a numeric span.
 *
 * A range input carries its value, never its meaning: "49" says nothing about
 * what is being set. `label` is the only thing that names it, so it takes the
 * same pair as `Input` — `label` for the text, `showLabel={false}` to hide that
 * text without taking the name away.
 *
 * Built on ui-sdk's Slider, wrapped in `FieldFrame` (A7) for the disabled
 * color. The focusable control is the native range input inside the thumb, so
 * the name and the description go to `SliderThumb`, which puts them on it.
 */
const Range = (rawProps) => {
    const {
        id,
        name,
        label,
        showLabel = true,
        min = 0,
        max = 100,
        value,
        defaultValue,
        step = 1,
        disabled = false,
        onValueChange,
        onChange,
        className = '',
        style,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
        'aria-describedby': ariaDescribedBy,
        ...props
    } = resolveLegacyProps('Range', rawProps);

    const fieldId = useFieldId(id);
    const labelId = label ? `${fieldId}-label` : undefined;

    const handleValueChange = (next, details) => {
        onValueChange?.(next, details);
        onChange?.(next, details.event);
    };

    return (
        <div className="plus-form-range-wrapper">
            <FieldFrame disabled={disabled}>
                <div className="plus-form-range-row">
                    {label && (
                        <FieldLabel
                            id={labelId}
                            hidden={!showLabel}
                            className="plus-form-range-label"
                        >
                            {label}
                        </FieldLabel>
                    )}
                    <Slider
                        id={fieldId}
                        name={name}
                        min={min}
                        max={max}
                        step={step}
                        value={value}
                        defaultValue={defaultValue}
                        disabled={disabled}
                        onValueChange={handleValueChange}
                        className={['plus-form-range', className].filter(Boolean).join(' ')}
                        style={style}
                        {...props}
                    >
                        <SliderControl className="plus-form-range-control">
                            <SliderTrack className="plus-form-range-track">
                                <SliderIndicator className="plus-form-range-indicator" />
                                <SliderThumb
                                    className="plus-form-range-thumb"
                                    aria-label={ariaLabel}
                                    aria-labelledby={ariaLabelledBy ?? labelId}
                                    aria-describedby={ariaDescribedBy}
                                />
                            </SliderTrack>
                        </SliderControl>
                    </Slider>
                </div>
            </FieldFrame>
        </div>
    );
};

Range.propTypes = {
    id: PropTypes.string,
    name: PropTypes.string,
    /** Text that names the slider. Without it the slider has no accessible name. */
    label: PropTypes.node,
    /** Render the label visually hidden rather than visible. It still names the slider. */
    showLabel: PropTypes.bool,
    /** The smallest value. Defaults to 0. */
    min: PropTypes.number,
    /** The largest value. Defaults to 100. */
    max: PropTypes.number,
    /** The current value, for a controlled slider. Pair it with `onValueChange`, or use `defaultValue` to leave the slider uncontrolled. */
    value: PropTypes.number,
    defaultValue: PropTypes.number,
    /** How much the value moves per key press or drag step. Defaults to 1. */
    step: PropTypes.number,
    /** Prevents interaction and dims the slider. */
    disabled: PropTypes.bool,
    /** Deprecated alias for `disabled`. */
    isDisabled: PropTypes.bool,
    /** Called with `(value, details)` as the value moves. */
    onValueChange: PropTypes.func,
    /** Deprecated. Called with the new value as a number, then the event that moved it; use `onValueChange`. */
    onChange: PropTypes.func,
    className: PropTypes.string,
    style: PropTypes.object
};

export default Range;
