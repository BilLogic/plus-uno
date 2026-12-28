import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Menu, MenuContent, MenuContextTrigger } from '@ui-sdk/react/menu';
import { useMotionReduced } from '@/lib/motionPreference';
import { renderTrigger, useLayer } from '@/lib/overlay';
import { MenuGroup, MenuRowsProvider } from '@/lib/menu';
import './DropdownMenu.scss';
import './ContextMenu.scss';

/**
 * ContextMenu: the DropdownMenu's list, opened by a right-click or a long press
 * on an area, or with Shift+F10 or the menu key while the area has focus. It is
 * built on ui-sdk's Menu and takes the same rows. Every action in it also needs
 * a visible way in, such as a button: a right-click is easy to miss.
 */
const ContextMenu = ({ trigger, children, label, onOpenChange, disabled = false, spacing = 'default', minWidth, maxHeight, container, testId, className }) => {
    const reduced = useMotionReduced();
    const [open, setOpen] = useState(false);
    const [triggerNode, setTriggerNode] = useState(null);

    const handleOpenChange = (next, details) => {
        onOpenChange?.(next, details);
        if (!details?.canceled) setOpen(next);
    };

    const layer = useLayer({ placement: 'bottom-start', sideOffset: 0, container, triggerNode, open, disabled, onOpenChange: handleOpenChange });

    return (
        <Menu open={layer.open} onOpenChange={layer.onOpenChange} modal={false} container={layer.container}>
            <MenuContextTrigger
                disabled={disabled}
                render={renderTrigger(trigger, {
                    ref: setTriggerNode,
                    // The keyboard needs a stop to open it from.
                    ...(!disabled && { tabIndex: trigger.props.tabIndex ?? 0 }),
                    // A plain box has no name of its own to be found by.
                    ...(!disabled && trigger.type === 'div' && !trigger.props.role && { role: 'group', 'aria-label': label }),
                    className: clsx('plus-context-menu-area', trigger.props.className),
                })}
            />
            <MenuContent
                {...layer.contentProps}
                data-reduced={reduced ? 'true' : undefined}
                data-testid={testId}
                className={clsx('plus-dropdown-menu', 'plus-context-menu', className)}
                aria-labelledby={undefined}
                aria-label={label}
            >
                <MenuRowsProvider>
                    <MenuGroup spacing={spacing} maxHeight={maxHeight && `min(${maxHeight}, var(--plus-dropdown-menu-room))`} minWidth={minWidth}>
                        {children}
                    </MenuGroup>
                </MenuRowsProvider>
            </MenuContent>
        </Menu>
    );
};

ContextMenu.propTypes = {
    /** The area that opens the menu: one element, such as a Card or a table row's content. */
    trigger: PropTypes.element.isRequired,
    /** The menu's rows: the same ones a `DropdownMenu` takes. */
    children: PropTypes.node,
    /** Names the menu, such as "Session actions". */
    label: PropTypes.string.isRequired,
    /** Called with `(open, details)`; `details.cancel()` keeps the menu as it is. */
    onOpenChange: PropTypes.func,
    /** Leaves the browser's own menu on the area. */
    disabled: PropTypes.bool,
    /** `default` draws 32px rows, `compact` draws 24px. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Minimum width of the menu list. */
    minWidth: PropTypes.string,
    /** Maximum height of the menu list. */
    maxHeight: PropTypes.string,
    /** Where the menu portals to. */
    container: PropTypes.object,
    testId: PropTypes.string,
    className: PropTypes.string,
};

export default ContextMenu;
