import React from 'react';
import PropTypes from 'prop-types';
import { Progress, ProgressIndicator } from '@ui-sdk/react/progress';
import { Meter, MeterIndicator } from '@ui-sdk/react/meter';
import './ProgressBar.scss';

export const PROGRESS_BAR_APPEARANCES = ['default', 'success', 'inverse'];
export const PROGRESS_BAR_TYPES = ['progress', 'measurement'];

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
    getValueLabel,
    ariaLabel = 'Progress',
    className = '',
    id,
}) => {
    const indeterminate = type === 'progress' && isIndeterminate;
    const empty = !indeterminate && !(value > min);

    const containerClasses = [
        'plus-progressbar',
        `plus-progressbar--${appearance}`,
        indeterminate ? 'plus-progressbar--indeterminate' : '',
        empty ? 'plus-progressbar--empty' : '',
        className,
    ].filter(Boolean).join(' ');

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
                <MeterIndicator className="plus-progressbar-fill" />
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
            <ProgressIndicator className="plus-progressbar-fill" />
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
    /** Returns the words a screen reader hears for the value, such as "35 of 60 minutes". */
    getValueLabel: PropTypes.func,
    /** Names what the bar measures. "Progress" says nothing when a page has two bars. */
    ariaLabel: PropTypes.string,
    className: PropTypes.string,
    id: PropTypes.string,
};

export default ProgressBar;
