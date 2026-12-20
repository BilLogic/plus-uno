import { useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBoundedOverlay, useLegacySurface } from '@/lib/overlay';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen, useOverlayPresence } from '@/lib/overlayMotion';
import { popupLayerOf, useAnchoredPopup } from './anchorPlacement';
import './Listbox.scss';

/**
 * Field-popup placement, layer and exit lifecycle; an unanchored list stays inline.
 * A list is at least as wide as its field; `hugContent` lets a popup that is
 * not a list of options (a calendar) be as wide as its content instead.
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
    const ownRef = useRef(null);
    const ref = surfaceRef ?? ownRef;
    const bounded = useBoundedOverlay({ fromNode: anchorRef?.current });
    const legacyRef = useLegacySurface(Boolean(open && anchorRef), anchorRef?.current);
    const setRef = useCallback((node) => {
        ref.current = node;
        legacyRef(node);
    }, [ref, legacyRef]);
    const reduced = useMotionReduced();
    const keyboard = useKeyboardOpen(open);
    const present = useOverlayPresence(open, ref);
    const place = useAnchoredPopup({
        open: present, anchorRef, popupRef: ref, align,
        onClose: open ? onClose : undefined,
        bounded,
    });

    if (!present) return null;
    const surface = (
        <div
            {...props}
            ref={setRef}
            className={['plus-listbox', anchorRef ? 'plus-listbox--floating' : '', className].filter(Boolean).join(' ')}
            data-reduced={reduced ? 'true' : undefined}
            data-instant={keyboard ? 'keyboard' : undefined}
            data-ending-style={!open ? '' : undefined}
            aria-hidden={!open ? true : undefined}
            inert={!open ? true : undefined}
            data-side={place?.placement ?? 'bottom'}
            data-align={place?.side ?? 'start'}
            data-placement={anchorRef ? place?.placement ?? 'bottom' : undefined}
            style={anchorRef ? {
                position: bounded ? 'absolute' : undefined,
                top: place?.top ?? 0,
                left: place?.left ?? 0,
                minWidth: hugContent ? undefined : place?.minWidth,
                '--plus-listbox-viewport-width': place?.maxWidth === undefined ? undefined : `${place.maxWidth}px`,
                visibility: place ? undefined : 'hidden',
                ...style,
            } : style}
            onMouseDown={preserveFieldFocus && anchorRef ? (event) => event.preventDefault() : undefined}
        >
            {children}
        </div>
    );
    return anchorRef ? createPortal(surface, bounded?.container ?? popupLayerOf(anchorRef)) : surface;
}
