/**
 * Where a Font Awesome glyph is drawn, and whether it is whole and centered.
 *
 * An icon's own box is a square and a wide glyph is drawn past it, so the
 * `<i>`'s rectangle says nothing about where the picture is. `::before` draws the
 * glyph and has no rectangle to ask for, so this stands a real element in for it
 * (the same character, size, scale and place) for one measurement, then takes it out.
 */

import { ICON_SELECTOR } from '../../lib/icon.js';
import { iconFaces } from './icon-font.mjs';

/** Half a pixel: what a browser's own rounding can add. */
const TOLERANCE = 0.5;

/** How long to wait for the icon fonts, in ms, so a stalled download never holds a story to its own time limit. */
const FONT_WAIT = 5000;

const fontsOf = new WeakMap();

/** Loads the icon fonts, once a page; false when one cannot load, since a glyph would then be some other font's. */
export const iconFonts = (doc = document) => {
    if (!fontsOf.has(doc)) {
        // docs-literal: a font has to be named with a size to be loaded; nothing is drawn at it.
        const faces = Object.values(iconFaces('1em'));
        const loaded = Promise.all(faces.map((face) => doc.fonts.load(face).catch(() => [])))
            .then((found) => found.every((list) => list.length > 0));
        fontsOf.set(doc, Promise.race([loaded, new Promise((resolve) => { setTimeout(resolve, FONT_WAIT, false); })]));
    }
    return fontsOf.get(doc);
};

const drawing = (icon) => icon.ownerDocument.defaultView.getComputedStyle(icon, '::before');

/** The styles that make a stand-in draw what `::before` draws, where it draws it. */
export const standInStyle = (icon) => {
    const { fontSize, left, letterSpacing, lineHeight, position, scale, top, translate } = drawing(icon);
    return { font: 'inherit', fontSize, left, letterSpacing, lineHeight, position, scale, top, translate };
};

/** The character an icon draws, or '' when it draws none. */
export const glyphOf = (icon) => JSON.parse(drawing(icon).content.match(/"(?:[^"\\]|\\.)*"/)?.[0] ?? '""');

/** The rectangle each icon's glyph is drawn in, as wide as the font draws it. All are placed before any is measured, so a page of icons lays out once. */
export const drawnGlyphs = (icons) => {
    const standIns = icons.map((icon) => {
        const el = icon.ownerDocument.createElement('span');
        el.textContent = glyphOf(icon);
        Object.assign(el.style, standInStyle(icon));
        return { icon, el, style: icon.getAttribute('style') };
    });
    for (const { icon, el } of standIns) {
        icon.style.cssText += ';--fa: ""';
        icon.append(el);
    }
    const rects = standIns.map(({ el }) => el.getBoundingClientRect());
    for (const { icon, el, style } of standIns) {
        el.remove();
        if (style === null) icon.removeAttribute('style');
        else icon.setAttribute('style', style);
    }
    return rects;
};

/** The square an icon gives its glyph: its box less any padding, and the size it should be. */
const squareOf = (icon) => {
    const { left, right } = icon.getBoundingClientRect();
    const style = icon.ownerDocument.defaultView.getComputedStyle(icon);
    // A rotated or scaled icon is measured as drawn, and its padding is not.
    const drawnAt = icon.offsetWidth ? (right - left) / icon.offsetWidth : 1;
    return {
        left: left + parseFloat(style.paddingLeft) * drawnAt,
        right: right - parseFloat(style.paddingRight) * drawnAt,
        size: parseFloat(style.fontSize) * drawnAt,
    };
};

const middle = (rect) => (rect.left + rect.right) / 2;

/** How wide one icon's glyph is drawn, how far its middle is from `box`'s, and how much of it sticks out of `box`. */
export const glyphInBox = (icon, box) => {
    const [glyph] = drawnGlyphs([icon]);
    const frame = box.getBoundingClientRect();
    return {
        width: glyph.width,
        offCenter: Math.abs(middle(glyph) - middle(frame)),
        cut: Math.max(cutOff(icon, glyph), frame.left - glyph.left, glyph.right - frame.right),
    };
};

/**
 * How much of a glyph an element around it hides, where the icon's own square
 * is not hidden too: a row scrolled out of view or a label cut short hides the
 * square with the glyph, and that is the row's doing, not the icon's.
 */
function cutOff(icon, glyph) {
    const view = icon.ownerDocument.defaultView;
    const square = icon.getBoundingClientRect();
    let cut = 0;
    for (let el = icon; el; el = el.parentElement) {
        const style = view.getComputedStyle(el);
        if (style.overflowX !== 'visible' && style.display !== 'contents') {
            const edge = el.getBoundingClientRect();
            if (square.left >= edge.left - TOLERANCE && square.right <= edge.right + TOLERANCE) {
                cut = Math.max(cut, edge.left - glyph.left, glyph.right - edge.right);
            }
        }
        if (style.position === 'fixed') break;
    }
    return cut;
}

/** What a person presses. Its icon keeps its full size, as in an Icon button. */
const CONTROL = 'button, a, input, select, textarea, label, summary, [tabindex], [role="button"], [role="option"], [role="tab"], [role="radio"], [role="checkbox"], [role^="menuitem"]';

/** How far past the icon a mark reaches at most, in icon sizes: the 128 Avatar is a little over 5. */
const MARK_REACH = 6;

