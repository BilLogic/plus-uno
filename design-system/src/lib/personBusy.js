import { isAnythingOpen, isPageCovered } from './overlay';

/** Inputs nobody types in. */
const NOT_TYPED_IN = 'button, checkbox, color, file, hidden, image, radio, range, reset, submit'.split(', ');

/** Whether an element is one a person types in. */
export const isTypedIn = (el) => {
    if (!el) return false;
    if (el.localName === 'input') return !NOT_TYPED_IN.includes(el.type);
    return el.localName === 'textarea' || Boolean(el.closest('[contenteditable]:not([contenteditable="false"])'));
};

const textIn = (field) => field.value ?? field.textContent;
const hasText = (field) => Boolean(textIn(field).trim());

/** A pause this long after the last key ends typing. */
const PAUSE = 2000;

/** Focus that moves this soon after a press or a key such as Tab was moved by the person. */
const MOVE_LASTS = 1000;

let lastKeyAt = -Infinity;
let composedIn = null;
/** When the person last emptied a field by hand. A sent message empties without a key, so it doesn't count. */
let emptiedAt = -Infinity;
/** When the person last did something that can move focus: a press, or a key that types nothing. */
let movedAt = -Infinity;
/** What the person last left in each field they typed in, and whether an agent wrote there since. */
const written = new WeakMap();
/** The field an agent's step took focus from, until the person does something else. */
let takenFrom = null;
let isAgentsTurn = false;

/** The keys that write or change text, a phone's and an input method's included. Shift comes before a capital. */
const TYPES = /^(Backspace|Delete|Shift|Dead|Process|Unidentified|.?)$/u;
const typesNothing = ({ key = '', ctrlKey, metaKey }) => ctrlKey || metaKey || !TYPES.test(key);
const onKey = () => { lastKeyAt = Date.now(); };
const onKeyDown = (event) => {
    onKey();
    takenFrom = null;
    if (typesNothing(event)) movedAt = Date.now();
};
const onPress = () => {
    takenFrom = null;
    movedAt = Date.now();
};
const onInput = ({ target }) => {
    if (isAgentsTurn) return;
    onKey();
    if (!isTypedIn(target)) return;
    if (hasText(target)) written.set(target, { text: textIn(target), isAgentsToo: false });
    else {
        written.delete(target);
        emptiedAt = Date.now();
    }
};
const onCompose = (event) => { composedIn = event.type === 'compositionstart' ? event.target : null; };
/** Whether a field holds words the person wrote. An agent's text in their place is not theirs; theirs with more added still is. */
const isDraft = (field) => {
    if (!isTypedIn(field)) return false;
    if (field === composedIn) return true;
    const last = written.get(field);
    return hasText(field) && Boolean(last) && (!last.isAgentsToo || textIn(field).includes(last.text));
};
const onLeave = ({ target, relatedTarget }) => {
    if (relatedTarget && isDraft(target) && Date.now() - movedAt > MOVE_LASTS) takenFrom = target;
};
const HEARD = { keydown: onKeyDown, input: onInput, pointerdown: onPress, focusout: onLeave, compositionstart: onCompose, compositionend: onCompose };
let watchers = 0;

/**
 * Notes when a person last pressed a key, which `isPersonBusy` reads. What is
 * in a field before anyone watched counts as just typed.
 * @param {{ isFromStart?: boolean }} [options] `isFromStart` says nobody can have typed yet
 * @returns {() => void} stops watching
 */
export const watchTyping = ({ isFromStart = false } = {}) => {
    if (watchers === 0) {
        if (!isFromStart) onKey();
        Object.entries(HEARD).forEach(([type, listen]) => document.addEventListener(type, listen, true));
    }
    watchers += 1;
    return () => {
        watchers -= 1;
        if (watchers === 0) Object.entries(HEARD).forEach(([type, listen]) => document.removeEventListener(type, listen, true));
    };
};

/** The field that holds a draft in hand: words the person wrote, in the field that has focus, however long they pause. A field an agent's own step took focus from still counts. */
export const draftInHand = () => [document.activeElement, takenFrom].find((field) => field?.isConnected && isDraft(field)) ?? null;

/** The field a person is typing in now, until a 2-second pause. */
export const typingIn = () => {
    const field = document.activeElement;
    if (!isTypedIn(field)) return null;
    const now = Date.now();
    return field === composedIn || now - emptiedAt < PAUSE || (hasText(field) && now - lastKeyAt < PAUSE) ? field : null;
};

/**
 * Says an agent's step runs next, in this same task, so what it changes is not
 * taken for typing.
 * @param {Element[]} fields the fields it writes to
 */
export const letAgentRun = (fields = []) => {
    fields.forEach((field) => { if (written.has(field)) written.get(field).isAgentsToo = true; });
    isAgentsTurn = true;
    setTimeout(() => { isAgentsTurn = false; });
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
