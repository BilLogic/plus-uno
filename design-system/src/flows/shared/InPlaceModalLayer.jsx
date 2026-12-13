import React, { useRef } from 'react';
import PropTypes from 'prop-types';

import { useTooltipEscapeClaim } from '@/lib/overlay';

/**
 * The layer an in-place (`inline`) Modal draws on inside a flow: it covers its
 * positioned container over the Blanket's layer, and while `show` is on,
 * Escape anywhere inside it calls `onClose`, a press a Tooltip inside would
 * otherwise stop at its trigger included. A press something inside already
 * handled (`defaultPrevented`, as an open Select list marks the Escape that
 * closes it) is left alone, so the first Escape closes only the list. An inline Modal carries no keyboard
 * handling of its own, so the layer adds it. Closed, the layer lets presses
 * through while the Modal plays its exit.
 *
 * The host still owns the rest of modal behavior: making what is behind the
 * layer inert and hidden from assistive tech while it is open, and handing
 * focus back when it closes.
 */
const InPlaceModalLayer = ({ show = false, onClose, children }) => {
    const root = useRef(null);
    useTooltipEscapeClaim(root, show, (event) => onClose?.(event));

    const handleKeyDown = (event) => {
        // A press a layer inside already took (an open list closing) is not one for the Modal.
        if (event.key === 'Escape' && show && !event.defaultPrevented) {
            event.stopPropagation();
            onClose?.(event);
        }
    };

    return (
        <div
            ref={root}
            onKeyDown={handleKeyDown}
            style={{ position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)', pointerEvents: show ? undefined : 'none' }}
        >
            {children}
        </div>
    );
};

InPlaceModalLayer.propTypes = {
    /** Whether the Modal is open: Escape closes it only then. */
    show: PropTypes.bool,
    /** Escape inside the layer while it is open. */
    onClose: PropTypes.func,
    /** The inline Modal. */
    children: PropTypes.node,
};

export default InPlaceModalLayer;
