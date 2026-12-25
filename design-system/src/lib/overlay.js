import { cloneElement, createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, useLayoutEffect } from 'react';
import { mergeProps } from '@ui-sdk/react/primitive';
import { isComposing } from '@ui-sdk/core';
import { ClosedAreaContext } from './closedArea';
import { useOpenUnlessDisabled } from './disabled';

/**
 * The shared overlay module: owns the portal container, the document-wide
 * stacked-overlay count for Modals, `useLayer` for ui-sdk floating layers,
 * Escape coordination between ui-sdk layers and the surfaces the Frame hosts
 * (its floating Sidebar and Panel area), and the two product rules that hang off the Modal stack.
 *
 * - **Portal container.** `getOverlayPortalRoot()` is `document.body` itself
 *   (no dedicated wrapper, so tests and tools reading body's direct children
 *   see one child per open overlay). `overlayMountOf(fromNode)` mounts inside
 *   the Modal's Blanket or the Flag group it was opened from, else body.
 * - **Shared layer hook (`useLayer`).** `Popup`, `Tooltip`, `Spotlight` and
 *   `DropdownMenu` use `useLayer` for placement, bounded docs previews,
 *   Escape coordination (`escapeIsTaken`), and keeping open while a child
 *   listbox is open.
 * - **A disabled trigger closes what it opened.** `useLayer({ disabled })` closes the layer, keeps
 *   focus near the trigger if it was there, and leaves it closed when the trigger is enabled again.
 * - **Order is ui-sdk's.** Popups, Modals, the full-screen AI chat and Flags open in the browser's
 *   top layer: the last one opened is on top, and Flags stay above them all. A floating Panel, a
 *   raised Sidebar and an in-place Modal are ui-sdk's `inline`: parts of the page on the
 *   `--layer-*` scale, under everything in the top layer. So is a surface given a `container`.
 * - **Nothing else opens while an agent's question is up.** It waits, and opens once the question
 *   is answered (`useHeldOpen`). Only a Flag, and what opens from it, shows at once.
 * - **One press outside closes one layer.** What is open over a Modal, a Panel or a raised Sidebar
 *   goes first, and the next press closes that (`isPressSpent`).
 * - **A Modal never opens on another Modal.** `useOverlaySlot(active, onRefused)`
 *   refuses a second Modal while one is open, warns in dev, and calls `onRefused`.
 *   A question about a control in the open Modal is a step inside it
 *   (`showModalStep`), so there is only ever one Modal and one Blanket.
 * - **Opening a Modal closes a floating sidebar.** `Frame` subscribes to
 *   `subscribeOverlays` and closes a peeking sidebar when the count leaves zero.
 * - **A Modal never dismisses what raised it.** ui-sdk already keeps a press in
 *   a Modal from what is behind it. `isOverlayRaisedOver` does the same for
 *   Escape and for focus moving into the Modal. A popup or a Flag over
 *   the Modal keeps its Escape while it holds focus.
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
 * @param {{ keepsSidebar?: boolean }} [options] `keepsSidebar` leaves a floating Sidebar open
 * @returns {{ release: () => void } | null} null when a Modal is already open
 */
export function openOverlay({ keepsSidebar = false } = {}) {
    if (count > 0) {
        // An agent's question, which keeps the Sidebar, asks again in the Modal that is open.
        if (process.env.NODE_ENV !== 'production' && !keepsSidebar) {
            // eslint-disable-next-line no-console
            console.warn('[overlay] A Modal never opens on another Modal: confirm inside the open one with a warning SectionMessage and the danger button. This one did not open.');
        }
        return null;
    }
    count += 1;
    // A floating Sidebar closes on 'open'.
    emit(keepsSidebar ? 'open-beside' : 'open');
    let released = false;
    return {
        release: () => {
            if (released) return;
            released = true;
            count -= 1;
            emit(keepsSidebar ? 'close-beside' : 'close');
        },
    };
}

/** How many Modals are open: zero or one. */
export const openOverlayCount = () => count;

// Surfaces a person is in the middle of: menus, popups, floating Panels and Sidebars.
// A Tooltip, a docked Panel and an AI chat docked in it are not.
const openSurfaces = new Set();

