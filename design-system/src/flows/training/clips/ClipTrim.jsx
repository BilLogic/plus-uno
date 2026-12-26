import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { isComposing } from '@ui-sdk/core';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';

import { Button, IconButton, TextField } from '@/components';

import { formatTime, parseTime } from './clipTime.js';
import { isInAim, MIN_SECONDS, moveWindow, placeAt, showWindow, startAt } from './clipTrim.js';
import './Clip.scss';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Errors', 'Common actions'];

const MOVE_SECONDS = 120;

/** A time that can be typed. It is taken on Enter or on leaving, and says what is wrong with one it cannot take. */
const TimeField = ({ label, value, check, onChange }) => {
    const [text, setText] = useState(formatTime(value));
    const [error, setError] = useState(null);

    // A handle, or the other field, moved it.
    useEffect(() => {
        setText(formatTime(value));
        setError(null);
    }, [value]);

    const take = () => {
        const next = parseTime(text);
        const problem = next === null ? 'Write minutes and seconds, such as 2:05.' : check(next);
        setError(problem);
        if (problem) return;
        setText(formatTime(next));
        if (next !== value) onChange(next);
    };

    return (
        <div className="plus-clip-trim__field">
            <TextField
                label={label}
                spacing="compact"
                value={text}
                onValueChange={setText}
                onBlur={take}
                onKeyDown={(event) => {
                    if (isComposing(event)) return;
                    if (event.key === 'Enter') take();
                }}
                invalid={Boolean(error)}
                errorMessage={error}
            />
        </div>
    );
};

TimeField.propTypes = {
    label: PropTypes.string.isRequired,
    /** In seconds. */
    value: PropTypes.number.isRequired,
    /** Given the typed seconds, what is wrong with them, or `null`. */
    check: PropTypes.func.isRequired,
    onChange: PropTypes.func.isRequired,
};

/**
 * Picks where a clip starts and ends in a long recording. The strip shows four minutes at a time,
 * with a handle at each end of the clip; Earlier and Later move the strip and the clip together.
 * Start and End can be typed, and Start here puts the clip where the video is. The length says
 * whether it is inside the aim, and never blocks.
 *
 * Keys, from ui-sdk's Slider: Tab reaches each handle; the arrows move it a second, Page Up and
 * Page Down (or Shift with an arrow) ten; Home and End go as far as the strip and the other handle allow.
 */
export const ClipTrim = ({ total, value, time = 0, onChange, onPreview, isPreviewing = false }) => {
    const { start, end, viewStart, viewLength } = value;
    const viewEnd = viewStart + viewLength;
    const isTimeInView = time >= viewStart && time <= viewEnd;
    const ticks = [0, 1, 2, 3, 4].map((n) => viewStart + (viewLength * n) / 4);
    const length = formatTime(end - start);

    const tooLate = (seconds) => (seconds > total ? `This recording is ${formatTime(total)} long.` : null);

    return (
        <div className="plus-clip-trim" role="group" aria-label="Your clip">
            <Slider
                value={[start, end]}
                min={viewStart}
                max={viewEnd}
                step={1}
                largeStep={10}
                minStepsBetweenThumbs={MIN_SECONDS}
                format={formatTime}
                onValueChange={([from, until]) => onChange({ ...value, start: from, end: until })}
            >
                <SliderControl className="plus-clip-trim__control">
                    <SliderTrack className="plus-clip-trim__track">
                        <SliderIndicator className="plus-clip-trim__picked" />
                        <SliderThumb index={0} aria-label="Clip start" className="plus-clip-trim__handle" data-handle="start" />
                        <SliderThumb index={1} aria-label="Clip end" className="plus-clip-trim__handle" />
                        {isTimeInView ? (
                            <span
                                aria-hidden="true"
                                className="plus-clip-trim__playhead"
                                style={{ insetInlineStart: `${((time - viewStart) / viewLength) * 100}%` }}
                            />
                        ) : null}
                    </SliderTrack>
                </SliderControl>
            </Slider>
            <div className="plus-clip-trim__ticks body-sm plus-clip-time" aria-hidden="true">
                {ticks.map((tick) => <span key={tick}>{formatTime(tick)}</span>)}
            </div>
            <div className="plus-clip-trim__row">
                <div className="plus-clip-trim__set">
                    <TimeField
                        label="Start"
                        value={start}
                        check={(next) => tooLate(next + MIN_SECONDS)}
                        onChange={(next) => onChange(startAt(value, next, total))}
                    />
                    <TimeField
                        label="End"
                        value={end}
                        check={(next) => tooLate(next) ?? (next < start + MIN_SECONDS ? `End at least ${MIN_SECONDS} seconds after the start.` : null)}
                        onChange={(next) => onChange(showWindow({ ...value, end: next }, total))}
                    />
                    <Button text={`Start at ${formatTime(time)}`} aria-label={`Start at ${formatTime(time)}, where the video is`} onClick={() => onChange(placeAt(value, time, total))} />
                    <Button appearance="subtle" iconBefore={isPreviewing ? 'pause' : 'play'} text={isPreviewing ? 'Stop preview' : 'Preview clip'} onClick={onPreview} />
                </div>
                {viewLength < total ? (
                    <div className="plus-clip-trim__set" style={{ alignItems: 'center' }}>
                        <span className="body-sm plus-clip-time" role="status" style={{ color: 'var(--ds-text-subtle)' }}>
                            {`${formatTime(viewStart)} to ${formatTime(viewEnd)} of ${formatTime(total)}`}
                        </span>
                        <IconButton
                            icon="angle-left"
                            label="Earlier in the recording"
                            disabled={viewStart <= 0}
                            onClick={() => onChange(moveWindow(value, -MOVE_SECONDS, total))}
                        />
                        <IconButton
                            icon="angle-right"
                            label="Later in the recording"
                            disabled={viewEnd >= total}
                            onClick={() => onChange(moveWindow(value, MOVE_SECONDS, total))}
                        />
                    </div>
                ) : null}
            </div>
            <span className="body-sm plus-clip-time">
                <span style={{ color: isInAim(value) ? 'var(--ds-text-success)' : 'var(--ds-text)', fontWeight: 'var(--type-weight-medium)' }}>{`${length} long`}</span>
                <span style={{ color: 'var(--ds-text-subtle)' }}> · aim for 2 to 3 minutes</span>
            </span>
        </div>
    );
};

ClipTrim.propTypes = {
    /** How long the recording is, in seconds. */
    total: PropTypes.number.isRequired,
    /** The clip (`start`, `end`) and the piece of the recording the strip shows (`viewStart`, `viewLength`), in seconds. */
    value: PropTypes.shape({
        start: PropTypes.number.isRequired,
        end: PropTypes.number.isRequired,
        viewStart: PropTypes.number.isRequired,
        viewLength: PropTypes.number.isRequired,
    }).isRequired,
    /** Where the video is, in seconds: the line on the strip, and what Start here takes. */
    time: PropTypes.number,
    /** Called with the next `value`. */
    onChange: PropTypes.func.isRequired,
    /** Plays the clip from its start to its end, or stops it. */
    onPreview: PropTypes.func,
    /** The preview is playing. */
    isPreviewing: PropTypes.bool,
};

export default ClipTrim;
