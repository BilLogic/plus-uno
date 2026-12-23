import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Tooltip as SdkTooltip, TooltipContent, TooltipTrigger, createTooltipController } from '@ui-sdk/react/tooltip';
import { useMotionReduced } from '@/lib/motionPreference';
import { renderTrigger, reportTooltipEscape, useLayer } from '@/lib/overlay';
import { isShownField } from '@/lib/shownField';
import './Tooltip.scss';

/** What counts as a control around in-place text: it takes focus and presses of its own. */
const CONTROL = 'a[href], button, summary, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="option"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="treeitem"]';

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
 * @param {boolean|'in-place'} [props.toggleable=false] - a toggletip: Tooltip draws a button around `children` that keeps their look, and a press opens and closes the tip. `'in-place'` makes `children` the button itself (for clipped text): a pointer press reaches what is around it, and Enter or Space opens the tip. Inside a control, such as a card that is a button or a listbox option, the text stays plain and the tip shows on hover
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
    const [triggerNode, setTriggerNode] = useState(null);
    const askedInPlace = toggleable === 'in-place';
    // Inside a control (a card that is a button, a link, a listbox option), the control is the one
    // tab stop and carries the full text in its name, so the text stays plain and shows its tip on hover.
    // Read once the trigger is in the page, before paint, and kept while a re-render briefly reports no node.
    const [inControl, setInControl] = useState(false);
    useLayoutEffect(() => {
        if (askedInPlace && triggerNode) setInControl(Boolean(triggerNode.parentElement?.closest(CONTROL)));
    }, [askedInPlace, triggerNode]);
    const insideControl = askedInPlace && inControl;
    const inPlace = askedInPlace && !insideControl;
    // A toggletip's trigger only shows the tip, so Tooltip draws it: a native button around the
    // content, which keeps the content's look, and whose press reaches no row or card around it.
    // In place, the content is the button, so its box and its text never change: a pointer press
    // goes on to the row or card around it, and only Enter or Space (a click with no `detail`) toggles.
    const inPlaceProps = {
        role: 'button',
        tabIndex: 0,
        // A row that ignores presses on its controls still opens on this one (TreeTable).
        'data-toggletip': 'in-place',
        onClick: (event) => {
            if (event.detail > 0) event.preventDefault();
            else event.stopPropagation();
        },
    };
    const triggerElement = toggleable && !askedInPlace
        ? (
            <button type="button" {...outerTriggerProps} className="plus-tooltip-toggletip" onClick={(event) => event.stopPropagation()}>
                {children}
            </button>
        )
        : (React.isValidElement(children) ? children : <span>{children}</span>);
    const triggerProps = toggleable && !askedInPlace ? {} : { ...outerTriggerProps, ...(inPlace ? inPlaceProps : null) };
    const disabled = Array.isArray(trigger) ? trigger.length === 0 : !trigger;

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

    // A blocked submit focused the trigger: the tip would cover the question the person is being
    // shown, so it stays shut for that focus and its text describes the trigger from a hidden copy.
    const [staysShut, setStaysShut] = useState(false);
    const copyId = useId();
    useEffect(() => {
        if (!staysShut || !triggerNode) return undefined;
        const onBlur = () => { if (!isShownField(triggerNode)) setStaysShut(false); };
        triggerNode.addEventListener('blur', onBlur);
        return () => triggerNode.removeEventListener('blur', onBlur);
    }, [staysShut, triggerNode]);

    const layer = useLayer({
        placement,
        triggerNode,
        anchor,
        dismissible: !isControlled,
        takesFocus: false,
        open: isOpen,
        onOpenChange: (next, details) => {
            if (details?.canceled) return;
            if (next && !isControlled && details?.reason === 'trigger-focus' && isShownField(triggerNode)) {
                details.cancel?.();
                setStaysShut(true);
                return;
            }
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
            toggleable={Boolean(toggleable) && !insideControl}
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
                        staysShut && !isOpen && !duplicatesName ? copyId : undefined,
                    ].filter(Boolean).join(' ') || undefined,
                    // A tooltip that is off has no trigger as far as ui-sdk knows, so an agent is not told of it.
                })(disabled ? sdkProps : { ...sdkProps, ref: sdkRef })}
            />
            {staysShut && !isOpen && <span id={copyId} hidden>{text}</span>}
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
    /** A toggletip, for text or a tag that says more: Tooltip draws a native button around `children` that keeps their look, so the content takes focus, has a role and a name, and shows its tip on hover, focus or a press (a tablet can too). The press does nothing else and reaches no row or card around it, and the tip is announced when a press opens it. Props such as `className` and `aria-describedby` go on that button. `'in-place'`, which ClippedTooltip uses for clipped text, makes `children` the button itself, so its box never changes: a pointer press reaches the row or card around it, and Enter or Space opens the tip. */
    toggleable: PropTypes.oneOfType([PropTypes.bool, PropTypes.oneOf(['in-place'])]),
    /** Where the tip opens, when not over its trigger: an option's tip describes its checkbox and opens over its label. ui-sdk's `anchor`. */
    anchor: PropTypes.object,
    /** A controller from ui-sdk's `createTooltipController()`, which opens and closes the tip from outside its trigger. ui-sdk's `controller`. */
    controller: PropTypes.object,
};

export default Tooltip;
