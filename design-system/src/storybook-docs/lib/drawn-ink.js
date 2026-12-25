/**
 * How far the drawn part of a letter or an icon is from the middle of a box.
 *
 * An element's rectangle holds the room a font leaves around a glyph, so it can be
 * centered while the picture in it is not. A drawing of it gives the glyph's own edges
 * around its baseline, and a stand-in for `::before` says where that baseline is.
 */
import { glyphOf, standInStyle } from './drawn-glyph.js';

/** How tall, in pixels, a glyph's font is drawn to be measured. */
const DRAWN_AT = 1024;

/**
 * The edges of what `text` draws, in px from where it starts on its baseline.
 *
 * Read from a large drawing: at its own size, some systems round a glyph's edges
 * to whole pixels, which at 12 is as much as this looks for. The drawing is
 * enlarged and the font is not, since a font can space its letters by their size.
 */
const inkOf = (doc, font, size, text) => {
    const canvas = doc.createElement('canvas');
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    const times = DRAWN_AT / size;
    pen.font = font;
    const rough = pen.measureText(text);
    // Room for what the rough edges miss.
    const room = 2 + size / 8;
    const from = { x: rough.actualBoundingBoxLeft + room, y: rough.actualBoundingBoxAscent + room };
    canvas.width = Math.ceil((from.x + rough.actualBoundingBoxRight + room) * times);
    canvas.height = Math.ceil((from.y + rough.actualBoundingBoxDescent + room) * times);
    // Sizing a canvas clears its settings.
    pen.font = font;
    pen.scale(times, times);
    pen.fillText(text, from.x, from.y);

    const { data, width, height } = pen.getImageData(0, 0, canvas.width, canvas.height);
    let [left, right, top, bottom] = [width, 0, height, 0];
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            if (data[(y * width + x) * 4 + 3] < 128) continue;
            left = Math.min(left, x);
            right = Math.max(right, x + 1);
            top = Math.min(top, y);
            bottom = y + 1;
        }
    }
    return { left: left / times - from.x, right: right / times - from.x, top: top / times - from.y, bottom: bottom / times - from.y };
};

/** The font shorthand an element, or one of its pseudo-elements, is drawn in. */
const fontOf = ({ fontFamily, fontSize, fontStyle, fontWeight }) => `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;

/**
 * The same, with only the first family. The stand-in is made from a font of the machine, and
 * one bad family fails the whole list: a machine without Arial, as GitHub's, measured nothing.
 */
const ownFontOf = (style) => fontOf({ fontSize: style.fontSize, fontStyle: style.fontStyle, fontWeight: style.fontWeight, fontFamily: style.fontFamily.split(',')[0] });

/**
 * Loads the font `el` sets its letters in; false when it cannot load. It comes from
 * another site, so a network fault leaves the stand-in font, whose letters say nothing
 * about ours: skip the measurement then. `document.fonts.ready` is not enough: it can
 * have settled for an earlier story, before this weight was asked for.
 */
export const letterFont = async (el) => {
    const { fonts, defaultView } = el.ownerDocument;
    const loaded = (await fonts.load(ownFontOf(defaultView.getComputedStyle(el)), el.textContent).catch(() => [])).length > 0;
    if (!loaded) console.warn(`The letters' font did not load, so where "${el.textContent}" is drawn was not measured.`);
    return loaded;
};

/** `x` and `y`, in px: positive is right of, or below, the middle of `box`. */
export const inkInBox = (el, box) => {
    const doc = el.ownerDocument;
    const icon = glyphOf(el);
    const text = icon || el.textContent;
    const drawing = doc.defaultView.getComputedStyle(el, icon ? '::before' : null);
    const drawnAt = (icon && parseFloat(drawing.scale)) || 1;
    const size = parseFloat(drawing.fontSize);
    const font = fontOf(drawing);
    // Until its font arrives a letter is drawn in the stand-in font, which sits elsewhere.
    if (!doc.fonts.check(icon ? font : ownFontOf(drawing), text)) throw new Error(`"${text}" was measured before its font loaded. Await letterFont first, or iconFonts for an icon.`);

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

    const ink = inkOf(doc, font, size, text);
    const frame = box.getBoundingClientRect();
    const middle = (from, to) => (from + to) / 2;
    return {
        x: start + middle(ink.left, ink.right) * drawnAt - middle(frame.left, frame.right),
        y: line + middle(ink.top, ink.bottom) * drawnAt - middle(frame.top, frame.bottom),
    };
};
