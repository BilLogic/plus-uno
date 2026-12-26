import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { CloseButton, Modal, SectionMessage, Select, TextArea, useBlockedSubmit } from '@/components';

import { comingTo, whenOf } from '../sessions/scheduleModel.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Forms', 'Common actions', 'Errors'];

const OTHER = 'other';

/** Why a session is canceled. */
export const CANCEL_REASONS = [
    { value: 'schedule-change', label: 'School schedule change' },
    { value: 'school-closed', label: 'School closed or holiday' },
    { value: 'testing-or-assembly', label: 'Testing or assembly' },
    { value: 'short-staffed', label: 'Short-staffed' },
    { value: 'weather', label: 'Weather' },
    { value: OTHER, label: 'Other' },
];

const NOTE_MAX = 200;
const ERRORS = { reason: 'Choose a reason.', note: 'Say why.' };

const tutorsLine = (session) => {
    const { length } = comingTo(session);
    return `${length} ${length === 1 ? 'tutor' : 'tutors'}`;
};

/** What canceling does, for an agent to be refused with. */
const confirmFor = (session) => `Cancels ${session.school}, ${whenOf(session)}\nEmails its ${tutorsLine(session)}`;

/** Why it can't be canceled any more, or null. */
const blockedBy = (session, hasStarted) => {
    if (session.canceled) return { title: 'Already canceled', text: `Another supervisor canceled it: ${session.canceled}.` };
    if (hasStarted) return { title: 'This session has started', text: 'It can’t be canceled now. If it doesn’t happen, its tutors report that in their reflection.' };
    return null;
};

/**
 * Cancel a session before it starts: which one, a reason, and a note its tutors
 * can read. The school hears from the supervisor who cancels, not from the app. No reason is chosen at first, since tutors are told what it says;
 * Other asks for the note. It says when the session starts, or another
 * supervisor cancels it, while this is open.
 */
const CancelSessionModal = ({ session, show = false, hasStarted = false, sending = false, failed = false, onClose, onCancel }) => {
    const [reason, setReason] = useState('');
    const [note, setNote] = useState('');
    const [errors, setErrors] = useState({});
    const body = useRef(null);
    const { showFirstField } = useBlockedSubmit(body);
    const closing = useRef(null);
    const sessionId = session?.id;

    // Each opening starts empty, except one reopened to try again.
    const keep = useRef(false);
    keep.current = failed;
    useEffect(() => {
        if (!show || keep.current) return;
        setReason('');
        setNote('');
        setErrors({});
    }, [show, sessionId]);

    // While it is being sent the outcome is what counts, not the clock.
    const blocked = session && !sending ? blockedBy(session, hasStarted) : null;
    const isBlocked = Boolean(blocked);
    useEffect(() => {
        if (!show || !isBlocked) return;
        // The footer's Close, the Modal's last button: what focus was on has gone.
        const buttons = closing.current?.closest('[role="dialog"], [role="alertdialog"]')?.querySelectorAll('button') ?? [];
        buttons[buttons.length - 1]?.focus();
    }, [show, isBlocked]);

    if (!session) return null;

    const isNoteNeeded = reason === OTHER;
    const missing = () => ({
        ...(!reason && { reason: ERRORS.reason }),
        ...(isNoteNeeded && !note.trim() && { note: ERRORS.note }),
    });
    const send = () => {
        const found = missing();
        setErrors(found);
        if (Object.keys(found).length > 0) {
            showFirstField();
            return undefined;
        }
        return onCancel?.({ reason: CANCEL_REASONS.find((r) => r.value === reason).label, note: note.trim(), isOther: isNoteNeeded });
    };
    const clear = (key) => setErrors(({ [key]: _gone, ...rest }) => rest);

    return (
        <Modal
            open={show}
            inline
            type="confirm"
            width="6-col"
            title="Cancel this session?"
            description={`${session.school} · ${whenOf(session)}`}
            onOpenChange={(open) => !open && onClose?.()}
            showCloseButton={false}
            headerActions={<CloseButton label="Close" onClick={() => onClose?.()} />}
            secondaryButton={blocked ? undefined : { text: 'Keep session', onClick: () => onClose?.(), disabled: sending }}
            primaryButton={blocked ? { text: 'Close', onClick: () => onClose?.() } : {
                text: failed ? 'Try again' : 'Cancel session',
                appearance: 'danger',
                isLoading: sending,
                onClick: send,
                'data-agent-confirm': confirmFor(session),
            }}
        >
            {blocked ? (
                <div ref={closing}>
                    <SectionMessage appearance="warning" title={blocked.title} dismissible={false}>{blocked.text}</SectionMessage>
                </div>
            ) : (
                <div ref={body} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    <p className="body-default" style={{ margin: 0 }}>
                        {`Its ${tutorsLine(session)} are told by email. The school isn’t, so tell ${session.teacher} yourself. You can undo this until the session starts.`}
                    </p>
                    <Select
                        label="Reason"
                        placeholder="Choose a reason"
                        options={CANCEL_REASONS}
                        value={reason}
                        onValueChange={(next) => {
                            setReason(next ?? '');
                            clear('reason');
                            if (next !== OTHER) clear('note');
                        }}
                        onBlur={() => { if (!reason) setErrors((was) => ({ ...was, reason: ERRORS.reason })); }}
                        isSearchable={false}
                        readOnly={sending}
                        required
                        invalid={Boolean(errors.reason)}
                        errorMessage={errors.reason}
                    />
                    <TextArea
                        label="Note"
                        labelMarker={isNoteNeeded ? undefined : 'optional'}
                        caption="Tutors read this with the reason."
                        value={note}
                        onValueChange={(next) => {
                            setNote(next);
                            if (next.trim()) clear('note');
                        }}
                        maxLength={NOTE_MAX}
                        readOnly={sending}
                        required={isNoteNeeded}
                        invalid={Boolean(errors.note)}
                        errorMessage={errors.note}
                    />
                    {failed && !sending && (
                        <SectionMessage appearance="danger" title="The session wasn’t canceled" dismissible={false}>
                            Your reason is kept. Check your connection, then Try again.
                        </SectionMessage>
                    )}
                </div>
            )}
        </Modal>
    );
};

CancelSessionModal.propTypes = {
    /** One of `SESSIONS`. Once it is `canceled` by someone else, the Modal says so and only closes. */
    session: PropTypes.object,
    /** Whether the Modal is open. */
    show: PropTypes.bool,
    /** The session has started, so it can no longer be canceled. */
    hasStarted: PropTypes.bool,
    /** The cancellation is on its way: the button is busy and the fields are read-only. */
    sending: PropTypes.bool,
    /** It did not save: the Modal says so and keeps the reason. */
    failed: PropTypes.bool,
    /** Keep session, Close, Escape or a press on the Blanket: nothing is sent. */
    onClose: PropTypes.func,
    /** Cancel session with a reason: called with `{ reason, note, isOther }`, the reason in words. */
    onCancel: PropTypes.func,
};

export default CancelSessionModal;
