import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { CloseButton, Facts, SectionMessage, Modal } from '@/components';

import InPlaceModalLayer from '../../shared/InPlaceModalLayer.jsx';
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
        ...(fit ? [{ label: `Your ${days}`, value: fit }] : []),
        { label: 'Students and Zoom', value: 'Shown after you sign up' },
    ];
};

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
 * It draws in place (`inline`) on the flows' in-place Modal layer, covering
 * its positioned container, so the page stays inside its story canvas; the
 * host makes what is behind it inert and hidden from assistive tech, and puts
 * focus back when it closes. Open, it focuses its first control, Close, as
 * every Modal does, and Escape closes it.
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
    const closeButton = useRef(null);

    useEffect(() => {
        if (show) closeButton.current?.focus();
    }, [show]);

    if (!slot) return null;
    const days = weekdaysOf(slot);

    return (
        <InPlaceModalLayer show={show} onClose={onClose}>
            <Modal
                open={show}
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="6-col"
                title={`Sign up for ${days}?`}
                description={`${slot.school} · ${slot.period}`}
                onClose={onClose}
                // The header's Close, drawn here so the Modal can hand it focus on open.
                showCloseButton={false}
                headerActions={<CloseButton ref={closeButton} label="Close" onClick={onClose} />}
                secondaryButton={{ text: 'Not now', onClick: onClose }}
                primaryButton={filled
                    ? { text: 'See other slots', onClick: onSeeOtherSlots }
                    : { text: 'Sign up', onClick: onSignUp, 'data-agent-confirm': `Signs you up for ${days} at ${slot.school}` }}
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
        </InPlaceModalLayer>
    );
};

SignUpModal.propTypes = {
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
     * `{ weekday, school, time }` (1 is Monday): read for the fit line, which is left out when one overlaps the slot.
     */
    week: PropTypes.arrayOf(PropTypes.shape({
        weekday: PropTypes.number.isRequired,
        school: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
    })),
    /** Not now, Close, Escape or a press on the Blanket. */
    onClose: PropTypes.func,
    /** The primary Button, named for the day: asks to sign the tutor up. */
    onSignUp: PropTypes.func,
    /** See other slots, once the slot filled: closes the Modal for Open to you. */
    onSeeOtherSlots: PropTypes.func,
};

export { SignUpModal };
export default SignUpModal;
