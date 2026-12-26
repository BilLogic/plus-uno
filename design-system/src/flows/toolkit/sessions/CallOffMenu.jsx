import React from 'react';
import PropTypes from 'prop-types';

import { ButtonItem, DropdownMenu, Icon, IconButton } from '@/components';

import { weekdaysOfDay } from './slotDates.js';

/** The accessible name of a row's More actions: the school and date it is for. */
export const moreLabel = (row) => `More actions, ${row.school}, ${row.date}`;

/**
 * More actions on one of the tutor's scheduled sessions: Call off this
 * session or Ask for a swap, each opening the call-off Modal on that choice.
 * Once a call-off is sent (`isSent`), Withdraw call-off is all it holds.
 * A session of a weekly slot (`row.slot`) also offers Leave this weekly slot,
 * or Withdraw leave request while one waits for the supervisor.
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
                data-agent-confirm={`Withdraws the call-off for ${row.school}, ${row.date}\nPuts you back on the session`}
            >
                Withdraw call-off
            </ButtonItem>
        ) : (
            <>
                <ButtonItem elemBefore={<Icon name="calendar-xmark" size={12} />} onClick={() => onCallOff?.(row, 'calloff')}>Call off this session</ButtonItem>
                <ButtonItem elemBefore={<Icon name="arrows-left-right" size={12} />} onClick={() => onCallOff?.(row, 'swap')}>Ask for a swap</ButtonItem>
                {row.slot && !row.leave ? (
                    <ButtonItem elemBefore={<Icon name="arrow-right-from-bracket" size={12} />} onClick={() => onCallOff?.(row, 'leave')}>Leave this weekly slot</ButtonItem>
                ) : null}
                {row.slot && row.leave ? (
                    <ButtonItem
                        elemBefore={<Icon name="rotate-left" size={12} />}
                        onClick={() => onWithdraw?.(row, 'leave')}
                        data-agent-confirm={`Withdraws the request to leave ${row.school}, ${weekdaysOfDay(row.day)}\nKeeps you on the slot`}
                    >
                        Withdraw leave request
                    </ButtonItem>
                ) : null}
            </>
        )}
    </DropdownMenu>
);

CallOffMenu.propTypes = {
    /** The session the menu is on: its `school` and `date` name the button. */
    row: PropTypes.shape({
        school: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
        /** The weekly slot the session belongs to, by its key; none for a fill-in. */
        slot: PropTypes.string,
        /** The request to leave that slot, while it waits. */
        leave: PropTypes.object,
    }).isRequired,
    /** A call-off is sent and not yet decided: only Withdraw call-off is left. */
    isSent: PropTypes.bool,
    /** Call off this session or Ask for a swap: called with the row and the choice, `calloff` or `swap`; Leave this weekly slot with `leave`. */
    onCallOff: PropTypes.func,
    /** Withdraw call-off: called with the row; Withdraw leave request with the row and `leave`. */
    onWithdraw: PropTypes.func,
    /** Opens the menu at once, as its Part page draws it. */
    defaultOpen: PropTypes.bool,
};

export { CallOffMenu };
export default CallOffMenu;
