import React from 'react';
import PropTypes from 'prop-types';

import { FlagGroup, Icon } from '@/components';

import { signedUpFlag } from './SignUpModal.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Notifications'];

/** The stack's test id, so the page can find the Flags' buttons and tell when focus is inside one. */
export const TAKE_FILL_IN_FLAGS = 'take-fill-in-flags';

/** "Fri, Nov 20" as the Flag copy is drawn, without the comma: "Fri Nov 20". */
const flagDate = (date) => date.replace(',', '');

/** One result as a Flag in the stack's queue. */
const flagOf = ({ id, result, session }, { onUndo, onSeeOpen, onViewInSchedule, onDismiss, autohide }) => {
    // A weekly slot's sign-up shares the stack; the Sign up part words its Flag.
    if (result === 'signedUp') return signedUpFlag({ id, session }, { onViewInSchedule, onDismiss, autohide });
    const where = `${session.school}, ${flagDate(session.date)}`;
    const dismiss = () => onDismiss?.(id);
    if (result === 'takenFirst') {
        return {
            id,
            icon: <Icon name="triangle-exclamation" color="warning" />,
            title: 'That fill-in was just taken',
            children: 'Another tutor took it first.',
            actions: [{ text: 'See Open to you', onClick: () => onSeeOpen?.(id) }],
            // It offers what to do next, so it waits for its action or its × rather than leaving on its own.
            autohide: false,
            onDismiss: dismiss,
        };
    }
    return {
        id,
        icon: <Icon name="circle-check" color="success" />,
        title: `You're on ${where}`,
        children: 'Added to your schedule.',
        actions: [{ text: 'Undo', onClick: () => onUndo?.(id) }],
        // Undo with a timer: the countdown shows how long Undo stays, and the take holds when it ends.
        timer: true,
        autohide,
        onDismiss: dismiss,
    };
};

/**
 * What a tutor sees when taking a fill-in: it goes straight through, then the result.
 *
 * Each take gets its own Flag, top right on the Sessions page, newest on top:
 * one that says the tutor is on the session, with a countdown and Undo, or,
 * when another tutor took it first, a warning Flag that sends them back to
 * Open to you. Taking goes straight through, so the Flag is the only
 * confirmation. The page's one stack also holds the Flag a weekly slot's
 * sign-up leaves (`signedUp`), worded by the Sign up part.
 */
const TakeFillInFlag = ({
    results = [], onUndo, onSeeOpen, onViewInSchedule, onDismiss, autohide = true, containerPosition = 'absolute',
}) => (
    <FlagGroup
        position="top-end"
        containerPosition={containerPosition}
        data-testid={TAKE_FILL_IN_FLAGS}
        flags={results.map((item) => flagOf(item, { onUndo, onSeeOpen, onViewInSchedule, onDismiss, autohide }))}
    />
);

TakeFillInFlag.propTypes = {
    /**
     * The results to show, newest first, each its own Flag: `{ id, result, session }`, where `result` is `taken`
     * (the tutor is on it, with a countdown and Undo), `takenFirst` (another tutor took it first) or `signedUp`
     * (the tutor signed up for a weekly slot), and `session` the fill-in or slot it is about, its `school` and `date`.
     */
    results: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        result: PropTypes.oneOf(['taken', 'takenFirst', 'signedUp']).isRequired,
        session: PropTypes.shape({
            school: PropTypes.string.isRequired,
            date: PropTypes.string.isRequired,
        }).isRequired,
    })),
    /** Undo on a taken Flag: called with the Flag's `id`, to give its fill-in back. */
    onUndo: PropTypes.func,
    /** See Open to you on a taken-first Flag: called with the Flag's `id`, to send the tutor back to Open to you. */
    onSeeOpen: PropTypes.func,
    /** View in schedule on a signed-up Flag: called with the Flag's `id`, to show the slot's new sessions. */
    onViewInSchedule: PropTypes.func,
    /** A Flag's ×, or the end of a Flag's countdown: called with the Flag's `id`. */
    onDismiss: PropTypes.func,
    /** Whether a taken Flag leaves when its countdown ends. Turn it off to hold the Flag in place, as its Part page draws it. */
    autohide: PropTypes.bool,
    /** Where the stack sits: `absolute` to the page (default), `static` in its place, or `fixed` to the screen. */
    containerPosition: PropTypes.oneOf(['absolute', 'static', 'fixed']),
};

export { TakeFillInFlag };
export default TakeFillInFlag;
