import { expect, waitFor } from 'storybook/test';
import { ANATOMY_REGIONS, isOwnRegion } from './anatomy-regions.js';

/**
 * The anatomy figures' play assertions, shared by every container page: each
 * marker's part exists and the marker sits beside it, and no leader line runs
 * through a part other than its own. `parts` is the same list the figure's
 * `LiveAnatomy` reads.
 */

const rect = (el) => el.getBoundingClientRect();

/** No two markers touch: every part has its own marker, each in a slot of its own. */
export const markersShareNoSpace = async (canvasElement, parts) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-anatomy-marker]'), 'a marker for each part').toHaveLength(parts.length));
    const boxes = [...canvasElement.querySelectorAll('[data-anatomy-marker]')].map(rect);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b, j) => {
        const touch = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        expect(touch, `markers ${i + 1} (${parts[i].label}) and ${i + j + 2} (${parts[i + j + 1].label}) share no space`).toBe(false);
    }));
};

/** Every marker's part exists and the marker sits level with it (above it for a top marker): its center within the part's top and bottom. No two markers touch. */
export const markersLevelWithParts = async (canvasElement, parts) => {
    await markersShareNoSpace(canvasElement, parts);
    parts.forEach(({ selector, label, side }, i) => {
        const target = canvasElement.querySelector(selector);
        expect(target, `${label}: its element exists`).not.toBeNull();
        const marker = canvasElement.querySelector(`[data-anatomy-marker="${i + 1}"]`);
        const box = rect(target);
        if (side === 'top') {
            expect(rect(marker).bottom, `marker ${i + 1} (${label}) sits above its part`).toBeLessThanOrEqual(box.top);
            // The line drops onto its own part, or at most just outside its edge (an outline drawn clear of it, or an elbow's start).
            const x = rect(canvasElement.querySelector(`[data-anatomy-leader="${i + 1}"]`)).left;
            expect(x, `leader ${i + 1} (${label}) lands on its part`).toBeGreaterThanOrEqual(box.left - 8);
            expect(x, `leader ${i + 1} (${label}) lands on its part`).toBeLessThanOrEqual(box.right + 8);
            return;
        }
        // No clear way in: the marker sits on a corner of its part, with no gutter and no leader.
        if (canvasElement.querySelector(`[data-anatomy-leader="${i + 1}"]`)?.hasAttribute('data-anatomy-corner')) {
            const m = rect(marker);
            const cx = m.left + m.width / 2;
            const cy = m.top + m.height / 2;
            expect(m.right > box.left && m.left < box.right && m.bottom > box.top && m.top < box.bottom && (cx < box.left + 1 || cx > box.right - 1 || cy < box.top + 1 || cy > box.bottom - 1), `marker ${i + 1} (${label}) sits on a corner of its part`).toBe(true);
            return;
        }
        // In a gutter, over no content: clear of the picture's box on one side.
        const picture = rect(marker.offsetParent);
        expect(rect(marker).right <= picture.left + 1 || rect(marker).left >= picture.right - 1, `marker ${i + 1} (${label}) sits in a gutter, over no content`).toBe(true);
        const middle = rect(marker).top + rect(marker).height / 2;
        expect(middle, `marker ${i + 1} (${label}) sits level with its part`).toBeGreaterThanOrEqual(box.top - 1);
        expect(middle, `marker ${i + 1} (${label}) sits level with its part`).toBeLessThanOrEqual(box.bottom + 1);
    });
};

/**
 * No leader line passes through a part other than its own: the line's box against every other part's box, ignoring a 1px touch.
 * A part flagged `holds` contains the others (a Blanket around its Modal), so a leader crossing it is not a crossing.
 */
export const leadersCrossNoOtherPart = (canvasElement, parts) => {
    parts.forEach(({ label }, i) => {
        const leader = canvasElement.querySelector(`[data-anatomy-leader="${i + 1}"]`);
        expect(leader, `${label}: its leader exists`).not.toBeNull();
        const line = rect(leader);
        parts.forEach((other, j) => {
            if (j === i || other.holds) return;
            const box = rect(canvasElement.querySelector(other.selector));
            const inside = line.right > box.left + 1 && line.left < box.right - 1 && line.bottom > box.top + 1 && line.top < box.bottom - 1;
            expect(inside, `leader ${i + 1} (${label}) does not cross ${other.label}`).toBe(false);
        });
        // Nor a Sidebar or Panel the leader does not label.
        const target = canvasElement.querySelector(parts[i].selector);
        canvasElement.querySelectorAll(ANATOMY_REGIONS).forEach((region) => {
            if (!target || isOwnRegion(region, target)) return;
            const box = rect(region);
            const inside = line.right > box.left + 1 && line.left < box.right - 1 && line.bottom > box.top + 1 && line.top < box.bottom - 1;
            expect(inside, `leader ${i + 1} (${label}) does not cross the ${region.className.split(' ')[0]}`).toBe(false);
        });
    });
};

