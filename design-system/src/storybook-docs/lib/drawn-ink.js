/**
 * How far the drawn part of a letter or an icon is from the middle of a box.
 *
 * An element's rectangle holds the room a font leaves around a glyph, so it can be
 * centered while the picture in it is not. A canvas gives the glyph's own edges
 * around its baseline, and a stand-in for `::before` says where that baseline is.
 */
import { glyphOf, standInStyle } from './drawn-glyph.js';

/** How many times larger a glyph is measured. Some systems round its edges to whole pixels, which at 12 is as much as this looks for. */
const ENLARGED = 16;

/** `x` and `y`, in px: positive is right of, or below, the middle of `box`. */
export const inkInBox = (el, box) => {
    const doc = el.ownerDocument;
    const icon = glyphOf(el);
    const text = icon || el.textContent;
    const { fontFamily, fontSize, fontStyle, fontWeight, scale } = doc.defaultView
        .getComputedStyle(el, icon ? '::before' : null);
    const drawnAt = (icon && parseFloat(scale)) || 1;

    const children = [...el.childNodes];
    const style = el.getAttribute('style');
    const standIn = doc.createElement('span');
    const baseline = doc.createElement('span');
    Object.assign(baseline.style, { display: 'inline-block', width: '0', height: '0' });
    if (icon) {
        Object.assign(standIn.style, standInStyle(el));
        el.style.setProperty('--fa', '""');
    }
    standIn.append(text, baseline);
    el.replaceChildren(standIn);
    const start = standIn.getBoundingClientRect().left;
    const line = baseline.getBoundingClientRect().bottom;
    el.replaceChildren(...children);
    if (style === null) el.removeAttribute('style');
    else el.setAttribute('style', style);

    const pen = doc.createElement('canvas').getContext('2d');
    const inkAt = (times) => {
        pen.font = `${fontStyle} ${fontWeight} ${parseFloat(fontSize) * times}px ${fontFamily}`;
        const ink = pen.measureText(text);
        const edge = (side) => (ink[`actualBoundingBox${side}`] / times) * drawnAt;
        return { left: -edge('Left'), right: edge('Right'), top: -edge('Ascent'), bottom: edge('Descent') };
    };
    const down = inkAt(ENLARGED);
    // The room beside a letter changes with its size, so across, letters are measured at their own.
    const across = icon ? down : inkAt(1);
    const frame = box.getBoundingClientRect();
    const middle = (from, to) => (from + to) / 2;
    return {
        x: start + middle(across.left, across.right) - middle(frame.left, frame.right),
        y: line + middle(down.top, down.bottom) - middle(frame.top, frame.bottom),
    };
};
