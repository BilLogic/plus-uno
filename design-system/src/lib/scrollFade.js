/**
 * Fades a menu or a Modal body where there is more to scroll
 * (`styles/_scrollbar.scss`). A box the stylesheet lists says it is there with a
 * one-off animation; from then on its `data-fade`, `--plus-fade-start` and
 * `--plus-fade-end` follow how far there is left to scroll each way.
 */
export const FADE = 28;

if (typeof document !== 'undefined' && typeof ResizeObserver !== 'undefined') {
    const watched = new WeakMap();
    const left = (distance) => (distance < 1 ? 0 : Math.min(FADE, Math.round(distance)));

    const watch = (box) => {
        const update = () => {
            const start = left(box.scrollTop);
            const end = left(box.scrollHeight - box.clientHeight - box.scrollTop);
            box.toggleAttribute('data-fade', start > 0 || end > 0);
            box.style.setProperty('--plus-fade-start', `${start}px`);
            box.style.setProperty('--plus-fade-end', `${end}px`);
        };
        watched.set(box, update);
        box.addEventListener('scroll', update, { passive: true });
        new ResizeObserver(update).observe(box);
        new MutationObserver(update).observe(box, { childList: true, subtree: true, characterData: true });
        update();
    };

    document.addEventListener('animationstart', ({ animationName, target }) => {
        if (animationName !== 'plus-fade-found') return;
        // It starts again when a hidden box is shown, which is worth a new measure.
        const update = watched.get(target);
        if (update) update();
        else watch(target);
    }, true);
}
