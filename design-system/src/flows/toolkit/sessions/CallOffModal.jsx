import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { CloseButton, RadioGroup, SectionMessage, Select, Modal, useBlockedSubmit } from '@/components';

import { SUPERVISOR } from '../fixtures.js';
import { CALL_OFF_MODES, isLate, sessionLine } from './callOff.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Common actions', 'Notifications'];

/** The reasons a tutor can give, as the live call-off request lists them. */
export const CALL_OFF_REASONS = [
    { value: 'illness', label: 'Illness' },
    { value: 'family-emergency', label: 'Family emergency' },
    { value: 'job-conflict', label: 'Job conflict' },
    { value: 'transportation', label: 'Transportation' },
    { value: 'academic-commitment', label: 'Academic commitment' },
    { value: 'signed-up-by-mistake', label: 'Signed up by mistake' },
    { value: 'other', label: 'Other' },
];

/** The Reason field's error, in the words of its placeholder. */
const REASON_ERROR = 'Choose a reason.';

/** The two choices, each with one line on what happens. */
const modesOf = (supervisor) => [
    { value: 'swap', label: 'Ask for a swap', description: `Other tutors see it. ${supervisor} still reviews it if someone fills in.` },
    { value: 'calloff', label: 'Call off', description: `${supervisor} is told right away, even if someone fills in.` },
];

/** The primary Button names what the tutor chose. */
const SEND_TEXT = { swap: 'Ask for a swap', calloff: 'Call off session' };

/**
 * Can’t make it? One 8-column Modal for a session the tutor cannot make,
 * opened from the row's More actions. It names the session (its date, or
 * "Today", the time, the school and teacher), asks What do you need? (Ask for
 * a swap or Call off, each with one line on what happens; the menu item the
 * tutor picked comes chosen) and a Reason. Under 12 hours before the session,
 * read from `now`, a warning says the supervisor records Excused or
 * Unexcused. When the school cancels the session while it is open (`canceled`,
 * the school's line), it says "Canceled by the school" in place of the choices,
 * and Close is all it offers.
 *
 * The Reason is required. Send stays enabled: pressed with no reason, the
 * Modal stays open, Reason says "Choose a reason." and takes focus; the field
 * also checks itself when focus leaves it, and the mark clears once a reason
 * is picked. Keep session, Close and Escape send nothing.
 *
 * It draws in place (`inline`), covering its positioned container; the host
 * puts focus back when it closes. Open, it focuses its first input, the chosen
 * option of What do you need?.
 */
