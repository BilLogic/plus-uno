import { isAnythingOpen, isPageCovered } from './overlay';

/** Inputs nobody types in. */
const NOT_TYPED_IN = 'button, checkbox, color, file, hidden, image, radio, range, reset, submit'.split(', ');

/** Whether an element is one a person types in. */
export const isTypedIn = (el) => {
    if (!el) return false;
    if (el.localName === 'input') return !NOT_TYPED_IN.includes(el.type);
    return el.localName === 'textarea' || Boolean(el.closest('[contenteditable]:not([contenteditable="false"])'));
};

const hasText = (field) => Boolean((field.value ?? field.textContent).trim());

/** A pause this long after the last key ends typing. */
const PAUSE = 2000;

let lastKeyAt = -Infinity;
let composedIn = null;
const onKey = () => { lastKeyAt = Date.now(); };
const onCompose = (event) => { composedIn = event.type === 'compositionstart' ? event.target : null; };
const HEARD = { keydown: onKey, input: onKey, compositionstart: onCompose, compositionend: onCompose };
let watchers = 0;

/**
 * Notes when a person last pressed a key, which `isPersonBusy` reads. What is
 * in a field before anyone watched counts as just typed.
 * @returns {() => void} stops watching
 */
export const watchTyping = () => {
    if (watchers === 0) {
        onKey();
        Object.entries(HEARD).forEach(([type, listen]) => document.addEventListener(type, listen, true));
    }
    watchers += 1;
    return () => {
        watchers -= 1;
        if (watchers === 0) Object.entries(HEARD).forEach(([type, listen]) => document.removeEventListener(type, listen, true));
    };
};

const never = () => false;

const isTyping = (field, { removes, covers }) => {
    if (!isTypedIn(field)) return false;
    if (field === composedIn || removes(field)) return true;
    // An empty field is a message already sent, or not begun.
    return hasText(field) && (covers(field) || Date.now() - lastKeyAt < PAUSE);
};

/** A picked value, not something a person wrote: a Select's box, the hidden fields a form sends, a field that only shows. */
const isPickedOrHidden = (field) => field.readOnly || field.matches('[role="combobox"]') || Boolean(field.closest('[hidden], [aria-hidden="true"]'));

/** Whether a box holds text nobody has sent yet, in a field with focus or not. */
export const hasDraft = (box) => [...box.querySelectorAll('input, textarea, [contenteditable]')]
    .some((field) => isTypedIn(field) && !isPickedOrHidden(field) && hasText(field));

/**
 * Whether a person is in the middle of something an agent must not disturb:
 * typing, a menu, popup, floating Panel or Modal open, a press under way, or a
 * tab they are not looking at.
 *
 * Typing ends with a 2-second pause, so what comes next must leave focus in
 * the field. Where it can't, say so: `covers(field)` holds it back while the
 * field has text, and `removes(field)` for as long as the field has focus.
 *
 * @param {{ removes?: (field: Element) => boolean, covers?: (field: Element) => boolean, except?: Element | null }} [effect]
 *   what showing it would do to the focused field; `except` is a floating Panel that does not count as open, because what comes next goes inside it
 */
export const isPersonBusy = ({ removes = never, covers = never, except } = {}) => typeof document !== 'undefined' && (
    document.visibilityState === 'hidden'
    || isAnythingOpen(except)
    || isTyping(document.activeElement, { removes, covers })
    || document.documentElement.matches(':active')
);

/** Whether the person can't get to the page: a Modal or an AI chat is over it, or its tab is not on screen. */
export const isPageOutOfSight = () => document.visibilityState === 'hidden' || isPageCovered();

/** Whether focus is on nothing, so moving it takes it from nobody. */
export const isFocusNowhere = () => !document.activeElement || document.activeElement === document.body;

/** How often a wait looks whether the person is free, in ms. */
export const LOOK_EVERY = 200;

/**
 * Calls `run` once the person has been free for two looks in a row: a press
 * has landed and a closed Modal has given focus back by then.
 * @param {() => void} run
 * @param {() => boolean} [isBusy]
 * @returns {() => void} stops waiting
 */
export const oncePersonIsFree = (run, isBusy = isPersonBusy) => {
    let wasFree = false;
    const timer = setInterval(() => {
        const isFree = !isBusy();
        if (isFree && wasFree) {
            clearInterval(timer);
            run();
        }
        wasFree = isFree;
    }, LOOK_EVERY);
    return () => clearInterval(timer);
};
