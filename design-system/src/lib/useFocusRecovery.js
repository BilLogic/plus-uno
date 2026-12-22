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

/** The elements from the item down as far as the path goes, the deepest first. */
const follow = (item, path) => {
    const steps = [item];
    for (const index of path) {
        const next = steps[0].children[index];
        if (!next) break;
        steps.unshift(next);
    }
    return steps;
};

/** The control in `item` that sits where the lost one did, else the nearest one to it, else the item itself. */
const sameControl = (item, path) => {
    const steps = follow(item, path);
    if (steps.length > path.length && canFocus(steps[0])) return steps[0];
    for (const step of steps) {
        const control = [...step.querySelectorAll(FOCUSABLE)].find((el) => el.tabIndex >= 0 && canFocus(el));
        if (control) return control;
    }
    return canFocus(item) ? item : null;
};

const countIn = (el) => el?.querySelectorAll(FOCUSABLE).length;

/** A control a person can use. A checkbox that waits its turn for the tab stop counts; a cell or a hidden input does not. */
const isControl = (el) => canFocus(el) && !el.matches('td, th') && !el.closest('[aria-hidden="true"]')
    && (el.tabIndex >= 0 || el.matches('a, button, input, select, textarea, [role]'));

const opensMenu = (el) => el.getAttribute('aria-haspopup') === 'menu';

/**
 * A control in `item` that cannot act as the lost one did: the first one ahead
 * of the lost one's counterpart, or a menu's trigger, which only opens a menu.
 * What comes after the counterpart is left out, since a row's last control is
 * often the one that removes it. `count` is how many controls the lost one's
 * part of the item had. When this item has another number there, no place in
 * that part can be trusted, so it ends where that part starts.
 */
