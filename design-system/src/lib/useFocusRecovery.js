import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createFocusRecovery } from '@ui-sdk/core';
import { lists, successors, waiting } from './focusSuccessor';

const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

const isShown = (el) => !el.closest('[inert]') && (el.checkVisibility?.({ visibilityProperty: true }) ?? true);

const canFocus = (el) => el.matches(FOCUSABLE) && !el.matches(':disabled') && isShown(el);

/** A surface that holds focus over the page and gives it back when it closes. */
const LAYER = '[role="dialog"], [role="alertdialog"], [role="menu"]';

/** The keys that press a control or remove an item. Held down, they repeat. */
const PRESS_KEYS = ['Enter', ' ', 'Delete', 'Backspace'];

const isLost = () => !document.activeElement || document.activeElement === document.body;

/** The steps from an item down to an element inside it: the place of each child on the way. */
const pathTo = (item, el) => {
    const path = [];
    for (let node = el; node !== item; node = node.parentElement) {
        path.unshift([...node.parentElement.children].indexOf(node));
    }
    return path;
};

/** The control in `item` that sits where the lost one did, else the nearest one to it, else the item itself. */
const sameControl = (item, path) => {
    const steps = [item];
    for (const index of path) {
        const next = steps[0].children[index];
        if (!next) break;
        steps.unshift(next);
    }
    if (steps.length > path.length && canFocus(steps[0])) return steps[0];
    for (const step of steps) {
        const control = [...step.querySelectorAll(FOCUSABLE)].find((el) => el.tabIndex >= 0 && canFocus(el));
        if (control) return control;
    }
    return canFocus(item) ? item : null;
};

/** Lets a box that is no tab stop take focus once, until focus leaves it. */
const borrowFocus = (el) => {
    if (!el || canFocus(el)) return el;
    el.setAttribute('tabindex', '-1');
    const onBlur = () => {
        // The browser window went away, not focus: it comes back to this element.
        if (document.activeElement === el) return;
        el.removeEventListener('blur', onBlur);
        if (el.getAttribute('tabindex') === '-1') el.removeAttribute('tabindex');
    };
    el.addEventListener('blur', onBlur);
    return el;
};

/** What takes focus in an item it moves to: the item when it is a control, else its first control, else the item itself, once and as no tab stop. */
export const focusTargetIn = (item) => (item ? borrowFocus(sameControl(item, []) ?? item) : null);

const createTracker = (containerRef, latest) => {
    const bound = new Map();
    let order = [];
    // How many items come before the first one shown.
    let start = 0;
    // The control that last had focus in the container, and the element that last had it on the page.
    let control = null;
    let last = null;
    // The element that is to take focus from an item that went.
    let landed = null;
    // The keys that are down, and those of them that do nothing until they are let go.
    const down = new Set();
    let ignored = new Set();
    // What each item says, kept only while items have no keys of their own (`reused`).
    let texts = [];

    const land = (el) => {
        landed = el ?? null;
        return landed;
    };

    /** Focus has moved to the next item while the key that removed this one may still be down. */
    const ignoreHeldKeys = () => { ignored = new Set(down); };

    /** Where the item was, as a place among the items left. `was` is the `start` it had. */
    const gapOf = (item, before, was) => {
        const at = before.indexOf(item);
        const previous = before.slice(0, at).reverse().find((el) => bound.has(el));
        if (previous) return order.indexOf(previous) + 1;
        // Every item is a new one, as after a reload or on another page: the old place in the whole list is what is left.
        return before.some((el) => bound.has(el)) ? 0 : Math.max(0, was + at - start);
    };

    /** What takes focus from `lost`, a control in `item`, or one beside the items. */
    const successorOf = (item, gap, lost) => {
        const container = containerRef.current;
        if (!container?.isConnected) return null;
        const { toward, onto, empty } = latest.current;
        const after = order.slice(gap);
        const ahead = order.slice(0, gap).reverse();
        for (const next of toward === 'previous' ? [...ahead, ...after] : [...after, ...ahead]) {
            // Focus that was on the item itself stays on items.
            const part = onto && item !== lost ? onto(next) : sameControl(next, item.contains(lost) ? pathTo(item, lost) : []);
            if (part && isShown(part)) return land(borrowFocus(part));
        }
        return land(borrowFocus(empty(container)));
    };

    const recovery = createFocusRecovery({ fallback: ({ props }) => props.find?.() });

    // ui-sdk follows focus on the item. When the item was removed from its own menu or a dialog it opened,
    // focus is there until that layer closes, with no trigger left to go back to.
    const recoverLater = (find) => {
        waiting.find = find;
        const check = () => {
            if (waiting.find !== find) return;
            const inLayer = !isLost() && document.activeElement.closest(LAYER);
            if (inLayer && containerRef.current) {
                setTimeout(check, 50);
                return;
            }
            waiting.find = null;
            if (isLost()) find()?.focus({ preventScroll: true });
        };
        setTimeout(check);
    };

    /**
     * Without keys, removing one item leaves its element in place with the next
     * item's content, and takes away the last element. What the items say tells
     * whether the one with focus went, or only moved.
     */
    const reuse = (holder, before, said, lost, was) => {
        const at = before.indexOf(holder);
        const text = said[at];
        const times = (list) => list.filter((other) => other === text).length;
        if (times(texts) >= times(said)) {
            if (texts[at] === text) return null;
            const nth = times(said.slice(0, at));
            const moved = order.filter((el, index) => texts[index] === text)[nth];
            const path = pathTo(holder, lost);
            return () => sameControl(moved, path);
        }
        // Nothing it said is left, as on another page.
        if (!said.some((other) => texts.includes(other))) return () => successorOf(holder, gapOf(holder, before, was), lost);
        const left = [...texts];
        const gap = said.slice(0, at).filter((other) => {
            const index = left.indexOf(other);
            if (index >= 0) left.splice(index, 1);
            return index >= 0;
        }).length;
        return () => successorOf(holder, gap, lost);
    };

    return {
        onKeyDown(event) {
            if (event.repeat && ignored.has(event.key)) {
                event.preventDefault();
                event.stopImmediatePropagation();
            } else if (!event.repeat && PRESS_KEYS.includes(event.key)) {
                down.add(event.key);
                ignored.delete(event.key);
            }
        },
        onKeyUp({ key }) {
            down.delete(key);
            ignored.delete(key);
        },
        onFocusIn({ target }) {
            if (target === landed) ignoreHeldKeys();
            landed = null;
            last = target;
            if (!containerRef.current?.contains(target)) return;
            control = target;
            const item = order.findLast((el) => el.contains(target));
            if (item) successors.delete(item);
        },
        /** Binds the items that arrived and lets go of the ones that left. */
        sync() {
            const before = order;
            const said = texts;
            const was = start;
            start = latest.current.start;
            order = [...(containerRef.current?.querySelectorAll(latest.current.items) ?? [])];
            texts = latest.current.reused ? order.map((el) => el.textContent) : [];
            const present = new Set(order);
            const removed = [...bound.keys()].filter((el) => !present.has(el));
            const items = removed.map((el) => {
                const item = bound.get(el);
                bound.delete(el);
                successors.set(el, (from) => successorOf(el, gapOf(el, before, was), from));
                return item;
            });
            for (const el of order) {
                if (bound.has(el)) continue;
                const part = { key: '', props: {} };
                successors.delete(el);
                bound.set(el, { part, unbind: recovery.bind(el, part) });
            }
            // A control that went on its own, before any item did, holds no place here.
            const lost = control;
            if (lost && !lost.isConnected) control = null;
            if (!removed.length) return;

            // The item that held the control, or the first to go when the control was beside the items and went too.
            const holder = before.findLast((el) => el.contains(lost));
            const reused = holder && said.length ? reuse(holder, before, said, lost, was) : null;
            const held = removed.includes(holder) || reused ? holder : null;
            const item = held ?? (lost && !lost.isConnected ? removed[0] : null);
            const find = item && (reused ?? (() => successorOf(item, gapOf(item, before, was), lost)));
            items.forEach(({ part, unbind }) => {
                part.props = { find: () => find?.() };
                unbind();
            });
            if (!item) return;
            // The layer the item opened looks for what takes focus from its trigger.
            successors.set(held ?? lost, find);
            if (reused && document.activeElement === lost) {
                const next = find();
                // The same element now belongs to the next item.
                if (next === lost) ignoreHeldKeys();
                next?.focus({ preventScroll: true });
                return;
            }
            if (item.contains(last)) return;
            // Focus that a person had already let go of stays where it is.
            if (last.isConnected && document.activeElement !== last) return;
            recoverLater(find);
        },
        release() {
            for (const { unbind } of bound.values()) unbind();
            bound.clear();
        },
    };
};

