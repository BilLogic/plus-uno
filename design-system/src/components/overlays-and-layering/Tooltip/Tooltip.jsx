import { useMotionReduced } from '@/lib/motionPreference';
import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { reportTooltipEscape, useFloatingOverlay } from '@/lib/overlay';
import './Tooltip.scss';

/**
 * One line of help on hover or focus, built on Base UI.
 *
 * @param {object} props
 * @param {React.ReactNode} props.text - Tooltip body
 * @param {'top'|'bottom'|'left'|'right'} [props.placement='top']
 * @param {string|string[]} [props.trigger=['hover','focus']] - an empty array disables the tooltip, for a caller that only wants one when its trigger is truncated
 * @param {React.ReactElement} props.children - Single trigger element
 * @param {string} [props.id]
 * @param {string} [props.className]
 * @param {boolean} [props.show] - Controlled visibility (skips hover delay)
 * @param {number} [props.delayShow=250] - ms before show on hover/focus
 * @param {number} [props.delayHide=400] - ms before hide
 */
const Tooltip = ({
    text,
    placement = 'top',
    trigger = ['hover', 'focus'],
    children,
    id,
    className = '',
    show,
    delayShow = 250,
    delayHide = 400,
}) => {
    const reduced = useMotionReduced();
    const baseTriggerElement = React.isValidElement(children) ? children : <span>{children}</span>;
    const disabled = Array.isArray(trigger) ? trigger.length === 0 : !trigger;

    const floating = useFloatingOverlay({ trigger: baseTriggerElement, placement });
    // Hover and focus are tracked here and Base UI is always given `open`, so
    // when `show` goes back to undefined the tooltip takes that state rather
    // than keeping the last value `show` set.
    const [hoverOpen, setHoverOpen] = useState(false);
    // The overlay layer may cancel a close (Escape meant for a raised Modal), so it decides first.
    const onOpenChange = (next, details) => {
        floating.onOpenChange(next, details);
        if (details?.isCanceled) return;
        // Base UI stops this Escape here, so it is reported to the overlay layer
        // (see "An Escape that only a Tooltip handled" in lib/overlay.js). A
        // Tooltip held open by `show` does not close on it, so it reports nothing.
        if (!next && show === undefined && details?.reason === 'escape-key') reportTooltipEscape(details.event);
        setHoverOpen(next);
    };

    return (
        <BaseTooltip.Root
            open={show ?? hoverOpen}
            onOpenChange={onOpenChange}
            disabled={disabled}
            delay={delayShow}
            closeDelay={delayHide}
        >
            <BaseTooltip.Trigger render={floating.triggerProps.render} />
            <BaseTooltip.Portal container={floating.container}>
                <BaseTooltip.Positioner {...floating.positionerProps} className="plus-tooltip-positioner">
                    <BaseTooltip.Popup
                        data-reduced={reduced ? 'true' : undefined}
                        id={id}
                        role="tooltip"
                        className={`plus-tooltip ${className}`}
                    >
                        {text}
                    </BaseTooltip.Popup>
                </BaseTooltip.Positioner>
            </BaseTooltip.Portal>
        </BaseTooltip.Root>
    );
};

Tooltip.propTypes = {
    /** The tooltip content. Keep it short; do not put actions or essential information in it. */
    text: PropTypes.node.isRequired,
    /** Which side of the trigger the tooltip appears on. Defaults to `top`. */
    placement: PropTypes.oneOf(['top', 'bottom', 'left', 'right']),
    /** An empty array or a falsy value turns the tooltip off, for a caller that wants one only when its trigger is truncated. Any other value leaves hover and focus active. */
    trigger: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.arrayOf(PropTypes.string),
    ]),
    /** The single element that triggers the tooltip. Anything that is not an element is wrapped in a span. */
    children: PropTypes.node.isRequired,
    /** Id set on the tooltip popup. */
    id: PropTypes.string,
    /** Extra class on the tooltip popup. */
    className: PropTypes.string,
    /** Opens or closes the tooltip from outside. Leave it out to open on hover and focus; set back to undefined, it stays open only while keyboard focus is on its trigger. */
    show: PropTypes.bool,
    /** Milliseconds the pointer or focus must stay before the tooltip shows. Defaults to 250. */
    delayShow: PropTypes.number,
    /** Milliseconds before the tooltip hides after the pointer or focus leaves. Defaults to 400. */
    delayHide: PropTypes.number,
};

export default Tooltip;
