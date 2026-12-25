import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Dialog, DialogContent, DialogTitle } from '@ui-sdk/react/dialog';
import { ariaKeyshortcuts, registerShortcut } from '@ui-sdk/core/shortcuts';
import { openOverlayCount, useHeldOpen, isPressSpent, subscribeOverlays, useSurfaceLayer, giveEscapeToInner } from '@/lib/overlay';
import { AgentLabel, useAgentLayer } from '@/lib/agentLayer';
import { useOverlayPresence } from '@/lib/overlayMotion';
import { useMotionReduced } from '@/lib/motionPreference';
import { AreaStage } from '@/lib/navigationMotion';
import Breadcrumb from '../../navigation/Breadcrumb';
import IconButton from '../../buttons/IconButton';
import { HeadingLevelContext } from '@/lib/headingLevel';
import { PanelHostContext } from '../Panel';
import { borrowFocus } from '@/lib/focusable';
import { SidebarControlContext, useSidebarControl } from '@/lib/sidebarControl';
import { PageWidthContext } from '@/lib/pageWidth';
import { PanelControlContext } from './PanelControl';
import PanelSplitter from './PanelSplitter';
import { useOwnWidth } from './useOwnWidth';
import { usePageKeys } from './usePageKeys';
import { ScrollRegion } from '@/lib/ScrollRegion';
import { FRAME_LAYOUT, clamp, dockedPanelMax, panelCanDock, resolveFrameLayout } from './frameLayout';
// The bar's measured width, which the end padding gives up (`styles/_scrollbar.scss`).
import '@/lib/scrollbarReveal';
import './Frame.scss';

/** How long a peek survives the pointer leaving it, so a pass between toggle and panel does not drop it. */
const PEEK_LEAVE_MS = 200;

/** Both keys on every platform: Ctrl+[ works on a Mac beside Cmd+[. */
const SIDEBAR_SHORTCUT = 'ctrl+[ meta+[';

/** The sessionStorage key the Panel's width and open state are kept under, for this tab. */
export const PANEL_STORAGE_KEY = 'plus-frame-panel';

const clampPanelWidth = (n) => clamp(n, FRAME_LAYOUT.panelMin, FRAME_LAYOUT.panelMax);

/** The Panel's remembered `{ open, width }`, or null where there is none or no storage. */
const readPanelMemory = (key) => {
    if (!key || typeof window === 'undefined') return null;
    try {
        const memory = JSON.parse(window.sessionStorage.getItem(key));
        return memory && typeof memory === 'object' ? memory : null;
    } catch {
        return null;
    }
};

const writePanelMemory = (key, memory) => {
    if (!key || typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(key, JSON.stringify(memory));
    } catch {
        // Storage full or blocked: the Panel still works, it just forgets.
    }
};

/** The props ui-sdk gives its dialog content, without the dialog's own role and name: the Frame's areas bring theirs. */
const withoutDialogNaming = ({
    role: _role,
    'aria-label': _label,
    'aria-labelledby': _labelledBy,
    'aria-describedby': _describedBy,
    'aria-modal': _modal,
    ...rest
}) => rest;

/** A toggle that can take focus: on the page, and not inside a Sidebar that is leaving. */
const canFocus = (el) => Boolean(el?.isConnected && !el.closest('[inert]'));

/**
 * Frame container: the app frame, the Sidebar beside the Page (and the Panel).
 * The Page runs the full height, and meets a docked Sidebar at its 1px edge.
 *
 * - The Frame owns the Sidebar state and hands it to the Sidebar through
 *   `SidebarControlContext`. Open, the toggle (`angles-left`) ends the
 *   Sidebar's logo row; closed, the Frame draws it (`bars`) at the Page's top
 *   left, centered on x 32, and the Page's header row (`header`, the
 *   breadcrumb) follows it on the same center line from x 56. A full-bleed
 *   page with a top band of its own takes the toggle into that band instead
 *   (`toggleInPage`, then `FrameToggle` in the band), so it is never alone on a row.
 * - What docks is decided by the layout resolver (`./frameLayout`) from the
 *   Frame's own width: from 1024 the Sidebar docks (240, in flow); under 1024
 *   it never docks.
 * - Docked, the Sidebar sits on the sunken fill with a 1px `--ds-border` on
 *   its Page-facing edge. Floating (a peek, or opened by hand under 1024) it
 *   lies over the Page on `--ds-surface-overlay` with `--ds-shadow-overlay`
 *   and no Blanket.
 * - Hovering the left edge peeks a closed Sidebar. An outside press, Escape,
 *   or the pointer leaving closes the peek. Floating, the Sidebar is a
 *   non-modal ui-sdk `Dialog`: its dismissal runs there, and the Frame hands
 *   focus to the toggle that is left.
 * - Either toggle, or Ctrl+[ (Cmd+[ on a Mac), closes a showing Sidebar and
 *   opens a closed one; focus follows to the toggle that is left.
 * - Opening a modal closes a floating Sidebar and leaves a docked
 *   one alone, and while one is open the Sidebar does not peek. The frame
 *   hears it from the shared overlay module (`@/lib/overlay`), so a page does
 *   not wire its modals to the frame. A modal opened from inside the floating
 *   Sidebar hands focus to the toggle when it closes, since its trigger left
 *   with the Sidebar.
 * - The Panel area (`panel`) is the Frame's right-hand area. A Details Panel
 *   (`panelKind="details"`, the default) always floats as an overlay at every
 *   width with no Blanket, so the Page and Sidebar keep their full width. Only
 *   the AI chat panel (`panelKind="ai"`) docks beside the Page at a hairline
 *   when the content keeps 720, collapsing a default Sidebar first (and
 *   restoring it when the Panel closes). As an overlay, either Panel floats over
 *   the Page on the overlay surface and shadow, with no Blanket, and a press
 *   outside or Escape closes it (a press on a trigger with `aria-controls`
 *   leaves it open to swap or toggle). Under 1024 it is capped at 320, and only
 *   one overlay is open at a time; under 768 it is full width. From 768 up a
 *   floating Details Panel is not modal so the Page and Sidebar stay usable;
 *   focus moves into an overlay Panel when it opens and returns to the opener
 *   when it closes. An overlay AI panel (and a full-width Details Panel under
 *   768) is modal with the Page and Sidebar inert. Docked or peeking it is not
 *   modal. Docked, a Panel takes focus when it opens and closes on Escape from
 *   inside it (the Page's own Escape leaves it alone); a peek, a Panel open when
 *   the Frame mounts, or a docked one with `panelTakesFocus` off leaves focus where it is. Its open state, dismissal
 *   and focus run on a ui-sdk `Dialog` written inline in the Frame's row, so a
 *   dock or overlay switch never remounts the Panel's content. Its splitter resizes
 *   it from 320 to 640 (when docked, never past what keeps 720 beside a docked
 *   Sidebar) by drag or keys, and Escape cancels the resize before it closes the
 *   Panel. Width and open state are kept in sessionStorage.
 *   A modal leaves it open. Anything inside the Frame opens it through
 *   `usePanelControl`.
 * - A multi-step task runs in the
 *   Sidebar's inner mode: its steps are the rows, and the Page's footer holds
 *   the task's actions.
 * - Landmarks: the Page is `main`; the Sidebar's `nav` is the navigation; the
 *   Panel is a complementary landmark named by `panelLabel`.
 * - The Page pads `--page-pad` (24 at every width) and caps its content at
 *   `--content-max-width` (1232), centered (`width="full"` lifts the cap, `width="reading"` caps it at 864), on a 12-column grid with a
 *   16 gutter. Children span all 12 columns unless they set `grid-column`.
 * - The Page scrolls, not the document, so the Frame gives back what a browser
 *   does for a document: with nothing focused, the scroll keys move the Page
 *   (`usePageKeys`), and printing prints all of it, without the Sidebar and Panel.
 */
