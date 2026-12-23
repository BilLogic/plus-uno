import { composite, contrast, parseColor } from '../../lib/tokens.mjs';

/**
 * WCAG contrast between two COMPUTED colors, for story `play:` functions.
 *
 * A test util, not shipped code: no shipped component imports it. It is a
 * thin adapter over `design-system/src/lib/tokens.mjs`, the same luminance
 * `check:text-contrast`, `check:button-contrast` and `check:focus-ring` fail
 * the build on — so the ratio a story asserts on a rendered pixel and the ratio
 * a check asserts on a token are computed by one function.
 *
 * Both arguments are what `getComputedStyle` returns (`rgb(…)` / `rgba(…)`).
 * A translucent foreground is laid over the background before measuring,
 * which is how it paints.
 *
 * @param {string} foreground
 * @param {string} background  must be opaque
 * @returns {number}
 */
export function contrastRatio(foreground, background) {
    const { front, back } = flatten(foreground, background);
    return contrast(front, back);
}

/**
 * A translucent COMPUTED color laid over an opaque one, as the opaque
 * `rgb(…)` it paints — the ground a border or text next to a tinted fill
 * actually sits on.
 *
 * @param {string} color
 * @param {string} background  must be opaque
 * @returns {string}
 */
export function paintedOver(color, background) {
    const { r, g, b } = flatten(color, background).front;
    return `rgb(${r}, ${g}, ${b})`;
}

/**
 * The color painted behind an element: the first opaque background around it.
 *
 * @param {Element} element
 * @returns {string}
 */
export function pageBehind(element) {
    for (let el = element.parentElement; el; el = el.parentElement) {
        const { backgroundColor } = getComputedStyle(el);
        if (parseColor(backgroundColor)?.a === 1) return backgroundColor;
    }
    throw new Error('nothing opaque behind the element');
}

/**
 * How a progress part reads: its track against the page, so what is left shows,
 * and its fill against its track, so what is done shows.
 *
 * @param {Element} element  the bar, ring or pill
 * @param {string} track  the track's computed color
 * @param {string} fill  the fill's computed color
 * @returns {{ trackOnPage: number, fillOnTrack: number }}
 */
export function progressContrast(element, track, fill) {
    const page = pageBehind(element);
    return { trackOnPage: contrastRatio(track, page), fillOnTrack: contrastRatio(fill, paintedOver(track, page)) };
}

/** The faintest a track may be: quiet, and still seen in light and dark. */
export const TRACK_ON_PAGE = 1.3;

/** Both colors parsed, the front one laid over the (opaque) back one. */
function flatten(color, background) {
    const back = parseColor(background);
    const front = parseColor(color);
    if (!back || !front) throw new Error(`cannot read ${color} on ${background}`);
    return { front: front.a < 1 ? composite(front, back) : front, back };
}
