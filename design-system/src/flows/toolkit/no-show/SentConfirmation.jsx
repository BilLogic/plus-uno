import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions } from '@/components';
import { Modal } from '@/templates';

/**
 * The confirmation after a complete Submit: a Modal over the sent form that
 * has to be answered. It names who received the explanation and that they
 * decide whether the absence is excused, then offers one way back to
 * Reflections, which takes focus.
 *
 * It draws in place over the flow (`inline`), so the flow stays inside its
 * story canvas; the flow makes the form behind it inert and hidden from
 * assistive tech, which keeps focus and reading in the dialog as a portaled
 * Modal would.
 */
/** This Screen adds no pattern to the flow's own (declared for its agent view). */
export const SCREEN_PATTERNS = [];

const SentConfirmation = ({ supervisor, onLeave }) => {
    const backButton = useRef(null);

    useEffect(() => {
        backButton.current?.focus();
    }, []);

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
                title={`Sent to ${supervisor}`}
                body={`${supervisor} decides if it is excused.`}
                footer={(
                    <FooterActions>
                        <Button ref={backButton} text="Back to reflections" appearance="primary" onClick={() => onLeave?.()} />
                    </FooterActions>
                )}
            />
        </div>
    );
};

SentConfirmation.propTypes = {
    /** The supervisor the explanation went to, who decides if the absence is excused. */
    supervisor: PropTypes.string.isRequired,
    /** Back to reflections. */
    onLeave: PropTypes.func,
};

export default SentConfirmation;
