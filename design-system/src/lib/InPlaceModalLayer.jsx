import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Dialog, DialogContent } from '@ui-sdk/react/dialog';

import { closeDetails, useSurfaceLayer, useTooltipEscapeClaim } from '@/lib/overlay';

/**
 * The layer an in-place (`inline`) Modal draws on inside a flow: it covers its
 * positioned container over the Blanket's layer. An inline Modal carries no
 * behavior of its own, so the layer is a ui-sdk Dialog drawn where it stands:
 * while `show` is on, focus starts where `initialFocus` points, Tab stays
 * inside, and Escape calls `onClose`, except while a word is being composed or
 * a list or menu open inside takes it. A press a Tooltip inside would stop at
 * its trigger closes the Modal too. Closed, it hands focus back to what opened
 * it and lets presses through while the Modal plays its exit.
 *
 * The Modal inside is the dialog assistive tech hears, so the layer has no role
 * or name. The host still makes what is behind the layer inert and hidden from
 * assistive tech while it is open: ui-sdk would do that to the whole document,
 * the page around a story's frame included.
 */
const InPlaceModalLayer = ({ show = false, onClose, dismissible = true, initialFocus, finalFocus, children }) => {
    const [root, setRoot] = useState(null);
    const close = (details) => onClose?.(details.event);
    const closeOnEscape = (event) => { if (dismissible) close(closeDetails('escape-key', event)); };
    useTooltipEscapeClaim({ current: root }, show && dismissible, closeOnEscape);
    useSurfaceLayer({ open: show, surface: root, onEscape: closeOnEscape });

    const drawLayer = ({
        role: _role,
        hidden: _hidden,
        'aria-label': _label,
        'aria-labelledby': _labelledBy,
        'aria-describedby': _describedBy,
        'aria-modal': _modal,
        ...theirs
    }) => (
        <div
            {...theirs}
            style={{ ...theirs.style, position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)', pointerEvents: show ? undefined : 'none' }}
        />
    );

    return (
        <Dialog open={show} onOpenChange={(next, details) => { if (!next) close(details); }} modal="trap-focus" closeOnOutsidePress={false} dismissible={dismissible}>
            <DialogContent inline keepMounted ref={setRoot} initialFocus={initialFocus} finalFocus={finalFocus} render={drawLayer}>
                {children}
            </DialogContent>
        </Dialog>
    );
};

InPlaceModalLayer.propTypes = {
    /** Whether the Modal is open: Escape closes it only then. */
    show: PropTypes.bool,
    /** Escape while the layer is open. */
    onClose: PropTypes.func,
    /** Whether Escape closes it. `false` for a Modal that has to be answered. */
    dismissible: PropTypes.bool,
    /** What focus starts on: a function returning the element. Unset, the first control inside. */
    initialFocus: PropTypes.oneOfType([PropTypes.func, PropTypes.string]),
    /** Where focus goes on close: a function returning the element, or `none` when the host moves it. Unset, what opened it. */
    finalFocus: PropTypes.oneOfType([PropTypes.func, PropTypes.string]),
    /** The inline Modal. */
    children: PropTypes.node,
};

export default InPlaceModalLayer;
