import { expect, waitFor } from 'storybook/test';
import { px, tokenColor } from './style-probes.js';

/** The box the ring is drawn on: the element's, out by the ring's offset and width. */
export const ringBox = (element) => {
    const style = getComputedStyle(element);
    const reach = px(style.outlineOffset) + px(style.outlineWidth);
    const { left, top, right, bottom } = element.getBoundingClientRect();
    return { left: left - reach, top: top - reach, right: right + reach, bottom: bottom + reach };
};

const clips = (value) => value !== 'visible';

/** The first box around `element` that cuts its ring, and the side it cuts, or null when the ring is whole. */
export const ringCut = (element) => {
    const ring = ringBox(element);
    let { position } = getComputedStyle(element);
    for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
        if (position === 'fixed') return null;
        const style = getComputedStyle(box);
        // A box that is not placed does not clip what is placed over it.
        if (position === 'absolute' && style.position === 'static' && style.transform === 'none') continue;
        const outer = box.getBoundingClientRect();
        const slack = 0.5;
        if (clips(style.overflowX)) {
            if (ring.left < outer.left + px(style.borderLeftWidth) - slack) return { box, side: 'left' };
            if (ring.right > outer.right - px(style.borderRightWidth) + slack) return { box, side: 'right' };
        }
        if (clips(style.overflowY)) {
            if (ring.top < outer.top + px(style.borderTopWidth) - slack) return { box, side: 'top' };
            if (ring.bottom > outer.bottom - px(style.borderBottomWidth) + slack) return { box, side: 'bottom' };
        }
        position = style.position;
    }
    return null;
};

/**
 * The element in keyboard focus shows the PLUS ring: 2 wide in the focus
 * color, `offset` from its edge, with round corners, and nothing around it cuts
 * a side off. Focus the element first, the way a person would.
 *
 * @param {Element} host where the tokens are read
 * @param {Element} element the focused element, which draws the ring
 * @param {string} name what it is, for the message
 * @param {{ offset?: number, radius?: number }} [ring] 2 off the edge unless given; -2 is inside it, 0 is on it
 */
export const expectWholeRing = async (host, element, name, { offset = 2, radius } = {}) => {
    await expect(element, `${name} has focus`).toHaveFocus();
    await expect(element.matches(':focus-visible'), `${name} is keyboard-focused`).toBe(true);
    const style = getComputedStyle(element);
    await waitFor(() => expect(style.outlineStyle, `${name}: the ring is ours, not the browser's`).toBe('solid'));
    await expect(style.outlineColor, `${name}: the ring's color`).toBe(tokenColor(host, '--ds-border-focused'));
    await expect(px(style.outlineWidth), `${name}: the ring's width`).toBe(2);
    await expect(px(style.outlineOffset), `${name}: the ring's distance`).toBe(offset);
    await expect(px(style.borderTopLeftRadius), `${name}: the ring's corners are round`).toBeGreaterThan(0);
    if (radius !== undefined) await expect(px(style.borderTopLeftRadius), `${name}: the corner the ring follows`).toBe(radius);
    // A box still growing into place clips until it lands.
    await waitFor(() => {
        const cut = ringCut(element);
        expect(cut && `${cut.side} by ${cut.box.className}`, `${name}: the ring is whole`).toBeNull();
    });
};
