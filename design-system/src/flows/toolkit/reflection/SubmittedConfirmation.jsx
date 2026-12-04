import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions } from '@/components';
import { Modal } from '@/templates';

import { escalationsOf } from './escalations.js';

/**
 * The body's sentences, as board 6.1 writes them: an escalated support
 * request, then the escalation and whom it was about, then the reminder.
 * An escalation is `{ id, label }` (label: the student's first name, extra
 * fields ignored); a plain string is taken as a whole sentence.
 */
const bodyOf = ({ session, flowAnswers, escalations }) => {
    const supervisor = session.supervisor?.name ?? 'your supervisor';
    // "Sam R." ends its own sentence: no second period.
    const toSupervisor = supervisor.endsWith('.') ? supervisor : `${supervisor}.`;
    const wrapUp = flowAnswers?.['wrap-up'] ?? {};
    const supportSent = Boolean(wrapUp.escalateSupport && (wrapUp.support ?? '').trim());
    const sentences = (escalations ?? []).filter((item) => typeof item === 'string');
    const names = (escalations ?? []).filter((item) => item && typeof item === 'object').map((item) => item.label).filter(Boolean);
    return [
        supportSent ? `Your support request went to ${toSupervisor}` : null,
        names.length ? `Your escalation about ${names.join(' and ')} went to ${toSupervisor}` : null,
        ...sentences,
        'You can still change any answer from Reflections.',
    ].filter(Boolean).join(' ');
};

/**
 * The confirmation after Submit: a Modal over the submitted form that has to
 * be answered. It names what went on to the supervisor (an escalated support
 * request from Wrap-up, then `escalationsOf`), then offers Edit reflection
 * (back to the form, answers kept) and the way back to where Reflect was
 * opened, which takes focus.
 *
 * It draws in place over the flow (`inline`), so the flow stays inside its
 * story canvas; the shell makes the form behind it inert and hidden from
 * assistive tech, which keeps focus and reading in the dialog as a portaled
 * Modal would.
 */
const SubmittedConfirmation = ({ session, flowAnswers, escalations, leaveLabel, onEdit, onLeave }) => {
    const leaveButton = useRef(null);

    useEffect(() => {
        leaveButton.current?.focus();
    }, []);

    const body = bodyOf({ session, flowAnswers, escalations: escalations ?? escalationsOf(flowAnswers, session) });

    return (
        <div style={{ position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)' }}>
            <Modal
                show
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="4-col"
                blanket="static"
                keyboard={false}
                showCloseButton={false}
                title="Reflection submitted"
                body={body}
                footer={(
                    <FooterActions>
                        <Button text="Edit reflection" onClick={onEdit} />
                        <Button ref={leaveButton} text={leaveLabel} appearance="primary" onClick={() => onLeave?.()} />
                    </FooterActions>
                )}
            />
        </div>
    );
};

SubmittedConfirmation.propTypes = {
    /** The session the reflection was for: names the supervisor and students in the escalation sentences. */
    session: PropTypes.object.isRequired,
    /** Every step's answers, by step id: what the escalation sentences are read from. */
    flowAnswers: PropTypes.object.isRequired,
    /** What was escalated, in place of `escalationsOf(flowAnswers, session)`: `{ id, label }` items, label the student's first name. */
    escalations: PropTypes.arrayOf(PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.shape({ id: PropTypes.string.isRequired, label: PropTypes.string.isRequired }),
    ])),
    /** The way back's label: "Back to sessions" or "Back to reflections". */
    leaveLabel: PropTypes.string.isRequired,
    /** Edit reflection: back to the form with every answer kept. */
    onEdit: PropTypes.func.isRequired,
    /** The way back to where Reflect was opened. */
    onLeave: PropTypes.func,
};

export default SubmittedConfirmation;