/** Counts a surface as open for `isAnythingOpen` while `isOpen`. An in-place Modal and an AI chat over the page call it, since they take no Modal slot. `coversPage` says what is under it can't be used. */
export function useOpenSurface(isOpen, node, coversPage = false) {
    useEffect(() => {
        if (!isOpen) return undefined;
        const surface = { node, coversPage };
        openSurfaces.add(surface);
        return () => { openSurfaces.delete(surface); };
    }, [isOpen, node, coversPage]);
}

/** Whether a Modal, menu, popup, floating Panel or floating Sidebar is open anywhere on the page, other than the Panel `except`. */
export const isAnythingOpen = (except) => count > 0 || [...openSurfaces].some(({ node }) => !except || node !== except);

/** Whether a Modal is over the page, or an AI chat as a popup or full screen. */
export const isPageCovered = () => count > 0 || [...openSurfaces].some(({ coversPage }) => coversPage);

// The agent's question that is up: its panel, when the Modal it is asked in opened, and whether that Modal is in place.
let question = null;
const questionListeners = new Set();
const setQuestion = (next) => {
    question = next;
    questionListeners.forEach((listener) => listener());
};
const onQuestion = (listener) => {
    questionListeners.add(listener);
    return () => questionListeners.delete(listener);
};
let openings = 0;

/**
 * Whether a surface is open. While an agent's question is up nothing else opens:
 * it waits, and opens once the question is answered. What was already open under
 * the question stays. What was open over it stays mounted, with what a person
 * typed in it, and is hidden. What opens from the question itself or from a Flag
 * never waits.
 *
 * @param {boolean} open what the caller asks for
 * @param {{ owner?: Element | null, surface?: Element | null, inline?: boolean }} [options] the control it opens from, the element to hide, and whether it is part of the page rather than in the top layer
 * @returns {[boolean, React.MutableRefObject<number>, () => boolean]} whether to show it, its place in the order things opened, for `useQuestion`, and whether it is hidden right now
 */
export function useHeldOpen(open, { owner, surface, inline = false } = {}) {
    const openedAt = useRef(0);
    const waitsFor = (asking) => {
        if (!asking) return false;
        const isUnder = openedAt.current > 0 && (inline || (!asking.inPlace && openedAt.current <= asking.openedAt));
        // A step hides the Modal's own content, so what opens from there is not part of the question.
        const isFree = owner?.closest?.('.plus-flag-container') || (owner && asking.panel.contains(owner) && !owner.closest('[hidden]'));
        return !isUnder && !isFree;
    };
    const waits = waitsFor(useSyncExternalStore(onQuestion, () => question, () => null));
    const shown = open && (openedAt.current > 0 || !waits);
    if (!shown) openedAt.current = 0;
    else if (!openedAt.current) openedAt.current = ++openings;
    const isHidden = useRef(null);
    isHidden.current = () => shown && waitsFor(question);
    useLayoutEffect(() => {
        if (!shown || !surface) return undefined;
        // At once, not on the next render: the answer gives focus back to a control that may be in here.
        let focused = null;
        let panel = null;
        const update = () => {
            const at = document.activeElement;
            if (!isHidden.current()) {
                // Focus goes back where it was in here, after the question has given it back, unless the person went elsewhere.
                const was = focused;
                if (was && (at === document.body || panel.contains(at))) queueMicrotask(() => {
                    was.focus({ preventScroll: true });
                    // It may have gone while it was hidden.
                    if (!surface.contains(document.activeElement)) surface.focus({ preventScroll: true });
                });
                focused = null;
            } else if (!surface.hasAttribute('data-waits')) {
                focused = surface.contains(at) ? at : null;
                panel = question.panel;
            }
            surface.toggleAttribute('data-waits', isHidden.current());
        };
        update();
        return onQuestion(update);
    }, [shown, surface]);
    return [shown, openedAt, () => isHidden.current()];
}

/** Says that `panel` is asking an agent's question while `isAsking`. */
export function useQuestion(isAsking, panel, openedAt, inPlace) {
    useLayoutEffect(() => {
        if (!isAsking || !panel) return undefined;
        setQuestion({ panel, openedAt: openedAt.current, inPlace });
        return () => setQuestion(null);
    }, [isAsking, panel, openedAt, inPlace]);
}

