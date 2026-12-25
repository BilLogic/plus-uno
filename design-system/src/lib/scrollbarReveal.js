/**
 * Marks a box `data-scrolling` while it scrolls and for a second after, which is
 * how its scrollbar shows without being pointed at (`styles/_scrollbar.scss`).
 * One listener for the page, so no part has to ask for it.
 */
export const HOLD = 1000;

if (typeof document !== 'undefined') {
    const timers = new WeakMap();
    document.addEventListener('scroll', ({ target }) => {
        const box = target === document ? document.documentElement : target;
        if (!box?.setAttribute) return;
        if (!box.hasAttribute('data-scrolling')) box.setAttribute('data-scrolling', '');
        clearTimeout(timers.get(box));
        timers.set(box, setTimeout(() => box.removeAttribute('data-scrolling'), HOLD));
    }, { capture: true, passive: true });
}

/*
 * How wide the system's bar is: 0 when it floats over the content, about 15 when
 * it keeps its place (a mouse is plugged in). Kept in `--plus-scrollbar-width`
 * on the root, and watched, so plugging a mouse in is followed. It measures a
 * kept place (`scrollbar-gutter`), which is what the parts give up: headless
 * Chrome draws no bar and still keeps that place.
 */
if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof ResizeObserver !== 'undefined') {
    const measure = () => {
        const box = document.createElement('div');
        box.setAttribute('aria-hidden', 'true');
        box.setAttribute('data-plus-scrollbar-probe', '');
        box.style.cssText = 'position:absolute;top:-200px;left:0;width:100px;height:100px;overflow:auto;scrollbar-gutter:stable;visibility:hidden;pointer-events:none';
        const inner = box.appendChild(document.createElement('div'));
        document.body.appendChild(box);
        const read = () => document.documentElement.style.setProperty('--plus-scrollbar-width', `${box.offsetWidth - box.clientWidth}px`);
        // At once, so the first layout has it; then whenever it changes.
        read();
        new ResizeObserver(read).observe(inner);
    };
    if (document.body) measure();
    else document.addEventListener('DOMContentLoaded', measure, { once: true });
}
