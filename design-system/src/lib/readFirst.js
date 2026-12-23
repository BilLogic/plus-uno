import { useLayoutEffect } from 'react';

/** How long a question is on screen before it takes an answer. A double press is over by then, and a person has not read it sooner. */
export const READ_FIRST_MS = 500;

/** Calls `set` with the time once what is on the page now has been drawn: two frames, the first of which draws it. */
const onceDrawn = (set) => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => set(performance.now())); });
    return () => cancelAnimationFrame(frame);
};

/** When the press that is down, or has just ended, began. A held key's repeats are the same press. */
let startedAt = null;
/** The rule: whether this press began before what was drawn at `since` had been there for `READ_FIRST_MS`. */
const isTooSoon = (event, since) => (startedAt ?? event.timeStamp) - since < READ_FIRST_MS;
const isPressKey = (event) => event.key === 'Enter' || event.key === ' ';
const begin = (event) => { startedAt = event.timeStamp; };
const end = () => {
    // The click comes after this, and later for a finger. A click with no press before it, as a screen reader makes, starts when it comes.
    const ended = startedAt;
    setTimeout(() => { if (startedAt === ended) startedAt = null; }, READ_FIRST_MS);
};

/** The last question: when what was under it came back, and where it was. */
let backAt = -Infinity;
let under = null;
const TEXT = 'textarea, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="file"], [type="range"], [type="color"]), [contenteditable]:not([contenteditable="false"])';
/**
 * Holds a press meant for the question from what was under it. Typing goes
 * through, and so does a press anywhere else. So does an agent's, which is not
 * a real one: it runs the action the moment a person allows it.
 */
const holdUnder = (event) => {
    if (!event.isTrusted || !isTooSoon(event, backAt) || event.target.closest?.(TEXT)) return;
    const isByKey = event.type === 'keydown' || (event.type === 'click' && event.detail === 0);
    const isUnder = under && event.clientX >= under.left && event.clientX <= under.right && event.clientY >= under.top && event.clientY <= under.bottom;
    if (isByKey ? event.type === 'keydown' && !isPressKey(event) : !isUnder) return;
    event.preventDefault();
    // Not only from the control: ui-sdk listens here too, and would close a Modal that is now smaller than the question was.
    event.stopImmediatePropagation();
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
    // After those, which note when the press began.
    ['pointerdown', 'mousedown', 'click', 'keydown'].forEach((type) => window.addEventListener(type, holdUnder, true));
}

/**
 * Keeps an agent's question from a press that began before the question had
 * been on screen for `READ_FIRST_MS`, so one double press never answers two.
 * Such a press does nothing: no answer, no change of focus. Escape is not a
 * press and always says no. Once the question is gone, what was under it is
 * kept from such a press in the same way (`holdUnder`).
 *
 * @param {boolean} isAsking
 * @param {Element | null} panel what holds the question and its buttons
 * @param {unknown} question the one being asked; another starts the wait again
 */
export function useReadFirst(isAsking, panel, question) {
    useLayoutEffect(() => {
        if (!isAsking || !panel) return undefined;
        let readableAt = Infinity;
        const measure = () => { under = panel.getBoundingClientRect(); };
        const stop = onceDrawn((now) => { readableAt = now; measure(); });
        const ignore = (event) => {
            measure();
            if (!isTooSoon(event, readableAt)) return;
            event.preventDefault();
            event.stopPropagation();
        };
        panel.addEventListener('click', ignore, true);
        // Focus moves on this one.
        panel.addEventListener('mousedown', ignore, true);
        return () => {
            stop();
            backAt = Infinity;
            onceDrawn((now) => { backAt = now; });
            panel.removeEventListener('click', ignore, true);
            panel.removeEventListener('mousedown', ignore, true);
        };
    }, [isAsking, panel, question]);
}
