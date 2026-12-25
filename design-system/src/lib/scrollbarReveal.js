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
