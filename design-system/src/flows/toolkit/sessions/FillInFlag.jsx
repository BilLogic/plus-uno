import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { FlagGroup, Icon, VisuallyHidden } from '@/components';

import { formatRowTime } from './sessionTimes.js';
import { monthDay, weekdaysOf, weekdaysOfDay } from './slotDates.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Notifications'];

/** The stack's test id, so the page can find the Flags' buttons and tell when focus is inside one. */
export const TAKE_FILL_IN_FLAGS = 'take-fill-in-flags';

/** "Fri, Nov 20" as the Flag copy is drawn, without the comma: "Fri Nov 20". */
const flagDate = (date) => date.replace(',', '');

/**
 * The signed-up Flag, built from the slot: it says the tutor is signed up for
 * the day, names the slot and that its sessions are in the schedule, and
 * offers View in schedule and Add to calendar. There is nothing to undo, so it
 * draws no countdown and leaves on the Flag's own timing.
 */
export const signedUpFlag = ({ id, session }, { onViewInSchedule, onAddToCalendar, onDismiss, autohide }) => ({
    id,
    icon: <Icon name="circle-check" color="success" />,
    title: `You’re signed up for ${weekdaysOf(session)}`,
    children: `${session.school}, ${formatRowTime(session)}, from ${monthDay(session.sortDate)}. The sessions are in your schedule.`,
    actions: [
        { text: 'View in schedule', onClick: () => onViewInSchedule?.(id) },
        { text: 'Add to calendar', onClick: () => onAddToCalendar?.(id) },
    ],
    autohide,
    onDismiss: () => onDismiss?.(id),
});

/**
 * The Flag a sent call-off leaves. A swap says it was sent, and that the
 * supervisor reviews it if someone fills in. A call-off 12 or more hours out it
 * is approved at once and the supervisor is told; under 12 hours
 * (`calledOffLate`) it goes to the supervisor, whose answer comes in Slack.
 * Nothing to undo here: Withdraw call-off lives in the row's menu.
 */
export const calledOffFlag = ({ id, result, mode, supervisor }, { onDismiss, autohide }) => ({
    id,
    icon: <Icon name="circle-check" color="success" />,
    ...(mode === 'swap'
        ? { title: 'Swap request sent', children: `Other tutors see it. ${supervisor} still reviews it if someone fills in.` }
        : {
            title: result === 'calledOffLate' ? `Call-off sent to ${supervisor}` : 'Call-off approved',
            children: result === 'calledOffLate' ? 'You hear back in Slack.' : `${supervisor} is told.`,
        }),
    // A request sent to someone: the one confirm that plays a sound.
    sound: 'done.sent',
    autohide,
    onDismiss: () => onDismiss?.(id),
});

/** A request to leave a weekly slot, sent or (`left`) approved at once for a sign-up made by mistake. */
export const leaveFlag = ({ id, result, session, supervisor }, { onDismiss, autohide }) => ({
    id,
    icon: <Icon name="circle-check" color="success" />,
    ...(result === 'left'
        ? { title: `You left ${weekdaysOfDay(session.day)} at ${session.school}`, children: 'The slot is off your schedule.' }
        : { title: `Leave request sent to ${supervisor}`, children: 'You hear back by email. Until then you stay on every session.' }),
    sound: 'done.sent',
    autohide,
    onDismiss: () => onDismiss?.(id),
});

/** A request to leave taken back: nothing about the slot changes. */
export const stayedFlag = ({ id, session }, { onDismiss, autohide }) => ({
    id,
    icon: <Icon name="circle-check" color="success" />,
    title: `You're staying on ${weekdaysOfDay(session.day)} at ${session.school}`,
    autohide,
    onDismiss: () => onDismiss?.(id),
});

/** A call-off or swap taken back: the tutor is on the session again. */
export const withdrawnFlag = ({ id, session }, { onDismiss, autohide }) => ({
    id,
    icon: <Icon name="circle-check" color="success" />,
    title: `You're back on ${session.school}, ${flagDate(session.date)}`,
    children: 'Added to your schedule.',
    autohide,
    onDismiss: () => onDismiss?.(id),
});

/** A save that failed: it stays until Try again or its ×. */
export const failedFlag = ({ id, title, about }, { onRetry, onDismiss }) => ({
    id,
    appearance: 'error',
    icon: <Icon name="triangle-exclamation" color="danger" />,
    // Open, so Try again shows without a press.
    defaultExpanded: true,
    sound: false,
    title,
    children: `${about}. Check your connection, then Try again.`,
    actions: [{ text: 'Try again', onClick: () => onRetry?.(id) }],
    autohide: false,
    onDismiss: () => onDismiss?.(id),
});

/** One result as a Flag in the stack's queue. */
const flagOf = (item, { onUndo, onRetry, onSeeOpen, onViewInSchedule, onAddToCalendar, onDismiss, autohide, stays }) => {
    const { id, result, mode, session, supervisor } = item;
    if (result === 'failed') return failedFlag(item, { onRetry, onDismiss });
    // A weekly slot's sign-up shares the stack, with its own Flag.
    if (result === 'signedUp') return signedUpFlag({ id, session }, { onViewInSchedule, onAddToCalendar, onDismiss, autohide });
    // So does a call-off.
    if (result === 'calledOff' || result === 'calledOffLate') return calledOffFlag({ id, result, mode, supervisor }, { onDismiss, autohide });
    if (result === 'leaveSent' || result === 'left') return leaveFlag({ id, result, session, supervisor }, { onDismiss, autohide });
    if (result === 'stayed') return stayedFlag({ id, session }, { onDismiss, autohide });
    if (result === 'withdrawn') return withdrawnFlag({ id, session }, { onDismiss, autohide });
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
        children: (
            <>
                <span>Added to your schedule.</span>
                {' '}
                <VisuallyHidden>Press F6 for Undo.</VisuallyHidden>
            </>
        ),
        actions: [
            { text: 'Undo', onClick: () => onUndo?.(id), 'data-agent-confirm': `Gives back the fill-in at ${where}\nTakes it off your schedule` },
            { text: 'Add to calendar', onClick: () => onAddToCalendar?.(id) },
        ],
        // The newest one stays until dismissed, with no countdown; an older one counts down and takes its Undo with it.
        timer: !stays,
        autohide: stays ? false : autohide,
        onDismiss: dismiss,
    };
};

