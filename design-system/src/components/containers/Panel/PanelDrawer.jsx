import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerHandle, DrawerTrigger } from '@ui-sdk/react/drawer';
import { changeDetails, getOverlayPortalRoot, renderTrigger, useHeldOpen, useOpenSurface, useSurfaceLayer } from '@/lib/overlay';
import { useKeyboardOpen } from '@/lib/overlayMotion';
import { useMotionReduced } from '@/lib/motionPreference';
import { HeadingLevelContext } from '@/lib/headingLevel';
import { PanelContainer, PanelHostContext } from './Panel';
import './PanelDrawer.scss';

/** The edges a PanelDrawer can come from. `start` and `end` follow the writing direction. */
export const PANEL_DRAWER_SIDES = ['start', 'end', 'bottom', 'top'];

/** A snap point as a height: a fraction of the window up to 1, pixels above it, or its own unit. */
const snapHeight = (point) => {
    if (typeof point !== 'number') return point;
    return point <= 1 ? `${point * 100}dvh` : `${point}px`;
};

// ui-sdk moves the sheet with its own spring, so it is given PLUS's `spatial.default` one (stiffness 440,
// no overshoot). A keyboard open and in-app Reduced mode arrive at once; the system setting is ui-sdk's fade.
const SPRING = { response: 0.3, dampingRatio: 1, momentumDampingRatio: 1 };
const AT_ONCE = { response: 0.01, dampingRatio: 1, momentumDampingRatio: 1 };

/**
 * PanelDrawer: a Panel as a sheet that slides in from an edge of the window,
 * over a Blanket. It is built on ui-sdk's Drawer: focus stays inside it, Escape
 * or a press on the Blanket closes it, focus returns to what opened it, and it
 * can be dragged back to its edge. With `snapPoints` a top or bottom sheet rests
 * at set heights, and a handle steps between them with a press or the arrow keys.
 *
 * Put Panel parts inside. For a Panel that stays beside the page, use the
 * Frame's Panel area or `PanelOverlay`.
 */
const PanelDrawer = ({ open: openProp, defaultOpen = false, onOpenChange, trigger, side = 'end', label, dismissible = true, snapPoints, defaultSnapPoint, className, children }) => {
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const asksToOpen = openProp ?? ownOpen;
    const reduced = useMotionReduced();
    const keyboard = useKeyboardOpen(asksToOpen);
    const [node, setNode] = useState(null);
    const [open] = useHeldOpen(asksToOpen, { surface: node });

    // The sheet is as tall as its largest snap point, so what it shows is sized to the one it rests on:
    // a footer stays in view at every height.
    // Only a top or bottom sheet has them: a side drawer keeps the Panel's one width.
    const points = side === 'top' || side === 'bottom' ? snapPoints : undefined;
    const firstSnap = defaultSnapPoint ?? points?.[0];
    const [snap, setSnap] = useState(firstSnap);
    // Each opening starts at the first one again, whether it or the page opened it.
    const [asked, setAsked] = useState(asksToOpen);
    if (asked !== asksToOpen) {
        setAsked(asksToOpen);
        if (asksToOpen) setSnap(firstSnap);
    }

    const change = (next, details) => {
        onOpenChange?.(next, details);
        if (!details?.canceled && openProp === undefined) setOwnOpen(next);
    };

    useSurfaceLayer({ open, surface: node, onEscape: (event) => { if (dismissible) change(false, changeDetails('escape-key', event)); } });
    useOpenSurface(open, node, true);

    return (
        <Drawer
            open={open}
            onOpenChange={change}
            side={side}
            dismissible={dismissible}
            snapPoints={points}
            snapPoint={points ? snap : undefined}
            onSnapPointChange={points ? setSnap : undefined}
            container={getOverlayPortalRoot()}
            physics={reduced || keyboard ? AT_ONCE : SPRING}
        >
            {trigger && <DrawerTrigger render={renderTrigger(trigger)} />}
            <DrawerBackdrop className="plus-panel-drawer-blanket" />
            <DrawerContent
                ref={setNode}
                aria-label={label}
                className={clsx('plus-panel-drawer', points && 'plus-panel-drawer--snap', className)}
            >
                <div
                    className="plus-panel-drawer-view"
                    style={points ? { height: snapHeight(snap) } : undefined}
                >
                    {points && <DrawerHandle className="plus-panel-drawer-handle" aria-label={`Resize ${label}`} />}
                    <PanelHostContext.Provider value>
                        {/* It covers the page, so its title is the h1. */}
                        <HeadingLevelContext.Provider value={1}>
                            <PanelContainer className="plus-panel-drawer-panel">{children}</PanelContainer>
                        </HeadingLevelContext.Provider>
                    </PanelHostContext.Provider>
                </div>
            </DrawerContent>
        </Drawer>
    );
};

PanelDrawer.propTypes = {
    /** Whether it is open, when the page holds it. */
    open: PropTypes.bool,
    /** Whether it starts open, when it holds itself. */
    defaultOpen: PropTypes.bool,
    /** Called with `(open, details)`: the reason, the event and `cancel()`, which keeps it as it is. */
    onOpenChange: PropTypes.func,
    /** The control that opens it. Focus returns to it on close. */
    trigger: PropTypes.element,
    /** The edge it comes from. */
    side: PropTypes.oneOf(PANEL_DRAWER_SIDES),
    /** The dialog's name, such as "Session filters". */
    label: PropTypes.string.isRequired,
    /** `false` keeps Escape, the Blanket and a drag from closing it, for a form with unsaved changes. */
    dismissible: PropTypes.bool,
    /** Heights a top or bottom sheet can rest at: fractions of the window up to 1, pixels or `"20rem"`. */
    snapPoints: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.number, PropTypes.string])),
    /** The snap point it opens at. */
    defaultSnapPoint: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    className: PropTypes.string,
    /** Panel parts: header, body and footer. */
    children: PropTypes.node,
};

/** Makes one button close the drawer around it: `<PanelDrawerClose><PanelCloseAction /></PanelDrawerClose>`. */
export const PanelDrawerClose = ({ children }) => <DrawerClose render={renderTrigger(children)} />;

PanelDrawerClose.propTypes = {
    /** The one button to draw. */
    children: PropTypes.element.isRequired,
};

export default PanelDrawer;
