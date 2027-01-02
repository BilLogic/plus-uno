import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { announce } from '@ui-sdk/core';
import { Menu, MenuContent, MenuTrigger } from '@ui-sdk/react/menu';
import { useTriggerDisabled } from '@/lib/disabled';
import { focusSuccessor } from '@/lib/focusSuccessor';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen } from '@/lib/overlayMotion';
import { FLOATING_PLACEMENTS, renderTrigger, useLayer } from '@/lib/overlay';
import Icon from '@/components/images-and-icons/Icon';
import Spinner from '@/components/progress-and-loading/Spinner/Spinner';
import { Button } from '../Button/Button';
import { ButtonItem, CustomItem, MenuGroup, MenuRowsProvider } from '@/lib/menu';
import './DropdownMenu.scss';

/**
 * DropdownMenu: a trigger that opens a list of menu items in a floating
 * popup. It is built on ui-sdk's Menu, which handles focus, arrow keys, typing
 * to jump to a row, and dismissal (outside press, Escape). A trigger that is
 * disabled or saving, or in a disabled group, does not open it, and closes it
 * when it is open. The rows are
 * `ButtonItem`, `LinkItem`, `CustomItem`, `CheckboxItem`, `RadioItem` and
 * `Section`, which this folder's `index.js` re-exports as `DropdownMenuSection`.
 */
const DropdownMenu = ({
    trigger,
    children,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    placement = 'bottom-start',
    shouldFlip = true,
    spacing = 'default',
    isLoading = false,
    hasError = false,
    onRetry,
    minWidth,
    maxHeight,
    container,
    testId,
    id,
    className = '',
}) => {

    const reduced = useMotionReduced();
    const [uncontrolledOpen, setUncontrolledOpen] = useState(Boolean(defaultOpen));
    const open = openProp !== undefined ? Boolean(openProp) : uncontrolledOpen;
    const keyboardOpen = useKeyboardOpen(open);
    const [triggerNode, setTriggerNode] = useState(null);
    // ui-sdk opens on pointer down, which Chrome sends even to a disabled button, so it is told
    // here whether the trigger can be pressed. How the trigger looks stays its own.
    const [cannotOpen, setTrigger] = useTriggerDisabled(trigger, setTriggerNode);

    const handleOpenChange = (next, details) => {
        onOpenChange?.(next, details);
        // A caller who cancels keeps the menu as it is.
        if (details?.canceled) return;
        if (openProp === undefined) setUncontrolledOpen(next);
    };

    const layer = useLayer({
        placement,
        container,
        triggerNode,
        flip: shouldFlip,
        open,
        disabled: cannotOpen,
        onOpenChange: handleOpenChange,
    });

    // `aria-busy` on the menu is not read out, so the wait is said.
    const waiting = layer.open && Boolean(isLoading);
    useEffect(() => {
        if (waiting) announce('Loading options');
    }, [waiting]);

    // ui-sdk names the content from its own trigger id; a trigger with an id of
    // its own has to be named by that id instead.
    const triggerId = trigger.props?.id;
    // Only component triggers take a selected state. A Button made selected
    // would also report aria-pressed, which a menu trigger does not, so it gets
    // the selected fill by class; the trigger reports aria-expanded alone.
    const isComponent = typeof trigger.type !== 'string';
    const fillsByClass = trigger.type === Button;
    const drawTrigger = renderTrigger(trigger, {
        ref: setTrigger,
        disabled: trigger.props.disabled,
        'aria-disabled': trigger.props['aria-disabled'],
        // An open menu keeps its trigger drawn as pressed (`plus-state`). A Button has its own open fill.
        'data-pressed': layer.open && !fillsByClass ? '' : undefined,
        ...(isComponent && !fillsByClass ? { isSelected: layer.open || Boolean(trigger.props.isSelected) } : {}),
        ...(fillsByClass ? { className: clsx(trigger.props.className, layer.open && 'plus-btn--selected') } : {}),
    });

    return (
        <Menu
            open={layer.open}
            onOpenChange={layer.onOpenChange}
            modal={false}
            container={layer.container}
        >
            <MenuTrigger disabled={cannotOpen} render={drawTrigger} />
            <MenuContent
                {...layer.contentProps}
                // A menu opened by code would give focus back to whatever had it before; it goes to the trigger.
                finalFocus={() => focusSuccessor(triggerNode) ?? triggerNode}
                data-reduced={reduced ? 'true' : undefined}
                data-instant={keyboardOpen ? 'click' : undefined}
                id={id}
                data-testid={testId}
                className={clsx('plus-dropdown-menu', className)}
                aria-labelledby={triggerId}
                aria-busy={isLoading || undefined}
            >
                <MenuRowsProvider>
                    {hasError && !isLoading ? (
                        <MenuGroup spacing={spacing} minWidth={minWidth}>
                            <CustomItem elemBefore={<Icon name="circle-exclamation" size={12} />}>Options didn't load</CustomItem>
                            <ButtonItem onClick={onRetry} closeOnSelect={false}>Retry</ButtonItem>
                        </MenuGroup>
                    ) : isLoading ? (
                        // The spinner's own `role="status"` is hidden from the tree
                        // rather than left in a menu; the words are announced above.
                        <div className="plus-dropdown-menu-loading" aria-hidden="true">
                            <Spinner size={16} label="" />
                            <span>Loading options</span>
                        </div>
                    ) : (
                        <MenuGroup spacing={spacing} maxHeight={maxHeight && `min(${maxHeight}, var(--plus-dropdown-menu-room))`} minWidth={minWidth}>
                            {children}
                        </MenuGroup>
                    )}
                </MenuRowsProvider>
            </MenuContent>
        </Menu>
    );
};

