import React from 'react';
import PropTypes from 'prop-types';
import { Source, Story } from '@storybook/addon-docs/blocks';

import { Tag } from '@/components';
import { MotionPreferenceContext } from '@/lib/motionPreference.jsx';
import { OverlayContainer } from '@/lib/overlay';
import { useFitScale } from './use-fit-scale.js';
import { TypeThumbContext } from './fit-stage.jsx';
import { PageView } from '../chrome/PageView.jsx';
import { ANATOMY_REGIONS, isOwnRegion } from './anatomy-regions.js';
import { HeroCard } from '../docs-landing/HeroCard.jsx';
import { typeStyle } from './type-style.js';

/**
 * The blocks a docs page is built from (Section first; Frame, Page, Form,
 * Modal, Panel and Popup copy it). Every picture on a docs page is a live
 * story of real PLUS components; these only frame and label it.
 *
 *   <TypeGrid>       the opening grid of a page's types
 *   <TypeCard>       one type: a live story, its name and one line
 *   <ScaledStory>    a live story laid out at a stage width, drawn to fit
 *   <LiveAnatomy>    a live story with numbered markers on its parts
 *   <PlannedTag>     marks a slot the container does not build yet
 *
 * The page model (`scripts/lib/docs-page.mjs`) reads each `TypeCard` as one
 * line, `- **Title.** line`, so the type grid reaches the generated agent file
 * as words.
 */

/**
 * A live story laid out at `width` and scaled to fit its box, its height
 * following the content. It is a picture: inert and hidden from assistive
 * technology, so the docs page gains no tab stops, headings or landmarks.
 * The story itself runs at full size in Storybook and its test run.
 */
