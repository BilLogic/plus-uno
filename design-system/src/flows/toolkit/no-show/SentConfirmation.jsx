import React from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Modal } from '@/components';

/**
 * The confirmation after a complete Submit: a Modal over the sent form that
 * has to be answered. It names who received the explanation and that they
 * decide whether the absence is excused, then offers one way back to
 * Reflections, which takes focus.
 *
 * It draws in place over the flow (`inline`), so the flow stays inside its
 * story canvas, and keeps focus and reading in the dialog.
 */
/** This Screen adds no pattern to the flow's own (declared for its agent view). */
export const SCREEN_PATTERNS = [];

const SentConfirmation = ({ supervisor, onLeave }) => {
    return (
        <Modal
            open
            inline
            width="4-col"
            blanket="static"
            keyboard={false}
            showCloseButton={false}
            title={`Sent to ${supervisor}`}
            body={`${supervisor} decides if it is excused.`}
            footer={(
                <FooterActions>
                    <Button data-autofocus text="Back to reflections" appearance="primary" onClick={() => onLeave?.()} />
                </FooterActions>
            )}
        />
    );
};

SentConfirmation.propTypes = {
    /** The supervisor the explanation went to, who decides if the absence is excused. */
    supervisor: PropTypes.string.isRequired,
    /** Back to reflections. */
    onLeave: PropTypes.func,
};

export default SentConfirmation;
