import React from 'react';
import PropTypes from 'prop-types';
import { Slider, SliderControl, SliderTrack, SliderIndicator, SliderThumb } from '@ui-sdk/react/slider';
import useFieldId from '../useFieldId';
import { FieldFrame, FieldLabel } from '@/lib/field';
import './Range.scss';

/**
 * Range — slider over a numeric span.
 *
 * A range input carries its value, never its meaning: "49" says nothing about
 * what is being set. `label` is the only thing that names it, so it takes the
 * same pair as `Input` — `label` for the text, `showLabel={false}` to hide that
 * text without taking the name away.
 *
 * A `value` of two numbers draws two handles that stop at each other; the
 * label then names the pair and `thumbLabels` name the handles.
 *
 * Built on ui-sdk's Slider, wrapped in `FieldFrame` (A7) for the disabled
 * color. The focusable control is the native range input inside the thumb, so
 * the name and the description go to `SliderThumb`, which puts them on it.
 */
const Range = ({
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
    appearance = 'standard',
    thumbLabels = ['Minimum', 'Maximum'],
    children,
    className = '',
    style,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    ...props
}) => {

    const fieldId = useFieldId(id);
    const labelId = label ? `${fieldId}-label` : undefined;
    // Two numbers are two handles. One name then belongs to the pair, and each handle has its own.
    const isPair = Array.isArray(value ?? defaultValue);

    return (
        <div className="plus-form-range-wrapper">
            <FieldFrame disabled={disabled}>
                <div className="plus-form-range-row">
                    {label && (
                        <FieldLabel id={labelId} hidden={!showLabel}>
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
                        onValueChange={onValueChange}
                        className={['plus-form-range', appearance === 'strip' && 'plus-form-range--strip', className].filter(Boolean).join(' ')}
                        style={style}
                        {...(isPair && {
                            'aria-label': ariaLabel,
                            'aria-labelledby': ariaLabelledBy ?? labelId,
                            'aria-describedby': ariaDescribedBy,
                        })}
                        {...props}
                    >
                        <SliderControl className="plus-form-range-control">
                            <SliderTrack className="plus-form-range-track">
                                <SliderIndicator className="plus-form-range-indicator" />
                                {isPair ? (
                                    ['start', 'end'].map((end, index) => (
                                        <SliderThumb
                                            key={end}
                                            index={index}
                                            data-thumb={end}
                                            className="plus-form-range-thumb"
                                            aria-label={thumbLabels[index]}
                                            aria-describedby={ariaDescribedBy}
                                        />
                                    ))
                                ) : (
                                    <SliderThumb
                                        className="plus-form-range-thumb"
                                        aria-label={ariaLabel}
                                        aria-labelledby={ariaLabelledBy ?? labelId}
                                        aria-describedby={ariaDescribedBy}
                                    />
                                )}
                                {children}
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
    /** The current value, for a controlled slider: a number, or `[start, end]` for two handles. Pair it with `onValueChange`, or use `defaultValue` to leave the slider uncontrolled. */
    value: PropTypes.oneOfType([PropTypes.number, PropTypes.arrayOf(PropTypes.number)]),
    /** The starting value of an uncontrolled slider. Two numbers, `[start, end]`, draw two handles. */
    defaultValue: PropTypes.oneOfType([PropTypes.number, PropTypes.arrayOf(PropTypes.number)]),
    /** How much the value moves per key press or drag step. Defaults to 1. */
    step: PropTypes.number,
    /** Prevents interaction and dims the slider. */
    disabled: PropTypes.bool,
    /** Called with `(value, details)` as the value moves. With two handles `value` is the pair and `details.thumb` says which moved. */
    onValueChange: PropTypes.func,
    /** Writes the value for a screen reader, given the number: `(seconds) => '0:22 of 2:26'`. The number itself when left out. */
    format: PropTypes.func,
    /** `edge` keeps the whole thumb inside the track at both ends, for a slider in a tight row. Defaults to `center`. */
    thumbAlignment: PropTypes.oneOf(['center', 'edge']),
    /** How far Page Up, Page Down and Shift with an arrow move. Ten steps when left out. */
    largeStep: PropTypes.number,
    /** With two handles, how many steps apart they stay. */
    minStepsBetweenThumbs: PropTypes.number,
    /** With two handles, the accessible names of the start and end handle. */
    thumbLabels: PropTypes.arrayOf(PropTypes.string),
    /** `strip` draws a tall track with a bar for each handle, for picking a part of a recording or a timeline. */
    appearance: PropTypes.oneOf(['standard', 'strip']),
    /** Marks drawn over the track, such as where a video is now. Place them by percentage with `insetInlineStart`, and keep them out of the pointer's way. */
    children: PropTypes.node,
    className: PropTypes.string,
    style: PropTypes.object
};

export default Range;
