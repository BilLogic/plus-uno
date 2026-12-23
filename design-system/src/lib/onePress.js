/**
 * What a press is, for the whole page: when it began, whether it is the second
 * half of a double press, and the rule that one press does one thing. The
 * `@/components` barrel loads it, so every component has the rule without a
 * line of its own.
 *
 * **The rule.** A press does nothing when it is only the rest of the press
 * before it and lands on something else:
 * - the second half of a double press, on a control that has come under the
 *   pointer or taken focus since the first half began. On the control the first
 *   half began on, it counts. So does one on a neighbor that was there all along,
 *   on another part of one control (a slider's track, then its thumb), and a key
 *   that types in a text field.
 * - a repeat of a held Enter or Space, wherever focus is. Held in a text field
 *   that the key went down in, it types.
 *
 * A control is its element, so keep the element across a press. Two that stand
 * in for each other, as the Sidebar's open and close buttons do, share a
 * `data-press-as`.
 *
 * Only a real mouse, finger or key is held: never Escape, nor an agent, a
 * screen reader or code that clicks. Nothing changes its look.
 */

/** Two presses that begin closer than this are one double press, as they are to the operating system. */
export const DOUBLE_PRESS_MS = 500;
/** How far the second half may land from the first, in px. A finger is less exact, once what it pressed has gone. */
const REACH = { mouse: 8, touch: 24 };
/** A finger's click comes this long after it lifts at most. */
const CLICK_WITHIN_MS = 700;

export const TEXT = 'textarea, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="file"], [type="range"], [type="color"]), [contenteditable]:not([contenteditable="false"])';
const CONTROL = `a[href], button, input, select, textarea, summary, label, ${['button', 'link', 'checkbox', 'radio', 'switch', 'tab', 'option', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem', 'gridcell', 'combobox', 'slider', 'spinbutton'].map((role) => `[role="${role}"]`).join(', ')}, [contenteditable]:not([contenteditable="false"])`;

export const isPressKey = (event) => event.key === 'Enter' || event.key === ' ';
export const isByKey = (event) => event.type === 'keydown' || (event.type === 'click' && event.detail === 0);
export const drop = (event) => {
    event.preventDefault();
    event.stopPropagation();
};

/** When the pointer last went down, until its click has come. */
let pointerAt = null;
/** When Enter or Space last went down. A held key's repeats are the same press. */
let keyAt = null;
/** The key press that is making a click now: a browser does that before it goes on to anything else. */
let clickingKeyAt = null;
const soon = (clear) => { setTimeout(clear); };

/**
 * When the press behind an event began. A click with no pointer or key behind
 * it, as a screen reader or voice control makes, began when it came, so a
 * press whose end the page never heard can't hold it back.
 */
export const beganAt = (event) => (isByKey(event) ? clickingKeyAt : pointerAt) ?? event.timeStamp;

/** When the presses that are still down began. */
export const pressesDown = () => [pointerAt, keyAt].filter((at) => at !== null);

/** The control an element is part of, else the element. */
const placeOf = (element) => element?.closest?.(CONTROL) ?? element;

/** What runs something when pressed. A slider only moves with the pointer. */
const RUNS = CONTROL.split(', ').filter((each) => !['input', 'label', '[role="slider"]'].includes(each)).concat('input:not([type="range"], [type="hidden"])').join(', ');

const isSameControl = (a, b) => a === b || Boolean(a?.dataset?.pressAs) && a.dataset.pressAs === b?.dataset?.pressAs;

/** Whether two elements are parts of one control, or of nothing to press: the smallest box around both holds nothing that runs. */
const arePartsOfOne = (a, b) => {
    if (!a.isConnected) return false;
    let box = a;
    while (box && !box.contains(b)) box = box.parentElement;
    return Boolean(box) && !box.closest(RUNS) && !box.querySelector(RUNS);
};

/** What is at a point and within `reach` of it, and where: read as a press begins, before the press moves anything. */
const placesAround = (x, y, reach) => {
    const places = new Map();
    const steps = [-reach, -reach / 2, 0, reach / 2, reach];
    for (const dx of steps) for (const dy of steps) {
        const place = placeOf(document.elementFromPoint(x + dx, y + dy));
        if (place && !places.has(place)) places.set(place, place.getBoundingClientRect());
    }
    return places;
};
const holds = (box, x, y) => Boolean(box) && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

/** The last press that counted. A pointer's has where it was and what was around it; a key's has the key. */
let first = null;
/** What makes the press that is on now, `pointer` or `key`, while it is the second half of a double press on one control. */
let second = null;
/** The press on now that does nothing, until it ends: `pointer`, or the key. */
let dropped = null;

/** Where Enter or Space last went down. */
let heldIn = null;

/** Whether a press counts. One that does is what the next is measured against. */
const counts = (next, isDouble, isMeant) => {
    const isSame = isDouble && isSameControl(next.place, first.place);
    second = isSame ? next.by : null;
    if (isDouble && !isSame && !isMeant) return false;
    first = next;
    return true;
};

