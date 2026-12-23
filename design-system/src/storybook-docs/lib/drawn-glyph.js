/**
 * Where a Font Awesome glyph is drawn, and whether it is whole and centered.
 *
 * An icon's own box is a square and a wide glyph is drawn past it, so the
 * `<i>`'s rectangle says nothing about where the picture is. `::before` draws the
 * glyph and has no rectangle to ask for, so this stands a real element in for it
 * (the same character, size, scale and place) for one measurement, then takes it out.
 */

// docs-literal: a font has to be named with a size to be loaded; nothing is drawn at it.
const FONTS = ['900 1em "Font Awesome 7 Free"', '400 1em "Font Awesome 7 Free"', '400 1em "Font Awesome 7 Brands"'];
const ICONS = '.fa-solid, .fa-regular, .fa-brands, .fas, .far, .fab';

/** Half a pixel: what a browser's own rounding can add. */
const TOLERANCE = 0.5;

/** Loads the icon fonts; false when one cannot, since a glyph would then be some other font's. */
export const iconFonts = async (doc = document) => {
    const loaded = await Promise.all(FONTS.map((font) => doc.fonts.load(font).catch(() => [])));
    return loaded.every((faces) => faces.length > 0);
};

const drawing = (icon) => icon.ownerDocument.defaultView.getComputedStyle(icon, '::before');

/** The styles that make a stand-in draw what `::before` draws, where it draws it. */
export const standInStyle = (icon) => {
    const { fontSize, left, letterSpacing, lineHeight, position, scale, translate } = drawing(icon);
    return { font: 'inherit', fontSize, left, letterSpacing, lineHeight, position, scale, translate };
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
        icon.style.setProperty('--fa', '""');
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

const describe = (icon) => {
    const part = icon.parentElement?.closest('[class]');
    return `${[...icon.classList].join('.')} in ${part ? `.${[...part.classList].join('.')}` : 'the page'}`;
};

/** One line for each icon under `root` whose glyph is cut off, or is drawn off the middle of the icon's square, or whose square is squeezed. */
export const findBrokenIcons = (root) => {
    const icons = [...root.querySelectorAll(ICONS)].filter((icon) => icon.getClientRects().length > 0 && glyphOf(icon));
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
            ...(Math.abs(off) > TOLERANCE ? [`${Math.abs(off).toFixed(1)}px too far ${off > 0 ? 'right' : 'left'}: ${describe(icon)}`] : []),
        ];
    });
};

/** Storybook `afterEach`: a story fails when an icon in it, or in an overlay it opened, is not whole and centered. */
export const assertIconsWhole = async ({ canvasElement }) => {
    const doc = canvasElement?.ownerDocument;
    if (!doc || !doc.querySelector(ICONS) || !(await iconFonts(doc))) return;
    const broken = [...new Set(findBrokenIcons(doc.body))];
    if (broken.length) {
        throw new Error(`An icon's drawing is whole and centered in its square. Draw it with Icon, give it its full width, and keep \`overflow: hidden\` off it:\n${broken.join('\n')}`);
    }
};
