import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Popover, PopoverContent } from '@ui-sdk/react/popover';
import { useLayer } from '@/lib/overlay';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen, useOverlayPresence } from '@/lib/overlayMotion';
import './Listbox.scss';

/** Which side of the field the popup lines up with. */
const PLACEMENTS = { left: 'bottom-start', center: 'bottom', right: 'bottom-end' };

/** Whether `node` is inside the element `anchor`. */
const within = (anchor, node) => Boolean(anchor && node && anchor.contains(node));

const TAB_STOPS = 'a[href], button, input, select, textarea, [tabindex]';

/** The first control in `surface` that Tab stops at; the surface itself when it has none. */
const firstTabStop = (surface) => [...surface.querySelectorAll(TAB_STOPS)]
    .find((node) => node.tabIndex >= 0 && !node.disabled && node.type !== 'hidden') ?? surface;

/** Scrolls the lists around `node`, never the page, just far enough to show it. */
const revealInside = (surface, node) => {
    for (let box = node.parentElement; box && surface.contains(box); box = box.parentElement) {
        const row = node.getBoundingClientRect();
        const view = box.getBoundingClientRect();
        if (box.scrollHeight <= box.clientHeight) continue;
        if (row.top < view.top) box.scrollTop -= view.top - row.top;
        else if (row.bottom > view.bottom) box.scrollTop += row.bottom - view.bottom;
    }
};

/**
 * Field-popup placement, layer and focus; an unanchored list stays inline.
 * A list is at least as wide as its field; `hugContent` lets a popup that is
 * not a list of options (a calendar) be as wide as its content instead.
 *
 * It is a ui-sdk Popover. Focus moving between the field and the popup, and a
 * press on the field, do not close it. Any other close calls
 * `onClose(reason, event)` with `'escape'` or `'outside'`.
 *
 * Pass `controlRef`, the field's own control, and the popup handles focus by
 * ui-sdk's rules, so the field never moves it:
 * - Opening leaves focus on the control, or moves it to `initialFocus`: a
 *   selector, or a function that takes the surface and returns an element.
 * - Tab from the control goes into the open popup, and on past its last control
 *   to whatever follows the field.
 * - A close while focus is inside gives it back to the control, whatever closed
 *   it. Focus that has moved to another control stays there.
 *
 * Without `controlRef` the popup never moves focus.
 */
export default function AnchoredListboxSurface({
    open,
    anchorRef,
    align = 'left',
    onClose,
    controlRef,
    initialFocus,
    surfaceRef,
    preserveFieldFocus = false,
    hugContent = false,
    className = '',
    style,
    children,
    ...props
}) {
    const reduced = useMotionReduced();
    const keyboard = useKeyboardOpen(open);
    // An unanchored list has no ui-sdk popup to hold it for its exit fade.
    const ownRef = useRef(null);
    const inlineRef = surfaceRef ?? ownRef;
    const inlinePresent = useOverlayPresence(Boolean(open && !anchorRef), inlineRef);
    // The anchor has to be the element, so it is read into state after the field has mounted.
    const [anchor, setAnchor] = useState(null);
    useLayoutEffect(() => { setAnchor(anchorRef?.current ?? null); });

    const layer = useLayer({
        placement: PLACEMENTS[align] ?? 'bottom-start',
        anchor: anchorRef ? anchor : undefined,
        layer: '--layer-popup',
        open: Boolean(open && anchorRef),
        onOpenChange: (next, details) => {
            if (next) return;
            const event = details?.event;
            // The field and the popup share focus, and a press on the field is not outside.
            // A `focusin` names where focus went as its target; a `focusout`, as its related target.
            const wentTo = event?.type === 'focusout' ? event.relatedTarget : event?.target;
            if (within(anchorRef?.current, wentTo)) {
                details?.cancel?.();
                return;
            }
            onClose?.(details?.reason === 'escape-key' ? 'escape' : 'outside', event);
        },
    });

    const classes = ['plus-listbox', anchorRef ? 'plus-listbox--floating' : '', hugContent ? 'plus-listbox--hug' : '', className].filter(Boolean).join(' ');

    if (!anchorRef) {
        if (!inlinePresent) return null;
        return (
            <div
                {...props}
                ref={inlineRef}
                className={classes}
                data-reduced={reduced ? 'true' : undefined}
                data-instant={keyboard ? 'keyboard' : undefined}
                data-ending-style={!open ? '' : undefined}
                aria-hidden={!open ? true : undefined}
                inert={!open ? true : undefined}
                style={style}
            >
                {children}
            </div>
        );
    }

    const { ref: layerRef, ...contentProps } = layer.contentProps;
    return (
        <AnchoredPopover
            {...{ open, layer, layerRef, contentProps, anchor, controlRef, initialFocus, surfaceRef, preserveFieldFocus, hugContent, classes, reduced, keyboard, style }}
            {...props}
        >
            {children}
        </AnchoredPopover>
    );
}

function AnchoredPopover({
    open, layer, layerRef, contentProps, anchor, controlRef, initialFocus, surfaceRef, preserveFieldFocus, hugContent, classes, reduced, keyboard, style, children, ...props
}) {
    // One stable ref: a new one each render would hand the layer a null and the node again.
    const setRef = useCallback((node) => {
        layerRef(node);
        if (typeof surfaceRef === 'function') surfaceRef(node);
        else if (surfaceRef) surfaceRef.current = node;
    }, [layerRef, surfaceRef]);

    // ui-sdk moves Tab from a trigger part into its popup. A field typed into cannot be
    // one, since a trigger takes Space and Enter as presses, so Tab is taken here.
    const surface = layer.surfaceNode;
    useEffect(() => {
        if (!open || !controlRef || !anchor || !surface) return undefined;
        const onKeyDown = (event) => {
            if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            firstTabStop(surface).focus({ preventScroll: true });
        };
        anchor.addEventListener('keydown', onKeyDown);
        return () => anchor.removeEventListener('keydown', onKeyDown);
    }, [open, controlRef, anchor, surface]);

    const startFocus = () => {
        const target = typeof initialFocus === 'function' ? initialFocus(surface) : surface?.querySelector(initialFocus);
        if (target) revealInside(surface, target);
        // Nothing to go to, as in an empty list: focus stays on the field.
        return target ?? controlRef.current;
    };
    return (
        <Popover
            open={Boolean(open)}
            onOpenChange={layer.onOpenChange}
            onDismissAttempt={layer.onDismissAttempt}
            modal={false}
            container={layer.container}
        >
            <PopoverContent
                {...contentProps}
                {...props}
                ref={setRef}
                initialFocus={controlRef && initialFocus ? startFocus : 'none'}
                finalFocus={controlRef ? () => controlRef.current : 'none'}
                // ui-sdk allows only dialog-like roles here, named by a trigger this popup does not have.
                // A list is not a dialog, so without a caller's role the surface has none.
                render={props.role ? undefined : ({ role: _role, 'aria-labelledby': _by, ...rest }) => <div {...rest} />}
                className={classes}
                data-reduced={reduced ? 'true' : undefined}
                data-instant={keyboard ? 'keyboard' : undefined}
                // A closing popup is out of reach while it fades.
                aria-hidden={!open ? true : undefined}
                inert={!open ? true : undefined}
                style={{ ...contentProps.style, ...style }}
                onMouseDown={(event) => {
                    props.onMouseDown?.(event);
                    if (preserveFieldFocus) event.preventDefault();
                }}
            >
                {children}
            </PopoverContent>
        </Popover>
    );
}
