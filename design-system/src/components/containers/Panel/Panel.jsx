import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Dialog, DialogContent } from '@ui-sdk/react/dialog';
import { mergeProps } from '@ui-sdk/react/primitive';
import { useHeldOpen, isPressSpent, useSurfaceLayer, getOverlayPortalRoot, useResolvedElement, openOverlayCount, changeDetails } from '@/lib/overlay';
import { useKeyboardOpen } from '@/lib/overlayMotion';
import { useMotionReduced } from '@/lib/motionPreference';
import Heading from '../../text-and-data-display/Heading';
import Icon from '../../images-and-icons/Icon';
import IconButton from '../../buttons/IconButton';
import { HeadingLevelContext } from '@/lib/headingLevel';
import { usePanelControl } from '../Frame/PanelControl';
import { useCoveredPageInert } from './useCoveredPageInert';
// The bar's measured width, which the end padding gives up (`styles/_scrollbar.scss`).
import '@/lib/scrollbarReveal';
import './Panel.scss';

/**
 * PanelProvider / usePanelManager: the width a Panel opens at and the setter
 * that changes it, shared with whatever opens the panel.
 */
const PanelContext = createContext(null);

/** The width a Panel opens at when nothing sets one: the Frame's Panel area default, 400. */
const DEFAULT_WIDTH = 'var(--panel-width-default)';

/**
 * Set by a host that owns the Panel's width, fill and edge (the Frame's Panel
 * area). Inside one, a PanelContainer fills the host and paints no fill or edge
 * of its own, so the host can paint them by state.
 */
export const PanelHostContext = createContext(false);

export const PanelProvider = ({ defaultWidth = DEFAULT_WIDTH, children }) => {
    const [width, setWidth] = useState(defaultWidth);
    const value = useMemo(() => ({ width, setWidth }), [width]);
    return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
};

PanelProvider.propTypes = {
    defaultWidth: PropTypes.string,
    children: PropTypes.node,
};

export const usePanelManager = () => {
    const context = useContext(PanelContext);
    if (!context) throw new Error('usePanelManager must be used within a PanelProvider');
    return context;
};

// The floating Panels that are open: where each one floats, and what closes it.
const floatingPanels = new Set();

/**
 * One floating Panel at a time: while `area` is given the Panel floats in it, and
 * opening it closes any other floating Panel over the same page. ui-sdk closes
 * a non-modal layer only on a press outside, so a keyboard would leave both open.
 * `isQuiet` is a Panel the page loaded with, which closes nothing.
 */
const useOneFloatingPanel = (area, close, isQuiet = false) => {
    const latest = useRef(null);
    latest.current = { close, isQuiet };
    useEffect(() => {
        if (!area) return undefined;
        const others = [...floatingPanels].filter((other) => area.contains(other.area) || other.area.contains(area));
        const panel = { area, close: () => latest.current.close() };
        floatingPanels.add(panel);
        // After ui-sdk has moved focus into this one, so the one that closes doesn't pull it back.
        if (!latest.current.isQuiet) queueMicrotask(() => others.filter((other) => floatingPanels.has(other)).forEach((other) => other.close()));
        return () => { floatingPanels.delete(panel); };
    }, [area]);
};

/** Where a PanelOverlay opens: `start` beside the Sidebar (the Inbox), `end` at the far edge. */
export const PANEL_PLACEMENTS = ['start', 'end'];

/**
 * PanelOverlay: a Panel that floats over the Page with no Blanket, opened from
 * a trigger (the Sidebar's bell opens the Inbox).
 *
 * - `placement="start"` docks it on the Sidebar's end edge, 360 wide
 *   (`--inbox-width`), over the Page and never over the Sidebar; `"end"` opens
 *   at the far edge at `--panel-width-default`.
 * - It is a non-modal ui-sdk Dialog: beside the page, the page stays usable.
 *   Covering the whole app, as on a phone, the page behind it is inert until
 *   it closes (flags and live regions stay).
 *   Tab moves on to the page from either end. Escape closes it from inside or
 *   beside it, and so do a press outside and another floating Panel opening. A
 *   press on the trigger is the trigger's own toggle. Closing returns focus to
 *   the trigger, except after a press outside or for another Panel, which
 *   leaves it where it landed.
 * - It fades in and out on `appearance.fast`, like a menu: a keyboard open
 *   shows with no animation, and in-app Reduced mode shows it with none at all.
 *
 * Put a `PanelContainer` and its parts inside; the container fills the overlay.
 * The overlay sits in `container`, the host it is positioned against.
 */
