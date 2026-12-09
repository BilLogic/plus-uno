import { cloneElement, createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';

/**
 * The shared overlay module (B4): the one place that owns the portal
 * container floating UI mounts into, the document-wide stacked-overlay count,
 * and the two product rules that hang off it.
 *
 * - **Portal container.** `getOverlayPortalRoot()` is the one place every
 *   adapter asks where to mount when it isn't nested inside an open overlay:
 *   `Popup` (`popupMountOf`), `Tooltip`, and the field-anchored popups —
 *   Dropdown, Select, the date pickers, TagInput, TreeSelect, Cascader
 *   (`popupLayerOf`) — all resolve through it instead of each picking
 *   `document.body` on its own. It answers with `document.body` itself, not a
 *   dedicated wrapper: an always-present wrapper would turn `document.body`'s
 *   children from "one per open overlay" into "one, ever," which the
 *   contract-test harness (and anything else that reads body's direct
 *   children to find a portaled node) depends on. `Flag` is the one adapter
 *   with no portal or stack entry: it draws from `--layer-flag`, the
 *   top of the scale in `design-system/src/tokens/ladder/_layers.scss`, so it layers
 *   above a modal wherever its `FlagGroup` is placed.
 * - **A Modal never opens on another Modal.** A confirm Modal may open over a
 *   Panel, a Popup or a multi-step task, a Modal brings its own Blanket, a Panel has none; a Modal that
 *   needs a confirm holds it inside itself (a warning SectionMessage and the
 *   danger button). `useOverlaySlot(active, onRefused)` refuses a Modal while
 *   one is open: it does not open, development builds warn, and the caller's
 *   `onRefused` runs so its owner's state says closed. `Modal` is the only
 *   participant: a Panel floats and takes no slot, and Base UI owns Escape
 *   and focus return for `Popup` and `Tooltip` (one Tooltip exception below).
 * - **Opening a Modal closes a floating sidebar.** `Frame` subscribes and
 *   closes a peeking sidebar when the count leaves zero. A module-level count
 *   rather than a React context, because a Modal does not have to sit under the
 *   frame in the tree, and a page should not have to thread a callback from
 *   the frame to it.
 *
 * - **A Modal never dismisses what raised it.** The Panel and the AI popup
 *   stay open under a Modal's Blanket. The Panel is excluded in `Frame` by
 *   the open count; a popup is a Base UI popover that hears a press in the
 *   Modal as "outside", so it asks `isPressInRaisedOverlay` and keeps
 *   itself open when the press landed in a Modal it sits outside.
 * - **An Escape that only a Tooltip handled still closes the raised Sidebar
 *   or the overlay Panel.** A Tooltip opens on focus or hover, not because
 *   the user asked for it, so it must not cost a floating or peeking Sidebar,
 *   or a Panel over the Page, an extra press. Base UI stops a Tooltip's
 *   Escape at its trigger, so nothing around it hears it; `Tooltip` reports
 *   it through `reportTooltipEscape`, and the press does what a plain Escape
 *   from that trigger would. In order: a layer around the trigger that takes
 *   Escape through its own keydown handler (a Section's inline detail)
 *   claims it with `useTooltipEscapeClaim`, the innermost first; unclaimed
 *   and from inside the Frame, `Frame` closes the overlay Panel for a press
 *   inside it, else a raised Sidebar, else the overlay Panel. A docked Panel
 *   stays, and a press from a popup or Modal drawn outside the Frame is that
 *   surface's to keep. Base UI's `allowPropagation()` was tried
 *   instead and does not fit: the Escape then reaches the Sidebar or Panel
 *   already marked handled, which the Frame reads as a control's (a menu, a
 *   field) and keeps it open, and every other Escape listener on the page
 *   would start hearing Tooltip presses. ADR-037 records it.
 *
 * The `--layer-*` scale itself stays in `ladder/_layers.scss` — this module
 * coordinates who uses the scale, it does not duplicate its values in JS.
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
 * channel and not Base UI's propagation: "An Escape that only a Tooltip
 * handled" in this module's header.
 *
 * @param {KeyboardEvent | null | undefined} keyEvent the Escape keydown
 */
export const reportTooltipEscape = (keyEvent) => {
    if (!keyEvent || keyEvent.defaultPrevented) return;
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
 * inline detail) claim an Escape that only a Tooltip inside it handled. Base UI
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

/**
 * Adapts a PLUS trigger to Base UI floating parts. Components keep their own
 * open state, labels and trigger behavior; mounting, positioning and Modal
 * dismissal protection belong here. An anchor serves triggerless Popups.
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
    onOpenChange,
}) {
    const triggerNodeRef = useRef(null);
    const [triggerNode, setTriggerNode] = useState(null);
    const fromNode = trigger ? triggerNode : (anchor?.current ?? anchor ?? null);
    const bounded = useBoundedOverlay({ container, fromNode });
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
