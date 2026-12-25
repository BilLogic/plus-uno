import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { announce } from '@ui-sdk/core';
import { quietErrors } from './errorRole';
import { canFocus, isShown } from './focusable';
import { ERROR, readGroupError } from './groupError';
import { useMotionReduced } from './motionPreference';
import { glideScroll } from './navigationMotion';
import { focusShownField } from './shownField';

/** How long to look for the field or message: a section that holds it may still be opening. */
const LOOK_MS = 1000;
/** The longest the whole move takes before it gives up, so it never fights a page that keeps moving. */
const MOVE_MS = 3000;
/** Frames without a change before the layout counts as settled: a message makes room for itself as it appears. */
const STILL_FRAMES = 3;
/** Room left between what is shown and the edge it was brought in from, enough for a focus ring. */
const EDGE_GAP = 12;

const GROUP = 'fieldset, [role="group"], [role="radiogroup"]';
const MARKED = '[aria-invalid="true"], .plus-fieldset-invalid';
const FIELD = 'input:not([type="hidden"], [type="file"]), select, textarea, [contenteditable="true"], '
    + ['textbox', 'combobox', 'radio', 'checkbox', 'switch', 'slider', 'spinbutton'].map((role) => `[role="${role}"]`).join(', ');
const NAMES = 'label, .plus-fieldset-legend';
const REFUSAL = '.plus-section-message.danger';

/** The keys that scroll. A person who presses one while the page scrolls for them takes over. */
const SCROLL_KEYS = ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'];

const isRead = (el) => isShown(el) && !el.closest('[aria-hidden="true"]');
const canAnswer = (el) => canFocus(el) && isRead(el)
    && !el.matches('[aria-disabled="true"]')
    // A radio out of the tab order still takes focus, and brings the group's tab stop with it.
    && (el.matches('[role="radio"]') || el.getAttribute('tabindex') !== '-1');

const firstIn = (root, selector) => [...root.querySelectorAll(selector)].find(canAnswer);

/** What a marked group focuses: the answer that needs changing, the first row or field left blank, else its first control. */
const controlIn = (group) => {
    const chosen = group.matches('[role="radiogroup"]') || !group.querySelector('[role="radiogroup"]')
        ? null
        : [...group.querySelectorAll('[role="radiogroup"]')].find((row) => isRead(row) && !row.querySelector('[aria-checked="true"]'));
    if (chosen) return firstIn(chosen, '[role="radio"]');
    return [
        ...group.querySelectorAll('[role="radio"][aria-checked="true"]'),
        ...[...group.querySelectorAll('[aria-invalid="true"]')].filter((el) => !el.matches(GROUP)),
        ...group.querySelectorAll(FIELD),
        ...group.querySelectorAll('button'),
    ].find((el) => canAnswer(el) && !el.closest(NAMES));
};

/** The first field in the form that is marked, in the order the page draws them, and the control in it to focus. */
const firstMarked = (root) => {
    for (const el of root.querySelectorAll(MARKED)) {
        const control = isRead(el) && (el.matches(GROUP) ? controlIn(el) : canAnswer(el) && el);
        if (control) return control;
    }
    return null;
};

const boxOf = (elements) => elements.reduce((all, el) => {
    const rect = el.getBoundingClientRect();
    // A name kept for screen readers alone is a pixel wide and takes no room.
    if (rect.width <= 1 || rect.height <= 1) return all;
    return all ? { top: Math.min(all.top, rect.top), bottom: Math.max(all.bottom, rect.bottom) } : { top: rect.top, bottom: rect.bottom };
}, null);

/** The elements an attribute names, in this form alone: a page may draw the same form twice. */
const named = (root, el, attribute) => (el.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)
    .map((id) => root.querySelector(`#${CSS.escape(id)}`)).filter(Boolean);

const partsOf = (root, el) => [el, ...(el.labels ?? []), ...named(root, el, 'aria-labelledby'), ...named(root, el, 'aria-describedby')];