const otherControl = (item, path, count) => {
    const controls = [...item.querySelectorAll(FOCUSABLE)].filter(isControl);
    // The lost control was beside the items, as a bulk action is.
    if (!path) return controls.find((el) => el.getAttribute('role') === 'checkbox' || opensMenu(el)) ?? null;
    const part = item.children[path[0]];
    const [match] = follow(item, path);
    const end = countIn(part) === count ? match : part;
    const isAhead = (el) => Boolean(end.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
    return controls.find((el) => opensMenu(el) || (part && !el.contains(end) && isAhead(el))) ?? null;
};

/** Lets a box that is no tab stop take focus once, until focus leaves it. */
const borrowFocus = (el) => {
    if (!el || canFocus(el)) return el;
    el.setAttribute('tabindex', '-1');
    el.addEventListener('blur', () => {
        if (el.getAttribute('tabindex') === '-1') el.removeAttribute('tabindex');
    }, { once: true });
    return el;
};

const createTracker = (containerRef, latest) => {
    const bound = new Map();
    let order = [];
    // The control that last had focus in the container, and the element that last had it on the page.
    let control = null;
    let last = null;
    let landed = null;
    // What each item says, kept only while items have no keys of their own (`reused`).
    let texts = [];

    const land = (el) => {
        landed = el ?? null;
        return landed;
    };

    /** Where the item was, as a place among the items left. */
    const gapOf = (item, before) => {
        const at = before.indexOf(item);
        const previous = before.slice(0, at).reverse().find((el) => bound.has(el));
        if (previous) return order.indexOf(previous) + 1;
        // Every item is a new one, as after a reload: the old place is what is left.
        return before.some((el) => bound.has(el)) ? 0 : at;
    };

    /** What takes focus from `lost`, a control in `item`, or one beside the items. */
    const successorOf = (item, gap, lost) => {
        const container = containerRef.current;
        if (!container?.isConnected) return null;
        const { toward, onto, name, empty } = latest.current;
        const path = item.contains(lost) ? pathTo(item, lost) : null;
        const count = path?.length ? countIn(item.children[path[0]]) : 0;
        const after = order.slice(gap);
        const ahead = order.slice(0, gap).reverse();
        for (const next of toward === 'previous' ? [...ahead, ...after] : [...after, ...ahead]) {
            // Focus was on the item itself, so it stays on items.
            const found = onto === 'same' || path?.length === 0 ? sameControl(next, path ?? []) : otherControl(next, path, count);
            if (found) return land(found);
            const label = onto === 'other' && name(next);
            if (label && isShown(label)) return land(borrowFocus(label));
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
    const reuse = (holder, before, said, lost) => {
        const at = before.indexOf(holder);
        const text = said[at];
        const times = (list) => list.filter((other) => other === text).length;
        if (times(texts) >= times(said)) {
            if (texts[at] === text) return null;
            const nth = times(said.slice(0, at));
            const moved = order.filter((el, index) => texts[index] === text)[nth];
            const path = pathTo(holder, lost);
            return () => land(sameControl(moved, path));
        }
        const left = [...texts];
        const gap = said.slice(0, at).filter((other) => {
            const index = left.indexOf(other);
            if (index >= 0) left.splice(index, 1);
            return index >= 0;
        }).length;
        return () => successorOf(holder, gap, lost);
    };

    // Focus has moved to the next item while the key that removed this one may still be down.
    const ignoreHeldKey = () => {
        const page = document;
        const stop = () => {
            page.removeEventListener('keydown', onKeyDown, true);
            page.removeEventListener('keyup', stop, true);
        };
        const onKeyDown = (event) => {
            if (!event.repeat) {
                stop();
                return;
            }
            const here = containerRef.current?.contains(event.target) || event.target === landed;
            if (!here || !PRESS_KEYS.includes(event.key)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        page.addEventListener('keydown', onKeyDown, true);
        page.addEventListener('keyup', stop, true);
        return stop;
    };
    let releaseKey = null;

    return {
        onFocusIn({ target }) {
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
            order = [...(containerRef.current?.querySelectorAll(latest.current.items) ?? [])];
            texts = latest.current.reused ? order.map((el) => el.textContent) : [];
            const present = new Set(order);
            const removed = [...bound.keys()].filter((el) => !present.has(el));
            const items = removed.map((el) => {
                const item = bound.get(el);
                bound.delete(el);
                successors.set(el, (from) => successorOf(el, gapOf(el, before), from));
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

            releaseKey?.();
            releaseKey = ignoreHeldKey();
            // The item that held the control, or the first to go when the control was beside the items and went too.
            const holder = before.findLast((el) => el.contains(lost));
            const reused = holder && said.length ? reuse(holder, before, said, lost) : null;
            const held = removed.includes(holder) || reused ? holder : null;
            const item = held ?? (lost && !lost.isConnected ? removed[0] : null);
            const find = item && (reused ?? (() => successorOf(item, gapOf(item, before), lost)));
            items.forEach(({ part, unbind }) => {
                part.props = { find: () => find?.() };
                unbind();
            });
            if (!item) return;
            // The layer the item opened looks for what takes focus from its trigger.
            successors.set(held ?? lost, find);
            if (reused && document.activeElement === lost) {
                find()?.focus({ preventScroll: true });
                return;
            }
            if (item.contains(last)) return;
            // Focus that a person had already let go of stays where it is.
            if (last.isConnected && document.activeElement !== last) return;
            recoverLater(find);
        },
        release() {
            releaseKey?.();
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
 * A key held down removes one item: its repeats do nothing until it is let go.
 *
 * `containerRef` is an element that stays while the items come and go, in the
 * component that renders them. `items` is a selector for one item; leave out
 * an item that is on its way out (`:not([inert])`), so focus moves as it
 * starts to leave.
 *
 * - `toward`: `next` (default), or `previous` where removing reads as deleting
 *   a character, as in a row of tags.
 * - `onto`: `same` (default) lands on the same control in that item. `other`
 *   lands on its first control ahead of that one, or its menu, so pressing
 *   again cannot remove it too, else on `name`.
 * - `name`: given an item with no other control, the part that names it. The
 *   item by default. Read with `onto: 'other'` only.
 * - `reused`: the items have no keys of their own, so an element can go on to
 *   show another item.
 * - `empty`: given the container, the element to focus with no item left. The
 *   container by default. It needs no `tabindex` of its own.
 */
export const useFocusRecovery = (containerRef, {
    items,
    toward = 'next',
    onto = 'same',
    name = (item) => item,
    reused = false,
    empty = (container) => container,
}) => {
    const latest = useRef(null);
    const [tracker] = useState(() => createTracker(containerRef, latest));

    // Every render: the items may have changed.
    useLayoutEffect(() => {
        latest.current = { items, toward, onto, name, reused, empty };
        tracker.sync();
    });

    useLayoutEffect(() => {
        const { onFocusIn, sync } = tracker;
        document.addEventListener('focusin', onFocusIn);
        lists.add(sync);
        return () => {
            document.removeEventListener('focusin', onFocusIn);
            lists.delete(sync);
        };
    }, [tracker]);

    useEffect(() => () => tracker.release(), [tracker]);
};
