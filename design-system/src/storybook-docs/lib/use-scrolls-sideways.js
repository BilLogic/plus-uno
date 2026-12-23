import { useEffect, useState } from 'react';

/**
 * Whether a scroll box's content is wider than the box, and a name for it.
 *
 * Measured again when the box or the example inside changes size (a ResizeObserver
 * on both) and when anything is added or removed under it (a MutationObserver), so
 * a demo that renders late or deep (a chart, a lazily loaded table) is still seen.
 * The box takes focus and a name only while it scrolls sideways: a keyboard user
 * is not given a tab stop that scrolls nothing.
 *
 * @param {React.RefObject<HTMLElement>} ref - the scroll box
 * @param {(box: HTMLElement) => string} getLabel - its name, read from the page
 * @returns {{ scrolls: boolean, label: string }}
 */
export function useScrollsSideways(ref, getLabel) {
    const [state, setState] = useState({ scrolls: false, label: '' });
    useEffect(() => {
        const box = ref.current;
        if (!box || typeof ResizeObserver === 'undefined') return undefined;
        const measure = () => {
            const scrolls = box.scrollWidth > box.clientWidth + 1;
            const label = scrolls ? getLabel(box) : '';
            setState((prev) => (prev.scrolls === scrolls && prev.label === label ? prev : { scrolls, label }));
        };
        measure();
        const resizes = new ResizeObserver(measure);
        resizes.observe(box);
        // The example's own box and its parts: the content that can outgrow the box.
        box.querySelectorAll(':scope > *, :scope > * > *').forEach((node) => resizes.observe(node));
        const mutations = new MutationObserver(() => {
            measure();
            box.querySelectorAll(':scope > *, :scope > * > *').forEach((node) => resizes.observe(node));
        });
        mutations.observe(box, { childList: true, subtree: true });
        return () => {
            resizes.disconnect();
            mutations.disconnect();
        };
    }, [ref, getLabel]);
    return state;
}
