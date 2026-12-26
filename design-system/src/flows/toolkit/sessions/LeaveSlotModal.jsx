import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { CloseButton, Facts, Modal, SectionMessage, Select, TextArea, useBlockedSubmit } from '@/components';

import { teacherOfPeriod } from '../../shared/teacher.js';
import { SUPERVISOR } from '../fixtures.js';
import { formatRowTime } from './sessionTimes.js';
import { weekdaysOfDay } from './slotDates.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Common actions', 'Notifications'];

/** Why a tutor leaves a weekly slot. */
export const LEAVE_REASONS = [
    { value: 'class', label: 'Class schedule changed' },
    { value: 'job', label: 'Job conflict' },
    { value: 'switch', label: 'Moving to another slot' },
    { value: 'mistake', label: 'Signed up by mistake' },
    { value: 'other', label: 'Other' },
];

/** The Reason field's error, in the words of its placeholder. */
const REASON_ERROR = 'Choose a reason.';

/**
 * Leave a weekly slot, opened from the More actions of any session in it. It
 * names the slot ("Leave Tuesdays at Lincoln Middle?"), says how many sessions
 * the tutor would leave and what happens, and asks for a Reason. The
 * supervisor approves it; until then the tutor stays on every session. A slot
 * signed up for by mistake in the last 24 hours (`canUndoSignUp`) needs no
 * approval: the primary Button reads Leave slot.
 *
 * When the slot's next session starts in under 12 hours (`nextIsSoon`), a
 * warning says this request doesn't cover it.
 *
 * The Reason is required, as in the call-off Modal: pressed without one, the
 * Modal stays open, Reason says "Choose a reason." and takes focus. A request
 * that fails keeps the reason and reads Try again. Keep slot, Close and Escape
 * send nothing. It draws in place (`inline`); the host puts focus back.
 */
const LeaveSlotModal = ({
    session,
    show = false,
    left = 'Every session left',
    supervisor = SUPERVISOR.name,
    defaultReason = null,
    defaultNote = '',
    canUndoSignUp = false,
    nextIsSoon = false,
    failed = false,
    sending = false,
    onClose,
    onSend,
}) => {
    const [reason, setReason] = useState(defaultReason);
    const [note, setNote] = useState(defaultNote);
    const [reasonError, setReasonError] = useState(null);
    const body = useRef(null);
    const { showFirstField } = useBlockedSubmit(body);
    const slotKey = session ? `${session.school} ${session.period} ${weekdaysOfDay(session.day)}` : null;

    // Each opening starts afresh, or from what is still being sent.
    useEffect(() => {
        if (!show) return;
        setReason(defaultReason);
        setNote(defaultNote);
        setReasonError(null);
    }, [show, slotKey, defaultReason, defaultNote]);

    // Focus starts on the Reason, a frame later, when the Modal has placed its own focus.
    useEffect(() => {
        if (!show) return undefined;
        const frame = requestAnimationFrame(() => body.current?.querySelector('[role="combobox"]')?.focus());
        return () => cancelAnimationFrame(frame);
    }, [show]);

    if (!session) return null;
    const days = weekdaysOfDay(session.day);
    const instant = canUndoSignUp && reason === 'mistake';

    const send = () => {
        if (!reason) {
            setReasonError(REASON_ERROR);
            showFirstField();
            return undefined;
        }
        return onSend?.({ reason, note: reason === 'other' ? note.trim() : '' });
    };

    const pickReason = (next) => {
        setReason(next || null);
        if (next) setReasonError(null);
    };

    let sendText = instant ? 'Leave slot' : 'Ask to leave';
    if (failed) sendText = 'Try again';

    return (
        <Modal
            open={show}
            inline
            width="8-col"
            title={`Leave ${days} at ${session.school}?`}
            description={`${teacherOfPeriod(session.period)} · ${formatRowTime(session)}`}
            onOpenChange={(open, details) => !open && onClose?.(details.event)}
            showCloseButton={false}
            headerActions={<CloseButton label="Close" onClick={onClose} />}
            secondaryButton={{ text: 'Keep slot', onClick: onClose, disabled: sending }}
            primaryButton={{
                text: sendText,
                isLoading: sending,
                onClick: send,
                'data-agent-confirm': instant ? `Takes you off ${days} at ${session.school}\nGives back your spot` : `Asks ${supervisor} to take you off ${days} at ${session.school}\nKeeps you on it until then`,
            }}
        >
            <div ref={body} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                {nextIsSoon ? (
                    <SectionMessage appearance="warning" title="The next session starts in under 12 hours" dismissible={false}>
                        This request doesn’t cover it. Can’t make it? Call off that session too.
                    </SectionMessage>
                ) : null}
                <Facts
                    items={[
                        { label: 'You would leave', value: left },
                        { label: 'What happens', value: instant ? 'You leave right away. It doesn’t count as a call-off.' : `${supervisor} approves it. Until then you stay on every session.` },
                    ]}
                />
                <Select
                    label="Reason"
                    placeholder="Choose a reason"
                    options={LEAVE_REASONS}
                    value={reason ?? ''}
                    onValueChange={pickReason}
                    onBlur={() => { if (!reason) setReasonError(REASON_ERROR); }}
                    isSearchable={false}
                    readOnly={sending}
                    required
                    invalid={Boolean(reasonError)}
                    errorMessage={reasonError}
                />
                {reason === 'other' ? (
                    <TextArea label={`Note for ${supervisor}`} labelMarker="optional" rows={2} value={note} onChange={(event) => setNote(event.target.value)} readOnly={sending} />
                ) : null}
                {failed ? (
                    <SectionMessage appearance="danger" title="Request didn’t send" dismissible={false}>
                        You are still on this slot. Check your connection, then Try again.
                    </SectionMessage>
                ) : null}
            </div>
        </Modal>
    );
};

LeaveSlotModal.propTypes = {
    /** Any session of the slot, as its row of Mine holds it: it names the weekday, school, teacher and time. */
    session: PropTypes.shape({
        day: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
        period: PropTypes.string.isRequired,
    }),
    /** Whether the Modal is open. */
    show: PropTypes.bool,
    /** The sessions the tutor would leave: "23 sessions, Nov 24 to May 25". */
    left: PropTypes.string,
    /** The supervisor who approves it. */
    supervisor: PropTypes.string,
    /** A reason to start from, by its value (`class`); none by default. */
    defaultReason: PropTypes.string,
    /** The note to start from, shown when the reason is `other`. */
    defaultNote: PropTypes.string,
    /** The tutor signed up in the last 24 hours and the first session is 12 or more hours away: a mistake needs no approval. */
    canUndoSignUp: PropTypes.bool,
    /** The slot's next session starts in under 12 hours and is not called off. */
    nextIsSoon: PropTypes.bool,
    /** The request failed: the Modal says so, and its button reads Try again. */
    failed: PropTypes.bool,
    /** The request is on its way: the primary button is busy and the fields are read-only. */
    sending: PropTypes.bool,
    /** Keep slot, Close, Escape or a press on the Blanket: nothing is sent. */
    onClose: PropTypes.func,
    /** The primary Button with a reason picked: called with `{ reason, note }`. */
    onSend: PropTypes.func,
};

export { LeaveSlotModal };
export default LeaveSlotModal;