/** The groups around a control that its message or label may belong to. Read before the message moves to the control. */
const groupsOf = (root, element) => {
    const groups = [];
    for (let el = element.parentElement; el && root.contains(el); el = el.parentElement) {
        if (el.matches('.plus-fieldset-invalid') || (el.matches(GROUP) && el.hasAttribute('aria-describedby'))) groups.push(el);
    }
    return groups;
};

/** What has to be seen, widest first: the groups a control belongs to, the control with its label and message, the control. */
const rangesOf = (root, element, groups) => {
    if (!groups) return [boxOf([element])].filter(Boolean);
    const own = partsOf(root, element);
    return [boxOf([...own, ...groups.flatMap((group) => partsOf(root, group))]), boxOf(own), boxOf([element])].filter(Boolean);
};

/** The widest range that fits, else the widest one's top when the control shows with it. */
const rangeFor = (ranges, room) => {
    const control = ranges.at(-1);
    for (const range of ranges) {
        if (range.bottom - range.top <= room) return range;
        if (control.bottom - range.top <= room) return { top: range.top, bottom: range.top + room };
    }
    return { top: control.top, bottom: control.top + room };
};

/** How far to scroll so `start` to `end` sits between `low` and `high`: 0 when it already does. */
const distance = (start, end, low, high) => {
    if (start >= low - 0.5 && end <= high + 0.5) return 0;
    const gap = Math.max(0, Math.min(EDGE_GAP, (high - low - (end - start)) / 2));
    return start < low ? start - low - gap : end - high + gap;
};

/** The boxes that scroll `element`, inner to outer. One that is fixed to the screen ends the list: the page behind it stays put. */
const scrollersOf = (element) => {
    const doc = element.ownerDocument;
    const { getComputedStyle } = doc.defaultView;
    const page = doc.scrollingElement ?? doc.documentElement;
    const list = [];
    for (let el = element.parentElement; el && el !== doc.documentElement; el = el.parentElement) {
        const { overflowX, overflowY, position } = getComputedStyle(el);
        const scrolls = (overflow) => overflow === 'auto' || overflow === 'scroll';
        const isPageBody = el === doc.body && getComputedStyle(doc.documentElement).overflowY === 'visible';
        const down = scrolls(overflowY) && el.scrollHeight > el.clientHeight + 1;
        const across = scrolls(overflowX) && el.scrollWidth > el.clientWidth + 1;
        if (el !== page && !isPageBody && (down || across)) list.push({ el, down, across });
        if (position === 'fixed') return list;
    }
    if (!/hidden|clip/.test(getComputedStyle(page).overflowY)) list.push({ el: page, down: true, across: false, isPage: true });
    return list;
};

const windowOf = ({ el, isPage }) => {
    const { visualViewport, innerHeight } = el.ownerDocument.defaultView;
    if (isPage) return { top: 0, bottom: visualViewport?.height ?? innerHeight, left: 0, right: el.clientWidth };
    const rect = el.getBoundingClientRect();
    const top = rect.top + el.clientTop;
    const left = rect.left + el.clientLeft;
    return { top, bottom: top + el.clientHeight, left, right: left + el.clientWidth };
};

/** Where a box shows a control across: inside its `scroll-padding`, which keeps a control clear of what stays at its edges. */
const acrossOf = (el, { left, right }) => {
    const { scrollPaddingLeft, scrollPaddingRight } = el.ownerDocument.defaultView.getComputedStyle(el);
    const size = (value) => (parseFloat(value) || 0) * (value?.endsWith('%') ? (right - left) / 100 : 1);
    return [left + size(scrollPaddingLeft), right - size(scrollPaddingRight)];
};