let stepHost = null;
const stepHostListeners = new Set();

/**
 * The open Modal offers to show a step in place of its content.
 * @param {(step: object) => (() => void) | null} show shows the step and returns what takes it away; null while it shows another
 * @returns {() => void} withdraws the offer
 */
export function hostModalStep(show) {
    stepHost = show;
    stepHostListeners.forEach((listener) => listener());
    return () => {
        if (stepHost === show) stepHost = null;
    };
}

/**
 * Asks inside the open Modal: its content gives way to the question and comes
 * back, with what was typed in it, once `onAnswer` is called.
 * Exactly one of `onAnswer` and `onUnseen` is called, once: `onUnseen` when the Modal closed before the question showed.
 * @param {{ title: string, text: string, tone: 'primary' | 'danger', returnFocus?: Element | null, onAnswer: (isAllowed: boolean) => void, onUnseen: () => void }} step
 * @returns {(() => void) | null} takes the question away as a no; null when no Modal is open, or it is asking another
 */
export const showModalStep = (step) => stepHost?.(step) ?? null;

/**
 * Waits until a question can be asked: the open Modal can show it as a step, or no Modal is open. Or until `signal` aborts.
 * @param {AbortSignal} signal
 * @returns {Promise<void>}
 */
export const untilAskable = (signal) => new Promise((resolve) => {
    const check = () => {
        if (!signal.aborted && !stepHost && count > 0) return;
        listeners.delete(check);
        stepHostListeners.delete(check);
        signal.removeEventListener('abort', check);
        resolve();
    };
    listeners.add(check);
    stepHostListeners.add(check);
    signal.addEventListener('abort', check);
    check();
});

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
 * @param {(event: { type: 'open' | 'close' | 'open-beside' | 'close-beside' | 'focus-lost' | 'tooltip-escape', count: number, keyEvent?: KeyboardEvent }) => void} listener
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
 * Where a trigger's floating surface mounts: the Blanket a Modal placed it in, the Flag group it is in, or the
 * shared portal root. ui-sdk lifts a Flag group above every popup that opens outside it, so a Flag's own mounts inside.
 *
 * @param {Element | null | undefined} fromNode a node inside the trigger
 * @returns {Element | null} `null` only without a `document` (SSR)
 */
export function overlayMountOf(fromNode) {
    return fromNode?.closest?.('.plus-modal-blanket, .plus-flag-container') ?? getOverlayPortalRoot();
}

const OverlayContainerContext = createContext(undefined);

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
 * @returns {{ container: Element | null, collisionBoundary: Element | undefined } | null}
 */
export function useBoundedOverlay({ container, fromNode } = {}) {
    const bounded = useContext(OverlayContainerContext);
    if (bounded === undefined || container !== undefined) return null;
    if (fromNode?.closest?.('.plus-modal-blanket')) return null;
    return {
        container: bounded.container,
        collisionBoundary: bounded.boundary ?? undefined,
    };
}

const KeepsSidebarContext = createContext(false);

/** Leaves a floating Sidebar open under the Modal inside it, for a question about a control that may be in that Sidebar. */
export const KeepsSidebar = ({ children }) => createElement(KeepsSidebarContext.Provider, { value: true }, children);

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
    const keepsSidebar = useContext(KeepsSidebarContext);
    const trigger = useRef(null);
    const refused = useRef(onRefused);
    refused.current = onRefused;
    useLayoutEffect(() => {
        if (!active) return undefined;
        trigger.current = typeof document === 'undefined' ? null : document.activeElement;
        const handle = openOverlay({ keepsSidebar });
        if (!handle) {
            refused.current?.();
            return undefined;
        }
        setPlaced(true);
        return () => {
            handle.release();
            setPlaced(false);
        };
    }, [active, keepsSidebar]);
    return [placed, trigger];
}

