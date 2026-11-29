import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import SkillIcon from './SkillIcon';
import './SkillMenu.scss';

/** The id a skill's row carries, so the text area can point at it. */
export const skillOptionId = (listId, value) => `${listId}-${value}`;

/**
 * The list of AI skills above the composer. Focus stays in the text area, which
 * moves `activeValue` with the arrows; a press on a row picks it. It is a part
 * of PromptInput, never placed on its own.
 */
const SkillMenu = ({ id, skills, activeValue, onActive, onPick }) => {
    const ref = useRef(null);
    useEffect(() => {
        // Scroll the list only, never the page behind it.
        const list = ref.current;
        const row = activeValue && list?.querySelector(`#${CSS.escape(skillOptionId(id, activeValue))}`);
        if (!row) return;
        if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
        else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
            list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
        }
    }, [activeValue, id]);

    return (
        // Pressing a row must not blur the text area, which would close the list first.
        <div className="plus-prompt-skills" onMouseDown={(event) => event.preventDefault()}>
            <div ref={ref} id={id} role="listbox" aria-label="Skills" className="plus-prompt-skills__list" tabIndex={-1}>
                {skills.map((item) => (
                    // The keys are the text area's, through aria-activedescendant.
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                    <div
                        key={item.value}
                        id={skillOptionId(id, item.value)}
                        role="option"
                        tabIndex={-1}
                        aria-selected={item.value === activeValue}
                        className="plus-prompt-skills__option"
                        onMouseMove={() => onActive(item.value)}
                        onClick={() => onPick(item.value)}
                    >
                        <SkillIcon icon={item.icon} />
                        <span className="plus-prompt-skills__text">
                            <span>{item.label}</span>
                            {item.description && <span className="plus-prompt-skills__description">{item.description}</span>}
                        </span>
                    </div>
                ))}
            </div>
            {skills.length === 0 && <p className="plus-prompt-skills__empty" role="status">No matching skills</p>}
        </div>
    );
};

SkillMenu.propTypes = {
    id: PropTypes.string.isRequired,
    skills: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        description: PropTypes.string,
        icon: PropTypes.string,
    })).isRequired,
    activeValue: PropTypes.string,
    onActive: PropTypes.func.isRequired,
    onPick: PropTypes.func.isRequired,
};

export default SkillMenu;