/**
 * Keeps a person's place in a list, table or row of tags when the item with
 * focus goes away: ui-sdk's `createFocusRecovery`, bound to every item in a
 * container. Focus moves to the next item, or the previous
 * one at the end, and to `empty` when no item can take it. The same holds for an
 * item removed from its own menu, or from a dialog it opened. It steps aside
 * when something else has taken focus. A control beside the items that goes with
 * them, such as a bulk action, hands over in the same way.
 *
 * A key held down removes one item: once focus has moved, its repeats do nothing
 * until it is let go.
 *
 * `containerRef` is an element that stays while the items come and go, in the
 * component that renders them. `items` is a selector for one item; leave out
 * an item that is on its way out (`:not([inert])`), so focus moves as it
 * starts to leave.
 *
 * - `toward`: `next` (default), or `previous` where removing reads as deleting
 *   a character, as in a row of tags.
 * - `onto`: given that item, the part of it to focus. It needs no `tabindex` of
 *   its own. By default focus lands on the same control, so pressing again acts
 *   on that item too; name a part that is no control where it must not.
 *   Focus that was on an item itself goes to that item itself.
 * - `start`: how many items come before the first one shown, when they are paged.
 * - `reused`: the items have no keys of their own, so an element can go on to
 *   show another item.
 * - `empty`: given the container, the element to focus with no item left. The
 *   container by default. It needs no `tabindex` of its own.
 */
export const useFocusRecovery = (containerRef, {
    items,
    toward = 'next',
    onto,
    start = 0,
    reused = false,
    empty = (container) => container,
}) => {
    const latest = useRef(null);
    const [tracker] = useState(() => createTracker(containerRef, latest));

    // Every render: the items may have changed.
    useLayoutEffect(() => {
        latest.current = { items, toward, onto, start, reused, empty };
        tracker.sync();
    });

    useLayoutEffect(() => {
        const { onKeyDown, onKeyUp, onFocusIn, sync } = tracker;
        document.addEventListener('keydown', onKeyDown, true);
        document.addEventListener('keyup', onKeyUp, true);
        document.addEventListener('focusin', onFocusIn);
        lists.add(sync);
        return () => {
            document.removeEventListener('keydown', onKeyDown, true);
            document.removeEventListener('keyup', onKeyUp, true);
            document.removeEventListener('focusin', onFocusIn);
            lists.delete(sync);
        };
    }, [tracker]);

    useEffect(() => () => tracker.release(), [tracker]);
};