/** Moves an edge past whatever is pinned over it: a header or footer that stays put while the rest scrolls. */
const clearEdge = (element, box, x, isTop) => {
    const doc = element.ownerDocument;
    let edge = isTop ? box.top : box.bottom;
    if (!doc.elementFromPoint) return edge;
    for (let i = 0; i < 4; i += 1) {
        let el = doc.elementFromPoint(x, isTop ? edge + 1 : edge - 1);
        while (el && !/sticky|fixed/.test(doc.defaultView.getComputedStyle(el).position)) el = el.parentElement;
        if (!el || el.contains(element)) return edge;
        const rect = el.getBoundingClientRect();
        // Something that covers most of the box is a layer over the form, not a bar at its edge.
        if (rect.height > (box.bottom - box.top) / 2) return edge;
        edge = isTop ? rect.bottom : rect.top;
    }
    return edge;
};

/** Scrolls only the boxes that hide some of the field or message, each as little as it takes. Says whether anything has to move. */
const bringIntoView = (root, element, { groups, across, scroll }) => {
    const ranges = rangesOf(root, element, groups);
    if (!ranges.length) return false;
    const rect = element.getBoundingClientRect();
    let moved = false;
    // Where an inner box's scroll will have put the field by the time the next box out is measured.
    let shift = 0;
    for (const scroller of scrollersOf(element)) {
        const { el } = scroller;
        const box = windowOf(scroller);
        const x = Math.min(Math.max(rect.left + rect.width / 2, box.left + 1), box.right - 1);
        const low = clearEdge(element, box, x, true);
        const high = clearEdge(element, box, x, false);
        const range = rangeFor(ranges, high - low);
        const limit = (at, by, max) => Math.min(Math.max(at + by, 0), max);
        const top = scroller.down
            ? limit(el.scrollTop, distance(range.top - shift, range.bottom - shift, low, high), el.scrollHeight - el.clientHeight)
            : el.scrollTop;
        // Sideways, only the control has to show, as in a wide grid of choices: its start, when it is wider than the box.
        const [near, far] = acrossOf(el, box);
        const left = across && scroller.across && groups
            ? limit(el.scrollLeft, distance(rect.left, Math.min(rect.right, rect.left + far - near), near, far), el.scrollWidth - el.clientWidth)
            : el.scrollLeft;
        if (Math.abs(top - el.scrollTop) < 1 && Math.abs(left - el.scrollLeft) < 1) continue;
        shift += top - el.scrollTop;
        moved = true;
        scroll(el, { top, left });
    }
    return moved;
};

/**
 * Focuses the field, then keeps it in view until the page settles: its message
 * makes room for itself as it appears. A person who scrolls, presses or moves
 * on meanwhile takes over, and the page stops where it is. Returns that stop.
 */
