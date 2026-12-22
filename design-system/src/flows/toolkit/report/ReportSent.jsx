import React from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Modal } from '@/components';

/**
 * The confirmation after Submit: the Reflection flow's confirmation Modal,
 * titled Report sent. It names who received the report and offers one way
 * back to Reflections, which takes focus; a sent report has no Edit.
 *
 * It draws in place over the flow (`inline`), so the flow stays inside its
 * story canvas, and keeps focus and reading in the dialog.
 */
const ReportSent = ({ session, onLeave }) => {
    const supervisor = session.supervisor?.name ?? 'your supervisor';
    // "Sam R." ends its own sentence: no second period.
    const body = `Your report went to ${supervisor.endsWith('.') ? supervisor : `${supervisor}.`}`;

    return (
        <Modal
            open
            inline
            width="4-col"
            blanket="static"
            keyboard={false}
            showCloseButton={false}
            title="Report sent"
            body={body}
            footer={(
                <FooterActions>
                    <Button data-autofocus text="Back to reflections" appearance="primary" onClick={() => onLeave?.()} />
                </FooterActions>
            )}
        />
    );
};

ReportSent.propTypes = {
    /** The session reported on: names the supervisor who received it. */
    session: PropTypes.object.isRequired,
    /** Back to reflections. */
    onLeave: PropTypes.func,
};

export default ReportSent;
