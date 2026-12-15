import React from 'react';
import PropTypes from 'prop-types';
import { Button, Heading, Tile, Tooltip } from '@/components';
import { Card } from '@/templates';
import './CalendarChoice.css';

/**
 * One calendar app in the Calendar Sync Modal: its mark, its name and the one
 * action that subscribes it, with the refresh caveat in a tooltip on the action.
 * Used twice, for Google and Apple.
 */
const CalendarChoice = ({ icon, name, action, actionIcon, tooltip, onAction }) => (
    <Card className="calendar-choice">
        <div className="calendar-choice__body">
            <Tile icon={icon} size={48} hasBorder />
            <Heading as="h2" size="xs">{name}</Heading>
            <Tooltip text={tooltip} delayShow={300}>
                <Button text={action} iconBefore={actionIcon} spacing="compact" onClick={onAction} />
            </Tooltip>
        </div>
    </Card>
);

CalendarChoice.propTypes = {
    /** Font Awesome Free class list for the app's mark, such as `fa-brands fa-google`. */
    icon: PropTypes.string.isRequired,
    /** The choice's name: Use GCal or Use iCal. */
    name: PropTypes.string.isRequired,
    /** The action's label: Copy Link or Open In Apple. */
    action: PropTypes.string.isRequired,
    /** Font Awesome Free glyph before the action's label. */
    actionIcon: PropTypes.string,
    /** The refresh caveat, word for word from the PRD. */
    tooltip: PropTypes.string.isRequired,
    /** Called when the action is pressed. */
    onAction: PropTypes.func.isRequired,
};

export default CalendarChoice;
