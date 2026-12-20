import React from 'react';
import PropTypes from 'prop-types';

import { LinkButton } from '@/components';

/**
 * The Saved status: beside Save and exit once the tutor has answered
 * something, or alone at the footer's leading edge of a submitted reflection's
 * view. As a footer lead it takes FooterActions' lead props too; only the
 * placement class is drawn.
 */
export const SavedStatus = ({ className }) => (
    <span role="status" className={['body-sm', className].filter(Boolean).join(' ')} style={{ color: 'var(--ds-text-subtle)' }}>Saved</span>
);

SavedStatus.propTypes = {
    className: PropTypes.string,
};

/**
 * Save and exit at the footer's leading edge, with the Saved status beside it
 * once the tutor has answered something. FooterActions styles its leading
 * action through `appearance`, `spacing` and `className`, which pass on here.
 * The Reflection flow (`reflection/`), Report what happened (`report/`), the
 * session view, No-show, Lesson view (`training/lessons/`) and the onboarding
 * module all draw it. `className` goes on the wrapper, which FooterActions
 * places, and on the link, whose side padding FooterActions removes only when
 * the class sits on the link itself.
 */
const SaveAndExit = ({ saved, onExit, className, ...linkProps }) => (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
        <LinkButton
            {...linkProps}
            className={className}
            text="Save and exit"
            href="#save-and-exit"
            onClick={(event) => { event.preventDefault(); onExit(); }}
        />
        {saved ? <SavedStatus /> : null}
    </span>
);

SaveAndExit.propTypes = {
    /** True once the tutor has answered something: the Saved status shows. */
    saved: PropTypes.bool,
    /** Called by Save and exit. */
    onExit: PropTypes.func.isRequired,
    className: PropTypes.string,
};

export default SaveAndExit;
