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

/** The last answer: when what was under the question came back, and where the question was. */
let backAt = null;
let under = null;
const HELD = ['pointerdown', 'mousedown', 'click', 'keydown'];
const TEXT = 'textarea, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="file"], [type="range"], [type="color"]), [contenteditable]:not([contenteditable="false"])';

/**
 * Whether a press was meant for a question that has just been answered, and
 * is held from what was under it. A pointer's is held only where the question
 * was; a key's goes where focus is. Typing goes through. So does an agent's
 * press, which is not a real one: it runs the action once a person allows it.
 * @param {Event} [event]
 * @returns {boolean}
 */
export const isPressHeld = (event) => {
    if (backAt === null || !event?.isTrusted || !isTooSoon(event, backAt) || event.target?.closest?.(TEXT)) return false;
    if (event.type === 'keydown') return isPressKey(event);
    if (event.type === 'click' && event.detail === 0) return true;
    const { clientX: x, clientY: y } = event;
    return Boolean(under) && x >= under.left && x <= under.right && y >= under.top && y <= under.bottom;
};
const drop = (event) => {
    event.preventDefault();
    event.stopPropagation();
};
const hold = (event) => { if (isPressHeld(event)) drop(event); };
/** Listens only until the wait is over and no press from before it is still down. */
const release = () => {
    if (backAt === null) return;
    const isOver = performance.now() - backAt >= READ_FIRST_MS && (startedAt === null || startedAt - backAt >= READ_FIRST_MS);
    if (!isOver) {
        setTimeout(release, READ_FIRST_MS / 5);
        return;
    }
    backAt = null;
    HELD.forEach((type) => window.removeEventListener(type, hold, true));
};
const holdUnder = () => {
    // From now, then from when it is drawn, so a tab that draws nothing never holds for longer.
    backAt = performance.now();
    onceDrawn((now) => { if (backAt !== null) backAt = now; });
    HELD.forEach((type) => window.addEventListener(type, hold, true));
    release();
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
            drop(event);
        };
        panel.addEventListener('click', ignore, true);
        // Focus moves on this one.
        panel.addEventListener('mousedown', ignore, true);
        return () => {
            stop();
            holdUnder();
            panel.removeEventListener('click', ignore, true);
            panel.removeEventListener('mousedown', ignore, true);
        };
    }, [isAsking, panel, question]);
}