DropdownMenu.propTypes = {
    /** The element that opens the menu. A `Button` with an angle is the default pattern. */
    trigger: PropTypes.element.isRequired,
    /** The menu's rows: `Section`, `ButtonItem`, `LinkItem`, `CustomItem`, `CheckboxItem`, `RadioItem`. */
    children: PropTypes.node,
    /** Controlled open state. Pair it with `onOpenChange`; leave it out for an uncontrolled menu. */
    open: PropTypes.bool,
    /** Whether an uncontrolled menu starts open. */
    defaultOpen: PropTypes.bool,
    /** Called with the next open state and ui-sdk's change details (`reason`, `event`, `source`, `cancel()`) when the menu opens or closes: trigger press, outside press, Escape or picking a row. Calling `cancel()` keeps the menu as it is. */
    onOpenChange: PropTypes.func,
    /** Side and alignment against the trigger, such as `bottom-start` (default), `top-end` or `right`. A bare side centers the menu on that side. */
    placement: PropTypes.oneOf(FLOATING_PLACEMENTS),
    /** Flips to the opposite side when there isn't room. */
    shouldFlip: PropTypes.bool,
    /** `default` draws 32px rows, `compact` draws 24px. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Shows one "Loading options" row, with a spinner, in place of the menu's rows while its options load. Never skeleton rows. */
    isLoading: PropTypes.bool,
    /** Shows "Options didn't load" with a Retry row in place of the menu's rows, after loading failed. */
    hasError: PropTypes.bool,
    /** Called when Retry is pressed. The menu stays open. */
    onRetry: PropTypes.func,
    /** Minimum width of the menu list, as a CSS length such as `240px`. */
    minWidth: PropTypes.string,
    /** Maximum height of the menu list, as a CSS length such as `320px`. */
    maxHeight: PropTypes.string,
    /** Where the menu portals to. Defaults to the page. */
    container: PropTypes.object,
    /** Maps to `data-testid` on the menu popup, for test queries. */
    testId: PropTypes.string,
    /** Id set on the menu popup. */
    id: PropTypes.string,
    /** Extra class on the menu popup, beside `plus-dropdown-menu`. */
    className: PropTypes.string,
};

export default DropdownMenu;
