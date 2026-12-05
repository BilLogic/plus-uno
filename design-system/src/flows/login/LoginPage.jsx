import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Link, SectionMessage } from '@/components';
import { Card } from '@/templates';
import LoginShell from './LoginShell.jsx';
import { LOGIN_USER } from './fixtures.js';

/**
 * The Log in page: visitors choose between Google, Clever, and a demo.
 * Shows dismissible notice messages when instructed and indicates pending
 * state while an authentication action is in flight.
 */
const LoginPage = ({
    notice = 'none',
    pending = 'none',
    email = LOGIN_USER.email,
    onGoogle,
    onClever,
    onDemo,
    contactHref = '#contact',
    onDismissNotice,
}) => {
    const [dismissedNotice, setDismissedNotice] = useState(null);
    const googleButtonRef = useRef(null);

    const isPending = pending === 'google' || pending === 'clever';
    const isNoticeVisible = notice !== 'none' && dismissedNotice !== notice;

    const handleDismiss = (event) => {
        setDismissedNotice(notice);
        onDismissNotice?.(event);
        googleButtonRef.current?.focus();
    };

    const renderNotice = () => {
        if (!isNoticeVisible) return null;

        switch (notice) {
            case 'logged-out':
                return (
                    <SectionMessage appearance="info" dismissible onDismiss={handleDismiss}>
                        You have been logged out.
                    </SectionMessage>
                );
            case 'session-ended':
                return (
                    <SectionMessage appearance="info" dismissible onDismiss={handleDismiss}>
                        Your session ended. Log in again.
                    </SectionMessage>
                );
            case 'failed':
                return (
                    <SectionMessage appearance="warning" dismissible onDismiss={handleDismiss}>
                        Login didn't complete. Try again.
                    </SectionMessage>
                );
            case 'no-invite':
                return (
                    <SectionMessage
                        appearance="warning"
                        title={`No invitation for ${email}`}
                        dismissible={false}
                    >
                        Log in with the Google account your invitation was sent to, or{' '}
                        <Link href={contactHref}>contact us</Link>.
                    </SectionMessage>
                );
            default:
                return null;
        }
    };

    return (
        <LoginShell
            title="Log in to PLUS"
            description="Use the Google account your invitation went to."
            contactHref={contactHref}
        >
            <Card surface="raised" gap="md">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {renderNotice()}
                    <Button
                        ref={googleButtonRef}
                        appearance="default"
                        shouldFitContainer
                        iconBefore="fa-brands fa-google"
                        isLoading={pending === 'google'}
                        isDisabled={isPending && pending !== 'google'}
                        onClick={onGoogle}
                    >
                        Continue with Google
                    </Button>
                    <Button
                        appearance="default"
                        shouldFitContainer
                        isLoading={pending === 'clever'}
                        isDisabled={isPending && pending !== 'clever'}
                        onClick={onClever}
                    >
                        Log in with Clever
                    </Button>
                    <div
                        role="separator"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--inline-md)',
                            color: 'var(--ds-text-subtle)',
                            font: 'var(--body-sm)',
                            letterSpacing: 'var(--body-sm-tracking)',
                        }}
                    >
                        <span
                            style={{
                                flex: '1 1 0%',
                                borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                            }}
                        />
                        <span>or</span>
                        <span
                            style={{
                                flex: '1 1 0%',
                                borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                            }}
                        />
                    </div>
                    <Button
                        appearance="default"
                        shouldFitContainer
                        isDisabled={isPending}
                        onClick={onDemo}
                    >
                        Try a demo
                    </Button>
                </div>
            </Card>
        </LoginShell>
    );
};

LoginPage.propTypes = {
    /** Notice banner to show above the sign-in options. */
    notice: PropTypes.oneOf(['none', 'logged-out', 'session-ended', 'failed', 'no-invite']),
    /** Which login provider is currently pending. */
    pending: PropTypes.oneOf(['none', 'google', 'clever']),
    /** Email address shown in the no-invite notice. */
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
