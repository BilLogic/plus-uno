import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@ui-sdk/react/hover-card';
import { useTriggerDisabled } from '@/lib/disabled';
import { FOCUSABLE, canFocus } from '@/lib/focusable';
import { focusSuccessor } from '@/lib/focusSuccessor';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen } from '@/lib/overlayMotion';
import { POPUP_PLACEMENTS, isButtonLike, renderTrigger, useLayer } from '@/lib/overlay';
import './Popup.scss';

/**
 * The `width` options. `auto` hugs one list: at least the trigger, 160 to 320
 * (`--popup-min-width` to `--popup-max-width`). `3-col` and `4-col` hold a
 * menu of several categories and span that many screen-grid columns plus the
 * popup pad, the same steps and the same math as Modal's `6-col` and up
 * (`screen-grid-width` in styles/_screen-grid.scss).
 */
export const POPUP_WIDTHS = ['auto', '3-col', '4-col'];

/**
 * Each column step in pixels at the screens Modal's widths are read at,
 * 768 · 1024 · 1280, as Popup.scss computes them and rounded to a whole pixel.
 * scripts/frame-layer-tokens.test.mjs holds them to the screen-grid rule.
 */
export const POPUP_WIDTH_PX = {
    '3-col': [200, 264, 328],
    '4-col': [261, 347, 432],
};

/**
 * Can this element carry `aria-expanded` without lying?
 *
 * The attribute is only meaningful on something with an interactive role. Put
 * on a bare `span` it is invalid ARIA — a state on a thing that has none — so
 * it is applied to a `button`, an `a`, anything the caller has already given a
 * `role`, and to the button this component generates for a text trigger. A
 * caller who passes a plain `div` gets no `aria-expanded`, which is correct:
 * the fix there is to pass a control, not to decorate a `div`.
 */
export function acceptsExpandedState(element) {
    if (!React.isValidElement(element)) return false;
    if (element.props && element.props.role) return true;
    if (element.type === 'button' || element.type === 'a') return true;
    // A component, not a host element — its rendered tag is unknowable here.
    // `Button` is the overwhelmingly common case and renders a `button`, but
    // guessing for every component would be guessing.
    return isButtonLike(element);
}

/** What opens each Popup this one is inside, outermost first: functions, read at the press. */
const OuterTriggers = React.createContext([]);

const tabbablesIn = (scope) => [...scope.querySelectorAll(FOCUSABLE)]
    .filter((el) => el.tabIndex >= 0 && canFocus(el) && !el.hasAttribute('data-ui-sdk-focus-guard'));

