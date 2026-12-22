import { useEffect, useLayoutEffect, useRef } from 'react';
import { createFocusRecovery } from '@ui-sdk/core';

const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]';

const canFocus = (el) => el.matches(FOCUSABLE) && !el.matches(':disabled') && !el.closest('[inert]');

/** The steps from an item down to an element inside it: the place of each child on the way. */
const pathTo = (item, el) => {
    const path = [];
    for (let node = el; node !== item; node = node.parentElement) {
        path.unshift([...node.parentElement.children].indexOf(node));
    }
    return path;
};

/** The control in `item` that sits where the lost one did, else the nearest one to it, else the item itself. */
const counterpart = (item, path) => {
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
    el.addEventListener('blur', () => {
        if (el.getAttribute('tabindex') === '-1') el.removeAttribute('tabindex');
    }, { once: true });
    return el;
};

/**
 * Keeps a person's place in a list, table or row of tags when the item with
 * focus goes away: ui-sdk's `createFocusRecovery`, bound to every item in a
 * container. Focus moves to the same control in the next item, or the previous
 * one at the end, and to `empty` when no item can take it. The same holds for an
 * item removed from its own menu, or from a dialog it opened. It steps aside
 * when something else has taken focus.
 *
 * `containerRef` is an element that stays while the items come and go, in the
 * component that renders them. `items` is a selector for one item; leave out
 * an item that is on its way out (`:not([inert])`), so focus moves as it
 * starts to leave.
 *
 * - `toward`: `next` (default), or `previous` where removing reads as deleting
 *   a character, as in a row of tags.
 * - `empty`: given the container, the element to focus with no item left. The
 *   container by default. It needs no `tabindex` of its own.
 */
export const useFocusRecovery = (containerRef, { items, toward = 'next', empty = (container) => container }) => {
    const latest = useRef(null);
    useLayoutEffect(() => {
        latest.current = { toward, empty };
    });

    const tracker = useRef(null);
    if (!tracker.current) {
        const bound = new Map();
        const state = { bound, order: [], control: null, last: null };
        state.fallback = ({ el, order }) => {
            const container = containerRef.current;
            if (!container?.isConnected) return null;
            const at = order.indexOf(el);
            const after = order.slice(at + 1);
            const before = order.slice(0, at).reverse();
            const path = el.contains(state.control) ? pathTo(el, state.control) : [];
            const nearest = latest.current.toward === 'previous' ? [...before, ...after] : [...after, ...before];
            // The items may all be new elements, as after a reload: then the place in the list is what is left.
            const place = state.order[Math.min(at, state.order.length - 1)];
            for (const item of [...nearest, place]) {
                const control = item && bound.has(item) && counterpart(item, path);
                if (control) return control;
            }
            return borrowFocus(latest.current.empty(container));
        };
        state.recovery = createFocusRecovery({
            fallback: ({ el, props }) => state.fallback({ el, order: props.order }),
        });
        // ui-sdk follows focus on the item. When the item was removed from its own menu or a dialog it opened,
        // focus was there, and that layer closes with no trigger left to go back to.
        state.recoverFromLayer = (lost) => {
            const { control, last } = state;
            if (!control || !lost.el.contains(control) || lost.el.contains(last)) return;
            // Focus that a person had already let go of stays where it is.
            if (last.isConnected && document.activeElement !== last) return;
            setTimeout(() => {
                const now = document.activeElement;
                if (!now || now === document.body) state.fallback(lost)?.focus({ preventScroll: true });
            });
        };
        tracker.current = state;
    }

    // Which control had focus, here and on the page: once it is gone, the page no longer says.
    useLayoutEffect(() => {
        const container = containerRef.current;
        const state = tracker.current;
        if (!container) return undefined;
        const onFocusIn = ({ target }) => {
            state.last = target;
            if (container.contains(target)) state.control = target;
        };
        const page = container.ownerDocument;
        page.addEventListener('focusin', onFocusIn);
        return () => page.removeEventListener('focusin', onFocusIn);
    }, [containerRef]);

    // Every render: bind the items that arrived, let go of the ones that left.
    useLayoutEffect(() => {
        const { bound, recovery, recoverFromLayer, order: previous } = tracker.current;
        const order = [...(containerRef.current?.querySelectorAll(items) ?? [])];
        tracker.current.order = order;
        const present = new Set(order);
        for (const [el, item] of bound) {
            if (present.has(el)) continue;
            item.part.props = { order: previous };
            bound.delete(el);
            item.unbind();
            recoverFromLayer({ el, order: previous });
        }
        for (const el of order) {
            if (bound.has(el)) continue;
            const part = { key: '', props: {} };
            bound.set(el, { part, unbind: recovery.bind(el, part) });
        }
    });

    useEffect(() => {
        const { bound } = tracker.current;
        return () => {
            for (const { unbind } of bound.values()) unbind();
            bound.clear();
        };
    }, []);
};
