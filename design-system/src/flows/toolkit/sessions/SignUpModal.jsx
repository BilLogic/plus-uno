import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Facts, Icon, SectionMessage } from '@/components';
import { useTooltipEscapeClaim } from '@/lib/overlay';
import { Modal } from '@/templates';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Notifications'];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A `YYYY-MM-DD` day as a Date at local midnight. */
const dateOf = (day) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
};

/** "Dec 1", as the boards write a date without its weekday. */
export const monthDay = (day) => {
    const date = dateOf(day);
    return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
};

/** The day a weekly slot repeats on, plural: "Tuesdays", read from its first session. */
export const weekdaysOf = (slot) => `${WEEKDAYS[dateOf(slot.sortDate).getDay()]}s`;

/** A time as the boards write one ("3:15") on a 24-hour clock, in minutes: school hours, so an hour before 8 is an afternoon one. */
const minutesOf = (clock) => {
    const [h, m] = clock.split(':').map(Number);
    return (h < 8 ? h + 12 : h) * 60 + m;
};

/** A session's span, start and end in minutes, from its time ("2:15 to 3:15"). */
const spanOf = (time) => time.split(' to ').map(minutesOf);

/**
 * "Your Tuesdays": the tutor's other sessions on the slot's day and that they
 * do not overlap it. Null when the tutor has nothing that day, or when one
 * overlaps, which no fit line is drawn for.
 */
export const fitLine = (slot, week = []) => {
    const weekday = dateOf(slot.sortDate).getDay();
    const sameDay = week.filter((session) => session.weekday === weekday);
    if (!sameDay.length) return null;
    const [start, end] = spanOf(slot.time);
    const overlaps = sameDay.some((session) => {
        const [s, e] = spanOf(session.time);
        return s < end && start < e;
    });
    if (overlaps) return null;
    return `${sameDay.map((session) => `${session.school}, ${session.time}`).join('; ')}. No overlap.`;
};

/** Tutors on the slot: signed up of needed and its leads, or, once it filled, every spot taken. */
const tutorsLine = (slot, filled) => {
    if (filled) {
        const needed = slot.tutors.split(' of ')[1];
        return `${needed} of ${needed} · full`;
    }
    return slot.leads ? `${slot.tutors} · lead ${slot.leads}` : slot.tutors;
};

/** The slot's facts in reading order: When, Dates, Tutors, the fit line if there is one, and what shows after sign-up. */
const factsOf = (slot, { filled, week }) => {
    const days = weekdaysOf(slot);
    const fit = fitLine(slot, week);
    return [
        { label: 'When', value: `${days}, ${slot.time}` },
        { label: 'Dates', value: `${monthDay(slot.sortDate)} to ${monthDay(slot.lastDay)} · ${slot.sessions} sessions, skipping school breaks` },
        { label: 'Tutors', value: tutorsLine(slot, filled) },
        ...(fit ? [{ label: `Your ${days}`, value: fit }] : []),
        { label: 'Students and Zoom', value: 'Shown after you sign up' },
    ];
};

/**
 * The signed-up Flag in the page's Flags stack, built from the slot: it says
 * the tutor is signed up for the day, names the slot and that its sessions
 * are in the schedule, and offers View in schedule and Add to calendar. It
 * counts down and leaves on its own, like a taken fill-in's.
 */
export const signedUpFlag = ({ id, session }, { onViewInSchedule, onDismiss, autohide }) => ({
    id,
    icon: <Icon name="circle-check" color="success" />,
    title: `You’re signed up for ${weekdaysOf(session)}`,
    children: `${session.school}, ${session.time}, from ${monthDay(session.sortDate)}. The sessions are in your schedule.`,
    actions: [
        { text: 'View in schedule', onClick: () => onViewInSchedule?.(id) },
        // Nothing to add to yet: the calendar export is not built, so the action does nothing.
        { text: 'Add to calendar' },
    ],
    timer: true,
    autohide,
    onDismiss: () => onDismiss?.(id),
});