/** What Tab reaches after a Popup inside a Popup: what follows its trigger, else what follows the trigger around that. */
const afterTriggers = (openers) => {
    // A Popup driven by `open` may have neither a trigger nor an anchor on the page.
    for (const trigger of openers.map((opener) => opener()).filter((el) => el instanceof Element).reverse()) {
        const around = trigger.closest('.plus-popup, [role="dialog"]');
        const scope = around ?? trigger.ownerDocument.body;
        const next = tabbablesIn(scope).find((el) => !trigger.contains(el)
            && (around?.matches('.plus-popup') || !el.closest('.plus-popup'))
            && trigger.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
        if (next) return next;
        // A Modal holds Tab, so from its end it comes round to its start.
        if (around && !around.matches('.plus-popup')) return tabbablesIn(around)[0];
    }
    return null;
};

/** Popup: a small panel of secondary content anchored to a control, text or a short list and never a form. */
const Popup = ({
    trigger,
    anchor,
    children,
    title,
    label,
    placement = 'top',
    triggerType = 'click',
    defaultOpen = false,
    defaultShow: _defaultShow,
    open,
    show: _show,
    onOpenChange,
    onToggle: _onToggle,
    container,
    offset,
    rootClose,
    initialFocus,
    width = 'auto',
    className = '',
    id,
    ...props
}) => {
    const reduced = useMotionReduced();
    const widthClass = POPUP_WIDTHS.includes(width) && width !== 'auto' ? `plus-popup--${width}` : '';
    const [along, away] = offset ?? [];

    // Every trigger but `manual` dismisses on a click away and Escape, unless
    // the caller says otherwise with `rootClose={false}`.
    const dismissible = rootClose !== undefined ? rootClose : triggerType !== 'manual';

    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const isOpen = open !== undefined ? Boolean(open) : uncontrolledOpen;
    const keyboardOpen = useKeyboardOpen(isOpen);

    const [triggerNode, setTriggerNode] = useState(null);
    const outer = React.useContext(OuterTriggers);
    // Without a trigger, the control it points at stands for it.
    const triggers = React.useMemo(() => [...outer, () => triggerNode ?? anchor?.current ?? anchor], [outer, triggerNode, anchor]);

    const handleOpenChange = (next, details) => {
        onOpenChange?.(next, details);
        // Asked first: `details.cancel()` keeps the popup as it is.
        if (open === undefined && !details?.isCanceled && !details?.canceled) setUncontrolledOpen(next);
    };

    const isTextTrigger = trigger !== undefined && !React.isValidElement(trigger);
    // With an `anchor` and no trigger the popup is driven by `open` alone and
    // the control it points at is not its trigger, so it reports no aria-expanded.
    const hasTrigger = trigger !== undefined;
    const triggerElement = isTextTrigger
        ? <button type="button" className="plus-popup-trigger">{trigger}</button>
        : trigger;
    const expandable = hasTrigger && acceptsExpandedState(triggerElement);

    const triggerTypes = Array.isArray(triggerType) ? triggerType : [triggerType];
    const hasHoverOrFocus = triggerTypes.includes('hover') || triggerTypes.includes('focus');
    const hasClick = triggerTypes.includes('click');
    const isLinkTrigger = React.isValidElement(triggerElement)
        && (triggerElement.type === 'a' || triggerElement.props?.href != null);
    const isLinkPreview = isLinkTrigger && hasHoverOrFocus && !hasClick;

    // A button in a disabled group is off with it. A Popup on text or a link only shows more, and stays.
    const isPressed = hasTrigger && hasClick && isButtonLike(triggerElement);
    const [cannotOpen, setTrigger] = useTriggerDisabled(isPressed ? triggerElement : undefined, setTriggerNode);

    const layer = useLayer({
        placement,
        container,
        anchor,
        disabled: cannotOpen,
        triggerNode,
        sideOffset: away ?? along,
        dismissible,
        open: isOpen,
        onOpenChange: handleOpenChange,
    });

    // A popup open on first render in a `container` that holds its trigger lands before it in the page, so
    // Shift+Tab from the trigger would walk back into the popup. It is left out of that one step.
    const { open: shown, surfaceNode } = layer;
    useEffect(() => {
        if (!shown || !surfaceNode || !triggerNode) return undefined;
        const onKeyDown = (event) => {
            if (event.key !== 'Tab' || !event.shiftKey || surfaceNode.contains(triggerNode)) return;
            if (!(surfaceNode.compareDocumentPosition(triggerNode) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
            const wasInert = surfaceNode.inert;
            surfaceNode.inert = true;
            setTimeout(() => { surfaceNode.inert = wasInert; });
        };
        triggerNode.addEventListener('keydown', onKeyDown);
        return () => triggerNode.removeEventListener('keydown', onKeyDown);
    }, [shown, surfaceNode, triggerNode]);

    // A dialog needs an accessible name. `title`, when given, is it; a
    // body-only popup falls back to `label`, and failing that to the
    // trigger's own text — "Learn more" names the popup it opens as much as
    // it names the control that opens it.
    const titleId = useId();
    const generatedTriggerId = useId();
    const triggerId = triggerElement?.props?.id ?? generatedTriggerId;
    const labelledBy = title ? titleId : (label ? undefined : triggerId);

    const resolvedInitialFocus = typeof initialFocus === 'function'
        ? (initialFocus(keyboardOpen ? 'keyboard' : 'pointer') ? 'auto' : 'none')
        : initialFocus === false
            ? 'none'
            : initialFocus === true
                ? 'auto'
                : initialFocus;

    const contentClasses = ['plus-popup', widthClass, className].filter(Boolean).join(' ');
    const contentBody = (
        <>
            {title && <div className="plus-popup-title" id={titleId}>{title}</div>}
            <div className="plus-popup-body">{children}</div>
        </>
    );

    const drawTrigger = hasTrigger ? renderTrigger(triggerElement, {
        id: triggerId,
        ref: setTrigger,
        disabled: triggerElement.props.disabled,
        'aria-disabled': triggerElement.props['aria-disabled'],
        ...(!isLinkPreview && !expandable ? { 'aria-haspopup': undefined, 'aria-expanded': undefined } : {}),
    }) : undefined;

    if (isLinkPreview) {
        return (
            <HoverCard
                open={layer.open}
                onOpenChange={layer.onOpenChange}
                delay={300}
                container={layer.container}
            >
                {hasTrigger && <HoverCardTrigger render={drawTrigger} />}
                <HoverCardContent
                    {...layer.contentProps}
                    data-reduced={reduced ? 'true' : undefined}
                    data-instant={keyboardOpen ? 'click' : undefined}
                    id={id}
                    className={contentClasses}
                    {...props}
                >
                    {contentBody}
                </HoverCardContent>
            </HoverCard>
        );
    }

    return (
        <Popover
            open={layer.open}
            onOpenChange={layer.onOpenChange}
            onDismissAttempt={layer.onDismissAttempt}
            openOnHover={hasHoverOrFocus}
            delay={300}
            dismissible={dismissible}
            container={layer.container}
        >
            {hasTrigger && <PopoverTrigger disabled={cannotOpen} render={drawTrigger} />}
            <PopoverContent
                {...layer.contentProps}
                data-reduced={reduced ? 'true' : undefined}
                data-instant={keyboardOpen ? 'click' : undefined}
                id={id}
                className={contentClasses}
                initialFocus={resolvedInitialFocus}
                finalFocus={dismissible ? () => focusSuccessor(triggerNode) : 'none'}
                aria-label={label}
                aria-labelledby={labelledBy}
                {...props}
                onKeyDownCapture={(event) => {
                    props.onKeyDownCapture?.(event);
                    // ui-sdk loses its place when Tab leaves a Popup inside a Popup, so that step is taken here.
                    // A Popup deeper still has drawn its own content elsewhere, and answers for itself.
                    const panel = event.currentTarget;
                    if (!outer.length || event.key !== 'Tab' || event.shiftKey || !panel.contains(event.target)) return;
                    if (tabbablesIn(panel).at(-1) !== event.target) return;
                    const next = afterTriggers(triggers);
                    if (!next) return;
                    event.preventDefault();
                    event.stopPropagation();
                    next.focus();
                }}
            >
                <OuterTriggers.Provider value={triggers}>{contentBody}</OuterTriggers.Provider>
            </PopoverContent>
        </Popover>
    );
};

Popup.propTypes = {
    /** The element that triggers the popup. A plain string becomes a real `button`.
     * @ds-context Used in: Popup.trigger (ds guide popup)
     * @ds-context Governed by: Filtering (ds guide filtering)
     */
    trigger: PropTypes.node,
    /** A ref or element the popup points at when there is no `trigger`: a control that is not itself the popup's opener, such as a toggle whose press opens a follow-up. Drive it with `open`. */
    anchor: PropTypes.oneOfType([PropTypes.object, PropTypes.func]),
    /** The popup's body content.
     * @ds-context Used in: Popup.children (ds guide popup)
     * @ds-context Governed by: Filtering (ds guide filtering)
     */
    children: PropTypes.node.isRequired,
    /** Heading shown at the top of the popup. It also names the popup for assistive tech.
     * @ds-context Used in: Popup.title (ds guide popup)
     */
    title: PropTypes.node,
    /** Names the popup for assistive tech when there is no `title`. Falls back to the trigger's own accessible text when neither is given, so a popup with an `anchor` and no trigger needs one of them. A link preview is not a dialog and takes no name. */
    label: PropTypes.string,
    /** Where the popup opens relative to its trigger: a side (`top`, `bottom`, `left` or `right`), optionally with `-start` or `-end` alignment such as `bottom-start`. `auto` starts at the bottom and moves to the side that fits. Defaults to `top`. */
    placement: PropTypes.oneOf(POPUP_PLACEMENTS),
    /** `click` (default), `hover`, `focus` (on a link, opens a link preview; on a button, acts like `hover`), an array of those, or `manual` for a popup you drive with `open`. */
    triggerType: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.arrayOf(PropTypes.string),
    ]),
    /** Whether the popup starts open when uncontrolled. */
    defaultOpen: PropTypes.bool,
    /** Controls whether the popup is open. */
    open: PropTypes.bool,
    /** Called with the next open state and ui-sdk's change details (`reason`, `event`, `source`, `cancel()`). Calling `cancel()` keeps the popup as it is. */
    onOpenChange: PropTypes.func,
    /** Where the popup portals to. Defaults to the page, or the modal the trigger sits in. */
    container: PropTypes.object,
    offset: PropTypes.array,
    /** Dismiss on a click outside. Defaults to true for every trigger but `manual`. */
    rootClose: PropTypes.bool,
    /** Controls initial focus when the popup opens: `false` / `'none'` leaves focus on the trigger, or a function of the open type (`'keyboard'` or `'pointer'`). */
    initialFocus: PropTypes.oneOfType([PropTypes.bool, PropTypes.string, PropTypes.func]),
    /** `auto` (default) hugs its content, at least the trigger's width and 160 to 320. `3-col` and `4-col` span that many screen-grid columns, for a menu of several categories. */
    width: PropTypes.oneOf(POPUP_WIDTHS),
    className: PropTypes.string,
    id: PropTypes.string,
};

export default Popup;
