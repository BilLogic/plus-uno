import React, { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Tooltip as SdkTooltip, TooltipContent, TooltipTrigger, createTooltipController } from '@ui-sdk/react/tooltip';
import { devWarn } from '@/lib/devWarn';
import { useMotionReduced } from '@/lib/motionPreference';
import { reportTooltipEscape, useLayer } from '@/lib/overlay';
import './Tooltip.scss';

const warned = new Set();
const warnLegacy = devWarn('Tooltip');
function warnOnce(oldName, newName) {
    if (warned.has(oldName)) return;
    warned.add(oldName);
    warnLegacy(`\`${oldName}\` is deprecated; use \`${newName}\`.`);
}

function mergeRefs(...refs) {
    return (node) => {
        for (const ref of refs) {
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
        }
    };
}

function mergeTriggerProps(sdkProps, elementProps, { triggerType, describedBy, ref }) {
    const merged = { ...sdkProps, ...elementProps, ref };
    if (triggerType !== 'button' && elementProps.type === undefined) {
        delete merged.type;
    }
    if (describedBy !== undefined) {
        merged['aria-describedby'] = describedBy;
    } else {
        delete merged['aria-describedby'];
    }
    for (const key of Object.keys(sdkProps)) {
        if (/^on[A-Z]/.test(key) && typeof sdkProps[key] === 'function' && typeof elementProps[key] === 'function') {
            const ownHandler = elementProps[key];
            const sdkHandler = sdkProps[key];
            merged[key] = (...args) => {
                const returned = ownHandler(...args);
                const event = args[0];
                if (!(event?.isDefaultPrevented?.() ?? event?.defaultPrevented)) {
                    sdkHandler(...args);
                }
                return returned;
            };
        }
    }
    return merged;
}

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
 * @param {boolean} [props.show] - Deprecated alias for `open`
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
    open: openProp,
    show,
    delayShow = 250,
    delayHide = 400,
    ...restTriggerProps
}) => {
    if (show !== undefined) warnOnce('show', 'open');
    const controlledOpen = openProp !== undefined ? openProp : show;

    const reduced = useMotionReduced();
    const baseTriggerElement = React.isValidElement(children) ? children : <span>{children}</span>;
    const disabled = Array.isArray(trigger) ? trigger.length === 0 : !trigger;

    const [triggerNode, setTriggerNode] = useState(null);
    const [contentNode, setContentNode] = useState(null);
    const [controller] = useState(() => createTooltipController());
    const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
    const isControlled = controlledOpen !== undefined;
    const isOpen = isControlled ? Boolean(controlledOpen) : uncontrolledOpen;
    const [mounted, setMounted] = useState(isOpen);
    if (isOpen && !mounted) setMounted(true);

    const wasControlled = useRef(isControlled);
    useEffect(() => {
        if (wasControlled.current && !isControlled) {
            setUncontrolledOpen(false);
            if (!triggerNode || triggerNode !== document.activeElement) {
                controller.close();
            }
        }
        wasControlled.current = isControlled;
    }, [isControlled, controller, triggerNode]);

    const layer = useLayer({
        placement,
        triggerNode,
        dismissible: !isControlled,
        layer: '--layer-tooltip',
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

    const triggerRefState = useRef({ sdkRef: null, restRef: null, ownRef: null });
    triggerRefState.current = {
        sdkRef: null,
        restRef: restTriggerProps.ref,
        ownRef: baseTriggerElement.props.ref,
    };
    const stableTriggerRef = useCallback((node) => {
        setTriggerNode(node);
        const { sdkRef, restRef, ownRef } = triggerRefState.current;
        for (const r of [sdkRef, restRef, ownRef]) {
            if (typeof r === 'function') r(node);
            else if (r) r.current = node;
        }
    }, []);

    const contentRefLatest = useRef(layer.contentProps.ref);
    contentRefLatest.current = layer.contentProps.ref;
    const contentRef = useCallback((node) => {
        setContentNode(node);
        const r = contentRefLatest.current;
        if (typeof r === 'function') r(node);
        else if (r) r.current = node;
    }, []);

    const tipText = typeof text === 'string' ? text.trim() : (contentNode?.textContent?.trim() ?? '');
    const triggerName = triggerNode
        ? (triggerNode.getAttribute('aria-label')?.trim() || triggerNode.textContent?.trim() || '')
        : '';
    const duplicatesName = Boolean(tipText && triggerName && tipText === triggerName);

    return (
        <SdkTooltip
            open={isControlled ? Boolean(controlledOpen) : undefined}
            controller={controller}
            onOpenChange={layer.onOpenChange}
            onOpenChangeComplete={(next) => { if (!next) setMounted(false); }}
            disabled={disabled}
            delay={delayShow}
            closeDelay={delayHide}
            type="description"
            container={layer.container}
        >
            <TooltipTrigger
                render={(sdkProps) => {
                    triggerRefState.current.sdkRef = sdkProps.ref;
                    const ownDescribedBy = baseTriggerElement.props['aria-describedby'];
                    const tipDescribedBy = isOpen && !duplicatesName ? sdkProps['aria-describedby'] : undefined;
                    const describedBy = [ownDescribedBy, tipDescribedBy].filter(Boolean).join(' ') || undefined;
                    const merged = mergeTriggerProps(sdkProps, { ...restTriggerProps, ...baseTriggerElement.props }, {
                        triggerType: baseTriggerElement.type,
                        describedBy,
                        ref: stableTriggerRef,
                    });
                    return React.cloneElement(baseTriggerElement, merged);
                }}
            />
            {(mounted || isOpen) && (
                <TooltipContent
                    {...layer.contentProps}
                    ref={contentRef}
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
    /** Deprecated alias for `open`. */
    show: PropTypes.bool,
    /** Milliseconds the pointer or focus must stay before the tooltip shows. Defaults to 250. */
    delayShow: PropTypes.number,
    /** Milliseconds before the tooltip hides after the pointer or focus leaves. Defaults to 400. */
    delayHide: PropTypes.number,
};

export default Tooltip;