/**
 * Sign up for a weekly slot: one Modal, one step. It asks with the day ("Sign
 * up for Tuesdays?"), names the slot as its Open to you row does, and lists
 * When, Dates, Tutors, whether it fits the tutor's week ("Your Tuesdays") and
 * that students and Zoom show after sign-up. Not now closes it and changes
 * nothing; the primary Button, named for the day, signs the tutor up.
 *
 * When the last spot filled while the tutor was deciding (`filled`), the same
 * Modal says "This slot just filled" above the same facts, Tutors reads every
 * spot taken, and the primary Button becomes See other slots: the tutor is not
 * signed up. The warning is an alert, so a screen reader hears it.
 *
 * It draws in place (`inline`), covering its positioned container, so the
 * page stays inside its story canvas; the host makes what is behind it inert
 * and hidden from assistive tech, and puts focus back when it closes. Open, it
 * focuses its primary Button, and Escape closes it.
 */
const SignUpModal = ({
    slot,
    show = false,
    filled = false,
    week = [],
    onClose,
    onSignUp,
    onSeeOtherSlots,
}) => {
    const root = useRef(null);

    useEffect(() => {
        if (show) root.current?.querySelector('.plus-footer-actions button:last-child')?.focus();
    }, [show]);

    // A Tooltip inside stops Escape at its trigger, so the handler below never hears it; the Modal claims that press instead.
    useTooltipEscapeClaim(root, show, (event) => onClose?.(event));

    if (!slot) return null;
    const days = weekdaysOf(slot);

    const handleKeyDown = (event) => {
        if (event.key === 'Escape' && show) {
            event.stopPropagation();
            onClose?.(event);
        }
    };

    return (
        // Escape is read here because an inline Modal carries no keyboard handling of its own.
        <div
            ref={root}
            onKeyDown={handleKeyDown}
            style={{ position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)', pointerEvents: show ? undefined : 'none' }}
        >
            <Modal
                show={show}
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="6-col"
                title={`Sign up for ${days}?`}
                description={`${slot.school} · ${slot.period}`}
                onClose={onClose}
                secondaryButton={{ text: 'Not now', onClick: onClose }}
                primaryButton={filled
                    ? { text: 'See other slots', onClick: onSeeOtherSlots }
                    : { text: `Sign up for ${days}`, onClick: onSignUp }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {filled ? (
                        <SectionMessage appearance="warning" title="This slot just filled">
                            Another tutor took the last spot while you were deciding. You are not signed up.
                        </SectionMessage>
                    ) : null}
                    <Facts items={factsOf(slot, { filled, week })} />
                </div>
            </Modal>
        </div>
    );
};

SignUpModal.propTypes = {
    /**
     * The weekly slot, as its Open to you row holds it: `school`, `period`, `time`, `sortDate` (its first session),
     * `lastDay` (its last), `sessions`, `tutors` ("2 of 5") and `leads` ("1 of 1").
     */
    slot: PropTypes.shape({
        school: PropTypes.string.isRequired,
        period: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        sortDate: PropTypes.string.isRequired,
        lastDay: PropTypes.string.isRequired,
        sessions: PropTypes.number.isRequired,
        tutors: PropTypes.string.isRequired,
        leads: PropTypes.string,
    }),
    /** Whether the Modal is open. */
    show: PropTypes.bool,
    /** The last spot filled while the tutor was deciding: the warning, every spot taken, and See other slots. */
    filled: PropTypes.bool,
    /** The tutor's weekly sessions, each `{ weekday, school, time }` (1 is Monday): read for the fit line. */
    week: PropTypes.arrayOf(PropTypes.shape({
        weekday: PropTypes.number.isRequired,
        school: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
    })),
    /** Not now, Close, Escape or a press on the Blanket. */
    onClose: PropTypes.func,
    /** The primary Button, named for the day: signs the tutor up. */
    onSignUp: PropTypes.func,
    /** See other slots, once the slot filled: closes the Modal for Open to you. */
    onSeeOtherSlots: PropTypes.func,
};

export { SignUpModal };
export default SignUpModal;
