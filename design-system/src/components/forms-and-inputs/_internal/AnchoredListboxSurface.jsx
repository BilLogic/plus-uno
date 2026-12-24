import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTitle } from '@ui-sdk/react/popover';
import { useLayer } from '@/lib/overlay';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen, useOverlayPresence } from '@/lib/overlayMotion';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import './Listbox.scss';

/** Which side of the field the popup lines up with. */
const PLACEMENTS = { left: 'bottom-start', center: 'bottom', right: 'bottom-end' };

/** Whether `node` is inside the element `anchor`. */
const within = (anchor, node) => Boolean(anchor && node && anchor.contains(node));

const TAB_STOPS = 'a[href], button, input, select, textarea, [tabindex]';

/** The controls in `root` that Tab stops at, in order. */
const tabStops = (root) => [...root.querySelectorAll(TAB_STOPS)].filter((node) => (
    node.tabIndex >= 0 && !node.matches(':disabled, [type="hidden"], [inert] *') && node.checkVisibility?.() !== false
));

const isAfter = (node, other) => Boolean(node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
const plainTab = (event) => event.key === 'Tab' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey;

/**
 * After a press outside closed the popup: gives focus back to `control` once the
 * press ends, unless it selected text or put focus on another control. A press on
 * plain text focuses the page, or the Modal or Panel around the field.
 */
const returnAfterPress = (event, control) => {
    const settle = () => setTimeout(() => {
        const focused = document.activeElement;
        const lost = !focused || focused.contains(control()) || focused.closest('.plus-listbox[inert]');
        if (lost && document.getSelection()?.isCollapsed !== false) control()?.focus({ preventScroll: true });
    });
    if (event?.type !== 'pointerdown') {
        settle();
        return;
    }
    const done = (end) => {
        window.removeEventListener('pointerup', done, true);
        window.removeEventListener('pointercancel', done, true);
        if (end.type === 'pointerup') settle();
    };
    window.addEventListener('pointerup', done, true);
    window.addEventListener('pointercancel', done, true);
};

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
 * `disabled` is the field's own answer: it closes the popup, and focus stays beside the field.
 *
 * Pass `controlRef`, the field's own control, and the popup handles focus by
 * ui-sdk's rules, so the field never moves it:
 * - Opening by an agent leaves focus on another control the person is using.
 * - Otherwise opening leaves focus on the control, or moves it to `initialFocus`: a
 *   selector, or a function that takes the surface and returns an element.
 * - Tab from the control goes into the open popup, and on past its last control
 *   to whatever follows the field. In a Modal it wraps to the first control.
 *   Text typed since the popup opened makes Tab finish the entry instead: the
 *   popup closes and Tab moves on.
 * - A close while focus is inside gives it back to the control, whatever closed
 *   it. After a press outside, that waits for the press to end, and text
 *   selected by it or focus on another control stays as it is.
 *
 * Without `controlRef` the popup never moves focus.
 *
 * `agentName` is what an agent lists the popup by. Do not pass the field's own
 * name: the field and the popup both take `setOpen`, so an agent asking for the
 * field by name would match both. It is the `aria-label` of a hidden title, so
 * a caller that passes no `role` adds nothing for a screen reader to hear.
 */
export default function AnchoredListboxSurface({
    open,
    anchorRef,
    align = 'left',
    onClose,
    controlRef,
    disabled = false,
    initialFocus,
    surfaceRef,
    preserveFieldFocus = false,
    hugContent = false,
    agentName,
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

    // The popup's own node, and whether a press outside is what closed it.
    const layerSurface = useRef(null);
    const pressedOutside = useRef(false);
    if (open) pressedOutside.current = false;

    const layer = useLayer({
        placement: PLACEMENTS[align] ?? 'bottom-start',
        anchor: anchorRef ? anchor : undefined,
        disabled,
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
            const surface = layerSurface.current;
            // Read before the close: it makes the popup inert, which drops the focus in it.
            pressedOutside.current = details?.reason === 'outside-press';
            if (pressedOutside.current && controlRef && surface?.contains(document.activeElement)) {
                returnAfterPress(event, () => controlRef.current);
            }
            onClose?.(details?.reason === 'escape-key' ? 'escape' : 'outside', event);
        },
    });

    layerSurface.current = layer.surfaceNode;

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
            {...{ open: layer.open, layer, layerRef, contentProps, anchor, onClose, pressedOutside, controlRef, initialFocus, surfaceRef, preserveFieldFocus, hugContent, classes, reduced, keyboard, style, disabled }}
            {...props}
        >
            {agentName && <PopoverTitle hidden aria-label={agentName} />}
            {children}
        </AnchoredPopover>
    );
}

function AnchoredPopover({
    open, layer, layerRef, contentProps, anchor, onClose, pressedOutside, controlRef, initialFocus, surfaceRef, preserveFieldFocus, hugContent, classes, reduced, keyboard, style, disabled, children, ...props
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
    const close = useRef(onClose);
    close.current = onClose;
    useEffect(() => {
        if (!open || !controlRef || !anchor || !surface) return undefined;
        let typed = false;
        const onInput = () => { typed = true; };
        const onKeyDown = (event) => {
            if (!plainTab(event)) return;
            if (typed) {
                close.current?.('outside', event);
                return;
            }
            event.preventDefault();
            (tabStops(surface)[0] ?? surface).focus({ preventScroll: true });
        };
        anchor.addEventListener('input', onInput);
        anchor.addEventListener('keydown', onKeyDown);
        return () => {
            anchor.removeEventListener('input', onInput);
            anchor.removeEventListener('keydown', onKeyDown);
        };
    }, [open, controlRef, anchor, surface]);

    // ui-sdk takes Tab past the last control to what follows the field. When the field is
    // the last thing in a Modal nothing does, and the popup is outside the Modal's own loop.
    const wrapInModal = (event) => {
        const control = controlRef?.current;
        const modal = control?.closest('[aria-modal="true"]');
        if (!modal || event.defaultPrevented || !plainTab(event)) return;
        if (tabStops(surface).some((node) => isAfter(document.activeElement, node))) return;
        const stops = tabStops(modal);
        if (stops.some((node) => isAfter(control, node))) return;
        event.preventDefault();
        stops[0]?.focus({ preventScroll: true });
    };

    // An agent can open the popup while the person is on another control: they stay there.
    // 'none', since handing ui-sdk their own field would focus it again and select its text.
    const focused = document.activeElement;
    // The page, or the Modal or Panel around the field, is no other control.
    const elsewhere = Boolean(focused && focused !== document.body && !focused.contains(anchor) && !anchor?.contains(focused) && !surface?.contains(focused));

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
                initialFocus={controlRef && initialFocus && !elsewhere ? startFocus : 'none'}
                // A press outside returns focus itself, once it is known not to be selecting text.
                finalFocus={!disabled && controlRef && !pressedOutside.current ? () => controlRef.current : 'none'}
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
                onKeyDown={(event) => {
                    props.onKeyDown?.(event);
                    wrapInModal(event);
                }}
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
