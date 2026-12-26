import React from 'react';
import PropTypes from 'prop-types';

import { Facts, SectionMessage, Modal } from '@/components';

import { formatRowTime } from './sessionTimes.js';
import { monthDay, weekdayOf, weekdaysOf } from './slotDates.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Notifications'];

/** A time as the boards write one ("3:15") on a 24-hour clock, in minutes: school hours, so an hour before 8 is an afternoon one. */
const minutesOf = (clock) => {
    const [h, m] = clock.split(':').map(Number);
    return (h < 8 ? h + 12 : h) * 60 + m;
};

/** A session's span, start and end in minutes, from its time ("2:15 to 3:15"). */
const spanOf = (time) => time.split(' to ').map(minutesOf);

/**
 * "Your Tuesdays": the tutor's other sessions on the slot's day, earliest
 * first, and that none overlaps it. Null when the tutor has nothing that day,
 * or when one overlaps, which no fit line is drawn for.
 */
export const fitLine = (slot, week = []) => {
    const sameDay = week
        .filter((session) => session.weekday === weekdayOf(slot))
        .sort((a, b) => spanOf(a.time)[0] - spanOf(b.time)[0]);
    if (!sameDay.length) return null;
    const [start, end] = spanOf(slot.time);
    const overlaps = sameDay.some((session) => {
        const [s, e] = spanOf(session.time);
        return s < end && start < e;
    });
    if (overlaps) return null;
    return `${sameDay.map((session) => `${session.school}, ${formatRowTime(session)}`).join('; ')}. No overlap.`;
};

/** The most an overlap can be before both sessions can't be kept: a tutor can leave one a little early, not miss it. */
export const SMALL_OVERLAP = 10;

/** The tutor's own session this slot runs into the longest on its day, and by how many minutes; null when it fits. */
export const overlapOf = (slot, week = []) => {
    const [start, end] = spanOf(slot.time);
    return week
        .filter((session) => session.weekday === weekdayOf(slot))
        .map((session) => {
            const [s, e] = spanOf(session.time);
            return { session, minutes: Math.min(e, end) - Math.max(s, start) };
        })
        .filter(({ minutes }) => minutes > 0)
        .sort((a, b) => b.minutes - a.minutes)[0] ?? null;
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
        { label: 'When', value: `${days}, ${formatRowTime(slot)}` },
        {
            label: 'Dates',
            value: `${monthDay(slot.sortDate)} to ${monthDay(slot.lastDay)} · ${slot.sessions} sessions${slot.skipsBreaks ? ', skipping school breaks' : ''}`,
        },
        { label: 'Tutors', value: tutorsLine(slot, filled) },
        // Filled, neither will happen.
        ...(fit && !filled ? [{ label: `Your ${days}`, value: fit }] : []),
        ...(filled ? [] : [{ label: 'Students and Zoom', value: 'Shown after you sign up' }]),
    ];
};

/**
 * Sign up for a weekly slot: one Modal, one step. It asks with the day ("Sign
 * up for Tuesdays?"), names the slot as its Open to you row does, and lists
 * When, Dates, Tutors, whether it fits the tutor's week ("Your Tuesdays") and
 * that students and Zoom show after sign-up. Not now closes it and changes
 * nothing; the primary Button, named for the day, signs the tutor up.
 *
 * When the last spot fills while the tutor is deciding (`filled`, which can
 * turn on while the Modal is open), the same Modal says "This slot just
 * filled" above the facts, Tutors reads every spot taken, the fit line and
 * what shows after sign-up go, and the primary
 * Button becomes See other slots: the tutor is not signed up. The warning is
 * an alert, so a screen reader hears it.
 *
 * When the slot runs into another of the tutor's sessions that day, a warning
 * names it and the minutes. Up to `SMALL_OVERLAP` minutes the tutor can still
 * Sign up anyway; over that the primary Button is See other slots.
 *
 * It draws in place (`inline`), covering its positioned container, so the page
 * stays inside its story canvas; the host puts focus back when it closes. It asks a question, so it is a confirm: open, it
 * focuses its safe choice, Not now, and Escape closes it, but a press on the
 * Blanket doesn't.
 */
