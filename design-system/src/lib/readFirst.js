import { useLayoutEffect } from 'react';

/** How long a question is on screen before it takes an answer. A slow double press is over by then, and a person has not read it sooner. */
export const READ_FIRST_MS = 700;

/** When the pointer last went down, until its click has come. */
let pointerAt = null;
/** When Enter or Space last went down. A held key's repeats are the same press. */
let keyAt = null;
/** The key press that is making a click now: a browser does that before it goes on to anything else. */
let clickingKeyAt = null;
const soon = (clear) => { setTimeout(clear); };
const isPressKey = (event) => event.key === 'Enter' || event.key === ' ';

// From the start, since a press can begin before there is a question.
if (typeof window !== 'undefined') {
    const on = (type, listener) => window.addEventListener(type, listener, { capture: true, passive: true });
    const forget = () => { pointerAt = null; };
    on('pointerdown', (event) => { pointerAt = event.timeStamp; });
    on('pointercancel', forget);
    on('blur', (event) => { if (event.target === window) forget(); });
    on('click', (event) => { if (event.detail > 0) soon(forget); });
    const onKey = (event) => {
        if (!isPressKey(event)) return;
        if (event.type === 'keydown' && !event.repeat) keyAt = event.timeStamp;
        // Down since before this page heard it, when there is no time for it.
        clickingKeyAt = keyAt ?? -Infinity;
        soon(() => { clickingKeyAt = null; });
        if (event.type === 'keyup') keyAt = null;
    };
    on('keydown', onKey);
    on('keyup', onKey);
}

/**
 * When the press behind a click or mousedown began. One with no pointer or key
 * behind it, as a screen reader or voice control makes, began when it came, so
 * a press whose end the page never heard can't hold it back.
 */
const beganAt = (event) => {
    const isPointer = event.type !== 'click' || event.detail > 0;
    return (isPointer ? pointerAt : clickingKeyAt) ?? event.timeStamp;
};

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
            if (beganAt(event) - readableAt >= READ_FIRST_MS) return;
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
