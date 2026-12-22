import React, { createContext, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

/**
 * Where a page body draws its Modal, from whoever owns the Frame: the element
 * of the layer over the whole Frame, `null` until it is drawn. Without a host
 * (a body alone), the Modal draws in place over the page body.
 */
export const FrameOverlay = createContext(undefined);

/**
 * Owns the Frame it wraps: a Modal drawn through `OverFrame` sits over the
 * whole Frame, outside the Page area that scrolls, so it centers in the window
 * and covers the Sidebar.
 */
export const FrameOverlayHost = ({ children }) => {
    const [host, setHost] = useState(null);
    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <FrameOverlay.Provider value={host}>{children}</FrameOverlay.Provider>
            </div>
            <div ref={setHost} />
        </div>
    );
};

FrameOverlayHost.propTypes = {
    /** The Frame. */
    children: PropTypes.node,
};

/** Draws an `inline` Modal over the whole Frame when a `FrameOverlay` host is there, in place otherwise. */
export const OverFrame = ({ children }) => {
    const host = useContext(FrameOverlay);
    if (host === undefined) return children;
    return host && createPortal(children, host);
};

OverFrame.propTypes = {
    /** The inline Modal. */
    children: PropTypes.node,
};
