import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions } from '@/components';
import { Modal } from '@/templates';

/**
 * The confirmation after Submit: the Reflection flow's confirmation Modal,
 * titled Report sent. It names who received the report and offers one way
 * back to Reflections, which takes focus; a sent report has no Edit.
 *
 * It draws in place over the flow (`inline`), so the flow stays inside its
 * story canvas; the shell makes the form behind it inert and hidden from
 * assistive tech, which keeps focus and reading in the dialog as a portaled
 * Modal would.
 */
const ReportSent = ({ session, onLeave }) => {
    const leaveButton = useRef(null);

    useEffect(() => {
        leaveButton.current?.focus();
    }, []);

    const supervisor = session.supervisor?.name ?? 'your supervisor';
    // "Sam R." ends its own sentence: no second period.
    const body = `Your report went to ${supervisor.endsWith('.') ? supervisor : `${supervisor}.`}`;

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
                title="Report sent"
                body={body}
                footer={(
                    <FooterActions>
                        <Button ref={leaveButton} text="Back to reflections" appearance="primary" onClick={() => onLeave?.()} />
                    </FooterActions>
                )}
            />
        </div>
    );
};

ReportSent.propTypes = {
    /** The session reported on: names the supervisor who received it. */
    session: PropTypes.object.isRequired,
    /** Back to reflections. */
    onLeave: PropTypes.func,
};

export default ReportSent;