const show = (root, { kind, target, speakErrors }, reduced) => {
    const win = root.ownerDocument.defaultView;
    const isField = kind === 'field';
    const started = performance.now();
    const given = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
    const glides = new Set();
    let element = null;
    let groups = null;
    let frame = 0;
    let last = '';
    let still = 0;
    let isFirstLook = true;

    const end = () => {
        win.cancelAnimationFrame(frame);
        glides.forEach((glide) => glide.cancel());
        given.forEach((type) => win.removeEventListener(type, onGiven, true));
        element?.removeEventListener('blur', onBlur);
        speakErrors();
    };
    function onGiven(event) {
        if (event.type !== 'keydown' || SCROLL_KEYS.includes(event.key)) end();
    }
    function onBlur() {
        // The browser window went away, not focus: it comes back to this field.
        if (root.ownerDocument.activeElement !== element) end();
    }

    const scroll = (el, to) => {
        if (reduced) { el.scrollTo({ ...to, behavior: 'instant' }); return; }
        const glide = glideScroll(el, to);
        glides.add(glide);
        glide.finished.then(() => glides.delete(glide));
    };

    /** Focuses the field, which reads its message. One that has focus already reads nothing, so its message is announced. */
    const focusField = () => {
        groups = groupsOf(root, element);
        const hadFocus = root.ownerDocument.activeElement === element;
        readGroupError(root, element);
        if (hadFocus) {
            const described = named(root, element, 'aria-describedby');
            announce((described.find((el) => el.matches(ERROR)) ?? described.at(-1))?.textContent.trim(), { priority: 'assertive' });
        } else {
            focusShownField(element);
        }
        element.addEventListener('blur', onBlur);
    };

    const find = () => {
        const found = target ?? (isField ? firstMarked(root) : [...root.querySelectorAll(REFUSAL)].find(isRead));
        if (!found?.isConnected) return;
        // A radio group that has only just been drawn has no tab stop yet, and would lose it to an early focus.
        const group = isField && found.closest('[role="radiogroup"]');
        if (group && !group.querySelector('[tabindex="0"]') && performance.now() - started < LOOK_MS / 2) return;
        element = found;
        if (isField) focusField();
    };

    const step = () => {
        const waited = performance.now() - started;
        if (element && !element.isConnected && !target) {
            element.removeEventListener('blur', onBlur);
            element = null;
        }
        if (!element) find();
        if (waited > (element ? MOVE_MS : LOOK_MS)) { end(); return; }
        if (element) {
            if (isField && root.ownerDocument.activeElement !== element) { end(); return; }
            const { top, left } = element.getBoundingClientRect();
            const now = JSON.stringify([top, left, rangesOf(root, element, groups)]);
            const before = last && JSON.parse(last);
            still = now === last && !glides.size ? still + 1 : 0;
            last = now;
            if (still >= STILL_FRAMES) {
                if (!bringIntoView(root, element, { groups, scroll, across: true })) { end(); return; }
                still = 0;
            } else if (isFirstLook && before) {
                // Starts at once, unless the field itself is still sliding or opening into place.
                isFirstLook = false;
                if (before[0] === top && before[1] === left) bringIntoView(root, element, { groups, scroll, across: false });
            }
        }
        frame = win.requestAnimationFrame(step);
    };

    given.forEach((type) => win.addEventListener(type, onGiven, { capture: true, passive: true }));
    find();
    frame = win.requestAnimationFrame(step);
    return end;
};

/**
 * What a form does when its submit is blocked or refused. The one home for it:
 * a form calls it from its submit, and never moves focus or scrolls itself.
 *
 * - `showFirstField()` once the submit found something missing: focus goes to
 *   the first marked field in the form, in the order the page draws them, and
 *   the field comes fully into view with its label and message, clear of a
 *   pinned header or footer. Its message is read with the field, once: a
 *   group's message describes the focused choice until focus leaves it, and a
 *   choice's tip stays shut on this focus, because it would cover the question.
 * - `showField(element)` does the same for a field the form names, such as one
 *   held by a warning, which marks nothing as invalid. A warning on a group is
 *   read with the choice, as a group's error is, once it carries
 *   `data-group-message` and describes the group.
 * - `showMessage()` once the server refused: the danger SectionMessage at the
 *   top of the form comes into view. Focus stays put, because the message
 *   announces itself.
 *
 * Call one in the same handler that marks the fields or sets the message. It
 * scrolls on `spatial.slow`, or at once with reduced motion, stops when the
 * person scrolls or moves on, and leaves a page alone when everything already
 * shows.
 *
 * @param {import('react').RefObject<HTMLElement | null>} formRef an element
 *   that holds this form and no other, message included
 */
export function useBlockedSubmit(formRef) {
    const reduced = useMotionReduced();
    const isReduced = useRef(reduced);
    isReduced.current = reduced;
    const [ask, setAsk] = useState(null);

    useLayoutEffect(() => {
        if (!ask) return undefined;
        if (!formRef.current) { ask.speakErrors(); return undefined; }
        return show(formRef.current, ask, isReduced.current);
    }, [ask, formRef]);

    return useMemo(() => ({
        showFirstField: () => setAsk({ kind: 'field', speakErrors: quietErrors() }),
        showField: (target) => setAsk({ kind: 'field', target, speakErrors: quietErrors() }),
        showMessage: () => setAsk({ kind: 'message', speakErrors: () => {} }),
    }), []);
}
