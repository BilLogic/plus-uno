import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import InPlaceModalLayer from './InPlaceModalLayer.jsx';

/**
 * Where a page body draws its Modal, from whoever owns the Frame: `host`, the
 * layer over the whole Frame, and `setCovered`, which makes the Frame behind
 * it inert and hidden from assistive tech while the Modal is open. Without it
 * (a body alone), the Modal draws in place over the page body.
 */
export const FrameOverlay = createContext(null);

/**
 * Owns the Frame it wraps: a Modal drawn through `FrameOverlay` sits over the
 * whole Frame, outside the Page area that scrolls, so it centers in the window
 * and covers the Sidebar.
 */
export const FrameOverlayHost = ({ children }) => {
    const [host, setHost] = useState(null);
    const [covered, setCovered] = useState(false);
    const overlay = useMemo(() => ({ host, setCovered }), [host]);
    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            <div inert={covered || undefined} aria-hidden={covered || undefined} style={{ blockSize: '100%' }}>
                <FrameOverlay.Provider value={overlay}>{children}</FrameOverlay.Provider>
            </div>
            <div ref={setHost} />
        </div>
    );
};

FrameOverlayHost.propTypes = {
    /** The Frame. */
    children: PropTypes.node,
};

/**
 * The layer an open inline Modal draws on: over the whole Frame when a
 * `FrameOverlay` host is there, in place otherwise. Render it only while the
 * Modal is open. It covers the Frame, starts focus where `initialFocus`
 * finds it, and closes on Escape wherever focus is. The caller hands
 * focus back a frame after the Modal has closed, when the Frame is reachable.
 */
export const FrameModalLayer = ({ onClose, initialFocus, children }) => {
    const overlay = useContext(FrameOverlay);
    const host = overlay?.host;
    const setCovered = overlay?.setCovered;
    const layer = useRef(null);
    const close = useRef(onClose);
    close.current = onClose;
    const focusFrom = useRef(initialFocus);
    focusFrom.current = initialFocus;
    const isDrawn = !overlay || Boolean(host);

    useLayoutEffect(() => {
        setCovered?.(true);
        return () => setCovered?.(false);
    }, [setCovered]);

    useEffect(() => {
        if (isDrawn) focusFrom.current?.(layer.current)?.focus();
    }, [isDrawn]);

    // A press on plain text or the Blanket leaves focus on the page, outside the layer's own Escape.
    useEffect(() => {
        const handleKeyDown = (event) => {
            const isInside = event.target instanceof Node && layer.current?.contains(event.target);
            if (event.key === 'Escape' && !isInside && !event.defaultPrevented) close.current?.(event);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    if (!isDrawn) return null;
    const drawn = (
        <div ref={layer}>
            <InPlaceModalLayer show onClose={onClose}>{children}</InPlaceModalLayer>
        </div>
    );
    return host ? createPortal(drawn, host) : drawn;
};

FrameModalLayer.propTypes = {
    /** Escape while the Modal is open. */
    onClose: PropTypes.func,
    /** Given the layer's element, what in the Modal focus starts on. */
    initialFocus: PropTypes.func.isRequired,
    /** The inline Modal. */
    children: PropTypes.node,
};
