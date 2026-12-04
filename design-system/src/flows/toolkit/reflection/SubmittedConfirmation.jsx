import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Modal } from '@/templates';

/**
 * The confirmation after Submit: a Modal over the submitted form that has to
 * be answered, with Edit reflection (back to the form, answers kept) and the
 * way back to where Reflect was opened. The way back takes focus.
 *
 * It draws in place over the flow (`inline`), so the flow stays inside its
 * story canvas; the shell makes the form behind it inert, which keeps focus
 * and assistive tech in the dialog as a portaled Modal would.
 *
 * `flowAnswers` holds every step's answers by step id, for a body that names
 * what the submit sent on.
 */
const SubmittedConfirmation = ({ leaveLabel, onEdit, onLeave }) => {
    const layer = useRef(null);

    useEffect(() => {
        layer.current?.querySelector('[role="dialog"] .plus-btn--primary')?.focus();
    }, []);

    return (
        <div ref={layer} style={{ position: 'absolute', inset: 0, zIndex: 'var(--layer-blanket)' }}>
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
                body="You can still change any answer from Reflections."
                secondaryButton={{ text: 'Edit reflection', onClick: onEdit }}
                primaryButton={{ text: leaveLabel, onClick: onLeave }}
            />
        </div>
    );
};

SubmittedConfirmation.propTypes = {
    /** The session the reflection was for. */
    session: PropTypes.object.isRequired,
    /** Every step's answers, by step id. */
    flowAnswers: PropTypes.object.isRequired,
    /** The way back's label: "Back to sessions" or "Back to reflections". */
    leaveLabel: PropTypes.string.isRequired,
    /** Edit reflection: back to the form with every answer kept. */
    onEdit: PropTypes.func.isRequired,
    /** The way back to where Reflect was opened. */
    onLeave: PropTypes.func,
};

export default SubmittedConfirmation;
