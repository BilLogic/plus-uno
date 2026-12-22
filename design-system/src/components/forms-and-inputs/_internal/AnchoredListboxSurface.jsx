import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Popover, PopoverContent } from '@ui-sdk/react/popover';
import { useLayer } from '@/lib/overlay';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen, useOverlayPresence } from '@/lib/overlayMotion';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import './Listbox.scss';

/** Which side of the field the popup lines up with. */
const PLACEMENTS = { left: 'bottom-start', center: 'bottom', right: 'bottom-end' };

/** Whether `node` is inside the element `anchor`. */
const within = (anchor, node) => Boolean(anchor && node && anchor.contains(node));

/**
 * Field-popup placement, layer and focus; an unanchored list stays inline.
 * A list is at least as wide as its field; `hugContent` lets a popup that is
 * not a list of options (a calendar) be as wide as its content instead.
 *
 * It is a ui-sdk Popover that never takes focus. The field keeps it, so focus
 * moving between the field and the popup, and a press on the field, do not
 * close it. Any other close calls `onClose(reason, event)` with `'escape'` or `'outside'`.
 */
export default function AnchoredListboxSurface({
    open,
    anchorRef,
    align = 'left',
    onClose,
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
            if (within(anchorRef?.current, event?.target) || within(anchorRef?.current, event?.relatedTarget)) {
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
            {...{ open, layer, layerRef, contentProps, surfaceRef, preserveFieldFocus, hugContent, classes, reduced, keyboard, style }}
            {...props}
        >
            {children}
        </AnchoredPopover>
    );
}

function AnchoredPopover({
    open, layer, layerRef, contentProps, surfaceRef, preserveFieldFocus, hugContent, classes, reduced, keyboard, style, children, ...props
}) {
    // One stable ref: a new one each render would hand the layer a null and the node again.
    const setRef = useCallback((node) => {
        layerRef(node);
        if (typeof surfaceRef === 'function') surfaceRef(node);
        else if (surfaceRef) surfaceRef.current = node;
    }, [layerRef, surfaceRef]);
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
                initialFocus="none"
                finalFocus="none"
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
                    if (preserveFieldFocus) pressKeepsFocus(event);
                }}
            >
                {children}
            </PopoverContent>
        </Popover>
    );
}
