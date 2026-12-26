import React, { useRef } from 'react';
import PropTypes from 'prop-types';

import {
    Button, DropdownMenu, DropdownMenuSection, EmptyState, Icon, IconButton, RadioItem, Range,
} from '@/components';

import { ClipThumbnail } from './ClipCard.jsx';
import { formatTime } from './clipTime.js';
import { SPEEDS } from './useClipClock.js';
import './Clip.scss';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Errors'];

/**
 * A clip or a recording, playing: the video, then one row with Play or Pause, where it is,
 * the bar to move through it, and the speed. The controls sit under the video, so they never
 * cover what the clip shows. No media loads yet: a still stands in, and the clock runs.
 */
export const ClipVideo = ({ name, length, clock, color = 'gray', hasFailed = false, onRetry }) => {
    const playRef = useRef(null);
    const { time, isPlaying, isOver, speed } = clock;
    const toggle = () => (isPlaying ? clock.pause() : clock.play());
    // The big Play leaves as the clip starts, so focus goes on to the row's own button.
    const start = () => {
        clock.play();
        playRef.current?.focus();
    };
    const playWord = isOver ? 'Play again' : 'Play';

    return (
        <div className="plus-clip-video" role="group" aria-label={`Video: ${name}`}>
            <div className="plus-clip-video__still">
                {hasFailed ? (
                    <div role="alert" className="plus-clip-video__failed">
                        <EmptyState
                            spacing="compact"
                            icon="circle-play"
                            header="This video didn’t play"
                            description="Check your connection, then try again."
                            primaryAction={<Button text="Try again" onClick={onRetry} />}
                        />
                    </div>
                ) : (
                    <>
                        <ClipThumbnail color={color} hasPlay={false} />
                        {isPlaying ? null : (
                            <span className="plus-clip-video__start">
                                <IconButton icon={isOver ? 'rotate-right' : 'play'} label={`${playWord} the video`} onClick={start} />
                            </span>
                        )}
                    </>
                )}
            </div>
            {hasFailed ? null : (
                <div className="plus-clip-video__controls">
                    <IconButton
                        ref={playRef}
                        appearance="subtle"
                        icon={isPlaying ? 'pause' : (isOver ? 'rotate-right' : 'play')}
                        label={isPlaying ? 'Pause' : playWord}
                        onClick={toggle}
                    />
                    <span className="body-sm plus-clip-time">{formatTime(time)}</span>
                    <Range
                        aria-label="Move through the video"
                        min={0}
                        max={length}
                        value={time}
                        onValueChange={clock.seek}
                        format={(seconds) => `${formatTime(seconds)} of ${formatTime(length)}`}
                        thumbAlignment="edge"
                    />
                    <span className="body-sm plus-clip-time">{formatTime(length)}</span>
                    <DropdownMenu
                        trigger={<Button appearance="subtle" text={`${speed}x`} aria-label={`${speed}x, playback speed`} />}
                    >
                        <DropdownMenuSection title="Speed" value={String(speed)} onValueChange={(next) => clock.setSpeed(Number(next))}>
                            {SPEEDS.map((option) => (
                                <RadioItem
                                    key={option}
                                    value={String(option)}
                                    closeOnSelect
                                    elemAfter={option === speed ? <Icon name="check" size={16} /> : undefined}
                                >
                                    {`${option}x`}
                                </RadioItem>
                            ))}
                        </DropdownMenuSection>
                    </DropdownMenu>
                </div>
            )}
        </div>
    );
};

ClipVideo.propTypes = {
    /** What plays, for the player's accessible name. */
    name: PropTypes.string.isRequired,
    /** How long it is, in seconds. */
    length: PropTypes.number.isRequired,
    /** Where it is and how it plays, from `useClipClock`. */
    clock: PropTypes.shape({
        time: PropTypes.number.isRequired,
        isPlaying: PropTypes.bool.isRequired,
        isOver: PropTypes.bool.isRequired,
        speed: PropTypes.number.isRequired,
        setSpeed: PropTypes.func.isRequired,
        play: PropTypes.func.isRequired,
        pause: PropTypes.func.isRequired,
        seek: PropTypes.func.isRequired,
    }).isRequired,
    /** The accent the still tints with: the clip's competency color. */
    color: PropTypes.string,
    /** The video would not play: says so in its place, with Try again. */
    hasFailed: PropTypes.bool,
    /** Try again, when the video would not play. */
    onRetry: PropTypes.func,
};

export default ClipVideo;
