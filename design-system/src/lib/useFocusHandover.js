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

/**
 * Hands focus over to what took its place when a control or level folds,
 * unfolds, or swaps out of a container.
 *
 * @param {import('react').RefObject<Element | null>} containerRef The surface holding the elements.
 * @param {(lost: Element, container: Element) => (Element | null)} getReplacement Resolves the replacement element.
 */
export const useFocusHandover = (containerRef, getReplacement) => {
    const lastFocusedRef = useRef(null);
    const getReplacementRef = useRef(getReplacement);
    getReplacementRef.current = getReplacement;

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const lost = lastFocusedRef.current;
        if (lost && !lost.isConnected) {
            lastFocusedRef.current = null;
            if (isFocusNowhere()) {
                const target = focusTarget(getReplacementRef.current?.(lost, container));
                target?.focus({ preventScroll: true });
            }
        }
    });

    useEffect(() => {
        const onFocusIn = (event) => {
            const container = containerRef.current;
            if (container && (container === event.target || container.contains(event.target))) {
                lastFocusedRef.current = event.target;
            } else {
                lastFocusedRef.current = null;
            }
        };
        document.addEventListener('focusin', onFocusIn);
        return () => document.removeEventListener('focusin', onFocusIn);
    }, [containerRef]);
};

export default useFocusHandover;
