/**
 * How far the drawn part of a letter or an icon is from the middle of a box.
 *
 * An element's rectangle holds the room a font leaves around a glyph, so it can be
 * centered while the picture in it is not. A canvas gives the glyph's own edges
 * around its baseline, and a stand-in for `::before` says where that baseline is.
 */
import { glyphOf } from './drawn-glyph.js';

/** `x` and `y`, in px: positive is right of, or below, the middle of `box`. `width` is how wide the drawing is. */
export const inkInBox = (el, box) => {
    const doc = el.ownerDocument;
    const icon = glyphOf(el);
    const text = icon || el.textContent;
    const { font, fontFamily, fontSize, fontWeight, left, letterSpacing, lineHeight, position, scale, translate } = doc.defaultView
        .getComputedStyle(el, icon ? '::before' : null);
    const drawnAt = (icon && parseFloat(scale)) || 1;

    const children = [...el.childNodes];
    const style = el.getAttribute('style');
    const standIn = doc.createElement('span');
    const baseline = doc.createElement('span');
    Object.assign(baseline.style, { display: 'inline-block', width: '0', height: '0' });
    if (icon) {
        Object.assign(standIn.style, { font: 'inherit', fontSize, left, letterSpacing, lineHeight, position, scale, translate });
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
    pen.font = font || `${fontWeight} ${fontSize} ${fontFamily}`;
    const ink = pen.measureText(text);
    const frame = box.getBoundingClientRect();
    const middle = (from, to) => (from + to) / 2;
    return {
        x: start + middle(-ink.actualBoundingBoxLeft, ink.actualBoundingBoxRight) * drawnAt - middle(frame.left, frame.right),
        y: line + middle(-ink.actualBoundingBoxAscent, ink.actualBoundingBoxDescent) * drawnAt - middle(frame.top, frame.bottom),
        width: (ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight) * drawnAt,
    };
};
