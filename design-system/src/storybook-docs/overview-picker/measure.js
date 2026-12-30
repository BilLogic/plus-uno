/**
 * Where a story draws, in its frame's coordinates, so a picture can crop to it.
 * Only what paints counts (text, images, fields, fills, borders, shadows), and a
 * page-sized fill such as a Blanket or a page background does not.
 */
const DRAWN_TAGS = new Set(['svg', 'img', 'input', 'textarea', 'select', 'canvas', 'video', 'hr', 'progress']);
const CLEAR = /^(transparent|rgba\(.*,\s*0\))$/;
const SIDES = ['Top', 'Right', 'Bottom', 'Left'];

const hidden = (style) => style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0;

const paints = (style) => !CLEAR.test(style.backgroundColor)
    || style.backgroundImage !== 'none'
    || style.boxShadow !== 'none'
    || SIDES.some((side) => parseFloat(style[`border${side}Width`]) > 0 && !CLEAR.test(style[`border${side}Color`]));

/** An icon font draws with a `::before`, leaving no text node to find. */
const glyph = (view, node) => !['none', 'normal', '""', ''].includes(view.getComputedStyle(node, '::before').content);

export const contentBox = (doc, stageWidth, stageHeight) => {
    if (!doc?.body) return null;
    const view = doc.defaultView;
    const roots = [...doc.body.children].filter((node) => !/^(SCRIPT|STYLE)$/.test(node.tagName) && !String(node.className).startsWith('sb-') && node.id !== 'storybook-docs');
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    const add = (rect) => {
        // Anything of a pixel or two, or pushed off the page, is for screen readers.
        if (rect.width < 3 || rect.height < 3 || rect.right <= 0 || rect.bottom <= 0 || rect.left >= stageWidth) return;
        left = Math.min(left, Math.max(0, rect.left));
        top = Math.min(top, Math.max(0, rect.top));
        right = Math.max(right, Math.min(stageWidth, rect.right));
        bottom = Math.max(bottom, rect.bottom);
    };
    const visit = (node) => {
        const style = view.getComputedStyle(node);
        if (style.display === 'none' || Number(style.opacity) === 0 || style.clipPath === 'inset(50%)') return;
        const rect = node.getBoundingClientRect();
        const tag = node.tagName.toLowerCase();
        if (!hidden(style)) {
            if (DRAWN_TAGS.has(tag) || glyph(view, node)) add(rect);
            else if (paints(style) && !(rect.width >= stageWidth * 0.95 && rect.height >= stageHeight * 0.95)) add(rect);
            for (const child of node.childNodes) {
                if (child.nodeType === 3 && child.textContent.trim()) {
                    const range = doc.createRange();
                    range.selectNodeContents(child);
                    add(range.getBoundingClientRect());
                }
            }
        }
        if (tag !== 'svg') [...node.children].forEach(visit);
    };
    roots.forEach(visit);
    if (right <= left || bottom <= top) return null;
    return { x: left, y: top, width: right - left, height: Math.min(bottom, stageHeight * 3) - top };
};

/** The scale and offset that center `content` in `box`, enlarging a small part a little. */
const MAX_SCALE = 1.3;

export const fitTo = (content, box, pad, max = MAX_SCALE) => {
    if (!box.width || !box.height) return null;
    const scale = Math.min(max, (box.width - pad * 2) / content.width, (box.height - pad * 2) / content.height);
    return {
        scale,
        x: (box.width - content.width * scale) / 2 - content.x * scale,
        y: (box.height - content.height * scale) / 2 - content.y * scale,
    };
};
