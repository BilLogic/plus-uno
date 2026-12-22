import React from 'react';
import PropTypes from 'prop-types';

import { ButtonItem, DropdownMenu, Icon, IconButton } from '@/components';

/** The accessible name of a row's More actions: the school and date it is for. */
export const moreLabel = (row) => `More actions, ${row.school}, ${row.date}`;

/**
 * More actions on one of the tutor's scheduled sessions: Call off this
 * session or Ask for a swap, each opening the call-off Modal on that choice.
 * Once a call-off is sent (`isSent`), Withdraw call-off is all it holds.
 */
const CallOffMenu = ({ row, isSent = false, onCallOff, onWithdraw, defaultOpen = false }) => (
    <DropdownMenu
        placement="bottom-end"
        defaultOpen={defaultOpen}
        trigger={(
            <IconButton icon="ellipsis" label={moreLabel(row)} tooltip="More actions" appearance="subtle" spacing="compact" />
        )}
    >
        {isSent ? (
            <ButtonItem
                elemBefore={<Icon name="rotate-left" size={12} />}
                onClick={() => onWithdraw?.(row)}
                data-agent-confirm={`Withdraws the call-off for ${row.school}, ${row.date} and puts you back on the session`}
            >
                Withdraw call-off
            </ButtonItem>
        ) : (
            <>
                <ButtonItem elemBefore={<Icon name="calendar-xmark" size={12} />} onClick={() => onCallOff?.(row, 'calloff')}>Call off this session</ButtonItem>
                <ButtonItem elemBefore={<Icon name="arrows-left-right" size={12} />} onClick={() => onCallOff?.(row, 'swap')}>Ask for a swap</ButtonItem>
            </>
        )}
    </DropdownMenu>
);

CallOffMenu.propTypes = {
    /** The session the menu is on: its `school` and `date` name the button. */
    row: PropTypes.shape({
        school: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
    }).isRequired,
    /** A call-off is sent and not yet decided: only Withdraw call-off is left. */
    isSent: PropTypes.bool,
    /** Call off this session or Ask for a swap: called with the row and the choice, `calloff` or `swap`. */
    onCallOff: PropTypes.func,
    /** Withdraw call-off: called with the row. */
    onWithdraw: PropTypes.func,
    /** Opens the menu at once, as its Part page draws it. */
    defaultOpen: PropTypes.bool,
};

export { CallOffMenu };
export default CallOffMenu;