/**
 * Whether a Modal is open that the surface owning `ownerNode` sits
 * outside of. While one is, the surface is not dismissed by Escape (which
 * belongs to the Modal, unless focus is in the surface) or by focus moving
 * into the Modal. ui-sdk already keeps presses in the Modal from it.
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
const BOUNDED_COLLISION_PADDING = -10000;

// Escape events that ui-sdk prevented before onOpenChange ran, but the layer
// kept itself open and let the press go to enclosing surfaces.
const letGoEscapes = new WeakSet();
// The latest press, from when it goes down, and whether it closed a layer. ui-sdk's `modal="pointer"` would
// stop the press at the layer too, but it also keeps it from the control it landed on, so moving on to the
// next field would take two presses.
let press = { event: null, isSpent: false };
const pressOf = (event) => {
    if (event?.type === 'pointerdown' && event !== press.event) press = { event, isSpent: false };
    return press;
};
const PRESS_REASONS = new Set(['outside-press', 'focus-out']);
let hearsPresses = false;
const hearPresses = () => {
    if (hearsPresses) return;
    hearsPresses = true;
    window.addEventListener('pointerdown', pressOf, { capture: true, passive: true });
};

/**
 * True when this press already closed something open over the Modal, Panel or
 * Sidebar asking, so it closes nothing more. ui-sdk tells the newest layer first.
 * A finger's press closes some layers by moving focus, before the click that
 * ui-sdk reports as outside, so the whole press counts and not one event.
 * A Tooltip does not count: it goes with whatever is pressed.
 * @param {Event} [event]
 * @returns {boolean}
 */
export const isPressSpent = (event) => pressOf(event).isSpent;
// Open dismissible ui-sdk layers ({ owner, surface, takesFocus, escape }) so a Section
// and the Sidebar know an inner layer will take Escape.
const openDismissibleLayers = new Set();

/** Whether the layer was opened from a control inside `surface`, or is drawn in it. */
const isFromInside = (entry, surface) => surface.contains(entry.owner) || surface.contains(entry.surface);

const holds = (entry, target) => Boolean(entry.owner?.contains?.(target) || entry.surface?.contains(target));

/**
 * True when an Escape press belongs to a ui-sdk layer rather than to the Modal,
 * Panel or Sidebar asking: one already handled it (prevented and not let go),
 * one that is open holds focus, or one opened from inside `surface` is still
 * open. Pinned (`dismissible={false}`) layers never count, and neither does the
 * Modal, Panel or chat around `surface`: what is inside closes first.
 *
 * @param {KeyboardEvent | null | undefined} event
 * @param {Element | null | undefined} surface
 * @returns {boolean}
 */
export function escapeIsTaken(event, surface) {
    if (event?.defaultPrevented && !letGoEscapes.has(event)) return true;
    return layerTakesEscape(event, surface, null);
}

/**
 * True while a list, menu or popup opened from inside `surface` is open, so an
 * Escape is for that and not for `surface`. For something that is not a layer
 * itself, such as an inline edit. A Modal or popup around it does not count.
 * Neither does a layer that focus never enters: a Tooltip closes with the edit,
 * and Prompt input's lists take their own Escape before it gets this far.
 * Search field's list is placed by ui-sdk alone, so its open field says so.
 *
 * @param {Element} surface
 * @returns {boolean}
 */
export const hasPopupOpenInside = (surface) => [...openDismissibleLayers].some((entry) => entry.takesFocus && !entry.isHidden?.()
    && isFromInside(entry, surface)) || Boolean(surface.querySelector('[role="combobox"][aria-expanded="true"]'));

/** Whether an open layer other than `skip` holds the event's target or was opened from inside `surface`. */
function layerTakesEscape(event, surface, skip) {
    return [...openDismissibleLayers].some((entry) => entry !== skip && !entry.isHidden?.()
        && !(entry.isHost && surface && entry.surface?.contains(surface))
        && ((event?.target && holds(entry, event.target))
            || (surface && isFromInside(entry, surface))));
}

/**
 * Whether a key was pressed in a popup or a Flag that is over the Modal, pinned
 * or not. Focus is in it, so the Escape is for it or for its Tooltip; what the
 * Modal covers never holds focus.
 */
const isPressOverModal = (event) => {
    const over = event?.target?.closest?.('[popover], .plus-flag');
    return Boolean(over) && !over.closest('.plus-modal-blanket');
};