export const ScaledStory = ({ width, live = false, children }) => {
    const [ref, scale] = useFitScale(width);
    const inner = React.useRef(null);
    const [height, setHeight] = React.useState(0);
    React.useLayoutEffect(() => {
        const el = inner.current;
        if (!el) return undefined;
        const read = () => setHeight(el.offsetHeight);
        read();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(read);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    return (
        // `docs-story` puts the picture's headings on Tocbot's ignore list, so "On this page" lists the page's own.
        <div ref={ref} className="docs-story not-prose sb-unstyled" inert={!live} aria-hidden={live ? undefined : 'true'} style={{ width: '100%', height: height * scale, flexShrink: 0, overflow: live && scale === 1 ? 'visible' : 'hidden' }}>
            <div ref={inner} style={{ width, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                {children}
            </div>
        </div>
    );
};

ScaledStory.propTypes = {
    /** The stage width the story lays out at: docs geometry, not a design value. */
    width: PropTypes.number.isRequired,
    live: PropTypes.bool,
    children: PropTypes.node,
};

/** Set by a `live` TypeGrid: its cards are the page's working examples, so nothing below repeats them. */
const LiveTypesContext = React.createContext(false);

/** A live card's code, behind the same "Show code" wording a canvas uses. The block draws only once it is open. */
const TypeSource = ({ of }) => {
    const [open, setOpen] = React.useState(false);
    return (
        <details className="sb-docs-type-card__source" onToggle={(event) => setOpen(event.currentTarget.open)} style={{ marginBlockStart: 'auto' }}>
            <summary style={{ ...typeStyle('body-sm'), color: 'var(--ds-link)', cursor: 'pointer' }}>Show code</summary>
            {open ? <Source of={of} /> : null}
        </details>
    );
};

TypeSource.propTypes = { of: PropTypes.any };

/** The stage a type card's story lays out at, so every card shows one scale; wide enough for a list beside its detail. */
const TYPE_STAGE = 1024;

/**
 * the opening grid of a page's types: two across, a Section group apart.
 * `live` draws the types as working examples in place, each with its code.
 * `wide` puts one type per row, for types that each show a whole screen, so
 * the screen draws at a size that reads.
 */
export const TypeGrid = ({ wide = false, live = false, children }) => (
    <LiveTypesContext.Provider value={live}>
        <div
            className="not-prose"
            style={{ display: 'grid', gridTemplateColumns: wide ? 'minmax(0, 1fr)' : `repeat(auto-fill, minmax(min(100%, ${live ? 'max(var(--card-min-width-md), 40%)' : 'var(--card-min-width-lg)'}), 1fr))`, gridAutoRows: live ? '1fr' : undefined, gap: 'var(--section-stack-md)' }}
        >
            {children}
        </div>
    </LiveTypesContext.Provider>
);

TypeGrid.propTypes = { wide: PropTypes.bool, live: PropTypes.bool, children: PropTypes.node };

const typeHref = (to) => (to.startsWith('#') ? to : `?path=/docs/${to}--docs`);

/** One type: its live story (or, with `hero`, a page's registry hero) on the raised card, then its name and one line. */
export const TypeCard = ({ of, thumb, hero, title, stage = TYPE_STAGE, to, thumbRatio, children }) => {
    const live = React.useContext(LiveTypesContext);
    // A live card is the example, so a same-page `to` is the card's own anchor rather than a link away.
    const anchor = live && to?.startsWith('#') ? to.slice(1) : undefined;
    const href = to && !anchor ? typeHref(to) : undefined;
    const ThumbTag = href ? 'a' : 'div';
    return (
        <figure
            id={anchor}
            className="sb-docs-type-card"
            style={{
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--card-stack-lg)',
                padding: 'var(--card-pad)',
                borderRadius: 'var(--card-radius)',
                background: 'var(--ds-surface-raised)',
                boxShadow: 'var(--ds-shadow-raised)',
            }}
        >
            {/* A fixed ratio crops the picture to one height, so cards that sit side by side match. */}
            <ThumbTag
                data-type-thumb
                href={href}
                tabIndex={href ? -1 : undefined}
                aria-hidden={href ? 'true' : undefined}
                style={{
                    ...(href ? { display: 'block', color: 'inherit', textDecoration: 'none', cursor: 'pointer' } : undefined),
                    ...(!hero && thumbRatio ? { aspectRatio: thumbRatio, overflow: 'hidden' } : undefined),
                }}
            >
                {hero ? (
                    <HeroCard page={hero} />
                ) : (
                    <TypeThumbContext.Provider value={true}>
                        <ScaledStory width={stage} live={live}>
                            {thumb ?? <Story of={of} inline />}
                        </ScaledStory>
                    </TypeThumbContext.Provider>
                )}
            </ThumbTag>
            <figcaption style={{ display: 'flex', flexDirection: 'column', gap: 'var(--card-stack-sm)' }}>
                <span style={{ ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>
                    {href ? <a className="sb-docs-type-card__link" href={href} style={{ color: 'var(--ds-link)', textDecoration: 'underline' }}>{title}</a> : title}
                </span>
                <span style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>{children}</span>
            </figcaption>
            {live && of ? <TypeSource of={of} /> : null}
        </figure>
    );
};

TypeCard.propTypes = {
    /** The type's story export. */
    of: PropTypes.any,
    /** A node drawn in place of the story, at the same stage. */
    thumb: PropTypes.node,
    /** A hero-registry page id: the card shows that page's hero, cropped from its stage, in place of a story. */
    hero: PropTypes.string,
    title: PropTypes.string.isRequired,
    /** The width the story lays out at, when the type needs more than the shared stage (a Frame docks its Sidebar from 1024 of its own width, inside the window's border). */
    stage: PropTypes.number,
    /** A same-page anchor (`#list`) or a docs id (`components-containers-frame`): the thumbnail and title link to that live example or page. */
    to: PropTypes.string,
    /** A CSS aspect ratio (`16 / 10`) that crops every thumbnail to one height. */
    thumbRatio: PropTypes.string,
    /** The one line: what the type is and when it fits. */
    children: PropTypes.node,
};

/**
 * A live story with a numbered marker on each part, the numbers matching the
 * Parts list beside it. Markers sit in a gutter outside the picture, each
 * level with its part and joined to the part's outline by a hairline, so no
 * marker covers content. A leader runs only through empty space: never across
 * text, an icon or another part's box. A part that is a table column puts its
 * marker over the column head, at the table's top edge, with a short leader into
 * the head cell and its box on the column's first body cell; a part with no clear
 * way in takes a marker on a corner (the top-left unless something sits under it) and no leader. When `live` is set, the story renders at full size and
 * stays interactive, with the markers as a non-interactive overlay; otherwise
 * the story is scaled to fit `width` while the markers read at one size.
 *
 * @param {object} props
 * @param {number} [props.width]  the stage width the story lays out at when scaled
 * @param {boolean} [props.live=false]  render at full size without inert scaling so controls remain interactive
 * @param {{selector: string, label: string, side?: 'start'|'top'|'end', at?: 'start'|'middle'|'end', outset?: number, outsetX?: number, widthOf?: string}[]} props.parts
 *   each part's CSS selector inside the story, in Parts-list order, and its
 *   name for the figure's accessible description. `side` picks the gutter
 *   (start by default; top puts the marker above the part with a short vertical
 *   leader; `at: end` drops it just outside the part's trailing edge and turns in); `at` picks where along the part the marker sits: level with it for
 *   start and end (its top by default), along its top edge for top.
 */
const MARKER = 24; // docs-literal: the marker's own size, --control-sm, in px for the layout math
const ELBOW = 8; // docs-literal: how far outside a part's edge an elbow leader drops, px for the layout math
const COLUMN_RISE = 6; // docs-literal: how far a column marker rides above the table's top edge, px for the layout math
const GUTTER = 'var(--control-lg)';
const OVER_PICTURE = 'var(--layer-blanket)'; // an outline shows over a Panel or other raised part of its picture
const OUTLINE_ROOM = 'var(--section-stack-sm)'; // room above and below the picture for an outline drawn outside its part

/**
 * Each marker's place, in Parts-list order. Top markers sit above their part,
 * `at` choosing where along its top edge, nudged apart from an earlier top
 * marker. A start or end marker takes a slot in its gutter: its centre stays
 * within its part's height (`at` picks where, the top by default), moves down
 * past any marker already in that gutter, and the leader along that line must
 * cross no other part or region (`blockers`). When the preferred gutter has no
 * slot that meets both, the other gutter is tried, so two parts on one row each
 * get a marker and a leader of their own. `markerTop` / `markerLeft` are the
 * marker's own corner in the figure box's coordinates.
 *
 * @param {{rect: object|null, part: object, blockers: object[]}[]} items  rects are in the figure box's coordinates
 * @param {number} boxWidth
 */
const placeMarkers = (items, boxWidth, zoom = 1) => {
    // Markers keep their size in a zoomed figure, so two of them need more of the picture's own px between their centers.
    const apart = MARKER / Math.min(zoom, 1);
    const taken = { start: [], end: [], top: [], column: [] };
    // The leaders already drawn in the gutters: a later part's element must not sit under one, or the leader would read as pointing at it.
    const lines = [];
    // A marker above the part with a leader straight down (`elbow`: down the part's trailing edge, then into it); null when a part or region above would sit in the leader's way.
    const above = ({ rect: r, blockers }, at, elbow, strict) => {
        // A part narrower than a marker takes the line down its own middle, or the line lands on its neighbor.
        let left = elbow ? r.left + r.width + ELBOW - MARKER / 2 : at === 'middle' || r.width < MARKER ? r.left + (r.width - MARKER) / 2 : r.left + MARKER / 2;
        taken.top.forEach((l) => { if (Math.abs(l - left) < MARKER * 1.5) left = l + MARKER * 1.5; });
        const x = left + MARKER / 2;
        if (strict && blockers.some((g) => g.top < r.top - 1 && g.bottom > 0 && g.left < x && g.right > x)) return null;
        taken.top.push(left);
        return { ...r, side: 'top', markerLeft: left, elbow };
    };
    // One part's marker on one of its elements: the marker, or null when no slot fits level with that element.
    const attempt = (candidate, part, strict, onlyPreferred, allowTop) => {
        const { rect: r, blockers } = candidate;
        if (strict && lines.some((l) => l.y > r.top + 1 && l.y < r.top + r.height - 1 && l.x1 < r.left + r.width - 1 && l.x2 > r.left + 1)) return null;
        let preferred = part.side === 'end' || part.side === 'top' ? part.side : 'start';
        const at = part.at;
        if (allowTop) return above(candidate, 'middle', false, true);
        if (preferred === 'top') {
            // `end` drops the leader in the strip just outside the part's trailing edge, then turns into the edge: the way down to a part that sits under another.
            // A leader that must cross a part or region above its own would read as pointing at that one: use a gutter instead.
            const placed = above(candidate, at, at === 'end', strict);
            if (placed) return placed;
            preferred = 'start';
        }
        // The marker's centre may sit anywhere from the part's top (a part shorter than a marker gives up the half-marker it would hang above) to its bottom.
        const low = r.height < MARKER ? r.top : r.top + MARKER / 2;
        const high = r.top + r.height;
        const wanted = at === 'end' ? Math.max(low, high - MARKER / 2) : at === 'middle' ? Math.max(low, r.top + r.height / 2) : low;
        const slot = (side) => {
            let center = wanted;
            taken[side].slice().sort((x, y) => x - y).forEach((t) => { if (Math.abs(t - center) < apart) center = t + apart; });
            const clear = !blockers.some((g) => {
                const level = g.bottom > center + 1 && g.top < center - 1;
                return side === 'start' ? level && g.left < r.left - 1 && g.right > 0 : level && g.right > r.left + r.width + 1 && g.left < boxWidth;
            });
            return { center, fits: center <= high + 0.5, clear };
        };
        const sides = onlyPreferred ? [preferred] : [preferred, preferred === 'start' ? 'end' : 'start'];
        const slots = sides.map(slot);
        const pick = slots.findIndex((x) => x.fits && x.clear);
        if (pick < 0 && strict) return null;
        // No gutter meets both: keep the clear leader over the free slot (a leader through a part misreads), the preferred gutter last.
        const chosen = pick >= 0 ? pick : slots.findIndex((x) => x.clear) >= 0 ? slots.findIndex((x) => x.clear) : 0;
        const side = sides[chosen];
        taken[side].push(slots[chosen].center);
        lines.push(side === 'start' ? { y: slots[chosen].center, x1: 0, x2: r.left } : { y: slots[chosen].center, x1: r.left + r.width, x2: boxWidth });
        return { ...r, side, markerTop: slots[chosen].center - MARKER / 2 };
    };
    // A table column: the marker straddles the table's top edge over the column head, a short leader drops into the head cell above its text, and the box stays on the column's first body cell. Nothing runs down the rows.
    const columnMarker = (candidate, head) => {
        let left = head.left + (head.right - head.left - MARKER) / 2;
        taken.column.slice().sort((x, y) => x - y).forEach((l) => { if (Math.abs(l - left) < MARKER + 4) left = l + MARKER + 4; });
        taken.column.push(left);
        const markerTop = head.top - MARKER / 2 - COLUMN_RISE;
        const leaderBottom = Math.min(head.top + MARKER / 2, head.textTop - 1);
        return { ...candidate.rect, side: 'column', markerLeft: left, markerTop, leaderX: Math.min(Math.max(left + MARKER / 2, head.left + 1), head.right - 1), leaderTop: markerTop + MARKER, leaderHeight: Math.max(leaderBottom - (markerTop + MARKER), 0) };
    };
    // No clear way in: the marker on a corner of the part, a quarter of it over the box edge, with no leader. The top-left corner unless something else sits under the marker there, then the first corner that is clear.
    const corner = ({ rect: r, blockers }) => {
        // The four corners, then the middle of each trailing edge: a short part (a caption) has room beside it where a corner would sit on the line above or below.
        const options = [[0, 0], [1, 0], [0, 1], [1, 1], [1, 0.5], [0, 0.5]].map(([x, y]) => ({
            // Beside an edge the marker overlaps it by a pixel, so it touches the part without covering its text.
            left: r.left + x * r.width - (y === 0.5 ? (x ? 1 : MARKER - 1) : x ? MARKER * 0.25 : MARKER * 0.75),
            top: r.top + y * r.height - (y === 0.5 ? MARKER / 2 : y ? MARKER * 0.25 : MARKER * 0.75),
        }));
        // How much text the marker would sit over, by area: a corner that clips a sliver of a line beats one that covers a word.
        const covered = (o) => blockers.filter((g) => !(g.left <= r.left && g.right >= r.left + r.width && g.top <= r.top && g.bottom >= r.top + r.height)
            && g.left < o.left + MARKER && g.right > o.left && g.top < o.top + MARKER && g.bottom > o.top)
            .reduce((sum, g) => sum + (Math.min(g.right, o.left + MARKER) - Math.max(g.left, o.left)) * (Math.min(g.bottom, o.top + MARKER) - Math.max(g.top, o.top)), 0);
        const best = options.reduce((a, o) => (covered(o) < covered(a) ? o : a));
        return { ...r, side: 'corner', markerLeft: best.left, markerTop: best.top };
    };
    // A selector may name several elements (a cell in every row): each part takes the first one whose marker fits, so parts that share a row land on neighbouring rows instead of stacking markers level with the wrong one.
    return items.map(({ candidates, part, head }) => {
        if (!candidates.length) return null;
        if (head) return columnMarker(candidates[0], head);
        // The gutter the part asks for first, down its elements; only then the other gutter.
        for (const onlyPreferred of [true, false]) {
            for (const candidate of candidates) {
                const placed = attempt(candidate, part, true, onlyPreferred);
                if (placed) return placed;
            }
        }
        // Both gutters full down every element: a marker above the part, when nothing sits between it and the top.
        for (const candidate of candidates) {
            const placed = attempt(candidate, part, true, false, true);
            if (placed) return placed;
        }
        return corner(candidates[0]);
    });
};

/**
 * The zoom a `scrollable` figure draws at in a docs column narrower than it
 * needs (its stage and both gutters): a picture cut off at the column's edge
 * hides parts, so there the whole figure shrinks to fit. It is CSS `zoom`, not
 * a transform, so the story still lays out at its own width. A story's own
 * canvas keeps 1.
 */
const useDocsZoom = (width, scrollable) => {
    const ref = React.useRef(null);
    const [zoom, setZoom] = React.useState(1);
    React.useLayoutEffect(() => {
        const el = ref.current;
        if (!scrollable || !width || !el || !el.closest('.sbdocs')) return undefined;
        const read = () => {
            const figure = el.querySelector('figure');
            const gutter = parseFloat(getComputedStyle(figure).paddingLeft) || 0;
            setZoom(el.clientWidth > 0 ? Math.min(1, el.clientWidth / (width + 2 * gutter)) : 1);
        };
        read();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(read);
        observer.observe(el);
        return () => observer.disconnect();
    }, [width, scrollable]);
    return [ref, zoom];
};

export const LiveAnatomy = ({ width, live = false, scrollable = false, parts, title, children }) => {
    const [outer, docsZoom] = useDocsZoom(width, scrollable);
    const box = React.useRef(null);
    // The figure's box as state, so an overlay mounted open (a menu held open) re-reads its container once the box exists.
    const [boxEl, setBoxEl] = React.useState(null);
    const holdBox = React.useCallback((el) => {
        box.current = el;
        setBoxEl(el);
    }, []);
    const [marks, setMarks] = React.useState([]);
    const [boxWidth, setBoxWidth] = React.useState(0);
    // The room above the figure for a marker over its top edge, and how often the reads have asked for it. Giving the room moves the figure under a popup that has not moved yet, which can clip the part that asked; taken back and given again without end, that freezes the page, so the third ask keeps it.
    const [topRoom, setTopRoom] = React.useState(false);
    const topAsks = React.useRef({ count: 0, last: false });
    React.useLayoutEffect(() => {
        const root = box.current;
        if (!root) return undefined;
        const read = () => {
            const origin = root.getBoundingClientRect();
            const zoom = root.offsetWidth > 0 && origin.width > 0 ? origin.width / root.offsetWidth : 1;
            const localWidth = origin.width / zoom;
            setBoxWidth(localWidth);
            const regions = [...root.querySelectorAll(ANATOMY_REGIONS)];
            const local = (g) => ({
                top: (g.top - origin.top) / zoom,
                bottom: (g.bottom - origin.top) / zoom,
                left: (g.left - origin.left) / zoom,
                right: (g.right - origin.left) / zoom,
            });
            // What of an element shows: its box cut to every scrolling or clipping ancestor and to the figure, so a table wider than its canvas is outlined to the canvas edge and a hidden or off-canvas node names nothing.
            const shown = (el) => {
                if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ visibilityProperty: true })) return null;
                let g = el.getBoundingClientRect();
                const cut = (c) => {
                    g = { top: Math.max(g.top, c.top), bottom: Math.min(g.bottom, c.bottom), left: Math.max(g.left, c.left), right: Math.min(g.right, c.right) };
                };
                for (let up = el.parentElement; up && up !== root; up = up.parentElement) {
                    const style = getComputedStyle(up);
                    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') cut(up.getBoundingClientRect());
                }
                cut(origin);
                return g.right - g.left > 0.5 && g.bottom - g.top > 0.5 ? g : null;
            };
            const found = parts.map((part) => [...root.querySelectorAll(part.selector)].map((el) => ({ el, g: shown(el) })).filter((c) => c.g));
            // Every run of text a leader must not strike through, with the element it belongs to.
            const texts = [];
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                const holder = node.parentElement;
                if (!node.nodeValue.trim() || !holder || holder.closest('[data-anatomy-marker]') || !shown(holder)) continue;
                const range = document.createRange();
                range.selectNodeContents(node);
                [...range.getClientRects()].filter((g) => g.width > 0.5 && g.height > 0.5).forEach((g) => texts.push({ holder, g: local(g) }));
            }
            // Icons and images are ink too: a leader across one reads as joined to it.
            root.querySelectorAll('svg, img, i[class*="fa-"]').forEach((icon) => {
                const g = !icon.closest('[data-anatomy-marker]') && shown(icon);
                if (g) texts.push({ holder: icon, g: local(g) });
            });
            // A part that is a table column (its elements sit in one cell of several rows) takes its head cell.
            const headOf = (list) => {
                const cells = list.map(({ el }) => el.closest('td, [role="cell"], [role="gridcell"]'));
                if (list.length < 2 || cells.some((c) => !c) || new Set(cells.map((c) => c.closest('tr, [role="row"]'))).size < 2) return null;
                const table = cells[0].closest('table, [role="table"], [role="grid"]');
                const row = cells[0].parentElement;
                const heads = table ? [...table.querySelectorAll('thead th, [role="columnheader"]')] : [];
                const head = heads[[...row.children].indexOf(cells[0])];
                const shownHead = head && shown(head);
                if (!shownHead) return null;
                const own = texts.filter((t) => head.contains(t.holder));
                const l = local(shownHead);
                return { ...l, textTop: own.length ? Math.min(...own.map((t) => t.g.top)) : l.bottom };
            };
            const placed = parts.map((part, i) => {
                // A leader must cross no region it does not label (the Sidebar, the AI Panel) and no other part, unless that part holds this one or sits inside it.
                const others = [...regions, ...parts.flatMap((other, j) => (j === i || other.holds || !found[j].length ? [] : [found[j][0].el]))];
                const candidates = found[i].map(({ el, g }) => {
                    const blockers = [
                        ...others.filter((o) => !isOwnRegion(o, el)).map((o) => local(o.getBoundingClientRect())),
                        ...texts.filter((t) => !el.contains(t.holder)).map((t) => t.g),
                    ];
                    const l = local(g);
                    // The outline: the part's box, `outset` px clear of it, taking its sides from `widthOf` when parts should share one width.
                    const sides = part.widthOf ? local(root.querySelector(part.widthOf).getBoundingClientRect()) : l;
                    const out = part.outset ?? 0;
                    const outX = part.outsetX ?? out;
                    return { rect: { top: l.top - out, left: sides.left - outX, width: sides.right - sides.left + 2 * outX, height: l.bottom - l.top + 2 * out }, blockers };
                });
                return { part, candidates, head: headOf(found[i]) };
            });
            const next = placeMarkers(placed, localWidth, docsZoom);
            setMarks(next);
            const asks = topAsks.current;
            const ask = next.some((m) => m?.side === 'top' || m?.markerTop < 0);
            if (ask && !asks.last) asks.count += 1;
            asks.last = ask;
            setTopRoom(ask || asks.count > 2);
        };
        read();
        root.addEventListener('animationend', read);
        root.addEventListener('transitionend', read);
        if (typeof ResizeObserver === 'undefined') {
            return () => {
                root.removeEventListener('animationend', read);
                root.removeEventListener('transitionend', read);
            };
        }
        const observer = new ResizeObserver(read);
        observer.observe(root);
        root.querySelectorAll('*').forEach((el) => observer.observe(el));
        // A layer that mounts or is placed after the first read (a Popup floating into its stage) moves a part: read again.
        const mutations = typeof MutationObserver === 'undefined' ? null : new MutationObserver(read);
        mutations?.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
        return () => {
            root.removeEventListener('animationend', read);
            root.removeEventListener('transitionend', read);
            observer.disconnect();
            mutations?.disconnect();
        };
    }, [parts, docsZoom]);
    const figure = (
        <figure
            data-anatomy-figure=""
            role={live ? undefined : 'img'}
            aria-label={`${title}: ${parts.map((p, i) => `${i + 1}, ${p.label}`).join('; ')}`}
            className="not-prose"
            style={{
                margin: 0,
                position: 'relative',
                isolation: 'isolate',
                ...(scrollable && width ? { inlineSize: `calc(${width}px + 2 * ${GUTTER})`, boxSizing: 'border-box' } : undefined),
                paddingInline: GUTTER,
                // An outline draws just outside its part: room for it at the figure's own edges, which a scroll box would cut.
                paddingBlockEnd: OUTLINE_ROOM,
                paddingBlockStart: parts.some((p) => p.side === 'top') || topRoom ? GUTTER : OUTLINE_ROOM,
            }}
        >
            <div ref={holdBox} style={{ position: 'relative' }}>
                {/* Anatomy figures render with reduced motion. */}
                <MotionPreferenceContext.Provider value={true}>
                    {/* An open menu or popup renders inside the figure, so its parts have elements to mark. */}
                    <OverlayContainer container={boxEl}>
                    {live && (!width || scrollable) ? (
                        <div className="docs-story not-prose sb-unstyled" style={{ width: width ?? '100%' }}>
                            {children}
                        </div>
                    ) : (
                        <ScaledStory width={width} live={live}>{children}</ScaledStory>
                    )}
                    </OverlayContainer>
                </MotionPreferenceContext.Provider>
                {marks.map((m, i) => m && (
                    <React.Fragment key={parts[i].selector}>
                        <span
                            aria-hidden="true"
                            data-anatomy-box={i + 1}
                            data-anatomy-outline={i + 1}
                            style={{
                                position: 'absolute',
                                top: m.top,
                                left: m.left,
                                width: m.width,
                                height: m.height,
                                outline: 'var(--border-width-default) dashed var(--ds-border-brand)',
                                borderRadius: 'var(--radius-sm)',
                                pointerEvents: 'none',
                                zIndex: OVER_PICTURE,
                            }}
                        />
                        <span
                            aria-hidden="true"
                            data-anatomy-leader={i + 1}
                            data-anatomy-column={m.side === 'column' ? '' : undefined}
                            data-anatomy-corner={m.side === 'corner' ? '' : undefined}
                            style={{
                                position: 'absolute',
                                pointerEvents: 'none',
                                zIndex: OVER_PICTURE,
                                ...(m.side === 'column'
                                    ? {
                                        left: m.leaderX,
                                        top: m.leaderTop,
                                        width: 0,
                                        height: m.leaderHeight,
                                        borderLeft: 'var(--border-width-default) dashed var(--ds-border-brand)',
                                    }
                                    : m.side === 'corner'
                                    ? { left: m.left, top: m.top, width: 0, height: 0 }
                                    : m.side === 'top'
                                    ? {
                                        left: m.elbow ? m.left + m.width : m.markerLeft + MARKER / 2,
                                        top: `calc(-1 * (${GUTTER} - ${MARKER}px) / 2)`,
                                        width: m.elbow ? ELBOW : 0,
                                        height: `calc(${m.top + (m.elbow ? MARKER / 2 : 0)}px + (${GUTTER} - ${MARKER}px) / 2)`,
                                        ...(m.elbow
                                            ? { borderRight: 'var(--border-width-default) dashed var(--ds-border-brand)', borderBottom: 'var(--border-width-default) dashed var(--ds-border-brand)' }
                                            : { borderLeft: 'var(--border-width-default) dashed var(--ds-border-brand)' }),
                                    }
                                    : {
                                        top: m.markerTop + MARKER / 2,
                                        height: 0,
                                        borderTop: 'var(--border-width-default) dashed var(--ds-border-brand)',
                                        ...(m.side === 'end'
                                            ? { left: m.left + m.width, width: Math.max(boxWidth - m.left - m.width, 0) }
                                            : { right: boxWidth - m.left, width: Math.max(m.left, 0) }),
                                    }),
                            }}
                        />
                        <span
                            aria-hidden="true"
                            data-anatomy-marker={i + 1}
                            style={{
                                position: 'absolute',
                                pointerEvents: 'none',
                                zIndex: OVER_PICTURE,
                                ...(m.side === 'top' ? { top: `calc(-1 * (${GUTTER} + ${MARKER}px) / 2)`, left: m.markerLeft } : { top: m.markerTop }),
                                ...(m.side === 'top' ? {} : m.side === 'column' || m.side === 'corner' ? { left: m.markerLeft } : m.side === 'end' ? { left: `calc(${boxWidth}px + (${GUTTER} - ${MARKER}px) / 2)` } : { left: `calc(-1 * (${GUTTER} + ${MARKER}px) / 2)` }),
                                width: 'var(--control-sm)',
                                height: 'var(--control-sm)',
                                display: 'grid',
                                placeItems: 'center',
                                borderRadius: 'var(--radius-full)',
                                // A zoomed figure shrinks its picture, not its markers.
                                transform: docsZoom < 1 ? `scale(${1 / docsZoom})` : undefined,
                                background: 'var(--ds-background-brand-bold)',
                                color: 'var(--ds-text-inverse)',
                                ...typeStyle('body-sm'),
                                fontWeight: 'var(--type-weight-medium)',
                            }}
                        >
                            {i + 1}
                        </span>
                    </React.Fragment>
                ))}
            </div>
        </figure>
    );
    return scrollable ? <div ref={outer} style={{ overflowX: 'auto' }}><div style={docsZoom < 1 ? { zoom: docsZoom } : undefined}>{figure}</div></div> : figure;
};

LiveAnatomy.propTypes = {
    /** The width the Part is designed at: it lays out at this width and scales down to fit the figure, so no part reflows narrower or is cut off. */
    width: PropTypes.number,
    live: PropTypes.bool,
    /** Lay the figure out at its width and scroll it, never scale it: a container anatomy renders at scale 1. A docs column narrower than that zooms it to fit. */
    scrollable: PropTypes.bool,
    parts: PropTypes.arrayOf(PropTypes.shape({
        selector: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        side: PropTypes.oneOf(['start', 'top', 'end']),
        at: PropTypes.oneOf(['start', 'middle', 'end']),
    })).isRequired,
    /** What the figure shows, read before its numbered parts. */
    title: PropTypes.string.isRequired,
    children: PropTypes.node,
};

/** Marks a slot or prop the container does not build yet, in a Code tab's Slots table. */
export const PlannedTag = () => <Tag text="Planned" color="gray" />;

/**
 * A browser window around a live example: a title bar with the window's
 * controls and the address, over a body of fixed height that the example
 * fills. The Frame's types sit in one, so the reader sees the app in a window
 * and not a bare rectangle. Chrome only; it paints with `--ds-*` tokens.
 */
const BrowserWindowBox = ({ address, height, fill, children }) => (
    <div
        className="not-prose"
        style={{
            blockSize: fill ? '100%' : undefined,
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            border: 'var(--border-width-default) solid var(--ds-border)',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            // The body is the Page's surface: a window that holds a Frame shows the Frame's own sunken fill.
            background: 'var(--ds-surface)',
        }}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--grid-gutter)', background: 'var(--ds-surface-sunken)', padding: 'var(--pad-y-lg) var(--pad-x-lg)', borderBottom: 'var(--border-width-default) solid var(--ds-border)' }}>
            <span aria-hidden="true" style={{ display: 'flex', gap: 'var(--inline-md)' }}>
                {[0, 1, 2].map((i) => (
                    <span key={i} style={{ inlineSize: 'var(--icon-sm)', blockSize: 'var(--icon-sm)', borderRadius: 'var(--radius-full)', background: 'var(--ds-background-neutral)' }} />
                ))}
            </span>
            <span style={{ flex: '1 1 auto', padding: 'var(--pad-x-xs) var(--pad-x-lg)', borderRadius: 'var(--radius-full)', background: 'var(--ds-surface)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                {address}
            </span>
        </div>
        <div style={{ blockSize: fill ? undefined : height, flex: fill ? '1 1 0' : undefined, minBlockSize: 0, position: 'relative', overflow: 'hidden' }}>{children}</div>
    </div>
);

/**
 * The window as a page view: a window wider than its column gets the view
 * control; inside a browser frame or another view it renders bare. A `fill`
 * window sits in a box that sizes it, so it stays unwrapped.
 */
export const BrowserWindow = ({ address = 'app.plus.org', height, fill = false, children }) => {
    const box = <BrowserWindowBox address={address} height={height} fill={fill}>{children}</BrowserWindowBox>;
    return fill ? box : <PageView mode="auto">{box}</PageView>;
};

BrowserWindow.propTypes = {
    /** The address in the bar. */
    address: PropTypes.string,
    /** The body's height: docs geometry, in px. Not needed with `fill`. */
    height: PropTypes.number,
    /** Fill the box the window sits in, the body taking what the bar leaves. */
    fill: PropTypes.bool,
    children: PropTypes.node,
};