/**
 * The story's root sits inside its canvas with equal insets on both sides: a stage wider than the canvas
 * runs past the right edge and leaves a lopsided inset.
 */
export const fitsCanvas = (canvasElement) => {
    const root = canvasElement.firstElementChild;
    expect(root, 'the story has a root').not.toBeNull();
    const box = rect(canvasElement);
    const r = rect(root);
    expect(r.left, 'the story starts inside its canvas').toBeGreaterThanOrEqual(box.left - 0.5);
    expect(r.right, 'the story ends inside its canvas').toBeLessThanOrEqual(box.right + 0.5);
    expect(Math.abs((r.left - box.left) - (box.right - r.right)), 'equal insets on both sides').toBeLessThanOrEqual(1);
};

/** Every run of text inside `root` that is not a marker's number, and every icon: its text and the box it fills. */
const textBoxes = (root) => {
    const boxes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const holder = node.parentElement;
        if (!node.nodeValue.trim() || !holder || holder.closest('[data-anatomy-marker]')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5).forEach((r) => boxes.push({ text: node.nodeValue.trim(), r }));
    }
    // Icons and images count as ink too.
    root.querySelectorAll('svg, img, i[class*="fa-"]').forEach((icon) => {
        const r = rect(icon);
        if (!icon.closest('[data-anatomy-marker]') && r.width > 0.5 && r.height > 0.5) boxes.push({ text: icon.getAttribute('aria-label') ?? icon.className?.baseVal ?? icon.className ?? 'an icon', r });
    });
    return boxes;
};

/** The drawn segments of a leader: each dashed border it has, as a box. */
const leaderSegments = (leader) => {
    const r = rect(leader);
    const style = getComputedStyle(leader);
    const has = (side) => style[`border${side}Style`] !== 'none' && parseFloat(style[`border${side}Width`]) > 0;
    const w = (side) => parseFloat(style[`border${side}Width`]);
    const segments = [];
    if (has('Top')) segments.push({ left: r.left, right: r.right, top: r.top, bottom: r.top + w('Top') });
    if (has('Bottom')) segments.push({ left: r.left, right: r.right, top: r.bottom - w('Bottom'), bottom: r.bottom });
    if (has('Left')) segments.push({ left: r.left, right: r.left + w('Left'), top: r.top, bottom: r.bottom });
    if (has('Right')) segments.push({ left: r.right - w('Right'), right: r.right, top: r.top, bottom: r.bottom });
    return segments;
};

/**
 * A Part page's Anatomy figure holds every part whole: each part has a marker and an element its selector names, and
 * that element is drawn inside the figure's canvas, so the figure edge cuts no part and no part is left unmarked.
 */
export const anatomyPartsAreWhole = async (canvasElement, parts) => {
    const figure = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"] figure');
    expect(figure, 'the Anatomy figure exists').not.toBeNull();
    await waitFor(() => expect(figure.querySelectorAll('[data-anatomy-marker]'), 'a marker for each part').toHaveLength(parts.length));
    const canvas = rect(figure.querySelector('[data-anatomy-marker]').offsetParent);
    parts.forEach(({ selector, label }, i) => {
        const elements = [...figure.querySelectorAll(selector)];
        expect(elements.length, `${i + 1} (${label}): its element exists in the figure`).toBeGreaterThan(0);
        const whole = elements.map(rect).some((r) => r.width > 0 && r.left >= canvas.left - 1 && r.right <= canvas.right + 1);
        expect(whole, `${i + 1} (${label}): its element is not clipped by the figure edge`).toBe(true);
    });
};

/**
 * A Part page's Anatomy figure, read as drawn: every part has a dashed box, each box sits inside the picture's own
 * box (a part wider than its canvas is clipped to it, never outlined past it) on an element its selector names, each
 * marker is level with (or above) its box, no part is clipped by the figure's edge, and no leader crosses another part's box or runs through a line of text.
 */
