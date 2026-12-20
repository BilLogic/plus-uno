import { useCallback, useEffect, useState } from 'react';

const TABBABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'summary',
    'audio[controls]',
    'video[controls]',
    '[contenteditable]:not([contenteditable="false"])',
    '[tabindex]',
].join(',');

/** Whether a person can Tab to something inside `el`. */
const holdsTabStop = (el) => Array.from(el.querySelectorAll(TABBABLE)).some((node) => {
    const tabindex = node.getAttribute('tabindex');
    if (tabindex !== null && Number(tabindex) < 0) return false;
    if (node.closest('[inert]')) return false;
    return node.checkVisibility?.({ visibilityProperty: true }) ?? true;
});

// jsdom has no animation frames unless it pretends to paint.
const schedulePaint = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));
const cancelPaint = (id) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id));

const overflows = (el) => el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth;

/**
 * The `tabIndex` for a scrolling surface: `0` while it overflows and holds
 * nothing a person can Tab to, so a keyboard can still scroll it; otherwise
 * `undefined`. If the surface has focus when it stops needing the stop, it
 * returns `-1` until focus leaves, so focus does not fall to the body.
 *
 * @param {{ current: Element | null }} ref the scrolling element
 * @param {unknown} [remountKey] changes when `ref` gets a new element, so that one is watched
 * @returns {0 | -1 | undefined}
 */
export function useScrollTabStop(ref, remountKey) {
    // 'stop' (tabindex 0), 'hold' (-1 while focused), or 'none'.
    const [mode, setMode] = useState('none');

    const measure = useCallback(() => {
        const el = ref.current;
        const needed = Boolean(el) && overflows(el) && !holdsTabStop(el);
        setMode((prev) => {
            if (needed) return 'stop';
            if (prev !== 'none' && el && el.ownerDocument.activeElement === el) return 'hold';
            return 'none';
        });
    }, [ref]);

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        let frame = 0;
        const schedule = () => {
            if (frame) return;
            frame = schedulePaint(() => {
                frame = 0;
                measure();
            });
        };
        measure();
        let resize = null;
        if (typeof ResizeObserver !== 'undefined') {
            resize = new ResizeObserver(schedule);
            resize.observe(el);
            Array.from(el.children).forEach((child) => resize.observe(child));
        }
        let mutation = null;
        if (typeof MutationObserver !== 'undefined') {
            mutation = new MutationObserver((records) => {
                if (resize) {
                    records.filter((record) => record.target === el).forEach((record) => record.addedNodes.forEach((node) => {
                        if (node.nodeType === 1) resize.observe(node);
                    }));
                }
                schedule();
            });
            mutation.observe(el, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['disabled', 'href', 'tabindex', 'inert', 'hidden'],
            });
        }
        const onBlur = () => setMode((prev) => (prev === 'hold' ? 'none' : prev));
        el.addEventListener('blur', onBlur);
        return () => {
            if (frame) cancelPaint(frame);
            resize?.disconnect();
            mutation?.disconnect();
            el.removeEventListener('blur', onBlur);
        };
    }, [ref, measure, remountKey]);

    if (mode === 'stop') return 0;
    return mode === 'hold' ? -1 : undefined;
}
