/**
 * Marks `target` with `data-overflow-end` while more of `scroller` lies past
 * its end, for the `end-fade` mixin in `styles/_end-fade.scss`.
 *
 * @param {HTMLElement} scroller the element that scrolls sideways
 * @param {HTMLElement} [target] the element that carries the mark
 */
export const markOverflowEnd = (scroller, target = scroller) => {
    const more = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;
    target.toggleAttribute('data-overflow-end', more);
};