export const anatomyFigureIsSound = async (canvasElement, parts) => {
    const figure = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"] figure');
    expect(figure, 'the Anatomy figure exists').not.toBeNull();
    await waitFor(() => expect(figure.querySelectorAll('[data-anatomy-marker]'), 'a marker for each part').toHaveLength(parts.length));
    await anatomyPartsAreWhole(canvasElement, parts);
    // The figure redraws its boxes a render after a menu floats into place. One pass reads everything at once, and
    // runs again until the boxes have caught up; a figure that stays wrong still fails.
    await waitFor(() => {
        const canvas = rect(figure.querySelector('[data-anatomy-marker]').offsetParent);
        const boxes = parts.map((_, i) => figure.querySelector(`[data-anatomy-box="${i + 1}"]`));
        const texts = textBoxes(figure);
        parts.forEach(({ selector, label, side, holds }, i) => {
            const n = i + 1;
            const box = boxes[i];
            expect(box, `${n} (${label}): its box exists`).not.toBeNull();
            const b = rect(box);
            expect(b.width > 0 && b.height > 0, `${n} (${label}): its box is not empty`).toBe(true);
            expect(b.left, `${n} (${label}): box starts inside the canvas`).toBeGreaterThanOrEqual(canvas.left - 1);
            expect(b.right, `${n} (${label}): box ends inside the canvas`).toBeLessThanOrEqual(canvas.right + 1);
            expect(b.top, `${n} (${label}): box starts inside the canvas`).toBeGreaterThanOrEqual(canvas.top - 1);
            expect(b.bottom, `${n} (${label}): box ends inside the canvas`).toBeLessThanOrEqual(canvas.bottom + 1);
            const named = [...figure.querySelectorAll(selector)].map(rect).some((r) => (
                r.left - 1.5 <= b.left && r.top - 1.5 <= b.top && r.right + 1.5 >= b.right && r.bottom + 1.5 >= b.bottom
            ));
            expect(named, `${n} (${label}): its box sits on an element its selector names`).toBe(true);
            const marker = rect(figure.querySelector(`[data-anatomy-marker="${n}"]`));
            // A table column's marker sits over its head, above the first body cell its box is on.
            const drawn = figure.querySelector(`[data-anatomy-leader="${n}"]`);
            if (drawn.hasAttribute('data-anatomy-corner')) {
                // No clear way in: the marker sits on a corner of the part, over its box edge.
                const cx = marker.left + marker.width / 2;
                const cy = marker.top + marker.height / 2;
                const touches = marker.right > b.left && marker.left < b.right && marker.bottom > b.top && marker.top < b.bottom && (cx < b.left + 1 || cx > b.right - 1 || cy < b.top + 1 || cy > b.bottom - 1);
                expect(touches, `${n} (${label}): marker sits on a corner of its part`).toBe(true);
            } else if (side === 'top' || drawn.hasAttribute('data-anatomy-column')) {
                expect(marker.bottom, `${n} (${label}): marker sits above its part`).toBeLessThanOrEqual(b.top + 1);
            } else {
                const middle = marker.top + marker.height / 2;
                expect(middle, `${n} (${label}): marker is level with its part`).toBeGreaterThanOrEqual(b.top - 1);
                expect(middle, `${n} (${label}): marker is level with its part`).toBeLessThanOrEqual(b.bottom + 1);
            }
            const leaderEl = figure.querySelector(`[data-anatomy-leader="${n}"]`);
            const leader = rect(leaderEl);
            // A leader runs through empty space: no segment of it touches a run of text, so no text reads as struck through.
            leaderSegments(leaderEl).forEach((seg) => texts.forEach(({ text, r: t }) => {
                const strikes = seg.right > t.left + 1 && seg.left < t.right - 1 && seg.bottom > t.top + 1 && seg.top < t.bottom - 1;
                expect(strikes, `leader ${n} (${label}) does not run through the text "${text}"`).toBe(false);
            }));
            parts.forEach((other, j) => {
                if (j === i || other.holds || holds || leaderEl.hasAttribute('data-anatomy-column')) return;
                const o = rect(boxes[j]);
                const crosses = leader.right > o.left + 1 && leader.left < o.right - 1 && leader.bottom > o.top + 1 && leader.top < o.bottom - 1;
                expect(crosses, `leader ${n} (${label}) does not cross ${j + 1} (${other.label})`).toBe(false);
            });
        });
    });
};
