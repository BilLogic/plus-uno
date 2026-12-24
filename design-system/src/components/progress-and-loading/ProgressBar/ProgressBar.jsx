import React from 'react';
import PropTypes from 'prop-types';
import { Progress, ProgressIndicator } from '@ui-sdk/react/progress';
import { Meter, MeterIndicator } from '@ui-sdk/react/meter';
import './ProgressBar.scss';

export const PROGRESS_BAR_APPEARANCES = ['default', 'success', 'inverse'];
export const PROGRESS_BAR_TYPES = ['progress', 'measurement'];

const calculateFilledSegments = (value, min, max, segments) => {
    if (max <= min) {
        return value >= max ? segments : 0;
    }
    const ratio = (value - min) / (max - min);
    let filled = Math.round(ratio * segments);
    if (value > min && filled < 1) {
        filled = 1;
    }
    if (value < max && filled >= segments) {
        filled = segments - 1;
    }
    return Math.max(0, Math.min(segments, filled));
};

/**
 * `ProgressBar` — a bar for progress through a task (`type="progress"`) or a
 * reading in a known range (`type="measurement"`). The underlying primitive
 * clamps `value` to `min`..`max` together with `aria-valuenow` and the fill
 * width, so an out-of-range value never draws a full bar while reporting a
 * number past its own `aria-valuemax` — a state no assistive technology can
 * make sense of.
 */
const ProgressBar = ({
    value = 0,
    min = 0,
    max = 100,
    type = 'progress',
    appearance = 'default',
    isIndeterminate = false,
    segments,
    getValueLabel,
    ariaLabel = 'Progress',
    className = '',
    id,
}) => {
    const indeterminate = type === 'progress' && isIndeterminate;
    const empty = !indeterminate && !(value > min);
    const hasSegments = !indeterminate && Number.isInteger(segments) && segments >= 2;
    const filledSegments = hasSegments ? calculateFilledSegments(value ?? 0, min, max, segments) : 0;

    const containerClasses = [
        'plus-progressbar',
        `plus-progressbar--${appearance}`,
        indeterminate ? 'plus-progressbar--indeterminate' : '',
        empty ? 'plus-progressbar--empty' : '',
        hasSegments ? 'plus-progressbar--segmented' : '',
        className,
    ].filter(Boolean).join(' ');

    const renderChildren = (indicator) => {
        if (!hasSegments) {
            return indicator;
        }
        return Array.from({ length: segments }, (_, index) => (
            <span
                key={index}
                className={index < filledSegments ? 'plus-progressbar-segment plus-progressbar-segment--filled' : 'plus-progressbar-segment'}
                aria-hidden="true"
            />
        ));
    };

    if (type === 'measurement') {
        return (
            <Meter
                id={id}
                className={containerClasses}
                value={value}
                min={min}
                max={max}
                getValueLabel={getValueLabel}
                aria-label={ariaLabel}
            >
                {renderChildren(<MeterIndicator className="plus-progressbar-fill" />)}
            </Meter>
        );
    }

    return (
        <Progress
            id={id}
            className={containerClasses}
            value={indeterminate ? null : (value ?? 0)}
            min={min}
            max={max}
            getValueLabel={getValueLabel}
            aria-label={ariaLabel}
        >
            {renderChildren(<ProgressIndicator className="plus-progressbar-fill" />)}
        </Progress>
    );
};

ProgressBar.propTypes = {
    /** A value within `min` to `max` (0 to 100 by default). The drawn width and the announced value clamp together. Ignored when `isIndeterminate` on a `progress` bar. */
    value: PropTypes.number,
    /** Lower bound of the range. */
    min: PropTypes.number,
    /** Upper bound of the range. */
    max: PropTypes.number,
    /** `progress` tracks a task moving toward completion; `measurement` shows a reading in a known range. */
    type: PropTypes.oneOf(PROGRESS_BAR_TYPES),
    /** `success` marks completion; `inverse` reads on a bold or colored background. */
    appearance: PropTypes.oneOf(PROGRESS_BAR_APPEARANCES),
    /** The duration is unknown: an animated segment moves along the track instead of a fixed width. Ignored for `measurement`. */
    isIndeterminate: PropTypes.bool,
    /** Countable equal pieces (2 or more) to draw the bar as. Ignored when `isIndeterminate`. */
    segments: PropTypes.number,
    /** Returns the words a screen reader hears for the value, such as "35 of 60 minutes". */
    getValueLabel: PropTypes.func,
    /** Names what the bar measures. "Progress" says nothing when a page has two bars. */
    ariaLabel: PropTypes.string,
    className: PropTypes.string,
    id: PropTypes.string,
};

export default ProgressBar;