export const PanelOverlay = ({
    open = false,
    onOpenChange,
    placement = 'start',
    label,
    container,
    triggerRef,
    width,
    className,
    children,
}) => {
    const reduced = useMotionReduced();
    const keyboard = useKeyboardOpen(open);

    const resolved = useResolvedElement(container);
    const host = container == null ? getOverlayPortalRoot() : resolved;
    const [visible] = useHeldOpen(open && Boolean(host), { owner: triggerRef?.current, inline: true });

    const [panelNode, setPanelNode] = useState(null);
    useCoveredPageInert(panelNode, Boolean(open) && visible);
    // A press outside, or another Panel opening, leaves focus where it landed; every other close gives it back to the trigger.
    const [leavesFocus, setLeavesFocus] = useState(false);
    useEffect(() => { if (visible) setLeavesFocus(false); }, [visible]);
    // ui-sdk focuses without scrolling, so a page scrolled down would leave the Panel out of view.
    // A page that loads with the Panel open stays at its top.
    const openFromLoad = useRef(open);
    if (!open) openFromLoad.current = false;
    useEffect(() => {
        if (!visible || !panelNode || openFromLoad.current) return undefined;
        const show = () => [panelNode, document.activeElement].forEach((node) => node.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' }));
        if (panelNode.contains(document.activeElement)) {
            show();
            return undefined;
        }
        panelNode.addEventListener('focusin', show, { once: true });
        return () => panelNode.removeEventListener('focusin', show);
    }, [visible, panelNode]);

    const handleOpenChange = (next, details) => {
        if (next) return;
        if (details?.reason === 'outside-press') {
            const target = details.event?.target;
            // The trigger toggles by itself, and a press that closed a menu closes only that.
            if (triggerRef?.current?.contains(target) || isPressSpent(details.event)) {
                details.cancel();
                return;
            }
        }
        onOpenChange?.(false, details);
        if (details?.reason === 'outside-press' && !details.canceled) setLeavesFocus(true);
    };

    useSurfaceLayer({
        open: visible,
        owner: triggerRef?.current,
        surface: panelNode,
        anywhere: true,
        onEscape: (event) => {
            if (openOverlayCount() > 0) return;
            onOpenChange?.(false, changeDetails('escape-key', event));
        },
    });

    useOneFloatingPanel(visible ? host : null, () => {
        const details = changeDetails('panel-opened');
        onOpenChange?.(false, details);
        if (!details.canceled) setLeavesFocus(true);
    }, openFromLoad.current);

    // ui-sdk names the panel from its own title; the overlay is a landmark named by `label`.
    const drawPanel = ({ 'aria-labelledby': _labelledBy, 'aria-describedby': _describedBy, 'aria-label': _label, style, ...theirs }) => (
        <div
            {...theirs}
            role="complementary"
            aria-label={label}
            tabIndex={-1}
            // ui-sdk sends Tab at either end back to the trigger, which loops. The Panel is part of the page, so the browser moves it.
            onKeyDown={(event) => { if (event.key !== 'Tab') theirs.onKeyDown?.(event); }}
            className={clsx('plus-panel-overlay', `plus-panel-overlay--${placement}`, className)}
            data-reduced={reduced ? 'true' : undefined}
            data-instant={keyboard ? 'keyboard' : undefined}
            style={{ ...style, ...(width ? { width } : null) }}
        >
            <PanelHostContext.Provider value>
                {/* A landmark in the page even when it covers it, so its title is an h2 under the page's h1. */}
                <HeadingLevelContext.Provider value={2}>{children}</HeadingLevelContext.Provider>
            </PanelHostContext.Provider>
        </div>
    );

    // `inline`: it is placed against its host, so it is part of the page there and every popup opens above it.
    return host && createPortal(
        <Dialog open={visible} onOpenChange={handleOpenChange} modal={false} closeOnOutsidePress>
            <DialogContent
                inline
                ref={setPanelNode}
                finalFocus={leavesFocus ? 'none' : () => triggerRef?.current}
                render={drawPanel}
            />
        </Dialog>,
        host,
    );
};

PanelOverlay.propTypes = {
    /** Whether the overlay is open. */
    open: PropTypes.bool,
    /** Called with `false` and the change details (`reason`, `event`, `cancel()`) on Escape, a press outside or another floating Panel opening. */
    onOpenChange: PropTypes.func,
    /** `start` beside the Sidebar at `--inbox-width`; `end` at the far edge at `--panel-width-default` */
    placement: PropTypes.oneOf(PANEL_PLACEMENTS),
    /** The complementary landmark's name, such as "Inbox" */
    label: PropTypes.string.isRequired,
    /** The positioned host the overlay opens in, an element the page owns */
    container: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any }), PropTypes.object]),
    /** The control that opened it, as a ref: focus returns to it and a press on it is not an outside press */
    triggerRef: PropTypes.shape({ current: PropTypes.any }),
    /** Overrides the placement's width */
    width: PropTypes.string,
    className: PropTypes.string,
    /**
     * @ds-context Used in: PanelOverlay.children (ds guide panel)
     */
    children: PropTypes.node,
};

/** PanelContainer: the panel's own surface, at a fixed or the provider's width. */
export const PanelContainer = ({ width, className, style, children, ...props }) => {
    const panelContext = useContext(PanelContext);
    const hosted = useContext(PanelHostContext);
    // In the Frame's Panel area it is Details or the AI panel, and may float. One that holds focus stays: the page behind it opens nothing.
    const control = usePanelControl();
    const [node, setNode] = useState(null);
    const area = control?.state === 'overlay' && node?.closest('.plus-frame__panel') ? node.closest('.plus-frame') : null;
    useOneFloatingPanel(area, () => { if (!node.closest('[aria-modal="true"]')) control.setOpen(false); });
    const resolvedWidth = hosted ? '100%' : (width ?? panelContext?.width ?? DEFAULT_WIDTH);

    return (
        <section
            className={clsx('plus-panel', hosted && 'plus-panel--hosted', className)}
            {...mergeProps({ ref: setNode }, props)}
            style={{ width: resolvedWidth, ...style }}
        >
            {children}
        </section>
    );
};

