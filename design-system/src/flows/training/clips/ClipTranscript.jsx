import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, EmptyState, VisuallyHidden } from '@/components';

import { formatTime, lineAt } from './clipTime.js';
import './Clip.scss';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Empty', 'Navigation'];

/** How long the last line is taken to last, since no next line ends it. */
const LAST_LINE_SECONDS = 10;

/**
 * What is said, line by line. Each line's time moves the video there. The line being said is
 * marked with an edge and a fill; with a `range`, every line inside the picked clip is filled too.
 */
export const ClipTranscript = ({ transcript = [], time = 0, range, onSeek }) => {
    const listRef = useRef(null);
    const now = lineAt(transcript, time);

    // In a box that scrolls on its own, the line being said stays in view. The page itself never moves.
    useEffect(() => {
        const box = listRef.current?.closest('.plus-scrollbar');
        const line = listRef.current?.children[now];
        if (!box || !line) return;
        const { top, bottom } = line.getBoundingClientRect();
        const view = box.getBoundingClientRect();
        if (top < view.top) box.scrollTop -= view.top - top;
        else if (bottom > view.bottom) box.scrollTop += bottom - view.bottom;
    }, [now]);

    if (transcript.length === 0) {
        return (
            <EmptyState
                spacing="compact"
                icon="align-left"
                header="No transcript"
                description="This video has no transcript yet. You can still play it."
            />
        );
    }
    const isInside = (line, next) => Boolean(range) && line.at < range.end && (next?.at ?? line.at + LAST_LINE_SECONDS) > range.start;
    return (
        <ol ref={listRef} className="plus-clip-transcript" aria-label="Transcript">
            {transcript.map((line, i) => (
                <li
                    key={line.at}
                    className="plus-clip-transcript__line"
                    aria-current={i === now ? 'true' : undefined}
                    data-inside={isInside(line, transcript[i + 1]) || undefined}
                >
                    <Button
                        appearance="link"
                        spacing="compact"
                        className="plus-clip-time"
                        text={formatTime(line.at)}
                        aria-label={`${formatTime(line.at)}, go to this line`}
                        onClick={() => onSeek?.(line.at)}
                    />
                    <span className="body-default">
                        <strong>{line.speaker}</strong>
                        {' '}
                        {line.text}
                        {isInside(line, transcript[i + 1]) ? <VisuallyHidden> (in your clip)</VisuallyHidden> : null}
                    </span>
                </li>
            ))}
        </ol>
    );
};

ClipTranscript.propTypes = {
    /** The lines in order: `at` (the second it starts), `speaker` and `text`. Empty says there is none. */
    transcript: PropTypes.arrayOf(PropTypes.shape({
        at: PropTypes.number.isRequired,
        speaker: PropTypes.string.isRequired,
        text: PropTypes.string.isRequired,
    })),
    /** Where the video is, in seconds. */
    time: PropTypes.number,
    /** The clip being picked, in seconds: its lines are filled. Leave it out where nothing is picked. */
    range: PropTypes.shape({ start: PropTypes.number.isRequired, end: PropTypes.number.isRequired }),
    /** Called with a line's second when its time is pressed. */
    onSeek: PropTypes.func,
};

export default ClipTranscript;
