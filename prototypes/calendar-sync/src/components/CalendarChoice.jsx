import React from 'react';
import PropTypes from 'prop-types';
import { Button, Heading } from '@/components';
import './CalendarChoice.css';

/**
 * One calendar app in the Calendar sync Modal: its name, the refresh caveat as
 * visible text, and the actions that subscribe it. Used twice, for Google and Apple.
 */
const CalendarChoice = ({ name, caveat, actions }) => (
    <div className="calendar-choice">
        <Heading as="h2" size="xs">{name}</Heading>
        <p className="calendar-choice__caveat">{caveat}</p>
        <div className="calendar-choice__actions">
            {actions.map(({ text, icon, onClick }) => (
                <Button key={text} text={text} iconBefore={icon} spacing="compact" onClick={onClick} />
            ))}
        </div>
    </div>
);

CalendarChoice.propTypes = {
    /** The choice's name: Google or Apple. */
    name: PropTypes.string.isRequired,
    /** The refresh caveat, word for word from the PRD, always visible. */
    caveat: PropTypes.string.isRequired,
    /** The actions that subscribe this calendar: label, Font Awesome Free glyph, handler. */
    actions: PropTypes.arrayOf(PropTypes.shape({
        text: PropTypes.string.isRequired,
        icon: PropTypes.string,
        onClick: PropTypes.func.isRequired,
    })).isRequired,
};

export default CalendarChoice;
