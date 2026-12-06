import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Link, SectionMessage } from '@/components';
import { Card } from '@/templates';

/**
 * The log-in Card: one primary raised Card with the ways in (Google, Clever, Try a demo),
 * notice messages at the top, and in-flight pending spinners.
 */
const LoginCard = ({
    notice = 'none',
    pending = 'none',
    email,
    onGoogle,
    onClever,
    onDemo,
    contactHref = '#contact',
    onDismissNotice,
    className,
    style,
}) => {
    const [dismissedNotice, setDismissedNotice] = useState(null);
    const actionsRef = useRef(null);

    // A message dismissed once shows again the next time it is sent.
    useEffect(() => { setDismissedNotice(null); }, [notice]);

    const isPending = pending === 'google' || pending === 'clever';
    const isNoticeVisible = notice !== 'none' && dismissedNotice !== notice;

    const handleDismiss = () => {
        setDismissedNotice(notice);
        onDismissNotice?.();
        // Focus goes to the first action that can take it, or to the group while a login is pending.
        const actions = actionsRef.current;
        (actions?.querySelector('button:not(:disabled)') ?? actions)?.focus();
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
        <Card
            surface="raised"
            gap="md"
            data-testid="login-card"
            className={className}
            style={{
                inlineSize: '100%',
                maxInlineSize: 'var(--field-width-xl)',
                ...style,
            }}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                {renderNotice()}
                <div ref={actionsRef} role="group" aria-label="Ways to log in" tabIndex={-1} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <Button
                        appearance="default"
                        shouldFitContainer
                        iconBefore="fa-brands fa-google"
                        isLoading={pending === 'google'}
                        isDisabled={isPending && pending !== 'google'}
                        onClick={onGoogle}
                        data-testid="login-google"
                    >
                        Continue with Google
                    </Button>
                    <Button
                        appearance="default"
                        shouldFitContainer
                        isLoading={pending === 'clever'}
                        isDisabled={isPending && pending !== 'clever'}
                        onClick={onClever}
                        data-testid="login-clever"
                    >
                        Log in with Clever
                    </Button>
                    <div
                        className="body-sm"
                        data-testid="login-or-rule"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--inline-md)',
                            color: 'var(--ds-text-subtle)',
                        }}
                    >
                        <span
                            aria-hidden="true"
                            style={{
                                flex: '1 1 0%',
                                borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                            }}
                        />
                        <span>or</span>
                        <span
                            aria-hidden="true"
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
                        data-testid="login-demo"
                    >
                        Try a demo
                    </Button>
                </div>
            </div>
        </Card>
    );
};

LoginCard.propTypes = {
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
    /** Optional class name. */
    className: PropTypes.string,
    /** Optional inline styles. */
    style: PropTypes.object,
};

export default LoginCard;