const CallOffModal = ({
    session,
    show = false,
    mode: initialMode = 'calloff',
    defaultReason = null,
    now,
    supervisor = SUPERVISOR.name,
    sending = false,
    failed = false,
    canceled = null,
    onClose,
    onSend,
}) => {
    const [mode, setMode] = useState(initialMode);
    const [reason, setReason] = useState(defaultReason);
    const [reasonError, setReasonError] = useState(null);
    const body = useRef(null);
    const { showFirstField } = useBlockedSubmit(body);
    const closing = useRef(null);
    const sessionId = session?.id;

    // Each opening starts from the menu item the tutor picked, with no reason yet.
    useEffect(() => {
        if (!show) return;
        setMode(initialMode);
        setReason(defaultReason);
        setReasonError(null);
    }, [show, sessionId, initialMode, defaultReason]);

    // Focus starts on the first input: the option of What do you need? the tutor picked from the menu.
    // A frame later, when the Modal has placed its own focus.
    useEffect(() => {
        if (!show) return undefined;
        const frame = requestAnimationFrame(() => {
            body.current?.querySelectorAll('[role="radio"]')[Math.max(0, CALL_OFF_MODES.indexOf(initialMode))]?.focus();
        });
        return () => cancelAnimationFrame(frame);
        // Once, on opening.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [show]);

    // The school canceled it while this was open: what was being asked no longer applies, so focus goes to the way out.
    const gone = Boolean(canceled);
    useEffect(() => {
        if (!show || !gone) return;
        // The footer's Close, the Modal's last button.
        const buttons = closing.current?.closest('[role="dialog"], [role="alertdialog"]')?.querySelectorAll('button') ?? [];
        buttons[buttons.length - 1]?.focus();
    }, [show, gone]);

    if (!session) return null;
    const late = Boolean(now) && isLate(session, now);

    const send = () => {
        if (!reason) {
            setReasonError(REASON_ERROR);
            showFirstField();
            return;
        }
        return onSend?.({ mode, reason });
    };

    const pickReason = (next) => {
        setReason(next || null);
        if (next) setReasonError(null);
    };

    return (
        <Modal
            open={show}
            inline
            width="8-col"
            title="Can’t make it?"
            description={sessionLine(session, now ?? new Date(0))}
            onOpenChange={(open, details) => !open && onClose?.(details.event)}
            showCloseButton={false}
            headerActions={<CloseButton label="Close" onClick={onClose} />}
            secondaryButton={gone ? undefined : { text: 'Keep session', onClick: onClose, disabled: sending }}
            primaryButton={gone ? { text: 'Close', onClick: onClose } : {
                text: failed ? 'Try again' : SEND_TEXT[mode],
                isLoading: sending,
                onClick: send,
                'data-agent-confirm': mode === 'swap' ? `Asks other tutors to swap\nSends it to ${supervisor} to review if someone fills in` : `Calls off the session\nTells ${supervisor}`,
            }}
        >
            {gone ? (
                <div ref={closing}>
                    <SectionMessage appearance="warning" title="Canceled by the school" dismissible={false}>
                        {canceled}
                    </SectionMessage>
                </div>
            ) : (
                <div ref={body} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    {late ? (
                        <SectionMessage appearance="warning" title="Starts in under 12 hours" dismissible={false}>
                            {`${supervisor} records Excused or Unexcused.`}
                        </SectionMessage>
                    ) : null}
                    <RadioGroup
                        legend="What do you need?"
                        appearance="card"
                        options={modesOf(supervisor)}
                        value={mode}
                        onValueChange={setMode}
                        readOnly={sending}
                    />
                    <Select
                        label="Reason"
                        placeholder="Choose a reason"
                        options={CALL_OFF_REASONS}
                        value={reason ?? ''}
                        onValueChange={pickReason}
                        onBlur={() => { if (!reason) setReasonError(REASON_ERROR); }}
                        isSearchable={false}
                        readOnly={sending}
                        required
                        invalid={Boolean(reasonError)}
                        errorMessage={reasonError}
                    />
                    {failed ? (
                        <SectionMessage appearance="danger" title={mode === 'swap' ? 'Swap request didn’t send' : 'Call-off didn’t send'} dismissible={false}>
                            Your reason is kept. Check your connection, then Try again.
                        </SectionMessage>
                    ) : null}
                </div>
            )}
        </Modal>
    );
};

CallOffModal.propTypes = {
    /** The send is on its way, this opening's or an earlier one's: the primary button is busy, the choices are read-only and Keep session takes no press. */
    sending: PropTypes.bool,
    /** The send failed: the Modal says so, and its button reads Try again. */
    failed: PropTypes.bool,
    /** The school canceled the session while the Modal was open: its line on why. The Modal says so and only closes. */
    canceled: PropTypes.string,
    /**
     * The session, as its row of Mine holds it: `date` ("Mon, Nov 23"), `day` (`YYYY-MM-DD`), `start` (24-hour),
     * `time` ("1:45 to 2:45"), `school` and `period` (its teacher first, "Ms. Whitaker, period 8").
     */
    session: PropTypes.shape({
        id: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
        day: PropTypes.string.isRequired,
        start: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
        period: PropTypes.string.isRequired,
    }),
    /** Whether the Modal is open. */
    show: PropTypes.bool,
    /** The choice it opens on, from the menu item the tutor picked: `swap` (Ask for a swap) or `calloff` (Call off this session). */
    mode: PropTypes.oneOf(CALL_OFF_MODES),
    /** A reason to start from, by its value (`illness`); none by default, so the tutor picks one. */
    defaultReason: PropTypes.string,
    /** The fixed "now" (an ISO string or a Date): whether the session is "Today" and starts in under 12 hours. */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** The supervisor's name, as the choices and the warning write it. */
    supervisor: PropTypes.string,
    /** Keep session, Close, Escape or a press on the Blanket: nothing is sent. */
    onClose: PropTypes.func,
    /** The primary Button with a reason picked: called with `{ mode, reason }`. */
    onSend: PropTypes.func,
};

export { CallOffModal };
export default CallOffModal;