PanelContainer.propTypes = {
    /** Falls back to the nearest PanelProvider's width, then `--panel-width-default` (400). Inside the Frame's Panel area it fills the area instead. */
    width: PropTypes.string,
    /** Extra class names added to the panel element beside the component's own. */
    className: PropTypes.string,
    /**
     * Panel parts: header, body and footer.
     * @ds-context Used in: Panel.children (ds guide panel)
     */
    children: PropTypes.node,
};

/**
 * PanelHeader: a side panel's title (which can take two lines) and a plain ×
 * level with the first line. Optional `backAction`, `titleIcon` and `actions`
 * remain for panels that need them (such as Inbox's text action or AI chat's
 * icon and controls). The title follows the host's heading level: an h1 when
 * the panel blocks the page, an h2 when it sits beside it.
 */
export const PanelHeader = ({ backAction, titleIcon, title, actions, className, ...props }) => (
    <header className={clsx('plus-panel-header', className)} {...props}>
        {backAction && <div className="plus-panel-header-back">{backAction}</div>}
        {titleIcon && <div className="plus-panel-header-icon">{titleIcon}</div>}
        <div className="plus-panel-header-title"><Heading size="xs">{title}</Heading></div>
        {actions && <PanelActionGroup className="plus-panel-header-actions">{actions}</PanelActionGroup>}
    </header>
);

PanelHeader.propTypes = {
    backAction: PropTypes.node,
    titleIcon: PropTypes.node,
    title: PropTypes.node,
    actions: PropTypes.node,
    className: PropTypes.string,
};

/** PanelActionGroup: the row an action-component family (Close, More, …) sits in. */
export const PanelActionGroup = ({ className, children, ...props }) => (
    <div className={clsx('plus-panel-action-group', className)} {...props}>{children}</div>
);

PanelActionGroup.propTypes = { className: PropTypes.string, children: PropTypes.node };

/** PanelSubheader: a row of secondary content under the header. */
export const PanelSubheader = ({ className, children, ...props }) => (
    <div className={clsx('plus-panel-subheader', className)} {...props}>{children}</div>
);

PanelSubheader.propTypes = { className: PropTypes.string, children: PropTypes.node };

/** PanelBody: the panel's scrollable main content. */
export const PanelBody = ({ className, children, ...props }) => (
    <div className={clsx('plus-panel-body', className)} {...props}>{children}</div>
);

PanelBody.propTypes = { className: PropTypes.string, children: PropTypes.node };

/**
 * PanelFooter: actions and an optional disclaimer line. A panel you step
 * through has a footer with the plain Previous and Next pair at the start of
 * its button row (the exception to "reading has no footer").
 */
export const PanelFooter = ({ className, children, ...props }) => (
    <footer className={clsx('plus-panel-footer', className)} {...props}>{children}</footer>
);

PanelFooter.propTypes = { className: PropTypes.string, children: PropTypes.node };

/** PanelDisclaimer: the small-print line a PanelFooter carries beside its actions. */
export const PanelDisclaimer = ({ className, children, ...props }) => (
    <p className={clsx('plus-panel-disclaimer', className)} {...props}>{children}</p>
);

PanelDisclaimer.propTypes = { className: PropTypes.string, children: PropTypes.node };

// `icon` is an icon name, drawn at `size` when one is given. The Icon element is made when the action renders, so
// this module does not read `Icon` while the components barrel is still loading (AI chat, in that barrel, imports it).
// Panel icon actions are plain (`appearance="subtle"`); page, Section and Card headers keep the gray `default`.
const actionIconButton = (icon, label, size, spacing = 'compact') => {
    const Action = ({ onClick, ...props }) => (
        <IconButton icon={size ? <Icon name={icon} size={size} /> : icon} label={label} appearance="subtle" spacing={spacing} onClick={onClick} {...props} />
    );
    Action.propTypes = { onClick: PropTypes.func };
    Action.displayName = `Panel${label.replace(/\s+/g, '')}Action`;
    return Action;
};

export const PanelBackAction = actionIconButton('arrow-left', 'Back');
export const PanelCloseAction = actionIconButton('xmark', 'Close');
export const PanelMoreAction = actionIconButton('ellipsis', 'More actions');
export const PanelUpAction = actionIconButton('chevron-up', 'Previous', 12, 'default');
export const PanelDownAction = actionIconButton('chevron-down', 'Next', 12, 'default');
export const PanelNewTabAction = actionIconButton('arrow-up-right-from-square', 'Open in new tab');
export const PanelViewSwitcher = actionIconButton('table-columns', 'Switch view');

export default PanelContainer;