const Frame = ({
    id,
    areaKey,
    header,
    sidebar,
    sidebarDocked,
    panel,
    panelKind = 'details',
    panelLabel = 'AI chat',
    panelOpen: panelOpenProp,
    defaultPanelOpen = false,
    onPanelOpenChange,
    panelDefaultWidth = FRAME_LAYOUT.panelDefault,
    panelPeek = false,
    panelTakesFocus = true,
    panelStorageKey = PANEL_STORAGE_KEY,
    width = 'default',
    contentAs: Content = 'main',
    contentClassName = '',
    surfaceDirect = false,
    toggleInPage = false,
    className = '',
    style,
    children,
    ...props
}) => {
    const frameRef = useRef(null);
    const pageRef = useRef(null);
    const toggleRef = useRef(null);
    const closeRef = useRef(null);
    // Set by a toggle press or the shortcut: focus follows to the toggle that is left.
    const refocusToggle = useRef(false);
    // Where the shortcut was pressed, outside the Sidebar: focus stays there, or comes back once a floating Sidebar closes.
    const pressedFrom = useRef(null);
    const raisedRef = useRef(null);
    // The floating Sidebar's box and the Panel's, as state, so effects run when they mount.
    const [raisedNode, setRaisedNodeState] = useState(null);
    // The raised Sidebar's navigation name, read from its `nav`: an agent lists the floating box by it.
    const [raisedName, setRaisedName] = useState(null);
    useLayoutEffect(() => {
        const name = raisedNode?.querySelector('nav[aria-label]')?.getAttribute('aria-label') || null;
        setRaisedName((current) => (current === name ? current : name));
    });
    const [panelNode, setPanelNodeState] = useState(null);
    const leaveTimer = useRef(null);
    const sidebarId = useId();
    const panelId = useId();
    const panelRef = useRef(null);
    const panelModalRef = useRef(false);
    const panelOpenerRef = useRef(null);
    const panelLeaveTimer = useRef(null);
    const frameWidth = useOwnWidth(frameRef);
    const setPanelNode = useCallback((el) => {
        panelRef.current = el;
        setPanelNodeState(el);
    }, []);
    const setRaisedNode = useCallback((el) => {
        raisedRef.current = el;
        setRaisedNodeState(el);
    }, []);
    const hasSidebar = Boolean(sidebar);
    const hasPanel = Boolean(panel);

    // The Panel's open state and width, remembered for the tab in sessionStorage.
    const [panelMemory] = useState(() => readPanelMemory(panelStorageKey));
    const [panelOpenState, setPanelOpenState] = useState(() => (
        typeof panelMemory?.open === 'boolean' ? panelMemory.open : defaultPanelOpen
    ));
    const panelOpen = hasPanel && (panelOpenProp ?? panelOpenState);
    const [panelWidth, setPanelWidth] = useState(() => clampPanelWidth(
        Number.isFinite(panelMemory?.width) ? panelMemory.width : panelDefaultWidth,
    ));
    // The width a splitter drag draws, past the limits while it resists; null when settled.
    const [panelPreview, setPanelPreview] = useState(null);
    const [panelPeeking, setPanelPeeking] = useState(false);

    // A controlled Panel's open state belongs to its owner, so only the width is kept for it.
    const panelControlled = panelOpenProp !== undefined;
    useEffect(() => {
        if (!hasPanel) return;
        writePanelMemory(panelStorageKey, panelControlled ? { width: panelWidth } : { open: panelOpen, width: panelWidth });
    }, [hasPanel, panelStorageKey, panelControlled, panelOpen, panelWidth]);

    // `sidebarDocked` sets the default request; a press on the toggle (or
    // Ctrl+[) overrides it by hand until the prop changes.
    const defaultOpen = sidebarDocked ?? true;
    // The hand choice is stamped with the default it was made against, so a new
    // `sidebarDocked` drops it in the same render rather than one paint later.
    const [handChoice, setHandChoice] = useState({ open: null, against: defaultOpen });
    const hand = handChoice.against === defaultOpen ? handChoice.open : null;
    const setHand = useCallback((next) => {
        setHandChoice((h) => ({ open: typeof next === 'function' ? next(h.open) : next, against: defaultOpen }));
    }, [defaultOpen]);
    const [peek, setPeek] = useState(false);

    const [layout, panelOpensAs] = useMemo(() => {
        const resolve = (chatMode) => resolveFrameLayout({
            frameWidth,
            panelWidth,
            sidebar: hand === null ? { open: defaultOpen, setBy: 'default' } : { open: hand, setBy: 'hand' },
            sidebarPeek: peek,
            chatMode,
            panelKind,
        });
        return [resolve(panelOpen ? 'panel' : 'popup'), resolve('panel').panel];
    }, [frameWidth, panelWidth, hand, defaultOpen, peek, panelOpen, panelKind]);

    const narrow = frameWidth < FRAME_LAYOUT.dockMin;
    // The page width everything inside reads for its narrow form (Tabs, and Section next).
    const pageWidth = useMemo(() => ({
        width: frameWidth,
        narrow: frameWidth < FRAME_LAYOUT.fullWidthBelow,
    }), [frameWidth]);
    const panelState = layout.panel;
    const panelOverlay = layout.panel === 'overlay';

    const docked = hasSidebar && layout.sidebar === 'docked';
    const peeking = hasSidebar && layout.sidebar === 'peeking';
    const overlay = hasSidebar && layout.sidebar === 'overlay';
    // Peeking or an overlay: the Sidebar floats over the Page instead of taking room.
    const raised = peeking || overlay;
    const collapsed = hasSidebar && layout.sidebar === 'collapsed';

    // Space moves: the Sidebar and the Panel slide on spatial springs while the Page makes room on
    // the same clock. What starts open on mount stays settled; only changes after mount animate.
    // A closing Sidebar stays mounted until its exit finishes (never a timer), inert and out of the
    // accessibility tree, so what it leaves behind is the Page's width.
    const reduced = useMotionReduced();
    const readyRef = useRef(false);
    useEffect(() => { readyRef.current = true; }, []);

    const prevDockedRef = useRef(docked);
    const prevRaisedRef = useRef(raised);
    const dockedEnteringRef = useRef(false);
    const raisedEnteringRef = useRef(false);
    const wasDocked = prevDockedRef.current;
    const wasRaised = prevRaisedRef.current;
    if (docked !== wasDocked) {
        dockedEnteringRef.current = docked && readyRef.current && !wasRaised;
        prevDockedRef.current = docked;
    }
    if (raised !== wasRaised) {
        raisedEnteringRef.current = raised && readyRef.current && !wasDocked;
        prevRaisedRef.current = raised;
    }

    // The docked Sidebar stays mounted for its exit here; the floating one is a ui-sdk
    // `DialogContent`, which keeps it mounted until its exit finishes.
    const dockedRef = useRef(null);
    const dockedPresent = useOverlayPresence(docked, dockedRef);
    usePageKeys(pageRef, dockedRef, reduced);

    /** The toggle that shows: the Page's when the Sidebar is closed, else the Sidebar's own. */
    const focusToggle = useCallback(() => {
        const visible = [toggleRef.current, closeRef.current].find(canFocus);
        visible?.focus();
    }, []);

    const cancelLeave = useCallback(() => {
        if (leaveTimer.current) {
            clearTimeout(leaveTimer.current);
            leaveTimer.current = null;
        }
    }, []);
    useEffect(() => cancelLeave, [cancelLeave]);

    // The latest Panel state, read by handlers that must not re-bind on every change.
    const panelStateRef = useRef(panelState);
    panelStateRef.current = panelState;
    const narrowRef = useRef(narrow);
    narrowRef.current = narrow;

    const peekSidebar = useCallback(() => {
        cancelLeave();
        // Under an open modal the Sidebar stays put, and under an overlay Panel too.
        if (openOverlayCount() > 0 || panelStateRef.current === 'overlay') return;
        setPeek(true);
    }, [cancelLeave]);

    const leave = useCallback(() => {
        cancelLeave();
        leaveTimer.current = setTimeout(() => {
            leaveTimer.current = null;
            setPeek(false);
        }, PEEK_LEAVE_MS);
    }, [cancelLeave]);

    /**
     * Closes what is raised over the Page: a peek and an overlay Sidebar. An
     * overlay opened by hand returns to the default request rather than
     * counting as a choice to keep it shut, so widening the Frame still docks it.
     */
    const closeRaised = useCallback(() => {
        cancelLeave();
        setPeek(false);
        setHand((h) => (h === true ? null : h));
    }, [cancelLeave, setHand]);

    // The latest resolved state, read by handlers that must not re-bind on every change.
    const stateRef = useRef(layout.sidebar);
    stateRef.current = layout.sidebar;

    const panelOpenerCapturedRef = useRef(false);
    const setPanelOpen = useCallback((next, details) => {
        const doc = frameRef.current?.ownerDocument ?? document;
        if (next) {
            const active = doc.activeElement;
            panelOpenerRef.current = active && active !== doc.body && !panelRef.current?.contains(active) ? active : null;
            panelOpenerCapturedRef.current = true;
            // Under 1024 only one overlay at a time: an overlay Sidebar gives way to the Panel.
            if (narrowRef.current) setHand((h) => (h === true ? null : h));
        } else {
            panelOpenerCapturedRef.current = false;
        }
        setPanelPeeking(false);
        if (panelOpenProp === undefined) setPanelOpenState(next);
        if (details) onPanelOpenChange?.(next, details); else onPanelOpenChange?.(next);
    }, [panelOpenProp, onPanelOpenChange, setHand]);

    const toggle = useCallback(() => {
        cancelLeave();
        setPeek(false);
        refocusToggle.current = true;
        // A peek is showing: the toggle hides it, as it hides a docked Sidebar.
        if (stateRef.current === 'peeking') return;
        const opening = !(stateRef.current === 'docked' || stateRef.current === 'overlay');
        // Under 1024 only one overlay at a time: an overlay Sidebar closes the overlay Panel.
        if (opening && narrowRef.current && panelStateRef.current === 'overlay') setPanelOpen(false);
        setHand(!opening ? false : true);
    }, [cancelLeave, setHand, setPanelOpen]);

    // The agent's way to open or close the Sidebar: as the toggle would, with focus moved only when it was in what closes.
    const setSidebarOpen = useCallback((next) => {
        if (typeof next !== 'boolean') return;
        cancelLeave();
        setPeek(false);
        const current = stateRef.current;
        if (current === 'peeking' && !next) return;
        if (current !== 'peeking' && next === (current === 'docked' || current === 'overlay')) return;
        if (next && narrowRef.current && panelStateRef.current === 'overlay') setPanelOpen(false);
        if (!next) refocusToggle.current = Boolean((raisedRef.current ?? dockedRef.current)?.contains(document.activeElement));
        setHand(next);
    }, [cancelLeave, setHand, setPanelOpen]);

    // An agent may not close a Panel whose content a person is not done with, and hears why.
    const refuseAgentClose = () => {
        const why = panelRef.current?.querySelector('[data-agent-keeps-open]')?.getAttribute('data-agent-keeps-open');
        if (why) throw new Error(`${why} Leave the Panel open until they close it.`);
    };

    // A peek has no pointer on it once the Sidebar docks or opens as an overlay.
    useEffect(() => {
        if (layout.sidebar === 'docked' || layout.sidebar === 'overlay') setPeek(false);
    }, [layout.sidebar]);

    // Focus follows a toggle press or the shortcut to the toggle that is left. The shortcut pressed outside the Sidebar
    // leaves it there, unless a floating Sidebar opens: that takes focus, and gives it back when it closes.
    // A floating Sidebar mounts after the state change, so this runs again when its box arrives.
    useEffect(() => {
        const back = layout.sidebar === 'overlay' ? null : pressedFrom.current;
        if (layout.sidebar !== 'overlay') pressedFrom.current = null;
        if (!refocusToggle.current) {
            // Docking takes a floating Sidebar away with any focus in it.
            const at = document.activeElement;
            if (layout.sidebar === 'docked' && canFocus(back) && (at === document.body || raisedRef.current?.contains(at))) back.focus({ preventScroll: true });
            return;
        }
        const visible = [back, closeRef.current, toggleRef.current].find(canFocus);
        if (!visible && layout.sidebar === 'overlay') return;
        refocusToggle.current = false;
        visible?.focus({ preventScroll: true });
    }, [layout.sidebar, raisedNode]);

    // Ctrl+[ (Cmd+[ on a Mac) toggles the Sidebar.
    useEffect(() => {
        if (!hasSidebar) return undefined;
        return registerShortcut(SIDEBAR_SHORTCUT, () => {
            const active = document.activeElement;
            const goesWithIt = [toggleRef, raisedRef, dockedRef].some((ref) => ref.current?.contains(active));
            if (active !== document.body && !goesWithIt) pressedFrom.current = active;
            toggle();
        }, {
            description: 'Show or hide the Sidebar',
            // A modal pauses the page's shortcuts. The Panel's own modal state keeps this one: the Sidebar takes its place.
            layer: () => (panelModalRef.current ? panelRef.current : frameRef.current),
            // Under an open modal the Sidebar stays put, as it does for a peek.
            when: () => openOverlayCount() === 0,
        });
    }, [hasSidebar, toggle]);

    // Escape closes a raised Sidebar and hands focus to the toggle that is left,
    // unless what was opened from inside it (the Inbox) takes it first.
    const escapeSidebar = useCallback((event) => {
        if (giveEscapeToInner(event, raisedRef.current)) return false;
        refocusToggle.current = true;
        closeRaised();
        return true;
    }, [closeRaised]);

    // Opening a modal closes a floating Sidebar; a docked one stays. A modal
    // opened from inside the floating Sidebar loses its trigger with it, so
    // once that modal closes, focus goes to the toggle.
    const focusToggleOnClose = useRef(false);
    // Whether a modal is open: the overlay Panel then lets go of focus so the modal can hold it.
    const [modalOpen, setModalOpen] = useState(() => openOverlayCount() > 0);
    useEffect(() => subscribeOverlays((event) => {
        setModalOpen(event.count > 0);
        // The first overlay of a stack starts afresh; a confirm on top keeps the mark.
        if (event.type === 'open' && event.count === 1) focusToggleOnClose.current = false;
        const raisedNow = stateRef.current === 'peeking' || stateRef.current === 'overlay';
        if (event.type === 'open' && raisedNow) {
            // Focus may be on a row of a menu the Sidebar opened, which is drawn outside it.
            const inItsMenu = document.activeElement?.closest('[role="menu"]') && raisedRef.current?.querySelector('[aria-expanded="true"]');
            focusToggleOnClose.current = Boolean(raisedRef.current?.contains(document.activeElement) || inItsMenu);
            closeRaised();
        } else if (event.type === 'focus-lost' && focusToggleOnClose.current) {
            focusToggleOnClose.current = false;
            focusToggle();
            // A menu that opened the Modal hands focus back after this, to whatever it finds first.
            setTimeout(focusToggle);
        } else if (event.type === 'tooltip-escape' && frameRef.current?.contains(event.keyEvent?.target)) {
            // The user never asked for that Tooltip, so its Escape closes what a
            // plain Escape would have; the order is the overlay module's header
            // rule ("An Escape that only a Tooltip handled"). A press from a
            // popup or Modal drawn outside the Frame is that surface's to keep.
            // From inside the Panel it closes, floating or a docked AI panel; from the
            // Page only a floating one does, after the Sidebar.
            const panelFloats = panelOverlayOpenRef.current;
            const escapePanel = () => {
                if (!giveEscapeToInner(event.keyEvent, panelRef.current)) setPanelOpen(false);
            };
            if ((panelFloats || panelDockedOpenRef.current) && panelRef.current?.contains(event.keyEvent.target)) escapePanel();
            else if (raisedNow) escapeSidebar(event.keyEvent);
            else if (panelFloats) escapePanel();
        }
    }), [closeRaised, escapeSidebar, setPanelOpen]);

    /**
     * A raised Sidebar is a non-modal ui-sdk `Dialog`, and the Frame keeps the
     * rules: it closes on a press outside it or on Escape. A press on the
     * Page's toggle (which toggles it itself), under an open modal, or that
     * closed a menu open over it leaves it open, and so does an Escape that belongs to what was opened from inside
     * it (the Inbox). An Escape that only closed a Tooltip in the Frame closes
     * it too (see the `tooltip-escape` overlay event above). Focus leaving it
     * does not close it. Focus is the Frame's: it goes to a toggle, never by the dialog.
     */
    const handleSidebarOpenChange = (next, details) => {
        if (next) return;
        if (details?.reason === 'outside-press') {
            if (toggleRef.current?.contains(details.event?.target) || isPressSpent(details.event)) {
                details.cancel();
                return;
            }
        } else if (details?.reason === 'escape-key') {
            if (!escapeSidebar(details.event)) details.cancel();
            return;
        }
        closeRaised();
    };

    // Escape from the Page closes it too.
    useSurfaceLayer({
        open: raised,
        surface: raisedNode,
        anywhere: true,
        onEscape: escapeSidebar,
    });

    /* ------------------------------------------------------------- panel */

    const [panelShown] = useHeldOpen(panelOpen && panelState !== 'none', { inline: true });
    const panelPeekShown = hasPanel && panelPeek && !panelOpen && panelPeeking;

    const cancelPanelLeave = useCallback(() => {
        if (panelLeaveTimer.current) {
            clearTimeout(panelLeaveTimer.current);
            panelLeaveTimer.current = null;
        }
    }, []);
    useEffect(() => cancelPanelLeave, [cancelPanelLeave]);

    const peekPanel = useCallback(() => {
        cancelPanelLeave();
        if (openOverlayCount() > 0) return;
        setPanelPeeking(true);
    }, [cancelPanelLeave]);

    const leavePanel = useCallback(() => {
        cancelPanelLeave();
        panelLeaveTimer.current = setTimeout(() => {
            panelLeaveTimer.current = null;
            setPanelPeeking(false);
        }, PEEK_LEAVE_MS);
    }, [cancelPanelLeave]);

    const panelFullWidth = frameWidth < FRAME_LAYOUT.fullWidthBelow;
    // An overlay AI panel is modal, and a full-width Details Panel under 768 is modal; from 768 up Details stays non-modal so the Page and Sidebar remain usable.
    const panelModal = panelShown && panelOverlay && !panelPeekShown && (panelCanDock(panelKind) || panelFullWidth);
    panelModalRef.current = panelModal;
    const wasPanelShownRef = useRef(panelShown);
    if (panelShown && !wasPanelShownRef.current && !panelOpenerCapturedRef.current && readyRef.current) {
        const doc = frameRef.current?.ownerDocument ?? document;
        const active = doc.activeElement;
        panelOpenerRef.current = active && active !== doc.body && !panelRef.current?.contains(active) ? active : null;
    } else if (!panelShown && wasPanelShownRef.current) {
        panelOpenerCapturedRef.current = false;
    }
    const panelOverlayOpenRef = useRef(panelShown && panelOverlay && !panelPeekShown);
    panelOverlayOpenRef.current = panelShown && panelOverlay && !panelPeekShown;
    const panelDockedOpenRef = useRef(false);
    panelDockedOpenRef.current = panelShown && panelState === 'docked' && !panelPeekShown;
    // Only an overlay or a peek is dismissed by a press; a docked Panel closes from its own controls or Escape from inside.
    const panelDismissible = (panelShown && panelOverlay) || panelPeekShown;

    const closePanel = () => {
        if (panelPeekShown) setPanelPeeking(false);
        else setPanelOpen(false);
    };

    /**
     * ui-sdk reports each attempt to dismiss the Panel's dialog; the Frame
     * keeps the rules. A press outside closes an overlay or a peek, but not
     * under an open modal, when it closed a menu, outside the Frame (a popup drawn elsewhere), or on a
     * trigger that controls the Panel (which toggles or swaps it itself).
     * Escape closes it from inside, docked or floating, unless what was opened
     * from inside it (a menu, the Inbox) takes it first.
     */
    const handlePanelOpenChange = (next, details) => {
        if (next) return;
        if (details?.source === 'agent') refuseAgentClose();
        if (details?.reason === 'outside-press') {
            const target = details.event?.target;
            if (isPressSpent(details.event)
                || !frameRef.current?.contains(target)
                || target.closest?.(`[aria-controls="${panelId}"]`)) {
                details.cancel();
                return;
            }
        // A held Escape repeats: the press that canceled a resize or closed a menu must not go on to close the Panel.
        } else if (details?.reason === 'escape-key' && (details.event?.repeat || giveEscapeToInner(details.event, panelNode))) {
            details.cancel();
            return;
        }
        closePanel();
    };

    // Escape from the Page closes a floating Panel or a peek (after a raised Sidebar), never a docked one.
    useSurfaceLayer({
        open: panelShown || panelPeekShown,
        surface: panelNode,
        anywhere: panelDismissible && !raised,
        onEscape: (event) => {
            if (!giveEscapeToInner(event, panelNode)) closePanel();
        },
    });

    // A Panel that turns into an overlay while open (the Sidebar opened by
    // hand, a narrower window), or a peek that opens for real, takes focus in,
    // as opening it would have.
    const wasPanelModal = useRef(panelModal);
    const wasPeekShownRef = useRef(panelPeekShown);
    useEffect(() => {
        const doc = frameRef.current?.ownerDocument ?? document;
        const becameModal = panelModal && !wasPanelModal.current && wasPanelShownRef.current;
        const stoppedPeeking = panelShown && wasPeekShownRef.current;
        if ((becameModal || stoppedPeeking) && !panelRef.current?.contains(doc.activeElement)) {
            panelRef.current?.focus();
        }
        wasPanelModal.current = panelModal;
        wasPanelShownRef.current = panelShown;
        wasPeekShownRef.current = panelPeekShown;
    }, [panelModal, panelShown, panelPeekShown]);

    // Opening moves focus in, docked or floating. A peek never takes it, and
    // neither does a docked Panel that no person just opened: one already open
    // when the Frame mounted (a reload must not steal focus), an agent's, or one
    // with `panelTakesFocus` off.
    const panelOpenedQuietlyRef = useRef(panelShown);
    useEffect(() => {
        if (!panelShown) panelOpenedQuietlyRef.current = false;
    }, [panelShown]);
    // One that waited for an agent's question to be answered leaves the person where they are, unless it covers the Page.
    const panelWaitedRef = useRef(false);
    useEffect(() => {
        if (!panelShown) panelWaitedRef.current = panelOpen;
    }, [panelOpen, panelShown]);
    // The first control in the content, or one marked for it, as ui-sdk's `auto` picks, but never the splitter. With no control, the Panel itself.
    const firstPanelStop = () => {
        const stops = [...panelRef.current.querySelectorAll('a[href], button, input, select, textarea, summary, iframe, [contenteditable], [tabindex]')]
            .filter((el) => el.tabIndex >= 0 && !el.matches('.plus-frame__splitter, :disabled') && !el.closest('[inert]') && el.checkVisibility?.({ visibilityProperty: true }) !== false);
        return stops.find((el) => el.matches('[autofocus], [data-autofocus]')) ?? stops[0] ?? panelRef.current;
    };
    const panelInitialFocus = panelPeekShown || (panelWaitedRef.current && !panelModal) || ((panelOpenedQuietlyRef.current || !panelTakesFocus) && panelState === 'docked') ? 'none' : firstPanelStop;

    // Closing hands focus back to what opened it, or to the toggle that is left
    // if that opener left the page. ui-sdk only asks when focus was inside or lost.
    const panelFinalFocus = useCallback(() => {
        const opener = panelOpenerRef.current;
        return opener && [opener, toggleRef.current, closeRef.current].find(canFocus);
    }, []);

    // The splitter's range never lets a resize collapse the Sidebar. Docked,
    // the widest width keeps the content floor beside whatever is docked now.
    // As an overlay AI panel beside a Sidebar docked by default, the narrowest
    // width stays too wide for the Panel to dock alone, which would collapse it.
    // A Details Panel never docks, so it always keeps the full 320..640 range.
    const room = frameWidth - FRAME_LAYOUT.pagePad * 2 - FRAME_LAYOUT.contentFloor;
    const splitterMax = panelCanDock(panelKind) && panelState === 'docked'
        ? dockedPanelMax({ frameWidth, sidebarDocked: layout.sidebar === 'docked' })
        : FRAME_LAYOUT.panelMax;
    const splitterMin = panelCanDock(panelKind) && panelState === 'overlay' && layout.sidebar === 'docked' && hand !== true
        ? clampPanelWidth(room + 1)
        : FRAME_LAYOUT.panelMin;
    const commitPanelWidth = useCallback((next) => setPanelWidth(clampPanelWidth(next)), []);

    const panelControl = useMemo(() => (hasPanel ? {
        open: panelOpen,
        setOpen: setPanelOpen,
        state: panelOpen ? panelState : 'none',
        opensAs: panelOpensAs,
        width: layout.panelWidth,
        panelId,
    } : null), [hasPanel, panelOpen, setPanelOpen, panelState, panelOpensAs, layout.panelWidth, panelId]);

    const lastPanelLook = useRef({ mode: panelCanDock(panelKind) ? 'docked' : 'overlay', width: panelWidth, narrow });
    const prevPanelLiveRef = useRef(panelPeekShown ? 'peek' : panelState);
    const panelEnteringRef = useRef(false);
    const makePanelDrawer = () => {
        // Closing, the resolver says 'none' and a width of nothing; the Panel keeps its last look for its exit.
        const live = panelPeekShown ? 'peek' : panelState;
        if (live !== prevPanelLiveRef.current) {
            panelEnteringRef.current = live !== 'none' && readyRef.current;
            prevPanelLiveRef.current = live;
        }
        const liveWidth = panelPeekShown
            ? (narrow ? layout.panelWidth : panelWidth)
            : (panelPreview ?? layout.panelWidth);
        if (live !== 'none') lastPanelLook.current = { mode: live, width: liveWidth, narrow };
        const { mode, width, narrow: lookNarrow } = live !== 'none'
            ? { mode: live, width: liveWidth, narrow }
            : lastPanelLook.current;
        const panelWidthPx = `${width}px`;
        // The splitter resizes from 1024 up; under it the Panel is fixed at 320, or full width under 768.
        const resizable = mode !== 'peek' && !lookNarrow;
        // ui-sdk names and roles the content as a dialog; the Panel is a landmark named by `panelLabel`.
        return (theirs) => (
            <div
                {...withoutDialogNaming(theirs)}
                // Modal overlays take dialog; docked, peeking, or non-modal floating Details stay a complementary landmark.
                role={panelModal ? 'dialog' : 'complementary'}
                aria-modal={panelModal ? 'true' : undefined}
                aria-label={panelLabel}
                tabIndex={-1}
                // ui-sdk sends Tab at either end back to the opener, which loops. A Panel that doesn't hold focus is part of the page, so the browser moves it.
                onKeyDown={(event) => { if (panelModal || event.key !== 'Tab') theirs.onKeyDown?.(event); }}
                className={`plus-frame__panel plus-frame__panel--${mode}${mode === 'overlay' && lookNarrow ? ' plus-frame__panel--narrow' : ''}`}
                data-entering={panelEnteringRef.current ? 'true' : undefined}
                data-reduced={reduced ? 'true' : undefined}
                style={{ ...theirs.style, '--frame-panel-width': panelWidthPx }}
                onPointerEnter={panelPeekShown ? cancelPanelLeave : undefined}
                onPointerLeave={panelPeekShown ? leavePanel : undefined}
            >
                <PanelHostContext.Provider value>
                    {/* A blocking panel is its own page, so its title stays an h1.
                        Docked, peeking and non-modal panels sit beside the page, so the title is an h2. */}
                    <HeadingLevelContext.Provider value={panelModal ? 1 : 2}>
                        {panel}
                    </HeadingLevelContext.Provider>
                </PanelHostContext.Provider>
                {/* After the content, so opening starts on the content and the handle is the last Tab stop. */}
                {resizable ? (
                    <PanelSplitter
                        width={panelWidth}
                        min={splitterMin}
                        max={Math.max(splitterMin, splitterMax)}
                        controls={panelId}
                        onCommit={commitPanelWidth}
                        onPreview={setPanelPreview}
                    />
                ) : null}
            </div>
        );
    };

    const classes = [
        'plus-frame',
        docked ? 'plus-frame--sidebar-docked' : '',
        hasSidebar ? 'plus-frame--with-sidebar' : '',
        pageWidth.narrow ? 'plus-frame--narrow' : '',
        className,
    ].filter(Boolean).join(' ');

    // A plain box: the `nav` inside the Sidebar is the navigation landmark. A leaving one is only
    // the exit's last frames: it is inert and hidden, and the live Sidebar owns the id and the ref.
    // Floating, it is the content of a non-modal ui-sdk `Dialog`, with no role or name of its own:
    // `theirs` are the props ui-sdk gives it (its ref and data attributes), minus the dialog's naming.
    const sidebarPanel = (isRaised, leaving, entering, theirs = {}) => {
        return (
            <div
                {...(isRaised ? withoutDialogNaming(theirs) : { ref: dockedRef })}
                id={leaving ? undefined : sidebarId}
                className={`plus-frame__sidebar plus-frame__sidebar--${isRaised ? 'raised' : 'docked'}`}
                data-entering={!leaving && entering ? 'true' : undefined}
                data-reduced={reduced ? 'true' : undefined}
                data-leaving={leaving && readyRef.current ? 'true' : undefined}
                hidden={leaving && (isRaised ? docked : !readyRef.current) ? true : undefined}
                style={isRaised ? theirs.style : (leaving && raised ? { visibility: 'hidden' } : undefined)}
                inert={panelModal || leaving}
                aria-hidden={leaving ? true : undefined}
                onPointerEnter={isRaised && !leaving ? cancelLeave : undefined}
                onPointerLeave={isRaised && !leaving ? leave : undefined}
            >
                {/* Hidden, and the box has no role, so a screen reader hears nothing new. */}
                {isRaised && !leaving && raisedName && <DialogTitle hidden aria-label={raisedName} />}
                {sidebar}
            </div>
        );
    };

    // The Page's toggle, drawn while the Sidebar is closed (or only peeking): it opens it.
    const toggleProps = useMemo(() => ({
        ref: toggleRef,
        // Each press swaps this button for the other, and a quick second one still counts.
        'data-press-as': 'sidebar-toggle',
        'aria-controls': raised ? sidebarId : undefined,
        'aria-keyshortcuts': ariaKeyshortcuts(SIDEBAR_SHORTCUT),
        onClick: toggle,
    }), [raised, sidebarId, toggle]);

    // The Sidebar's own toggle, at the end of its logo row: it closes it.
    const closeProps = useMemo(() => ({
        ref: closeRef,
        'data-press-as': 'sidebar-toggle',
        'aria-controls': sidebarId,
        'aria-keyshortcuts': ariaKeyshortcuts(SIDEBAR_SHORTCUT),
        onClick: toggle,
    }), [sidebarId, toggle]);

    // A pick in a floating Sidebar closes it and puts focus on the page picked. A docked one stays.
    const goToPage = useRef(false);
    const picked = useCallback(() => {
        if (stateRef.current !== 'overlay' && stateRef.current !== 'peeking') return;
        goToPage.current = true;
        closeRaised();
    }, [closeRaised]);
    useEffect(() => {
        if (!goToPage.current || raised) return;
        goToPage.current = false;
        const page = pageRef.current;
        // The page may have put focus somewhere of its own.
        if (page && !page.contains(document.activeElement)) borrowFocus(page).focus({ preventScroll: true });
    }, [raised]);

    const control = useMemo(() => (hasSidebar ? {
        picked,
        sidebar: docked || raised ? 'open' : 'closed',
        docked,
        floating: raised,
        pageToggle: !docked && !overlay,
        toggleProps,
        closeProps,
    } : null), [picked, hasSidebar, docked, raised, overlay, toggleProps, closeProps]);

    // The Page's toggle shows whenever the Sidebar is not docked or open over the Page.
    // With `toggleInPage` the page draws it in its own band, so the Frame leaves it out.
    const sidebarClosed = hasSidebar && !docked && !overlay;
    const ownToggle = sidebarClosed && !toggleInPage ? <FrameToggle /> : null;

    // `toggleInPage` without a `FrameToggle` leaves a closed Sidebar with no button to open it.
    const toggleDue = sidebarClosed && toggleInPage;
    useEffect(() => {
        if (process.env.NODE_ENV !== 'production' && toggleDue && !toggleRef.current) {
            console.warn('Frame: `toggleInPage` is set but no `FrameToggle` is mounted, so nothing opens the Sidebar.');
        }
    }, [toggleDue]);
    const hookedHeader = ownToggle && React.isValidElement(header) && header.type === Breadcrumb
        ? React.cloneElement(header, { 'data-redline': 'sidebar.closed.breadcrumb' })
        : header;
    const pageHead = ownToggle || header ? (
        <div className={['plus-frame__head', width === 'reading' ? 'plus-frame__head--reading' : '', ownToggle ? 'plus-frame__head--toggle' : ''].filter(Boolean).join(' ')}>
            {ownToggle}
            {hookedHeader}
        </div>
    ) : null;

    const panelDrawer = makePanelDrawer();
    const drawSidebar = (theirs) => sidebarPanel(true, !raised, raisedEnteringRef.current, theirs);

    let panelMode = null;
    if (panelPeekShown) panelMode = 'peeking';
    else if (hasPanel) panelMode = panelShown ? panelState : 'closed';
    const agentSetPanelOpen = (next) => {
        if (!hasPanel || typeof next !== 'boolean') return;
        if (!next) refuseAgentClose();
        if (next !== panelOpen) {
            // The page may refuse it, by a throw.
            setPanelOpen(next, { source: 'agent' });
            panelOpenedQuietlyRef.current = next;
        } else if (!next) setPanelPeeking(false);
    };

    const agentSetSidebarOpen = (next) => {
        if (!hasSidebar) return;
        // Under 1024 an opening Sidebar takes a floating Panel's place.
        if (next === true && narrow && panelState === 'overlay') refuseAgentClose();
        setSidebarOpen(next);
    };

    return useAgentLayer({
        name: 'frame',
        state: { sidebar: hasSidebar ? layout.sidebar : null, panel: panelMode, panelWidth: hasPanel ? panelWidth : null },
        actions: { setSidebarOpen: agentSetSidebarOpen, setPanelOpen: agentSetPanelOpen },
    }, (
        <div id={id} ref={frameRef} className={classes} style={style} data-redline={sidebarClosed ? 'sidebar.closed' : undefined} {...props}>
            {/* What an agent calls the Frame, whose actions open and close the Sidebar and Panel. A screen reader hears nothing new. */}
            <AgentLabel render={<span hidden>Page layout</span>} />
            <PageWidthContext.Provider value={pageWidth}>
            <PanelControlContext.Provider value={panelControl}>
                <SidebarControlContext.Provider value={control}>
                {collapsed ? (
                    <div className="plus-frame__edge" aria-hidden="true" onPointerEnter={peekSidebar} />
                ) : null}
                {/* The floating Sidebar's place in the tree, so Tab moves from it into the Page. */}
                {hasSidebar ? (
                    <div className="plus-frame__sidebar-host">
                        <Dialog open={raised} onOpenChange={handleSidebarOpenChange} modal={false} closeOnOutsidePress>
                            <DialogContent inline id={sidebarId} ref={setRaisedNode} initialFocus="none" finalFocus="none" render={drawSidebar} />
                        </Dialog>
                    </div>
                ) : null}

                {hasPanel && panelPeek && !panelOpen && !panelPeekShown ? (
                    <div className="plus-frame__panel-edge" aria-hidden="true" onPointerEnter={peekPanel} />
                ) : null}

                <div className="plus-frame__row">
                    {dockedPresent && hasSidebar ? sidebarPanel(false, !docked, dockedEnteringRef.current) : null}
                    {/* With an overlay Panel open the Page is out of reach for keyboards too. */}
                    <ScrollRegion ref={pageRef} as={surfaceDirect ? 'main' : 'div'} className="plus-frame__surface" inert={panelModal}>
                        {(() => {
                            const body = surfaceDirect ? children : (
                                <Content
                                    className={[
                                        'plus-frame__content',
                                        `plus-frame__content--${width}`,
                                        contentClassName,
                                    ].filter(Boolean).join(' ')}
                                    data-redline={sidebarClosed ? 'sidebar.closed.content' : undefined}
                                >
                                    {children}
                                </Content>
                            );
                            if (areaKey === undefined) return <>{pageHead}{body}</>;
                            // One structure whether or not the toggle shows, so a narrower window or a closed Sidebar never builds the page again.
                            // With the toggle in it, the header row stays put while the areas change under it.
                            return <AreaStage areaKey={areaKey} head={pageHead} headStays={Boolean(ownToggle)}>{body}</AreaStage>;
                        })()}
                    </ScrollRegion>
                    {/* The row's last child in every state, so docking or overlaying never remounts the Panel's content. */}
                    <Dialog
                        open={panelShown || panelPeekShown}
                        onOpenChange={handlePanelOpenChange}
                        // Modal only as an overlay, and only while no modal (or floating Panel) is over it.
                        modal={panelModal && !modalOpen ? 'trap-focus' : false}
                        closeOnOutsidePress={panelDismissible}
                    >
                        <DialogContent inline id={panelId} ref={setPanelNode} initialFocus={panelInitialFocus} finalFocus={panelFinalFocus} render={panelDrawer} />
                    </Dialog>
                </div>
                </SidebarControlContext.Provider>
            </PanelControlContext.Provider>
            </PageWidthContext.Provider>
        </div>
    ));
};

