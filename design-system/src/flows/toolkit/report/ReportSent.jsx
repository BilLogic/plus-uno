import React from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Modal } from '@/components';

/**
 * The confirmation after Submit: the Reflection flow's confirmation Modal,
 * titled Report sent. It names who received the report and offers one way
 * back, which takes focus. A sent report is changed by opening it again.
 *
 * It draws in place over the flow (`inline`), so the flow stays inside its
 * story canvas, and keeps focus and reading in the dialog.
 */
const ReportSent = ({ session, leaveLabel = 'Back to reflections', onLeave }) => {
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
                    <Button data-autofocus text={leaveLabel} appearance="primary" onClick={() => onLeave?.()} />
                </FooterActions>
            )}
        />
    );
};

ReportSent.propTypes = {
    /** The session reported on: names the supervisor who received it. */
    session: PropTypes.object.isRequired,
    /** The one way back's label. */
    leaveLabel: PropTypes.string,
    /** Back to where the report was opened from. */
    onLeave: PropTypes.func,
};

export default ReportSent;