const SignUpModal = ({
    slot,
    show = false,
    filled = false,
    week = [],
    sending = false,
    failed = false,
    onClose,
    onSignUp,
    onSeeOtherSlots,
}) => {
    if (!slot) return null;
    const days = weekdaysOf(slot);
    const overlap = filled ? null : overlapOf(slot, week);
    const blocked = overlap?.minutes > SMALL_OVERLAP;
    let primary = { text: failed ? 'Try again' : overlap ? 'Sign up anyway' : 'Sign up', isLoading: sending, onClick: onSignUp, 'data-agent-confirm': `Signs you up for ${days} at ${slot.school}\nAdds ${slot.sessions} sessions through ${monthDay(slot.lastDay)}` };
    if (filled || blocked) primary = { text: 'See other slots', onClick: onSeeOtherSlots };

    return (
        <Modal
            type="confirm"
            open={show}
            inline
            width="6-col"
            title={`Sign up for ${days}?`}
            description={`${slot.school} · ${slot.period}`}
            onOpenChange={(open, details) => !open && onClose?.(details.event)}
            secondaryButton={{ text: 'Not now', onClick: onClose, disabled: sending }}
            primaryButton={primary}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                {filled ? (
                    <SectionMessage appearance="warning" title="This slot just filled" dismissible={false}>
                        Another tutor took the last spot while you were deciding. You are not signed up.
                    </SectionMessage>
                ) : null}
                {overlap ? (
                    <SectionMessage appearance="warning" title={`Overlaps ${overlap.session.school} by ${overlap.minutes} minutes`} dismissible={false}>
                        {blocked
                            ? `You already tutor there on ${days}, ${formatRowTime(overlap.session)}. To switch, ask to leave that slot first.`
                            : `You already tutor there on ${days}, ${formatRowTime(overlap.session)}. You would miss ${overlap.minutes} minutes of one of them every week.`}
                    </SectionMessage>
                ) : null}
                <Facts items={factsOf(slot, { filled, week })} />
                {failed ? (
                    <SectionMessage appearance="danger" title="Sign-up didn’t save" dismissible={false}>
                        You are not signed up. Check your connection, then Try again.
                    </SectionMessage>
                ) : null}
            </div>
        </Modal>
    );
};

SignUpModal.propTypes = {
    /** The sign-up is on its way: the primary button says so (its press returns the send), and Not now takes no press. */
    sending: PropTypes.bool,
    /** The sign-up failed: the Modal says so, and its button reads Try again. */
    failed: PropTypes.bool,
    /**
     * The weekly slot, as its Open to you row holds it: `school`, `period`, `time`, `sortDate` (its first session),
     * `lastDay` (its last), `sessions` (the days it meets), `skipsBreaks` (a school break falls between its first and
     * last), `tutors` ("2 of 5") and `leads` ("1 of 1").
     */
    slot: PropTypes.shape({
        school: PropTypes.string.isRequired,
        period: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        sortDate: PropTypes.string.isRequired,
        lastDay: PropTypes.string.isRequired,
        sessions: PropTypes.number.isRequired,
        skipsBreaks: PropTypes.bool,
        tutors: PropTypes.string.isRequired,
        leads: PropTypes.string,
    }),
    /** Whether the Modal is open. */
    show: PropTypes.bool,
    /** The last spot filled while the tutor was deciding: the warning, every spot taken, and See other slots. */
    filled: PropTypes.bool,
    /**
     * The tutor's weekly sessions as they stand now, slots signed up for during this visit included, each
     * `{ weekday, school, time }` (1 is Monday): read for the fit line, or for the overlap warning when one runs into the slot.
     */
    week: PropTypes.arrayOf(PropTypes.shape({
        weekday: PropTypes.number.isRequired,
        school: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
    })),
    /** Not now, Close or Escape. */
    onClose: PropTypes.func,
    /** The primary Button, named for the day: asks to sign the tutor up. */
    onSignUp: PropTypes.func,
    /** See other slots, once the slot filled: closes the Modal for Open to you. */
    onSeeOtherSlots: PropTypes.func,
};

export { SignUpModal };
export default SignUpModal;
