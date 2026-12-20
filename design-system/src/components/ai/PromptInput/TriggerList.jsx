import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import {
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuItem,
    TriggerMenuItemIcon,
    TriggerMenuList,
} from '@ui-sdk/react/trigger-menu';
import { useLayer } from '@/lib/overlay';
import SkillIcon from './SkillIcon';
import './TriggerList.scss';

const itemShape = PropTypes.shape({
    value: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    description: PropTypes.string,
    icon: PropTypes.string,
});

const plain = (item) => ({ value: item.value, label: item.label });

/**
 * The lists above the composer: AI skills after a "/", and people or records
 * after an "@". Focus stays in the text area, which the trigger menu reads and
 * writes; this part only draws the rows. It is a part of PromptInput, never
 * placed on its own.
 */
const TriggerList = ({
    editor, controller, anchor, skills, mentions, open, trigger, onOpenChange, onSkill,
}) => {
    const layer = useLayer({
        placement: 'top-start',
        anchor,
        layer: '--layer-popup',
        takesFocus: false,
        open,
        onOpenChange,
    });

    const triggers = useMemo(() => {
        const rules = [];
        if (skills.length) rules.push({ char: '/', items: skills.map(plain), insert: () => '' });
        if (mentions.length) rules.push({ char: '@', items: mentions.map(plain) });
        return rules;
    }, [skills, mentions]);

    const sourceOf = (char) => (char === '/' ? skills : mentions);

    const renderRows = (state) => state.items.map((row) => {
        const item = sourceOf(state.trigger).find((entry) => entry.value === row.value);
        if (!item) return null;
        const showIcon = Boolean(item.icon) || state.trigger === '/';
        return (
            <TriggerMenuItem key={item.value} value={item.value} label={item.label} className="plus-prompt-skills__option">
                {showIcon ? <TriggerMenuItemIcon className="plus-prompt-skills__icon"><SkillIcon icon={item.icon} /></TriggerMenuItemIcon> : null}
                <span className="plus-prompt-skills__text">
                    <span>{item.label}</span>
                    {item.description && <span className="plus-prompt-skills__description">{item.description}</span>}
                </span>
            </TriggerMenuItem>
        );
    });

    const handleSelect = (value, details) => {
        if (details.trigger === '/') onSkill(skills.find((item) => item.value === value) ?? null);
    };

    return (
        <TriggerMenu
            triggers={triggers}
            editor={editor}
            controller={controller}
            loop={false}
            onOpenChange={layer.onOpenChange}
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
    onOpenChange: PropTypes.func.isRequired,
    onSkill: PropTypes.func.isRequired,
};

export default TriggerList;