/**
 * The closed-Sidebar toggle, for a page that draws it in its own top band
 * (the Frame's `toggleInPage`). It shows whenever the Frame's own would: while
 * the Sidebar is neither docked nor open over the Page. It centers on the icon
 * column (x 32) when its band pads `--page-pad` at the inline start. Inside an
 * `areaKey` page it moves with the page's transition, since it is page content.
 */
export const FrameToggle = () => {
    const control = useSidebarControl();
    if (!control?.pageToggle) return null;
    return (
        <IconButton
            className="plus-frame__toggle"
            appearance="subtle"
            icon="bars"
            label="Open sidebar"
            tooltip="Open sidebar · Ctrl ["
            aria-expanded={false}
            data-redline="sidebar.closed.toggle"
            {...control.toggleProps}
        />
    );
};

Frame.propTypes = {
    /** Id set on the frame element. */
    id: PropTypes.string,
    /** Current Sidebar area key: changing it fades the old page out on `appearance.fast`, then fades the new page in on `appearance.default`. Pass it from the first render or never: adding or removing it starts the page again. */
    areaKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The Page's header row, the top band (36 high, y 24 to 60), level with the logo row: the breadcrumb. While the Sidebar is closed it follows the toggle.
     * @ds-context Used in: Frame.header (ds guide frame)
     */
    header: PropTypes.node,
    /** The Sidebar, `<Sidebar user activeId />`: every default Frame passes one. Without it there is no Sidebar and no toggle (the bare type).
     * @ds-context Used in: Frame.sidebar (ds guide frame)
     */
    sidebar: PropTypes.node,
    /** Sets the Sidebar's default request: true opens it, false closes it. Under 1024 it never docks. Unset opens it where it fits. */
    sidebarDocked: PropTypes.bool,
    /** Panel area content, usually a `PanelContainer` and its parts. Without it there is no Panel.
     * @ds-context Used in: Frame.panel (ds guide frame)
     */
    panel: PropTypes.node,
    /** Whether the Panel is a Details Panel (`'details'`, the default — always floats over the Page with no Blanket) or the dockable AI panel (`'ai'`). */
    panelKind: PropTypes.oneOf(['ai', 'details']),
    /** The Panel's complementary landmark name, named for its content. */
    panelLabel: PropTypes.string,
    /** Controlled open state. Leave unset to let the Frame keep it (and remember it for the tab). */
    panelOpen: PropTypes.bool,
    /** Uncontrolled: whether the Panel starts open when the tab has nothing remembered. */
    defaultPanelOpen: PropTypes.bool,
    /** Called with the next open state whenever the Panel opens or closes. When an agent does it, `{ source: 'agent' }` comes second, and a throw refuses it with those words. */
    onPanelOpenChange: PropTypes.func,
    /** The width (px) the Panel opens at when the tab has nothing remembered: 320 to 640, default 400. */
    panelDefaultWidth: PropTypes.number,
    /** Hovering the Frame's right edge peeks a closed Panel over the Page, with no Blanket. Off by default. */
    panelPeek: PropTypes.bool,
    /** Whether a docked Panel takes focus as it opens. Turn it off when the page opens the Panel by itself while a person is on something else. A Panel that covers the Page always takes it. */
    panelTakesFocus: PropTypes.bool,
    /** The sessionStorage key the Panel's width and open state are kept under; null keeps nothing. */
    panelStorageKey: PropTypes.string,
    /** Content type: default caps the grid at 1232, full has no cap (chat, a board, a wide table), reading caps it at 864. */
    width: PropTypes.oneOf(['default', 'full', 'reading']),
    /** Element for the content box. `main` by default, the Page's landmark; pass `div` when the page supplies its own `main`. */
    contentAs: PropTypes.elementType,
    /** Extra class names added to the content box beside the component's own. */
    contentClassName: PropTypes.string,
    /** Render children straight into the page, with no content box or grid (full-bleed views). The Page itself is then the `main`. */
    surfaceDirect: PropTypes.bool,
    /** The page draws the closed-Sidebar toggle in its own top band, so the Frame adds no row for it: the page must mount `FrameToggle` there. For a full-bleed page (`surfaceDirect`) whose band runs to the Frame's edges. */
    toggleInPage: PropTypes.bool,
    /** Extra class names added to the frame element beside the component's own. */
    className: PropTypes.string,
    /** Inline styles on the frame element. */
    style: PropTypes.object,
    /** Content slot
     * @ds-context Used in: Frame.children (ds guide frame)
     */
    children: PropTypes.node,
};

export default Frame;
