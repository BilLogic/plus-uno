import React from 'react';
import PropTypes from 'prop-types';

import LoginCard from './LoginCard.jsx';
import LoginShell from './LoginShell.jsx';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Notifications', 'Errors', 'Loading'];

/**
 * The Log in page: visitors choose between Google, Clever, and a demo.
 * `notice` puts one message at the top of the Card; `pending` puts a spinner
 * on the pressed button and makes the other actions unavailable.
 */
const LoginPage = ({
    notice = 'none',
    pending = 'none',
    email,
    onGoogle,
    onClever,
    onDemo,
    contactHref = '#contact',
    onDismissNotice,
}) => {
    return (
        <LoginShell
            title="Log in to PLUS"
            description="Use the Google account your invitation went to."
            contactHref={contactHref}
        >
            <LoginCard
                notice={notice}
                pending={pending}
                email={email}
                onGoogle={onGoogle}
                onClever={onClever}
                onDemo={onDemo}
                contactHref={contactHref}
                onDismissNotice={onDismissNotice}
            />
        </LoginShell>
    );
};

LoginPage.propTypes = {
    /** Notice banner to show above the sign-in options. */
    notice: PropTypes.oneOf(['none', 'logged-out', 'session-ended', 'failed', 'no-invite']),
    /** Which login provider is currently pending. */
    pending: PropTypes.oneOf(['none', 'google', 'clever']),
    /** The Google address the no-invitation message names. */
    email: PropTypes.string,
    /** Handler called when "Continue with Google" is clicked. */
    onGoogle: PropTypes.func,
    /** Handler called when "Log in with Clever" is clicked. */
    onClever: PropTypes.func,
    /** Handler called when "Try a demo" is clicked. */
    onDemo: PropTypes.func,
    /** Where "Contact us" and the no-invitation message's "contact us" go. */
    contactHref: PropTypes.string,
    /** Handler called when a dismissible notice is dismissed. */
    onDismissNotice: PropTypes.func,
};

export default LoginPage;
