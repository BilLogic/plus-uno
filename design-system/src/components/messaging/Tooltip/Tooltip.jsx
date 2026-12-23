import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Tooltip as SdkTooltip, TooltipContent, TooltipTrigger, createTooltipController } from '@ui-sdk/react/tooltip';
import { useMotionReduced } from '@/lib/motionPreference';
import { renderTrigger, reportTooltipEscape, useLayer } from '@/lib/overlay';
import './Tooltip.scss';

/**
 * One line of help on hover or focus, built on `@ui-sdk/react/tooltip`.
 *
 * @param {object} props
 * @param {React.ReactNode} props.text - Tooltip body
 * @param {'top'|'bottom'|'left'|'right'} [props.placement='top']
 * @param {string|string[]} [props.trigger=['hover','focus']] - an empty array disables the tooltip, for a caller that only wants one when its trigger is truncated
 * @param {React.ReactElement} props.children - Single trigger element
 * @param {string} [props.id]
 * @param {string} [props.className]
 * @param {boolean} [props.open] - Controlled visibility (skips hover delay)
 * @param {number} [props.delayShow=600] - ms before show on hover; focus shows it at once
 * @param {number} [props.delayHide=0] - ms before hide
 * @param {Element} [props.anchor] - where the tip opens, when not over its trigger
 * @param {object} [props.controller] - a controller from ui-sdk's `createTooltipController()`, to open the tip from outside its trigger
 * @param {boolean} [props.toggleable=false] - a toggletip: Tooltip draws a button around `children` that keeps their look, and a press opens and closes the tip
 */
const Tooltip = ({
    text,
    placement = 'top',
    trigger = ['hover', 'focus'],
    children,
    id,
    className = '',
    open,
    show: _show,
    delayShow = 600,
    delayHide = 0,
    toggleable = false,
    anchor,
    controller: controllerProp,
    ...outerTriggerProps
}) => {
    const reduced = useMotionReduced();
    // A toggletip's trigger only shows the tip, so Tooltip draws it: a native button around the
    // content, which keeps the content's look, and whose press reaches no row or card around it.
    const triggerElement = toggleable
        ? (
            <button type="button" {...outerTriggerProps} className="plus-tooltip-toggletip" onClick={(event) => event.stopPropagation()}>
                {children}
            </button>
        )
        : (React.isValidElement(children) ? children : <span>{children}</span>);
    const triggerProps = toggleable ? {} : outerTriggerProps;
    const disabled = Array.isArray(trigger) ? trigger.length === 0 : !trigger;

    const [triggerNode, setTriggerNode] = useState(null);
    const [ownController] = useState(() => createTooltipController());
    const controller = controllerProp ?? ownController;
    const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
    const isControlled = open !== undefined;
    const isOpen = isControlled ? Boolean(open) : uncontrolledOpen;
    const wasOpen = useRef(isOpen);
    useEffect(() => { wasOpen.current = isOpen; });
    const [mounted, setMounted] = useState(isOpen);

    // Letting go of `open` keeps the tip only on a trigger that has keyboard focus.
    const wasControlled = useRef(isControlled);
    useEffect(() => {
        if (wasControlled.current && !isControlled) {
            setUncontrolledOpen(Boolean(wasOpen.current && triggerNode?.matches(':focus-visible')));
        }
        wasControlled.current = isControlled;
    }, [isControlled, triggerNode]);

    const layer = useLayer({
        placement,
        triggerNode,
        anchor,
        dismissible: !isControlled,
        takesFocus: false,
        open: isOpen,
        onOpenChange: (next, details) => {
            if (details?.canceled) return;
            // ui-sdk stops Escape here, so it is reported to the overlay layer
            // (see "Tooltip Escape" in lib/overlay.js). A Tooltip held open by
            // `open` does not close on it, so it reports nothing.
            if (!next && !isControlled && details?.reason === 'escape-key') {
                reportTooltipEscape(details.event);
            }
            if (!isControlled) setUncontrolledOpen(next);
        },
    });

    if (layer.open && !mounted) setMounted(true);

    const tipText = typeof text === 'string' ? text.trim() : (layer.surfaceNode?.textContent?.trim() ?? '');
    const triggerName = triggerNode
        ? (triggerNode.getAttribute('aria-label')?.trim() || triggerNode.textContent?.trim() || '')
        : '';
    const duplicatesName = Boolean(tipText && triggerName && tipText === triggerName);

    return (
        <SdkTooltip
            // Always controlled, by `open` or by Tooltip's own state, so ui-sdk never sees `open` let go;
            // the layer keeps it shut while an agent's question is up.
            open={layer.open}
            controller={controller}
            onOpenChange={layer.onOpenChange}
            onOpenChangeComplete={(next) => { if (!next) setMounted(false); }}
            disabled={disabled}
            toggleable={toggleable}
            delay={delayShow}
            closeDelay={delayHide}
            type="description"
            container={layer.container}
        >
            <TooltipTrigger
                render={({ ref: sdkRef, ...sdkProps }) => renderTrigger(renderTrigger(triggerElement)(triggerProps), {
                    ref: setTriggerNode,
                    'aria-describedby': [
                        triggerElement.props['aria-describedby'],
                        isOpen && !duplicatesName ? sdkProps['aria-describedby'] : undefined,
                    ].filter(Boolean).join(' ') || undefined,
                    // A tooltip that is off has no trigger as far as ui-sdk knows, so an agent is not told of it.
                })(disabled ? sdkProps : { ...sdkProps, ref: sdkRef })}
            />
            {(mounted || layer.open) && (
                <TooltipContent
                    {...layer.contentProps}
                    id={id}
                    role="tooltip"
                    data-reduced={reduced ? 'true' : undefined}
                    className={clsx('plus-tooltip', className)}
                >
                    {text}
                </TooltipContent>
            )}
        </SdkTooltip>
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
    open: PropTypes.bool,
    /** Milliseconds the pointer must stay before the tooltip shows. Keyboard focus shows it at once. Defaults to 600. */
    delayShow: PropTypes.number,
    /** Milliseconds before the tooltip hides after the pointer or focus leaves. Defaults to 0. */
    delayHide: PropTypes.number,
    /** A toggletip, for text or a tag that says more: Tooltip draws a native button around `children` that keeps their look, so the content takes focus, has a role and a name, and shows its tip on hover, focus or a press (a tablet can too). The press does nothing else and reaches no row or card around it, and the tip is announced when a press opens it. Props such as `className` and `aria-describedby` go on that button. */
    toggleable: PropTypes.bool,
    /** Where the tip opens, when not over its trigger: an option's tip describes its checkbox and opens over its label. ui-sdk's `anchor`. */
    anchor: PropTypes.object,
    /** A controller from ui-sdk's `createTooltipController()`, which opens and closes the tip from outside its trigger. ui-sdk's `controller`. */
    controller: PropTypes.object,
};

export default Tooltip;
