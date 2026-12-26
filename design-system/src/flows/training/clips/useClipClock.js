import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const TICK_MS = 200;

/** The speeds a clip plays at. */
export const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

/**
 * Where a clip is as it plays, in seconds. No media loads yet, so the clock runs on its own:
 * play, pause, seek and speed work as they will on the video. It stops at the end; nothing
 * plays next by itself.
 *
 * @param {{ length: number, defaultTime?: number }} options
 * @returns {{ time: number, isPlaying: boolean, isOver: boolean, speed: number, setSpeed: (speed: number) => void, play: (range?: { from?: number, until?: number }) => void, pause: () => void, seek: (time: number) => void }}
 *   `time` is a whole second. `play` with `until` stops there, for a preview.
 */
const useClipClock = ({ length, defaultTime = 0 }) => {
    const [time, setTime] = useState(defaultTime);
    const [isPlaying, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(1);
    const exact = useRef(defaultTime);
    const stopAt = useRef(length);

    const goTo = useCallback((next) => {
        exact.current = Math.min(Math.max(next, 0), length);
        setTime(Math.floor(exact.current));
    }, [length]);

    useEffect(() => {
        if (!isPlaying) return undefined;
        let last = performance.now();
        const timer = setInterval(() => {
            const now = performance.now();
            const next = exact.current + ((now - last) / 1000) * speed;
            last = now;
            if (next >= stopAt.current) {
                goTo(stopAt.current);
                setPlaying(false);
            } else goTo(next);
        }, TICK_MS);
        return () => clearInterval(timer);
    }, [goTo, isPlaying, speed]);

    const play = useCallback(({ from, until = length } = {}) => {
        stopAt.current = Math.min(until, length);
        if (from !== undefined) goTo(from);
        // At the end, Play starts over.
        else if (exact.current >= length) goTo(0);
        setPlaying(true);
    }, [goTo, length]);
    const pause = useCallback(() => setPlaying(false), []);
    const seek = useCallback((next) => {
        // Moving by hand ends a preview: from here the clip plays on.
        stopAt.current = length;
        goTo(next);
    }, [goTo, length]);

    return useMemo(
        () => ({ time, isPlaying, isOver: time >= length, speed, setSpeed, play, pause, seek }),
        [isPlaying, length, pause, play, seek, speed, time],
    );
};

export default useClipClock;