/**
 * What a tutor sees when taking a fill-in: it goes straight through, then the result.
 *
 * Each take gets its own Flag, top right on the Sessions page, newest on top:
 * one that says the tutor is on the session, with Undo and Add to
 * calendar, or, when another tutor took it first, a warning Flag that sends them back to Open to you. Only
 * the newest taken Flag stays until it is dismissed; once another take arrives, the older one leaves on the
 * Flag's own timing, so a run of takes never covers the table. Taking goes straight through, so the Flag is the
 * only confirmation. The page's one stack also holds the Flag a weekly slot's
 * sign-up leaves (`signedUp`): the tutor is signed up, with View in schedule
 * and Add to calendar, and no countdown; and the Flag a sent call-off leaves
 * (`calledOff`, or `calledOffLate` under 12 hours out), the Flag a withdrawn
 * one leaves (`withdrawn`), and a danger Flag with
 * Try again for a save that failed (`failed`).
 */
const FillInFlag = ({
    results = [], onUndo, onRetry, onSeeOpen, onViewInSchedule, onAddToCalendar, onDismiss, autohide = true, containerPosition = 'absolute',
}) => {
    // Taken Flags that a newer take has passed. They stay passed when the newer one is closed, so none is held twice.
    const [passed, setPassed] = useState(() => new Set());
    const taken = results.filter((item) => item.result === 'taken').map((item) => item.id);
    const nowPassed = taken.filter((id, index) => index > 0 || passed.has(id));
    if (nowPassed.length !== passed.size || nowPassed.some((id) => !passed.has(id))) setPassed(new Set(nowPassed));
    const staying = taken.find((id) => !nowPassed.includes(id));
    return (
        <FlagGroup
            position="top-end"
            containerPosition={containerPosition}
            data-testid={TAKE_FILL_IN_FLAGS}
            flags={results.map((item) => flagOf(item, {
                onUndo, onRetry, onSeeOpen, onViewInSchedule, onAddToCalendar, onDismiss, autohide, stays: item.id === staying,
            }))}
        />
    );
};

FillInFlag.propTypes = {
    /**
     * The results to show, newest first, each its own Flag: `{ id, result, session }`, where `result` is `taken`
     * (the tutor is on it, with Undo and Add to calendar; only the newest stays until dismissed), `takenFirst` (another tutor took it first) or `signedUp`
     * (the tutor signed up for a weekly slot), `calledOff` (12 or more hours out: a call-off reads approved, a swap sent) or
     * `calledOffLate` (under 12 hours out: a call-off reads sent to the supervisor, a swap sent) or `withdrawn` (taken back, the tutor is on again), and `session` the fill-in, slot or session it is
     * about, its `school` and `date` (a slot also its `time` and `sortDate`, its first session). A call-off also names
     * its `supervisor` and `mode` (`swap` or `calloff`).
     */
    results: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        result: PropTypes.oneOf(['taken', 'takenFirst', 'signedUp', 'calledOff', 'calledOffLate', 'withdrawn', 'failed']).isRequired,
        mode: PropTypes.oneOf(['swap', 'calloff']),
        supervisor: PropTypes.string,
        session: PropTypes.shape({
            school: PropTypes.string.isRequired,
            date: PropTypes.string.isRequired,
        }),
        /** A failed save's title and what it was about. */
        title: PropTypes.string,
        about: PropTypes.string,
    })),
    /** Undo on a taken Flag: called with the Flag's `id`, to give its fill-in back. */
    onUndo: PropTypes.func,
    /** Try again on a failed save's Flag, with the Flag's `id`. */
    onRetry: PropTypes.func,
    /** See Open to you on a taken-first Flag: called with the Flag's `id`, to send the tutor back to Open to you. */
    onSeeOpen: PropTypes.func,
    /** View in schedule on a signed-up Flag: called with the Flag's `id`, to show the slot's new sessions. */
    onViewInSchedule: PropTypes.func,
    /** Add to calendar on a signed-up or taken Flag: called with the Flag's `id`; the page opens Calendar sync. */
    onAddToCalendar: PropTypes.func,
    /** A Flag's ×, or a signed-up or call-off Flag leaving on its own: called with the Flag's `id`. */
    onDismiss: PropTypes.func,
    /** Whether a signed-up, call-off or older taken Flag leaves on the Flag's own timing. The newest taken Flag stays. Turn it off to hold a Flag in place, as its Part page draws it. */
    autohide: PropTypes.bool,
    /** Where the stack sits: `absolute` to the page (default), `static` in its place, or `fixed` to the screen. */
    containerPosition: PropTypes.oneOf(['absolute', 'static', 'fixed']),
};

export { FillInFlag, FillInFlag as TakeFillInFlag };
export default FillInFlag;