/** Whether an element paints a color behind its content. */
const isPainted = (style) => style.backgroundImage !== 'none' || !/^(?:transparent|rgba\(.*, 0\)|.*\/ 0\))$/.test(style.backgroundColor);

/**
 * The mark an icon sits in: the first painted element around it, when that is
 * about square, holds no words, is near the icon's size and neither is nor holds a control.
 * That is an Avatar, a Tile or a step's circle, and not a button, a card or a banner.
 */
function markOf(icon) {
    const { body, defaultView: view } = icon.ownerDocument;
    let ground = icon.parentElement;
    while (ground && ground !== body && !isPainted(view.getComputedStyle(ground))) ground = ground.parentElement;
    if (!ground || ground === body || ground.matches(CONTROL) || ground.querySelector(CONTROL) || ground.textContent.trim()) return null;
    const { width, height } = ground.getBoundingClientRect();
    const reach = parseFloat(view.getComputedStyle(icon).fontSize) * MARK_REACH;
    return Math.abs(width - height) <= 1 && width <= reach ? ground : null;
}

/** Whether a wide glyph would shrink here, asked of the stylesheet, so the icon a story happens to show does not matter. */
const shrinksToFit = (icon) => {
    const style = icon.getAttribute('style');
    const scaleAt = (fit) => {
        icon.style.setProperty('--plus-icon-fit', fit);
        return parseFloat(drawing(icon).scale);
    };
    // Half as large at half the fit, whatever size the part draws it at.
    const fits = scaleAt(0.5) === scaleAt(1) / 2;
    if (style === null) icon.removeAttribute('style');
    else icon.setAttribute('style', style);
    return fits;
};

const describe = (icon) => {
    const part = icon.parentElement?.closest('[class]');
    return `${[...icon.classList].join('.')} in ${part ? `.${[...part.classList].join('.')}` : 'the page'}`;
};

/**
 * One line for each icon under `root` whose glyph is cut off, or is drawn off the middle of the icon's square, or whose square is
 * squeezed, and for each on a mark that does not shrink a wide glyph.
 *
 * Two things pass. An icon beside words on a colored ground: a tag shrinks it and
 * a banner does not, and a measurement cannot tell them apart. And a round edge
 * that cuts a glyph's corner: the glyph's box has empty corners, so a box test
 * would name most icons in a circle, and reading pixels is too slow for every story.
 */
export const findBrokenIcons = (root) => {
    const icons = [...root.querySelectorAll(ICON_SELECTOR)].filter((icon) => icon.getClientRects().length > 0 && glyphOf(icon));
    const glyphs = drawnGlyphs(icons);
    return icons.flatMap((icon, i) => {
        const cut = cutOff(icon, glyphs[i]);
        const square = squareOf(icon);
        const off = middle(glyphs[i]) - middle(square);
        // A part may let the box hug a narrow glyph, so it need only hold the glyph or its size, whichever is less.
        const squeezed = Math.min(square.size, glyphs[i].width) - (square.right - square.left);
        return [
            ...(squeezed > TOLERANCE ? [`its square is squeezed by ${squeezed.toFixed(1)}px: ${describe(icon)}`] : []),
            ...(cut > TOLERANCE ? [`cut off by ${cut.toFixed(1)}px: ${describe(icon)}`] : []),
            ...(markOf(icon) && !shrinksToFit(icon) ? [`on a colored ground without icon-fit: ${describe(icon)}`] : []),
            ...(Math.abs(off) > TOLERANCE ? [`${Math.abs(off).toFixed(1)}px too far ${off > 0 ? 'right' : 'left'}: ${describe(icon)}`] : []),
        ];
    });
};

const warned = new WeakSet();

/** How often, and how far apart, a finding is read again while it keeps changing. */
const LOOKS = 20;
const BETWEEN_LOOKS_MS = 150;

/**
 * Storybook `afterEach`: a story fails when an icon in it, or in an overlay it opened, is not whole and centered.
 *
 * Without the icon fonts there is nothing to measure. Failing every story would
 * bury the cause, so each page says so once, and the Icon, Avatar and Tile stories
 * that need the fonts fail: a run without them is never green.
 */
export const assertIconsWhole = async ({ canvasElement }) => {
    const doc = canvasElement?.ownerDocument;
    if (!doc?.querySelector(ICON_SELECTOR)) return;
    if (!(await iconFonts(doc))) {
        if (!warned.has(doc)) console.warn('The Font Awesome fonts did not load, so no icon on this page was measured.');
        warned.add(doc);
        return;
    }
    const measure = () => [...new Set(findBrokenIcons(doc.body))];
    let broken = measure();
    // A story can end while a slide or a panel is still traveling, which cuts an icon for a moment. What is
    // wrong once the page holds still is wrong, so a finding counts when it reads the same twice in a row.
    for (let looks = 0; broken.length && looks < LOOKS; looks += 1) {
        await new Promise((resolve) => { setTimeout(resolve, BETWEEN_LOOKS_MS); });
        const now = measure();
        if (String(now) === String(broken)) break;
        broken = now;
    }
    if (broken.length) {
        throw new Error(`An icon's drawing is whole and centered in its square. Draw it with Icon, give it its full width, keep \`overflow: hidden\` off it, and give a colored ground \`icon-fit\` (the mixin in styles/_icon-glyph.scss, or the class \`plus-icon-fit\` beside inline styles):\n${broken.join('\n')}`);
    }
};
