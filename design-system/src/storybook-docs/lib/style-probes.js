/**
 * Probes for story `play:` functions that assert computed styles.
 *
 * A story that checks a color checks it against the token it should resolve
 * to, read through a probe element, so a wrong mapping fails in the browser
 * rather than in review. Contrast ratios are not computed here; they belong
 * to the one contrast helper, not to a second copy.
 */

/** A computed length as a number of pixels. */
export const px = (value) => parseFloat(value);

/**
 * What `value` computes to as `property` (a camelCase style name), read
 * through a throwaway element inside `host`, so tokens resolve in the
 * story's own cascade. `extra` sets any other styles the probe needs first.
 * Read it before a `waitFor`, never inside: `waitFor` looks again after every
 * change to the page, and this one adds an element, so it would never stop.
 */
export const probe = (host, property, value, extra = {}) => {
    const el = document.createElement('span');
    Object.assign(el.style, extra);
    el.style[property] = value;
    host.appendChild(el);
    const computed = getComputedStyle(el)[property];
    el.remove();
    return computed;
};

/** What a token resolves to as a computed color, read through a probe. */
export const tokenColor = (host, token) => probe(host, 'backgroundColor', `var(${token})`);

/**
 * What a length token resolves to, in pixels, read through a probe. It reads
 * the layout width of a block span, so it is reliable for plain length tokens
 * on story canvases only.
 */
export const tokenLength = (host, token) => px(probe(host, 'width', `var(${token})`, { display: 'block' }));

/**
 * How much of a bar its fill covers across, from 0 to 1, read from their boxes,
 * so it holds however the fill gets there and in either direction. 0 with no fill.
 */
export const coveredShare = (bar, fill) => {
    if (!fill) return 0;
    const track = bar.getBoundingClientRect();
    const box = fill.getBoundingClientRect();
    return Math.max(0, Math.min(track.right, box.right) - Math.max(track.left, box.left)) / track.width;
};

/**
 * What a `box-shadow` value resolves to once computed, read through a probe, so
 * a story compares a shadow against its token (`var(--ds-shadow-raised)`) or
 * a composition of tokens, never against a hand-typed copy of the numbers.
 */
export const computedShadow = (host, value) => probe(host, 'boxShadow', value);

/** The alpha channel of a computed color; 1 when it has none. */
export const alpha = (color) => {
    const parts = color.match(/[\d.]+/g).map(Number);
    return parts.length === 4 ? parts[3] : 1;
};

/**
 * The label font of a resting (non-menu) tag, read from one built with the
 * same block and spacing modifier inside `host`, so a menu tag that picks up
 * the button's font fails against it. `block` is the tag's BEM block, such as
 * `plus-status`; `spacing` is `default` or `spacious`.
 */
export const restingLabelFont = (host, block, spacing) => {
    const doc = host.ownerDocument;
    const tag = doc.createElement('span');
    tag.className = `${block} ${block}--neutral ${block}--${spacing}`;
    const label = doc.createElement('span');
    label.className = `${block}__label`;
    label.textContent = 'Plain';
    tag.appendChild(label);
    host.appendChild(tag);
    const { fontSize, lineHeight, fontFamily, fontWeight } = doc.defaultView.getComputedStyle(label);
    tag.remove();
    return { fontSize, lineHeight, fontFamily, fontWeight };
};

/**
 * Nothing covers the element: the point at its center hits it or something
 * inside it. An element off the screen has no such point and reads as covered.
 */
export const onTop = (el) => {
    const box = el.getBoundingClientRect();
    const hit = el.ownerDocument.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return Boolean(hit) && (el === hit || el.contains(hit));
};
