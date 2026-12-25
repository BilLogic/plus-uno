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
import SkillIcon from './SkillIcon';
import './TriggerList.scss';

const itemShape = PropTypes.shape({
    value: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    description: PropTypes.string,
    icon: PropTypes.string,
});

/** For matching as ui-sdk does: no case, no accents. */
const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Fallback offset in px when `--stack-lg` can't be read; matches `--stack-lg`. */
const LIST_OFFSET = 12;

/**
 * The lists above the composer: AI skills after a "/", and people or records
 * after an "@". Focus stays in the text area, which the trigger menu reads and
 * writes; this part only draws the rows. It is a part of PromptInput, never
 * placed on its own.
 */
const TriggerList = ({
    editor, controller, anchor, skills, mentions, open, trigger, isShut, onOpenChange, onSkill,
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
    const hasSkills = skills.length > 0;
    const hasMentions = mentions.length > 0;
    const triggers = useMemo(() => [
        ...(hasSkills ? [{ char: '/', insert: () => '' }] : []),
        ...(hasMentions ? [{ char: '@' }] : []),
    ], [hasSkills, hasMentions]);

    const anyMatches = (match) => {
        const query = fold(match.query);
        return (match.trigger === '/' ? skills : mentions).some((item) => fold(item.label).includes(query));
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
    }, [controller, skills, mentions]);

    // On its way out the list has no trigger, and keeps the rows it had.
    const lastTrigger = useRef(null);
    const renderRows = (state) => {
        const char = state.trigger ?? lastTrigger.current;
        lastTrigger.current = char;
        return (char === '/' ? skills : mentions).map((item) => renderRow(item, char));
    };

    const renderRow = (item, char) => {
        const showIcon = Boolean(item.icon) || char === '/';
        return (
            <TriggerMenuItem key={item.value} value={item.value} label={item.label} className="plus-prompt-skills__option">
                {showIcon ? <TriggerMenuItemIcon className="plus-prompt-skills__icon"><SkillIcon icon={item.icon} /></TriggerMenuItemIcon> : null}
                <span className="plus-prompt-skills__text">
                    <span>{item.label}</span>
                    {item.description && <span className="plus-prompt-skills__description">{item.description}</span>}
                </span>
            </TriggerMenuItem>
        );
    };

    const handleSelect = (value, details) => {
        const picked = details.trigger === '/' && skills.find((item) => item.value === value);
        if (picked) onSkill(picked);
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
            <TriggerMenuContent {...layer.contentProps} className="plus-prompt-skills">
                <TriggerMenuList className="plus-prompt-skills__list" aria-label={trigger === '@' ? 'Mentions' : 'Skills'}>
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
    skills: PropTypes.arrayOf(itemShape).isRequired,
    mentions: PropTypes.arrayOf(itemShape).isRequired,
    open: PropTypes.bool.isRequired,
    trigger: PropTypes.string,
    /** Whether the person shut the list for this "/" or "@". */
    isShut: PropTypes.func.isRequired,
    onOpenChange: PropTypes.func.isRequired,
    onSkill: PropTypes.func.isRequired,
};

export default TriggerList;