const onPointerDown = (event) => {
    if (!event.isPrimary) return;
    dropped = null;
    second = null;
    if (event.button !== 0) return;
    const { clientX: x, clientY: y, timeStamp: at } = event;
    const reach = REACH[event.pointerType] ?? REACH.mouse;
    const place = placeOf(event.target);
    const away = first?.by === 'pointer' ? Math.hypot(x - first.x, y - first.y) : Infinity;
    const isDouble = at - first?.at < DOUBLE_PRESS_MS && away <= reach;
    const isMeant = () => {
        const wasAt = (other) => holds(first.around.get(other), x, y);
        // Not under the first control: a button that waits lets a press through to the card it is in.
        if (wasAt(place) && (!wasAt(first.place) || first.place.contains(place))) return true;
        // What the first half pressed is still there, and this is well beside it.
        if (away > REACH.mouse && placeOf(document.elementFromPoint(first.x, first.y)) === first.place) return true;
        return arePartsOfOne(first.place, place);
    };
    dropped = counts({ by: 'pointer', place, at, x, y, around: placesAround(x, y, reach) }, isDouble, isDouble && isMeant()) ? null : 'pointer';
};

/** Whether a key writes here. In a field of one line Enter is a press. */
const isTyping = ({ key, target }) => Boolean(target?.closest?.(TEXT)) && !(key === 'Enter' && target.matches('input'));

const onKeyDown = (event) => {
    if (!isPressKey(event)) {
        // Tab, an arrow or a letter: what comes next is a new press. Shift and the like are part of it.
        if (!['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) first = null;
        second = null;
        return false;
    }
    const place = placeOf(event.target);
    if (event.repeat) {
        // Space scrolls where there is no control.
        const isText = isTyping(event) || (event.key === ' ' && !event.target?.closest?.(CONTROL));
        return !(isText && heldIn === place);
    }
    heldIn = place;
    const isDouble = first?.key === event.key && event.timeStamp - first.at < DOUBLE_PRESS_MS;
    dropped = counts({ by: 'key', place, at: event.timeStamp, key: event.key }, isDouble, isTyping(event)) ? null : event.key;
    return dropped !== null;
};

/**
 * Whether an event belongs to the second half of a double press on one
 * control. For an action that must run once and stays on screen while it does:
 * the rule lets that press through, so the action asks. In a quick run of
 * presses, each after the first is one. A repeat of a held key never gets that far.
 * @param {Event | React.SyntheticEvent} [event]
 * @returns {boolean}
 */
export const isSecondHalf = (event) => {
    const { isTrusted, type, detail, key } = event?.nativeEvent ?? event ?? {};
    if (!isTrusted || !second) return false;
    // A click that no pointer or key made is a screen reader's.
    if (type === 'click') return second === (detail > 0 ? 'pointer' : clickingKeyAt !== null && 'key');
    if (type?.startsWith('key')) return second === 'key' && isPressKey({ key });
    return type === 'submit' || (second === 'pointer' && /^(pointer|mouse)(down|up)$/.test(type));
};

// From the start, since a press can begin before anything asks about it. On the window as it goes down, so it
// is ahead of ui-sdk, which hears a press outside a layer there.
if (typeof window !== 'undefined') {
    const on = (type, listener) => window.addEventListener(type, listener, { capture: true, passive: true });
    const forget = () => { pointerAt = null; };
    on('pointerdown', (event) => { pointerAt = event.timeStamp; });
    // A finger's click comes a while after it lifts, and a drag has none.
    on('pointerup', () => {
        const lifted = pointerAt;
        setTimeout(() => {
            if (pointerAt !== lifted) return;
            forget();
            if (second === 'pointer') second = null;
        }, CLICK_WITHIN_MS);
    });
    on('pointercancel', forget);
    on('blur', (event) => {
        if (event.target !== window) return;
        forget();
        keyAt = null;
        second = null;
    });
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

    // Once a press has made its click, it is over.
    const end = (by) => soon(() => { if (second === by) second = null; });
    on('click', (event) => { if (event.detail > 0) end('pointer'); });
    on('keyup', (event) => { if (isPressKey(event)) end('key'); });

    // The rule. A dropped press reaches no one as a pointer, mouse, click or key event. Its touch events go through, since they scroll.
    const guard = (types, isDropped) => types.forEach((type) => window.addEventListener(type, (event) => {
        if (!event.isTrusted || !isDropped(event)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true));
    guard(['pointerdown'], (event) => {
        onPointerDown(event);
        return event.isPrimary && dropped === 'pointer';
    });
    guard(['mousedown', 'mouseup'], () => dropped === 'pointer');
    guard(['pointerup'], (event) => event.isPrimary && dropped === 'pointer');
    guard(['click', 'dblclick'], (event) => event.detail > 0 && dropped === 'pointer');
    guard(['keydown'], onKeyDown);
    guard(['keyup'], (event) => {
        if (event.key !== dropped) return false;
        dropped = null;
        return true;
    });
    // A drag, and a finger that scrolls, are no half of a double press. A wheel says nothing: it turns on by itself.
    on('pointerup', (event) => { if (event.isPrimary && first?.by === 'pointer' && Math.hypot(event.clientX - first.x, event.clientY - first.y) > REACH.touch) first = null; });
    on('pointercancel', () => { first = null; });
}
