import { useCallback, useLayoutEffect, useState } from 'react';
import { Popover, PopoverContent } from '@ui-sdk/react/popover';
import { useLayer } from '@/lib/overlay';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen } from '@/lib/overlayMotion';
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
        if (!open) return null;
        return (
            <div
                {...props}
                ref={surfaceRef}
                className={classes}
                data-reduced={reduced ? 'true' : undefined}
                data-instant={keyboard ? 'keyboard' : undefined}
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
                role={props.role}
                className={classes}
                data-reduced={reduced ? 'true' : undefined}
                data-instant={keyboard ? 'keyboard' : undefined}
                style={{ ...contentProps.style, ...style }}
                onMouseDown={preserveFieldFocus ? (event) => event.preventDefault() : props.onMouseDown}
            >
                {children}
            </PopoverContent>
        </Popover>
    );
}
