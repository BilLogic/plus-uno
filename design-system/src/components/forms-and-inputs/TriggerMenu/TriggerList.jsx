import React, { useEffect, useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import {
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuItem,
    TriggerMenuItemIcon,
    TriggerMenuList,
} from '@ui-sdk/react/trigger-menu';
import { readPx, useLayer } from '@/lib/overlay';
import SkillIcon from '../../ai/PromptInput/SkillIcon';
import './TriggerList.scss';

export const triggerListShape = PropTypes.shape({
    /** The character that opens the list, such as `@`. */
    char: PropTypes.string.isRequired,
    /** Names the list for a screen reader, such as "Mentions". */
    label: PropTypes.string.isRequired,
    items: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        description: PropTypes.string,
        icon: PropTypes.string,
    })).isRequired,
    /** What a pick writes. Left out, ui-sdk writes the character and the item's label. */
    insert: PropTypes.func,
    /** Drawn for an item with no icon of its own. Without it, such a row has no icon. */
    defaultIcon: PropTypes.string,
});

/** For matching as ui-sdk does: no case, no accents. */
const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Fallback offset in px when `--stack-lg` can't be read; matches `--stack-lg`. */
const LIST_OFFSET = 12;

const never = () => false;

/**
 * The lists a typed character opens, above the text. Focus stays in the text
 * field, which the trigger menu reads and writes; this part only draws the
 * rows. `TriggerMenu` and `PromptInput` are built on it.
 */
const TriggerList = ({
    editor, controller, anchor, lists, open, trigger, isShut = never, onOpenChange, onSelect,
}) => {
    const sideOffset = useMemo(() => (open ? readPx('--stack-lg', LIST_OFFSET) : LIST_OFFSET), [open]);
    const layer = useLayer({
        placement: 'top-start',
        anchor,
        sideOffset,
        takesFocus: false,
        open,
        onOpenChange,
    });

    // The rows are the items, and ui-sdk hides those that don't match. Given `items` here instead, it reads them once,
    // when a "/" or "@" starts, so Enter could pick one that has left the list.
    const triggers = useMemo(() => lists.filter((list) => list.items.length > 0)
        .map(({ char, insert }) => (insert ? { char, insert } : { char })), [lists]);

    const listOf = (char) => lists.find((list) => list.char === char);
    const anyMatches = (match) => {
        const query = fold(match.query);
        return Boolean(listOf(match.trigger)?.items.some((item) => fold(item.label).includes(query)));
    };
    // ui-sdk counts the rows once they are drawn, so it would open an empty list for a moment.
    const handleOpenChange = (next, details) => {
        const match = next && controller.getMatch?.();
        if (match && (!anyMatches(match) || isShut(details))) details.cancel();
        else layer.onOpenChange(next, details);
    };
    // Items that come while the text still asks for them open the list. After Escape it no longer does.
    useEffect(() => {
        const match = open ? null : controller.getMatch?.();
        if (match && anyMatches(match)) controller.setOpen(true, { reason: 'input-change' });
        // Only when the lists change: closing is no reason to open again.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [controller, lists]);

    // On its way out the list has no trigger, and keeps the rows it had.
    const lastTrigger = useRef(null);
    const renderRows = (state) => {
        const char = state.trigger ?? lastTrigger.current;
        lastTrigger.current = char;
        const list = listOf(char);
        return list?.items.map((item) => renderRow(item, list.defaultIcon));
    };

    const renderRow = (item, defaultIcon) => {
        const icon = item.icon || defaultIcon;
        return (
            <TriggerMenuItem key={item.value} value={item.value} label={item.label} className="plus-trigger-menu__option">
                {icon ? <TriggerMenuItemIcon className="plus-trigger-menu__icon"><SkillIcon icon={icon} /></TriggerMenuItemIcon> : null}
                <span className="plus-trigger-menu__text">
                    <span>{item.label}</span>
                    {item.description && <span className="plus-trigger-menu__description">{item.description}</span>}
                </span>
            </TriggerMenuItem>
        );
    };

    const handleSelect = (value, details) => {
        const item = listOf(details.trigger)?.items.find((each) => each.value === value);
        if (item) onSelect?.(item, details);
    };

    return (
        <TriggerMenu
            triggers={triggers}
            editor={editor}
            controller={controller}
            loop={false}
            onOpenChange={handleOpenChange}
            container={layer.container}
            onSelect={handleSelect}
        >
            <TriggerMenuContent {...layer.contentProps} className="plus-trigger-menu">
                <TriggerMenuList className="plus-trigger-menu__list" aria-label={listOf(trigger ?? lastTrigger.current)?.label}>
                    {renderRows}
                </TriggerMenuList>
            </TriggerMenuContent>
        </TriggerMenu>
    );
};

TriggerList.propTypes = {
    editor: PropTypes.shape({}).isRequired,
    controller: PropTypes.shape({}).isRequired,
    anchor: PropTypes.shape({ current: PropTypes.any }).isRequired,
    lists: PropTypes.arrayOf(triggerListShape).isRequired,
    open: PropTypes.bool.isRequired,
    trigger: PropTypes.string,
    /** Whether the person shut the list for the character being typed. */
    isShut: PropTypes.func,
    onOpenChange: PropTypes.func.isRequired,
    /** Called with the picked item and ui-sdk's details, `trigger` among them. */
    onSelect: PropTypes.func,
};

export default TriggerList;
