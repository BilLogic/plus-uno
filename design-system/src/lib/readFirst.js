import { useLayoutEffect } from 'react';

/** How long a question is on screen before it takes an answer. A double press is over by then, and a person has not read it sooner. */
export const READ_FIRST_MS = 500;

/** When the press that is down, or has just ended, began. A held key's repeats are the same press. */
let startedAt = null;
const isPressKey = (event) => event.key === 'Enter' || event.key === ' ';
const begin = (event) => { startedAt = event.timeStamp; };
const end = () => {
    // The click comes after this, and later for a finger. A click with no press before it, as a screen reader makes, starts when it comes.
    const ended = startedAt;
    setTimeout(() => { if (startedAt === ended) startedAt = null; }, READ_FIRST_MS);
};

// From the start, since a press can begin before there is a question.
if (typeof window !== 'undefined') {
    const on = (type, listener) => window.addEventListener(type, listener, { capture: true, passive: true });
    on('pointerdown', begin);
    on('pointerup', end);
    on('pointercancel', end);
    on('keydown', (event) => {
        if (!isPressKey(event)) return;
        if (!event.repeat) begin(event);
        // Held since before this page heard it.
        else startedAt ??= -Infinity;
    });
    on('keyup', (event) => { if (isPressKey(event)) end(); });
}

/**
 * Keeps an agent's question from a press that began before the question had
 * been on screen for `READ_FIRST_MS`, so one double press never answers two.
 * Such a press does nothing: no answer, no change of focus. Escape is not a
 * press and always says no.
 *
 * @param {boolean} isAsking
 * @param {Element | null} panel what holds the question and its buttons
 * @param {unknown} question the one being asked; another starts the wait again
 */
export function useReadFirst(isAsking, panel, question) {
    useLayoutEffect(() => {
        if (!isAsking || !panel) return undefined;
        let readableAt = Infinity;
        // Two frames: the first draws it.
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => { readableAt = performance.now(); });
        });
        const ignore = (event) => {
            if ((startedAt ?? event.timeStamp) - readableAt >= READ_FIRST_MS) return;
            event.preventDefault();
            event.stopPropagation();
        };
        panel.addEventListener('click', ignore, true);
        // Focus moves on this one.
        panel.addEventListener('mousedown', ignore, true);
        return () => {
            cancelAnimationFrame(frame);
            panel.removeEventListener('click', ignore, true);
            panel.removeEventListener('mousedown', ignore, true);
        };
    }, [isAsking, panel, question]);
}
