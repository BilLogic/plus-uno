import { useMotionReduced } from '@/lib/motionPreference';
import React, { useCallback, useRef } from 'react';
import { useOverlayPresence } from '@/lib/overlayMotion';
import PropTypes from 'prop-types';

/**
 * Internal Blanket layer for the Modal container (`design-system/src/components/containers/Modal/`).
 * Covers the screen (or a stand-in screen when `inline`) with `--ds-blanket`,
 * holds the screen grid and pads (`--blanket-pad-x`, `--blanket-pad-y`), and
 * centers the Dialog inside it. Not exported from `@/components`.
 */
const Blanket = ({
    show = true,
    inline = false,
    screenWidth,
    screenHeight,
    onBlanketClick,
    onClick,
    ref,
    className = '',
    style,
    children,
    ...props
}) => {
    const reduced = useMotionReduced();
    const surface = useRef(null);
    const setSurface = useCallback((node) => {
        surface.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
    }, [ref]);
    const present = useOverlayPresence(inline ? show : true, surface);

    const classes = [
        'plus-modal-blanket',
        inline ? 'plus-modal-blanket-inline' : '',
        className,
    ].filter(Boolean).join(' ');

    const blanketStyle = {
        ...(inline && screenWidth != null
            ? { '--plus-overlay-screen': typeof screenWidth === 'number' ? `${screenWidth}px` : screenWidth }
            : {}),
        ...(inline && screenHeight != null
            ? { '--plus-overlay-screen-height': typeof screenHeight === 'number' ? `${screenHeight}px` : screenHeight }
            : {}),
        // With a screen height set, the blanket is a box of that height whose content box already leaves its
        // padding out, so the layer may fill it. Taking the padding off the screen height again would count
        // it twice whenever that height is a percentage, which resolves against the content box.
        ...(inline && screenHeight != null ? { '--plus-overlay-max-height': '100%' } : {}),
        ...style,
    };

    const handleClick = (event) => {
        onClick?.(event);
        if (onBlanketClick && event.target === event.currentTarget) {
            onBlanketClick(event);
        }
    };

    if (inline && !present) return null;

    // `data-ending-style` fades the dim out in both modes. Only the inline Blanket goes inert as it
    // leaves: the portaled one holds the focused Dialog, and inert would strip focus to the body
    // before ui-sdk can hand it back to the trigger.

    return (
        <div
            {...props}
            // In place it is inside whatever holds the Modal: a press on it is the Modal's (`lib/pressTarget`).
            {...(inline ? { 'data-slot': 'blanket' } : {})}
            data-reduced={reduced ? 'true' : undefined}
            ref={setSurface}
            data-ending-style={!show ? '' : undefined}
            aria-hidden={inline && !show ? true : undefined}
            inert={inline && !show ? true : undefined}
            className={classes}
            style={blanketStyle}
            onClick={handleClick}
        >
            {children}
        </div>
    );
};

Blanket.propTypes = {
    show: PropTypes.bool,
    inline: PropTypes.bool,
    screenWidth: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    screenHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    onBlanketClick: PropTypes.func,
    onClick: PropTypes.func,
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    className: PropTypes.string,
    style: PropTypes.object,
    children: PropTypes.node,
};

export default Blanket;
