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
 *   half began on, it counts. So does one on a neighbor that was there all along.
 * - a repeat of a held Enter or Space, wherever focus is. Held in a text field
 *   that the key went down in, it types.
 *
 * Only a real mouse, finger or key is held: never Escape, nor an agent, a
 * screen reader or code that clicks. Nothing changes its look.
 */

/** Two presses that begin closer than this are one double press, as they are to the operating system. */
export const DOUBLE_PRESS_MS = 500;
/** How far the second half may land from the first, in px. A finger is less exact. */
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
/** Whether the press that is on now is the second half of a double press, whatever it is on. */
let isSecond = false;
/** The press on now that does nothing, until it ends: `pointer`, or the key. */
let dropped = null;

/** Where Enter or Space last went down. */
let heldIn = null;

/** Whether a press on `place` counts. One that does is what the next is measured against. */
const counts = (next, isDouble, wasThere = false) => {
    isSecond = isDouble;
    if (isDouble && next.place !== first.place && !wasThere) return false;
    first = next;
    return true;
};

const onPointerDown = (event) => {
    if (!event.isPrimary) return;
    dropped = null;
    if (event.button !== 0) return;
    const { clientX: x, clientY: y, timeStamp: at } = event;
    const reach = REACH[event.pointerType] ?? REACH.mouse;
    const place = placeOf(event.target);
    const isDouble = Boolean(first?.around) && at - first.at < DOUBLE_PRESS_MS && Math.hypot(x - first.x, y - first.y) <= reach;
    const wasAt = (other) => holds(first.around.get(other), x, y);
    // Not under the first control: a button that waits lets a press through to the card it is in.
    const wasThere = isDouble && wasAt(place) && (!wasAt(first.place) || first.place.contains(place));
    dropped = counts({ place, at, x, y, around: placesAround(x, y, reach) }, isDouble, wasThere) ? null : 'pointer';
};

/** Whether a held key writes here. In a field of one line Enter is a press. */
const isTyping = ({ key, target }) => Boolean(target?.closest?.(TEXT)) && !(key === 'Enter' && target.matches('input'));

const onKeyDown = (event) => {
    if (!isPressKey(event)) {
        // Tab, an arrow or a letter: what comes next is a new press. Shift and the like are part of it.
        if (!['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) first = null;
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
    dropped = counts({ place, at: event.timeStamp, key: event.key }, isDouble) ? null : event.key;
    return dropped !== null;
};

/**
 * Whether a press is the second half of a double press, whatever it is on. For
 * an action that must run once and stays on screen while it does: the rule lets
 * a second press on the same control through, so the action asks. A repeat of a
 * held key never gets that far.
 * @param {Event | React.SyntheticEvent} [event]
 * @returns {boolean}
 */
export const isSecondHalf = (event) => {
    const { isTrusted, type, detail } = event?.nativeEvent ?? event ?? {};
    if (!isTrusted) return false;
    // A click that no pointer or key made.
    if (type === 'click' && detail === 0 && clickingKeyAt === null) return false;
    return isSecond;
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
        setTimeout(() => { if (pointerAt === lifted) forget(); }, CLICK_WITHIN_MS);
    });
    on('pointercancel', forget);
    on('blur', (event) => {
        if (event.target !== window) return;
        forget();
        keyAt = null;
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

    // The rule. A dropped press is dropped whole, so nothing sees half of one.
    const guard = (types, isDropped) => types.forEach((type) => window.addEventListener(type, (event) => {
        if (!event.isTrusted || !isDropped(event)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true));
    guard(['pointerdown'], (event) => {
        onPointerDown(event);
        return event.isPrimary && dropped === 'pointer';
    });
    guard(['mousedown', 'pointerup', 'mouseup'], () => dropped === 'pointer');
    guard(['click', 'dblclick'], (event) => event.detail > 0 && dropped === 'pointer');
    guard(['keydown'], onKeyDown);
    guard(['keyup'], (event) => {
        if (event.key !== dropped) return false;
        dropped = null;
        return true;
    });
    // A drag and a scroll are no half of a double press.
    on('pointerup', (event) => { if (first?.around && Math.hypot(event.clientX - first.x, event.clientY - first.y) > REACH.touch) first = null; });
    on('pointercancel', () => { first = null; });
}
