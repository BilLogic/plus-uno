import { useEffect, useLayoutEffect, useRef } from 'react';
import { FOCUSABLE, canFocus } from './focusable';
import { isFocusNowhere } from './personBusy';

/**
 * Lets an element take focus once when it is not a tab stop.
 * Removes the temporary tabindex on blur.
 */
const borrowFocus = (el) => {
    if (!el || canFocus(el)) return el;
    el.setAttribute('tabindex', '-1');
    const onBlur = () => {
        if (document.activeElement === el) return;
        el.removeEventListener('blur', onBlur);
        if (el.getAttribute('tabindex') === '-1') {
            el.removeAttribute('tabindex');
        }
    };
    el.addEventListener('blur', onBlur);
    return el;
};

/**
 * Resolves the best element to focus inside or on `target`.
 */
export const focusTarget = (target) => {
    if (!target) return null;
    if (canFocus(target)) return target;
    const inner = target.querySelector?.(FOCUSABLE);
    if (inner && canFocus(inner)) return inner;
    return borrowFocus(target);
};

const containsTarget = (container, target) => {
    if (!container || !target) return false;
    if (container === target || container.contains(target)) return true;
    const menu = target.closest?.('[role="menu"], [role="dialog"]');
    if (menu) {
        const labelledBy = menu.getAttribute('aria-labelledby');
        if (labelledBy) {
            try {
                if (container.querySelector(`#${CSS.escape(labelledBy)}`)) return true;
            } catch {
                if (document.getElementById(labelledBy) && container.contains(document.getElementById(labelledBy))) return true;
            }
        }
        if (menu.id) {
            try {
                if (container.querySelector(`[aria-controls="${CSS.escape(menu.id)}"]`)) return true;
            } catch {
                // fallback
            }
        }
    }
    return false;
};

/**
 * Hands focus over to what took its place when a control or level folds,
 * unfolds, or swaps out of a container.
 *
 * @param {import('react').RefObject<Element | null>} containerRef The surface holding the elements.
 * @param {(lost: Element, container: Element) => (Element | null)} getReplacement Resolves the replacement element.
 */
export const useFocusHandover = (containerRef, getReplacement) => {
    const lastFocusedRef = useRef(null);
    const hadFocusRef = useRef(false);
    const getReplacementRef = useRef(getReplacement);
    getReplacementRef.current = getReplacement;

    const lost = lastFocusedRef.current;
    if (lost && lost.isConnected) {
        hadFocusRef.current = (
            document.activeElement === lost ||
            Boolean(lost.contains?.(document.activeElement))
        );
    }

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const currentLost = lastFocusedRef.current;
        if (currentLost && !currentLost.isConnected) {
            lastFocusedRef.current = null;
            if (hadFocusRef.current && isFocusNowhere()) {
                const target = focusTarget(getReplacementRef.current?.(currentLost, container));
                target?.focus({ preventScroll: true });
            }
            hadFocusRef.current = false;
        }
    });

    useEffect(() => {
        const onFocusIn = (event) => {
            const container = containerRef.current;
            if (containsTarget(container, event.target)) {
                lastFocusedRef.current = event.target;
                hadFocusRef.current = true;
            } else {
                lastFocusedRef.current = null;
                hadFocusRef.current = false;
            }
        };

        document.addEventListener('focusin', onFocusIn);
        return () => document.removeEventListener('focusin', onFocusIn);
    }, [containerRef]);
};

export default useFocusHandover;
