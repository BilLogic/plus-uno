import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Checkbox,
    Fieldset,
    Link,
    SectionMessage,
    VisuallyHidden,
    Card,
} from '@/components';
import LoginPage from './LoginPage.jsx';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Loading'];

const DEFAULT_DOCUMENT_HREFS = { terms: '#terms', tutorAgreements: '#tutor-agreements' };

/**
 * The Before you start step a tutor sees at first login: a greeting by first
 * name and one required box that accepts the Terms of use and tutor agreements.
 */
const BeforeYouStartPage = ({
    firstName,
    status = 'idle',
    onSubmit,
    documentHrefs = {},
    contactHref = '#contact',
    defaultAccepted = false,
    onDismissFailed,
}) => {
    const [accepted, setAccepted] = useState(defaultAccepted);
    const [hasError, setHasError] = useState(false);
    const [dismissedFailed, setDismissedFailed] = useState(false);

    const acceptRef = useRef(null);
    const submitRef = useRef(null);
    // One report per save: a second press before the caller answers reports nothing.
    const reported = useRef(false);
    const agreementsId = useId();

    // A failed save dismissed once shows again the next time a save fails.
    useEffect(() => {
        setDismissedFailed(false);
        if (status !== 'saving') reported.current = false;
    }, [status]);

    const hrefs = { ...DEFAULT_DOCUMENT_HREFS, ...documentHrefs };
    const isFailedVisible = status === 'failed' && !dismissedFailed;

    const handleDismissFailed = () => {
        setDismissedFailed(true);
        onDismissFailed?.();
        submitRef.current?.focus();
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (status === 'saving' || reported.current) return;
        if (!accepted) {
            setHasError(true);
            acceptRef.current?.focus();
            return;
        }
        reported.current = true;
        onSubmit?.();
    };

    return (
        <LoginPage
            title="Before you start"
            description={`Welcome, ${firstName}. Accept the agreements to use PLUS.`}
            contactHref={contactHref}
        >
            <Card surface="raised" gap="md">
                <form
                    noValidate
                    onSubmit={handleSubmit}
                    style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}
                >
                    {isFailedVisible && (
                        <SectionMessage appearance="danger" dismissible onDismiss={handleDismissFailed}>
                            Couldn't save your agreements. Try again.
                        </SectionMessage>
                    )}
                    <Fieldset
                        id={agreementsId}
                        legend={<VisuallyHidden>Agreements</VisuallyHidden>}
                        error={hasError ? 'Accept the Terms of use and tutor agreements to continue.' : undefined}
                    >
                        <Checkbox
                            ref={acceptRef}
                            name="accept"
                            label={
                                <>
                                    I accept the{' '}
                                    <Link href={hrefs.terms}>Terms of use</Link>
                                    {' and '}
                                    <Link href={hrefs.tutorAgreements}>tutor agreements</Link>
                                </>
                            }
                            labelMarker="required"
                            required
                            invalid={hasError}
                            checked={accepted}
                            onChange={(event) => {
                                setAccepted(event.target.checked);
                                if (hasError) setHasError(false);
                            }}
                            description="Attendance Policy, General Policies, Job Duties and Reflection agreement."
                            aria-describedby={hasError ? `${agreementsId}-error` : undefined}
                        />
                    </Fieldset>
                    <Button
                        ref={submitRef}
                        type="submit"
                        appearance="primary"
                        shouldFitContainer
                        isLoading={status === 'saving'}
                        data-agent-confirm="Accepts the agreements in your name and covers the Terms of use and tutor agreements"
                    >
                        Continue to PLUS
                    </Button>
                </form>
            </Card>
        </LoginPage>
    );
};

BeforeYouStartPage.propTypes = {
    /** The tutor's first name, used in the greeting. */
    firstName: PropTypes.string.isRequired,
    /** State of the save: idle, saving, or failed. */
    status: PropTypes.oneOf(['idle', 'saving', 'failed']),
    /** Called once when the tutor continues with the box checked. */
    onSubmit: PropTypes.func,
    /** Where each named document opens. */
    documentHrefs: PropTypes.shape({
        terms: PropTypes.string,
        tutorAgreements: PropTypes.string,
    }),
    /** Href for the Contact us link in the footer. */
    contactHref: PropTypes.string,
    /** Whether the box starts checked, for a caller restoring a save in flight. */
    defaultAccepted: PropTypes.bool,
    /** Called when the failed-save message is dismissed. */
    onDismissFailed: PropTypes.func,
};

export default BeforeYouStartPage;
