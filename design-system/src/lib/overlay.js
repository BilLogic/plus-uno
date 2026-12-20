import { cloneElement, createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { mergeProps } from '@ui-sdk/react/primitive';

/**
 * The shared overlay module: owns the portal container, the document-wide
 * stacked-overlay count for Modals, `useLayer` for ui-sdk floating layers,
 * Escape coordination across moved and unmigrated surfaces, and the two
 * product rules that hang off the Modal stack.
 *
 * - **Portal container.** `getOverlayPortalRoot()` is `document.body` itself
 *   (no dedicated wrapper, so tests and tools reading body's direct children
 *   see one child per open overlay). `overlayMountOf(fromNode)` mounts inside
 *   the nearest `.plus-modal-blanket` when opened from a Modal, else body.
 * - **Shared layer hook (`useLayer`).** `Popup`, `Tooltip`, and `Spotlight`
 *   all use `useLayer` for layer order (`beforetoggle` prevented so surfaces
 *   stay in the page's `--layer-*` stack until every overlay moves), placement,
 *   bounded docs previews, Escape coordination (`escapeIsTaken`), and keeping
 *   open while unmigrated child menus or listboxes are open.
 * - **A Modal never opens on another Modal.** `useOverlaySlot(active, onRefused)`
 *   refuses a second Modal while one is open, warns in dev, and calls `onRefused`.
 * - **Opening a Modal closes a floating sidebar.** `Frame` subscribes to
 *   `subscribeOverlays` and closes a peeking sidebar when the count leaves zero.
 * - **A Modal never dismisses what raised it.** `isPressInRaisedOverlay` and
 *   `isOverlayRaisedOver` keep an AI popup or Panel open under a Modal's Blanket.
 * - **Tooltip Escape.** `Tooltip` reports an accepted Escape through
 *   `reportTooltipEscape`; `useTooltipEscapeClaim` lets an enclosing layer
 *   (like a Section's inline detail) claim it before `Frame` closes a raised
 *   Sidebar or overlay Panel.
 *
 * The `--layer-*` scale stays in `ladder/_layers.scss` — this module
 * coordinates who uses the scale without duplicating its values in JS.
 */

let count = 0;
const listeners = new Set();
// Layers that take a Tooltip's Escape before the Frame: `useTooltipEscapeClaim`.
const escapeClaims = new Set();

const emit = (type, extra) => {
    const event = { type, count, ...extra };
    listeners.forEach((listener) => listener(event));
};

/**
 * Takes the Modal slot if it is free.
 * @returns {{ release: () => void } | null} null when a Modal is already open
 */
export function openOverlay() {
    if (count > 0) {
        if (process.env.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.warn('[overlay] A Modal never opens on another Modal: confirm inside the open one with a warning SectionMessage and the danger button. This one did not open.');
        }
        return null;
    }
    count += 1;
    emit('open');
    let released = false;
    return {
        release: () => {
            if (released) return;
            released = true;
            count -= 1;
            emit('close');
        },
    };
}

/** How many Modals are open: zero or one. */
export const openOverlayCount = () => count;

/**
 * A closed overlay could not hand focus back, because its trigger left the
 * page (a button in a floating sidebar the overlay closed). Whoever removed
 * the trigger puts focus somewhere sensible.
 */
export const reportFocusLost = () => emit('focus-lost');

/**
 * A Tooltip closed on Escape that nothing had handled before it. Why this is a
 * channel and not event propagation: "Tooltip Escape" in this module's header.
 *
 * @param {KeyboardEvent | null | undefined} keyEvent the Escape keydown
 */
export const reportTooltipEscape = (keyEvent) => {
    if (!keyEvent) return;
    // An open claiming layer around the trigger takes the press before anyone
    // hears the event; with layers nested, the innermost one wins.
    const target = keyEvent.target;
    const holders = [...escapeClaims].filter((claim) => claim.ref.current?.contains?.(target));
    const inner = holders.find((claim) => holders.every((other) => other.ref.current.contains(claim.ref.current)));
    if (inner) inner.onEscape(keyEvent);
    else emit('tooltip-escape', { keyEvent });
};

/**
 * Lets a layer that takes Escape through its own keydown handler (a Section's
 * inline detail) claim an Escape that only a Tooltip inside it handled. ui-sdk
 * stops that press at the Tooltip's trigger, so the layer's handler never
 * hears it. While `active`, a reported Escape from inside `ref`'s node goes to
 * `onEscape` and to nothing else; with layers nested, the innermost by DOM
 * containment takes it, whatever order they mounted in.
 *
 * @param {{ current: Element | null }} ref the layer's node
 * @param {boolean} active whether the layer is open and would take a plain Escape
 * @param {(keyEvent: KeyboardEvent) => void} onEscape what a plain Escape there does
 */
export function useTooltipEscapeClaim(ref, active, onEscape) {
    const latest = useRef(onEscape);
    latest.current = onEscape;
    useEffect(() => {
        if (!active) return undefined;
        const claim = { ref, onEscape: (keyEvent) => latest.current(keyEvent) };
        escapeClaims.add(claim);
        return () => { escapeClaims.delete(claim); };
    }, [ref, active]);
}

/**
 * Hears overlays open and close, a closed one that lost its trigger, and an
 * Escape that only closed a Tooltip (with its `keyEvent`).
 * @param {(event: { type: 'open' | 'close' | 'focus-lost' | 'tooltip-escape', count: number, keyEvent?: KeyboardEvent }) => void} listener
 * @returns {() => void} unsubscribe
 */
export function subscribeOverlays(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/**
 * The default mount point every overlay adapter asks for when it isn't
 * nested inside another open overlay: `document.body`, resolved through one
 * function instead of three separate `?? document.body` fallbacks (Popup,
 * Tooltip, the field-anchored popups). `null` without a `document` (SSR, or
 * `overlay.test.js`'s own non-DOM assertions).
 *
 * @returns {HTMLElement | null}
 */
export function getOverlayPortalRoot() {
    return typeof document === 'undefined' ? null : document.body;
}

/**
 * Where a trigger's floating surface mounts: the Blanket a Modal placed it in, or the shared portal root. The one rule
 * `popupMountOf` (Popup) and `popupLayerOf` (the field-anchored popups) both
 * resolve through, so there is one spelling of it rather than two copies of
 * `.closest('.plus-modal-blanket') ?? document.body`.
 *
 * @param {Element | null | undefined} fromNode a node inside the trigger
 * @returns {Element | null} `null` only without a `document` (SSR)
 */
export function overlayMountOf(fromNode) {
    return fromNode?.closest?.('.plus-modal-blanket') ?? getOverlayPortalRoot();
}

/** Compatibility for consumers that hold a trigger ref rather than its node. */
export function popupMountOf(triggerRef) {
    return overlayMountOf(triggerRef?.current);
}

const OverlayContainerContext = createContext(undefined);

const BOUNDED_COLLISION_AVOIDANCE = {
    side: 'none',
    align: 'shift',
    fallbackAxisSide: 'none',
};

/**
 * Confines floating overlays inside `children` to `container`, keeping their
 * requested side and bounding alignment shifts to `boundary` (defaults to `container`).
 * Used by inline docs canvases so open examples stay inside their own preview card
 * instead of portaling to `document.body` and flipping across prose at the viewport edge.
 */
export function OverlayContainer({ container, boundary = container, children }) {
    const value = useMemo(() => ({ container, boundary }), [container, boundary]);
    return createElement(OverlayContainerContext.Provider, { value }, children);
}

/**
 * Bounded portal and positioner props when inside an `OverlayContainer`,
 * yielding to an explicit `container` prop or a Modal Blanket ancestor.
 * Returns `null` in normal app and story rendering so real placement and collision rules stay untouched.
 *
 * @param {{ container?: Element | object, fromNode?: Element | null }} [options]
 * @returns {{ container: Element | null, collisionBoundary: Element | undefined, collisionAvoidance: object } | null}
 */
export function useBoundedOverlay({ container, fromNode } = {}) {
    const bounded = useContext(OverlayContainerContext);
    if (bounded === undefined || container !== undefined) return null;
    if (fromNode?.closest?.('.plus-modal-blanket')) return null;
    return {
        container: bounded.container,
        collisionBoundary: bounded.boundary ?? undefined,
        collisionAvoidance: BOUNDED_COLLISION_AVOIDANCE,
    };
}

/**
 * Takes the Modal slot while `active`. Opening tells any `subscribeOverlays` listener (`Frame`
 * closes a floating sidebar); a second Modal gets no slot and stays closed, calling
 * `onRefused` so its owner's state says closed too. The element that had
 * focus when the slot was taken is kept, so a trigger that left the page
 * (the sidebar `Frame` just closed) can be reported through
 * `reportFocusLost` once the overlay has finished closing.
 *
 * A layout effect, so the slot is taken before the first paint and the
 * overlay does not flash closed.
 *
 * @param {boolean} active
 * @param {() => void} [onRefused]
 * @returns {[boolean, React.MutableRefObject<Element | null>]} whether it has a slot, and its trigger
 */
export function useOverlaySlot(active, onRefused) {
    const [placed, setPlaced] = useState(false);
    const trigger = useRef(null);
    const refused = useRef(onRefused);
    refused.current = onRefused;
    useLayoutEffect(() => {
        if (!active) return undefined;
        trigger.current = typeof document === 'undefined' ? null : document.activeElement;
        const handle = openOverlay();
        if (!handle) {
            refused.current?.();
            return undefined;
        }
        setPlaced(true);
        return () => {
            handle.release();
            setPlaced(false);
        };
    }, [active]);
    return [placed, trigger];
}

/**
 * Whether a press landed inside a Modal that the surface owning
 * `ownerNode` sits outside of: the one case where an "outside press" is not a
 * dismissal. The AI popup and the Panel stay open under the Blanket of a
 * Modal they raised, so a click in that Modal must not close them. A surface
 * that is itself inside the Modal (a popup opened in a dialog) still closes
 * on a press elsewhere in that dialog.
 *
 * @param {EventTarget | null | undefined} target where the press landed
 * @param {Element | null | undefined} ownerNode the trigger or root of the surface asking
 * @returns {boolean}
 */
export function isPressInRaisedOverlay(target, ownerNode) {
    const blanket = target?.closest?.('.plus-modal-blanket');
    if (!blanket) return false;
    return !blanket.contains(ownerNode ?? null);
}

/**
 * Whether a Modal is open that the surface owning `ownerNode` sits
 * outside of. While one is, the surface is not dismissed by Escape (which
 * belongs to the Modal) or by focus moving into the Modal.
 *
 * @param {Element | null | undefined} ownerNode the trigger or root of the surface asking
 * @returns {boolean}
 */
export function isOverlayRaisedOver(ownerNode) {
    if (count === 0) return false;
    return !ownerNode?.closest?.('.plus-modal-blanket');
}

/** The offset in px when the token can't be read; matches `--popup-offset`. */
export const POPUP_OFFSET = 4;

/** The screen gap in px when the token can't be read; matches `--popup-gap-screen`. */
export const SCREEN_GAP = 8;

/** A length token's value in px, read from the document, or `fallback`. */
function readPx(name, fallback) {
    if (typeof window === 'undefined') return fallback;
    const raw = window.getComputedStyle(document.documentElement).getPropertyValue(name);
    const px = parseFloat(raw);
    return Number.isFinite(px) ? px : fallback;
}

/**
 * The offset token's value in px, read from the document.
 *
 * @returns {number}
 */
export function readPopupOffset() {
    return readPx('--popup-offset', POPUP_OFFSET);
}

/**
 * The screen gap token's value in px, read from the document.
 *
 * @returns {number}
 */
export function readScreenGap() {
    return readPx('--popup-gap-screen', SCREEN_GAP);
}

/** Placement vocabulary shared by the floating surfaces; only Popup accepts `auto`. */
export const FLOATING_PLACEMENTS = [
    'top', 'bottom', 'left', 'right',
    'top-start', 'top-end', 'bottom-start', 'bottom-end',
    'right-start', 'right-end', 'left-start', 'left-end',
];

export const POPUP_PLACEMENTS = ['auto', ...FLOATING_PLACEMENTS];

export function sideAlignOf(placement) {
    if (!placement || placement === 'auto') return { side: 'bottom', align: 'center' };
    const [side, align = 'center'] = placement.split('-');
    return { side, align };
}

const NON_BUTTON_TAGS = new Set(['div', 'span', 'a', 'p']);

/** Custom component triggers are assumed to render buttons; known non-button host tags opt out. */
export function isButtonLike(element) {
    return !(typeof element.type === 'string' && NON_BUTTON_TAGS.has(element.type));
}

const DISMISS_REASONS = new Set(['outside-press', 'escape-key', 'focus-out']);
const SUPPORTS_TOP_LAYER = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const BOUNDED_COLLISION_PADDING = -10000;

// Escape events that ui-sdk prevented before onOpenChange ran, but the layer
// kept itself open and let the press go to enclosing surfaces.
const letGoEscapes = new WeakSet();
// Open dismissible ui-sdk layers ({ owner, surface, takesFocus, close }) so Base UI document
// listeners that run ahead of ui-sdk know an inner layer will take Escape.
const openDismissibleLayers = new Set();
// Temporary registry for unmigrated DropdownMenu and AnchoredListboxSurface
// ({ owner, surface }) so moved layers stay open while a child menu or list
// is open in document.body. Remove when those parts move to ui-sdk.
const openLegacySurfaces = new Set();

// The trigger of the unmigrated menu or list that closed last, until the next
// press or key. Base UI hands focus back to it after a popup opened by a menu
// row already took focus. Remove with `useLegacySurface`.
let closedLegacyOwner = null;
const forgetClosedLegacyOwner = () => { closedLegacyOwner = null; };
const noteClosedLegacyOwner = (owner) => {
    closedLegacyOwner = owner;
    const doc = owner?.ownerDocument;
    doc?.addEventListener('pointerdown', forgetClosedLegacyOwner, { capture: true, once: true });
    doc?.addEventListener('keydown', forgetClosedLegacyOwner, { capture: true, once: true });
};

/**
 * Registers an unmigrated floating surface (DropdownMenu, AnchoredListboxSurface)
 * while open so moved ui-sdk layers do not treat presses or focus inside it as
 * outside. Remove when those parts move to ui-sdk.
 */
export function useLegacySurface(active, owner, surface) {
    const entryRef = useRef(null);
    const activeRef = useRef(active);
    activeRef.current = active;
    const ownerRef = useRef(owner);
    ownerRef.current = owner;

    const nodeRef = useRef(null);
    const sync = useCallback((node) => {
        nodeRef.current = node;
        if (entryRef.current) {
            openLegacySurfaces.delete(entryRef.current);
            entryRef.current = null;
        }
        if (activeRef.current && node) {
            const entry = { owner: ownerRef.current ?? null, surface: node };
            entryRef.current = entry;
            openLegacySurfaces.add(entry);
        }
    }, []);

    useLayoutEffect(() => {
        // The callback ref does not run again when a list reopens mid-exit, so its last node is used.
        sync(surface !== undefined ? surface : nodeRef.current);
        return () => {
            if (entryRef.current) {
                if (!activeRef.current) noteClosedLegacyOwner(entryRef.current.owner);
                openLegacySurfaces.delete(entryRef.current);
                entryRef.current = null;
            }
        };
    }, [active, owner, surface, sync]);

    return sync;
}

/** Open surfaces in `registry` opened from inside `root`, however deep. */
function collectChildSurfaces(root, registry) {
    if (!root || registry.size === 0) return [];
    const roots = [root];
    const found = [];
    let added = true;
    while (added) {
        added = false;
        for (const entry of registry) {
            if (!entry.surface || found.includes(entry.surface)) continue;
            if (roots.some((node) => node?.contains?.(entry.owner))) {
                found.push(entry.surface);
                roots.push(entry.surface);
                added = true;
            }
        }
    }
    return found;
}

const holds = (entry, target) => Boolean(entry.owner?.contains?.(target) || entry.surface?.contains(target));

/**
 * True when an Escape press belongs to a ui-sdk layer rather than to the Modal,
 * Panel or Sidebar asking: one already handled it (prevented and not let go),
 * one that is open holds focus, or one opened from inside `surface` is still
 * open. Pinned (`dismissible={false}`) layers never count.
 *
 * @param {KeyboardEvent | null | undefined} event
 * @param {Element | null | undefined} surface
 * @returns {boolean}
 */
export function escapeIsTaken(event, surface) {
    if (event?.defaultPrevented && !letGoEscapes.has(event)) return true;
    return [...openDismissibleLayers].some((entry) => (event?.target && holds(entry, event.target))
        || (surface && (surface.contains(entry.owner) || surface.contains(entry.surface))));
}

function resolveAnchorValue(anchor) {
    if (typeof anchor === 'function') return anchor();
    if (anchor && typeof anchor === 'object' && 'current' in anchor) return anchor.current;
    return anchor;
}

// Keeps a surface out of the browser's top layer, which would put it above every
// Modal. Passed as the capture handler: React hears `beforetoggle` on the element
// itself only when React set its `popover` attribute, and ui-sdk sets it by hand.
// Remove when Modal moves to ui-sdk.
const preventTopLayer = (event) => {
    if (event.newState === 'open' && event.target === event.currentTarget) event.preventDefault();
};

/**
 * Draws a PLUS element as a ui-sdk trigger: pass the result to the trigger
 * part's `render`. The element's own props win, handlers and refs all run, and
 * a `type` made for a button stays off a span, div or link. A handler of the
 * element's that calls `preventDefault()` keeps ui-sdk's own from running.
 *
 * @param {React.ReactElement} element
 * @param {object} [own] props that win over both; an attribute set to undefined here is left off
 */
export const renderTrigger = (element, own = {}) => (sdkProps) => {
    const theirs = { ...sdkProps };
    if (typeof element.type === 'string' && element.type !== 'button') delete theirs.type;
    for (const name of Object.keys(own)) if (name !== 'ref') delete theirs[name];
    return cloneElement(element, mergeProps(theirs, element.props, own));
};

const START_AT_REST = { below: false, alignOffset: 0 };

/**
 * The two placement rules ui-sdk does not have. A `left` or `right` surface
 * with room on neither side opens below instead, as on a phone (ui-sdk tries
 * only the opposite side). Inside an `OverlayContainer` the surface keeps its
 * side and slides along it to stay within `boundary` (ui-sdk knows only the
 * screen).
 */
function usePlacementFit({ open, side, align, anchor, surface, sideOffset, gap, boundary }) {
    const [fit, setFit] = useState(START_AT_REST);
    const beside = side === 'left' || side === 'right';
    useLayoutEffect(() => {
        // Kept while closing, so the surface leaves from where it was.
        if (!open || !surface || !anchor?.getBoundingClientRect) return undefined;
        const measure = () => {
            const box = anchor.getBoundingClientRect();
            const next = { ...START_AT_REST };
            if (boundary) {
                const room = boundary.getBoundingClientRect();
                const [start, end, size, from, to] = beside
                    ? [box.top, box.bottom, surface.offsetHeight, room.top, room.bottom]
                    : [box.left, box.right, surface.offsetWidth, room.left, room.right];
                const wanted = { start, end: end - size, center: (start + end - size) / 2 }[align];
                const kept = Math.max(from + gap, Math.min(wanted, to - gap - size));
                next.alignOffset = align === 'end' ? wanted - kept : kept - wanted;
            } else if (beside) {
                const room = Math.max(box.left, document.documentElement.clientWidth - box.right);
                next.below = surface.offsetWidth + sideOffset + gap > room;
            }
            setFit((prev) => (prev.below === next.below && prev.alignOffset === next.alignOffset ? prev : next));
        };
        measure();
        window.addEventListener('resize', measure);
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
        observer?.observe(surface);
        if (boundary) observer?.observe(boundary);
        return () => {
            window.removeEventListener('resize', measure);
            observer?.disconnect();
        };
    }, [open, beside, align, anchor, surface, sideOffset, gap, boundary]);
    return { side: beside && fit.below ? 'bottom' : side, alignOffset: fit.alignOffset };
}

/**
 * ui-sdk closes a layer whenever focus lands outside it. Focus that was not in
 * the layer has not left it, so a popup opened by code or beside another one
 * stays open.
 */
function focusLeftAnotherLayer(details, surface, owner) {
    if (details?.reason !== 'focus-out' || details.event?.type !== 'focusin') return false;
    const from = details.event.relatedTarget;
    return ![surface, owner,
        ...collectChildSurfaces(surface, openLegacySurfaces),
        ...collectChildSurfaces(surface, openDismissibleLayers),
    ].some((node) => from && node?.contains?.(from));
}

/**
 * A closed menu handing focus back to its trigger, when the popup one of its
 * rows opened already holds focus. Nobody left the popup, so it stays open and
 * gets its focus back: returns the node that had it.
 */
function takenByClosedMenu(details, surface) {
    if (details?.reason !== 'focus-out' || details.event?.type !== 'focusin') return null;
    const from = details.event.relatedTarget;
    if (!closedLegacyOwner?.contains(details.event.target) || !surface?.contains(from)) return null;
    return from;
}

/**
 * ui-sdk gives Escape to the layer opened last. With several popups open side
 * by side it belongs to the one that holds focus, so that one is found here.
 */
function focusedSibling(event, owner) {
    const target = event?.target;
    if (!target) return undefined;
    const entries = [...openDismissibleLayers].filter((entry) => entry.takesFocus && holds(entry, target));
    if (entries.some((entry) => entry.owner === owner || entry.surface?.contains(owner))) return undefined;
    return entries.at(-1);
}

/**
 * Shared floating layer hook for ui-sdk Popup, Tooltip, Spotlight, and later
 * movers. Returns `container`, `contentProps` for the ui-sdk content part, a
 * guarded `onOpenChange`, and `onDismissAttempt` for a root that can be pinned.
 * `takesFocus={false}` is for a layer focus never enters, such as a Tooltip.
 */
export function useLayer({
    placement,
    container,
    anchor,
    triggerNode,
    sideOffset: askedOffset,
    dismissible = true,
    takesFocus = true,
    layer,
    open = false,
    onOpenChange,
} = {}) {
    const gap = useMemo(() => (open ? readScreenGap() : SCREEN_GAP), [open]);
    const ownOffset = useMemo(() => (open ? readPopupOffset() : POPUP_OFFSET), [open]);
    const sideOffset = askedOffset ?? ownOffset;
    const [surfaceNode, setSurfaceNode] = useState(null);
    const surfaceRef = useRef(null);
    const setSurfaceRef = useCallback((node) => {
        surfaceRef.current = node;
        setSurfaceNode(node);
    }, []);

    const [anchorElement, setAnchorElement] = useState(() => resolveAnchorValue(anchor));
    useLayoutEffect(() => {
        const next = resolveAnchorValue(anchor);
        setAnchorElement((prev) => (prev === next ? prev : next));
    });

    const fromNode = triggerNode ?? (anchorElement?.nodeType ? anchorElement : null);
    const bounded = useBoundedOverlay({ container, fromNode });
    const explicitContainer = container && typeof container === 'object' && 'current' in container
        ? container.current
        : container;
    const resolvedContainer = bounded ? bounded.container : (explicitContainer ?? overlayMountOf(fromNode));

    const close = useRef(null);
    useEffect(() => {
        if (!open || !dismissible) return undefined;
        const entry = { owner: fromNode, surface: surfaceNode, takesFocus, close: (details) => close.current(false, details) };
        openDismissibleLayers.add(entry);
        return () => { openDismissibleLayers.delete(entry); };
    }, [open, dismissible, fromNode, surfaceNode, takesFocus]);

    const handleOpenChange = (next, details) => {
        const owner = fromNode;
        if (!next) {
            if (!dismissible && DISMISS_REASONS.has(details?.reason)) {
                if (details?.reason === 'escape-key' && details?.event) letGoEscapes.add(details.event);
                details?.cancel?.();
                return;
            }
            if (details?.reason === 'outside-press'
                && isPressInRaisedOverlay(details.event?.target, owner)) {
                details?.cancel?.();
                return;
            }
            if ((details?.reason === 'escape-key' || details?.reason === 'focus-out')
                && isOverlayRaisedOver(owner)) {
                if (details?.reason === 'escape-key' && details?.event) letGoEscapes.add(details.event);
                details?.cancel?.();
                return;
            }
            if (focusLeftAnotherLayer(details, surfaceRef.current, owner)) {
                details.cancel?.();
                return;
            }
            const held = takesFocus && takenByClosedMenu(details, surfaceRef.current);
            if (held) {
                details.cancel?.();
                held.focus({ preventScroll: true });
                return;
            }
            const focused = takesFocus && details?.reason === 'escape-key' && focusedSibling(details.event, owner);
            if (focused) {
                details.cancel?.();
                const passed = { ...details, reason: 'escape-key', event: details.event, canceled: false };
                passed.cancel = () => { passed.canceled = true; };
                focused.close(passed);
                return;
            }
            const childSurfaces = collectChildSurfaces(surfaceRef.current, openLegacySurfaces);
            if (childSurfaces.length > 0) {
                if (details?.reason === 'escape-key') {
                    if (details?.event) letGoEscapes.add(details.event);
                    details?.cancel?.();
                    return;
                }
                if (details?.reason === 'outside-press' || details?.reason === 'focus-out') {
                    const target = details.reason === 'focus-out'
                        ? (details.event?.type === 'focusout'
                            ? (details.event?.relatedTarget ?? document.activeElement)
                            : (details.event?.target ?? document.activeElement))
                        : details.event?.target;
                    if (target && childSurfaces.some((s) => s?.contains?.(target))) {
                        details?.cancel?.();
                        return;
                    }
                }
            }
        }
        onOpenChange?.(next, details);
        if (!next && details?.reason === 'escape-key') {
            if (details.canceled) {
                if (details.event) letGoEscapes.add(details.event);
            } else {
                details.event?.stopPropagation?.();
            }
        }
    };

    close.current = handleOpenChange;

    const { side, align } = sideAlignOf(placement);
    const fit = usePlacementFit({
        open,
        side,
        align,
        boundary: bounded?.collisionBoundary,
        anchor: anchorElement ?? triggerNode,
        surface: surfaceNode,
        sideOffset,
        gap,
    });

    // A pinned root refuses Escape before `onOpenChange` runs, but has already
    // prevented it, so the press is let go here for the Modal or Panel behind.
    const onDismissAttempt = ({ reason, event }) => {
        if (reason === 'escape-key' && event) letGoEscapes.add(event);
    };

    const contentProps = {
        ...fit,
        align,
        sideOffset,
        collisionPadding: bounded ? BOUNDED_COLLISION_PADDING : gap,
        ...(anchor !== undefined ? { anchor: anchorElement ?? undefined } : {}),
        container: resolvedContainer,
        onBeforeToggleCapture: preventTopLayer,
        ref: setSurfaceRef,
        // Where a browser has no top layer, ui-sdk sets a huge z-index inline unless one is there.
        ...(!SUPPORTS_TOP_LAYER && layer ? { style: { zIndex: `var(${layer})` } } : {}),
    };

    return {
        container: resolvedContainer,
        surfaceNode,
        contentProps,
        onOpenChange: handleOpenChange,
        onDismissAttempt,
    };
}

/**
 * Adapts a PLUS trigger to Base UI floating parts (used by DropdownMenu until
 * it moves to ui-sdk).
 */
export function useFloatingOverlay({
    trigger,
    triggerProps,
    placement,
    container,
    anchor,
    sideOffset = POPUP_OFFSET,
    collisionAvoidance,
    dismissible = true,
    open = false,
    surfaceNode,
    onOpenChange,
}) {
    const triggerNodeRef = useRef(null);
    const [triggerNode, setTriggerNode] = useState(null);
    const fromNode = trigger ? triggerNode : (anchor?.current ?? anchor ?? null);
    const bounded = useBoundedOverlay({ container, fromNode });
    const legacyRef = useLegacySurface(open, fromNode, surfaceNode);
    // Base UI reads ref containers after the trigger has committed, including
    // initially-open surfaces whose first render has no trigger node yet.
    const containerRef = useRef(null);
    containerRef.current = container ?? overlayMountOf(fromNode);
    const ownRef = trigger?.props?.ref;
    const captureTrigger = useCallback((node) => {
        triggerNodeRef.current = node;
        setTriggerNode(node);
        if (typeof ownRef === 'function') return ownRef(node);
        if (ownRef) ownRef.current = node;
    }, [ownRef]);
    const mergedTrigger = trigger ? cloneElement(trigger, { ...triggerProps, ref: captureTrigger }) : undefined;

    const handleOpenChange = (next, details) => {
        const owner = triggerNodeRef.current ?? fromNode;
        if (!next && !dismissible && DISMISS_REASONS.has(details?.reason)) {
            details?.cancel?.();
            return;
        }
        if (!next && details?.reason === 'outside-press'
            && isPressInRaisedOverlay(details.event?.target, owner)) {
            details?.cancel?.();
            return;
        }
        if (!next && (details?.reason === 'escape-key' || details?.reason === 'focus-out')
            && isOverlayRaisedOver(owner)) {
            details?.cancel?.();
            return;
        }
        onOpenChange?.(next, details);
    };

    return {
        triggerProps: { render: mergedTrigger, nativeButton: trigger ? isButtonLike(trigger) : undefined },
        surfaceRef: legacyRef,
        container: bounded ? bounded.container : containerRef,
        positionerProps: {
            ...sideAlignOf(placement),
            sideOffset,
            collisionPadding: SCREEN_GAP,
            collisionBoundary: bounded?.collisionBoundary,
            collisionAvoidance: bounded?.collisionAvoidance ?? collisionAvoidance,
        },
        onOpenChange: handleOpenChange,
    };
}