/** Details for a change that ui-sdk did not report: a Close button, an Escape the layer heard itself, typed text. */
export const changeDetails = (reason, event) => {
    const details = {
        reason,
        event,
        canceled: false,
        cancel() { details.canceled = true; },
    };
    return details;
};

/**
 * Registers an open surface (a Modal, a floating Panel, an AI chat) and gives it
 * an Escape that a pinned or page-level popup let go. While `open`, a Section
 * or Sidebar sees a press inside it as taken. A let-go Escape (see `letGoEscapes`)
 * reaches `onEscape` unless another open layer holds its target or was opened
 * inside `surface`.
 *
 * `anywhere` is for a non-modal surface: ui-sdk hears Escape for it only while
 * focus is inside, and people also expect it from the page beside it. Then a
 * plain Escape that nobody prevented also reaches `onEscape`, if this is the last
 * such surface and no Modal is open. The hook prevents it first, so one press
 * closes one thing.
 *
 * @param {{ open: boolean, owner?: Element | null, surface?: Element | null, anywhere?: boolean, onEscape?: (event: KeyboardEvent) => void }} options
 */
export function useSurfaceLayer({ open, owner, surface, anywhere = false, onEscape }) {
    const latest = useRef(onEscape);
    latest.current = onEscape;
    useOpenSurface(open && anywhere, surface);
    useEffect(() => {
        if (!open) return undefined;
        const entry = { owner, surface, takesFocus: true, isHost: true, anywhere, escape: (event) => latest.current?.(event) };
        openDismissibleLayers.add(entry);
        const isLastHost = () => [...openDismissibleLayers].reverse().find((other) => other.isHost && other.anywhere) === entry;
        const onKeyDown = (event) => {
            // While an input method composes, Escape drops the unfinished word.
            if (event.key !== 'Escape' || isComposing(event)) return;
            const letGo = letGoEscapes.has(event);
            if (!letGo && (!anywhere || event.defaultPrevented || !isLastHost() || openOverlayCount() > 0)) return;
            if (layerTakesEscape(event, surface, entry)) return;
            if (!letGo) event.preventDefault();
            latest.current?.(event);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            openDismissibleLayers.delete(entry);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [open, owner, surface, anywhere]);
}

/**
 * Hands an Escape to what was opened from inside `surface`: the most recently
 * opened host layer whose owner is inside `surface` (and that is not `surface`
 * itself) closes first. ui-sdk gives Escape to the surface holding focus, so
 * this lets an Inbox opened from the Sidebar's bell close before the Sidebar.
 *
 * @param {KeyboardEvent | null | undefined} event
 * @param {Element | null | undefined} surface
 * @returns {boolean} whether an inner layer took the Escape
 */
export function giveEscapeToInner(event, surface) {
    if (!surface) return false;
    const inner = [...openDismissibleLayers].reverse().find((entry) => entry.isHost
        && entry.surface !== surface && entry.owner && surface.contains(entry.owner));
    if (!inner) return false;
    inner.escape(event);
    return true;
}

/** The element a value names: an element, a ref or a function returning one. */
function resolveElement(anchor) {
    if (typeof anchor === 'function') return anchor();
    if (anchor && typeof anchor === 'object' && 'current' in anchor) return anchor.current;
    return anchor;
}

// Keeps a surface given a `container` in it: a docs example, or a picture of an open menu. ui-sdk's own
// `inline` leaves placing it to CSS, so this stops the top layer and nothing else. A capture handler: React
// hears `beforetoggle` on the element itself only when React set its `popover` attribute, and ui-sdk sets it.
const STAYS_IN_CONTAINER = {
    onBeforeToggleCapture: (event) => {
        if (event.newState === 'open' && event.target === event.currentTarget) event.preventDefault();
    },
    style: { zIndex: 'var(--layer-popup)' },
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

/** Whether `node` is in `surface` or in a popup opened from inside it, however deep. */
export const isInPopupsOf = (surface, node) => Boolean(surface) && (surface.contains(node)
    || [...openDismissibleLayers].some((entry) => entry.surface !== surface && surface.contains(entry.owner) && isInPopupsOf(entry.surface, node)));

/**
 * ui-sdk closes a layer whenever focus lands outside it. Focus that was not in
 * the layer has not left it, so a popup opened by code or beside another one
 * stays open.
 */
function focusLeftAnotherLayer(details, surface, owner) {
    if (details?.reason !== 'focus-out' || details.event?.type !== 'focusin') return false;
    const from = details.event.relatedTarget;
    return !(from && (owner?.contains?.(from) || isInPopupsOf(surface, from)));
}

/**
 * Whether focus or a press only went into a popup opened from inside this layer, so the layer stays.
 * ui-sdk knows such a popup by its trigger, and takes a Combobox's input for that: when the input is in
 * the popup itself, as a Popup select's search is, it finds no layer around it.
 */
function wentIntoOwnPopup(details, surface) {
    if (!PRESS_REASONS.has(details?.reason)) return false;
    const { event } = details;
    // A `focusout` names where focus went as its related target; the others, as their target.
    const wentTo = event?.type === 'focusout' ? event.relatedTarget : event?.target;
    return Boolean(wentTo) && !surface?.contains(wentTo) && isInPopupsOf(surface, wentTo);
}

/**
 * ui-sdk gives Escape to the layer opened last. With several popups open side
 * by side it belongs to the one that holds focus, so that one is found here.
 */
function focusedSibling(event, owner) {
    const target = event?.target;
    if (!target) return undefined;
    // A host (a Modal, a floating Panel, an AI chat) never takes an Escape from a popup opened inside it.
    const entries = [...openDismissibleLayers].filter((entry) => entry.takesFocus && !entry.isHost && holds(entry, target));
    if (entries.some((entry) => entry.owner === owner || entry.surface?.contains(owner))) return undefined;
    return entries.at(-1);
}

/** The element `value` names, read again after each layout, since a ref is empty on the first render. */
export function useResolvedElement(value) {
    const [element, setElement] = useState(() => resolveElement(value));
    useLayoutEffect(() => {
        const next = resolveElement(value);
        setElement((prev) => (prev === next ? prev : next));
    });
    return element;
}

/**
 * Shared floating layer hook for ui-sdk Popup, Tooltip, Spotlight, and later
 * movers. Returns `open` for the ui-sdk root (false while it waits for an agent's question), `container`, `contentProps` for the ui-sdk content part, a
 * guarded `onOpenChange`, and `onDismissAttempt` for a root that can be pinned.
 * `takesFocus={false}` is for a layer focus never enters, such as a Tooltip.
 * `disabled` is the trigger's or the field's own answer from `useDisabled`: it closes an open layer
 * through `onOpenChange` with the reason `disabled`, so the layer does not come back by itself.
 */
export function useLayer({
    placement,
    container,
    anchor,
    triggerNode,
    sideOffset: askedOffset,
    dismissible = true,
    takesFocus = true,
    flip = true,
    disabled = false,
    open: asksToOpen = false,
    onOpenChange,
} = {}) {
    const anchorElement = useResolvedElement(anchor);
    const fromNode = triggerNode ?? (anchorElement?.nodeType ? anchorElement : null);
    const [surfaceNode, setSurfaceNode] = useState(null);
    const isInClosedArea = useContext(ClosedAreaContext);
    const isWanted = useOpenUnlessDisabled({
        disabled,
        open: asksToOpen && !isInClosedArea,
        onClose: () => onOpenChange?.(false, changeDetails('disabled')),
        control: () => fromNode,
        holdsFocus: (focused) => isInPopupsOf(surfaceNode, focused),
    });
    const [open, , isHidden] = useHeldOpen(isWanted, { owner: fromNode, surface: surfaceNode });
    const gap = useMemo(() => (open ? readScreenGap() : SCREEN_GAP), [open]);
    const ownOffset = useMemo(() => (open ? readPopupOffset() : POPUP_OFFSET), [open]);
    const sideOffset = askedOffset ?? ownOffset;
    const surfaceRef = useRef(null);
    const setSurfaceRef = useCallback((node) => {
        surfaceRef.current = node;
        setSurfaceNode(node);
    }, []);

    const staysInContainer = useContext(OverlayContainerContext) !== undefined || Boolean(container);
    const bounded = useBoundedOverlay({ container, fromNode });
    const explicitContainer = container && typeof container === 'object' && 'current' in container
        ? container.current
        : container;
    const resolvedContainer = bounded ? bounded.container : (explicitContainer ?? overlayMountOf(fromNode));

    useOpenSurface(open && takesFocus);
    const askedBy = useRef(null);
    useEffect(() => {
        hearPresses();
        if (!open) askedBy.current = null;
    }, [open]);
    const close = useRef(null);
    useEffect(() => {
        if (!open || !dismissible) return undefined;
        const entry = { owner: fromNode, surface: surfaceNode, takesFocus, isHidden: () => surfaceNode?.hasAttribute('data-waits'), close: (details) => close.current(false, details) };
        openDismissibleLayers.add(entry);
        return () => { openDismissibleLayers.delete(entry); };
    }, [open, dismissible, fromNode, surfaceNode, takesFocus]);

    const handleOpenChange = (next, details) => {
        const owner = fromNode;
        if (!next) {
            // A disabled layer closes once, as `disabled`: moving its focus aside is not a second close.
            if (disabled && details?.reason !== 'disabled') {
                details?.cancel?.();
                return;
            }
            // Hidden while a question is up, it stays as it was: nothing the person does there is about it.
            if (isHidden() || (!dismissible && DISMISS_REASONS.has(details?.reason))) {
                if (details?.reason === 'escape-key' && details?.event) letGoEscapes.add(details.event);
                details?.cancel?.();
                return;
            }
            if ((details?.reason === 'focus-out' || (details?.reason === 'escape-key' && !isPressOverModal(details.event)))
                && isOverlayRaisedOver(owner)) {
                if (details?.reason === 'escape-key' && details?.event) letGoEscapes.add(details.event);
                details?.cancel?.();
                return;
            }
            if (focusLeftAnotherLayer(details, surfaceRef.current, owner) || wentIntoOwnPopup(details, surfaceRef.current)) {
                details.cancel?.();
                return;
            }
            const focused = takesFocus && details?.reason === 'escape-key' && focusedSibling(details.event, owner);
            if (focused) {
                details.cancel?.();
                const passed = { ...details, reason: 'escape-key', event: details.event, canceled: false };
                passed.cancel = () => { passed.canceled = true; };
                const heldFocus = focused.surface?.contains(document.activeElement);
                focused.close(passed);
                // ui-sdk may skip giving focus back here: it remembers a close this layer refused earlier.
                if (heldFocus && !passed.canceled) focused.owner?.focus?.({ preventScroll: true });
                return;
            }
        }
        onOpenChange?.(next, details);
        if (!next && takesFocus && PRESS_REASONS.has(details?.reason) && !details.canceled) {
            const now = pressOf(details.event);
            // Asked by an earlier press and still open, so the page keeps it open: it uses up no more presses.
            askedBy.current ??= now;
            if (askedBy.current === now) now.isSpent = true;
        }
        if (!next && details?.reason === 'escape-key') {
            if (details.canceled) {
                if (details.event) letGoEscapes.add(details.event);
            } else {
                // The page's own Escape handler must not close something else on this press.
                details.event?.stopPropagation?.();
            }
        }
    };

    close.current = handleOpenChange;

    const isLeftOpen = asksToOpen && isInClosedArea;
    const latestOpenChange = useRef(onOpenChange);
    latestOpenChange.current = onOpenChange;
    useEffect(() => {
        if (isLeftOpen) latestOpenChange.current?.(false, changeDetails('area-close'));
    }, [isLeftOpen]);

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
        // Bounded surfaces and layers that never flip (`flip={false}`) get a padding no edge reaches.
        // ui-sdk has one switch for both, so such a layer is not pushed back on screen either.
        collisionPadding: bounded || !flip ? BOUNDED_COLLISION_PADDING : gap,
        ...(anchor !== undefined ? { anchor: anchorElement ?? undefined } : {}),
        container: resolvedContainer,
        ref: setSurfaceRef,
        ...(staysInContainer ? STAYS_IN_CONTAINER : {}),
    };

    return {
        open,
        container: resolvedContainer,
        surfaceNode,
        contentProps,
        onOpenChange: handleOpenChange,
        onDismissAttempt,
    };
}
