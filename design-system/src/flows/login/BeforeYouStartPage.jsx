import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Checkbox, Fieldset, Link, SectionMessage, VisuallyHidden } from '@/components';
import { Card } from '@/templates';
import LoginShell from './LoginShell.jsx';

/** The patterns this screen follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Loading'];

const DEFAULT_DOCUMENT_HREFS = {
    terms: '#terms',
    tutorAgreements: '#tutor-agreements',
    tutorConsent: '#tutor-consent',
    photoRelease: '#photo-release',
};

/**
 * The Before you start agreement step a tutor sees at first login.
 * Greets the tutor by first name and presents one required agreement
 * checkbox and two optional consent checkboxes.
 */
const BeforeYouStartPage = ({
    firstName,
    status = 'idle',
    onSubmit,
    documentHrefs = DEFAULT_DOCUMENT_HREFS,
    contactHref = '#contact',
    defaultAccepted = false,
    defaultTutorConsent = false,
    defaultPhotoRelease = false,
    onDismissFailed,
}) => {
    const [accepted, setAccepted] = useState(defaultAccepted);
    const [tutorConsent, setTutorConsent] = useState(defaultTutorConsent);
    const [photoRelease, setPhotoRelease] = useState(defaultPhotoRelease);
    const [hasError, setHasError] = useState(false);
    const [dismissedFailed, setDismissedFailed] = useState(false);

    const formRef = useRef(null);
    const submitRef = useRef(null);
    const acceptId = 'cb-accept-agree';
    const agreementsId = 'fs-agree';
    const consentsId = 'fs-consent';

    // A failed status dismissed once shows again the next time failed is sent.
    useEffect(() => {
        setDismissedFailed(false);
    }, [status]);

    const isFailedVisible = status === 'failed' && !dismissedFailed;

    const handleDismissFailed = () => {
        setDismissedFailed(true);
        onDismissFailed?.();
        submitRef.current?.querySelector('button')?.focus();
    };

    const handleSubmit = (event) => {
        event?.preventDefault?.();
        if (status === 'saving') return;
        if (!accepted) {
            setHasError(true);
            const checkbox = document.getElementById(acceptId) || formRef.current?.querySelector('[role="checkbox"]');
            checkbox?.focus();
            return;
        }
        onSubmit?.({ accepted, tutorConsent, photoRelease });
    };

    const hrefs = { ...DEFAULT_DOCUMENT_HREFS, ...documentHrefs };

    const greeting = firstName
        ? `Welcome, ${firstName}. Accept the agreements to use PLUS.`
        : 'Accept the agreements to use PLUS.';

    return (
        <LoginShell
            title="Before you start"
            description={greeting}
            contactHref={contactHref}
        >
            <Card surface="raised" gap="md">
                <form
                    ref={formRef}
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
                            id={acceptId}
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
                            isRequired
                            isInvalid={hasError}
                            isChecked={accepted}
                            onChange={(event) => {
                                setAccepted(event.target.checked);
                                if (hasError) setHasError(false);
                            }}
                            description="Attendance Policy, General Policies, Job Duties and Reflection agreement."
                            aria-describedby={hasError ? `${agreementsId}-error` : undefined}
                        />
                    </Fieldset>
                    <Fieldset
                        id={consentsId}
                        legend={<VisuallyHidden>Consents</VisuallyHidden>}
                    >
                        <Checkbox
                            id="cb-tutor-consent"
                            name="tutorConsent"
                            label={
                                <>
                                    I agree to the{' '}
                                    <Link href={hrefs.tutorConsent}>Tutor Consent</Link>
                                </>
                            }
                            isChecked={tutorConsent}
                            onChange={(event) => setTutorConsent(event.target.checked)}
                            description="Session recording and research participation."
                        />
                        <Checkbox
                            id="cb-photo-release"
                            name="photoRelease"
                            label={
                                <>
                                    I agree to the{' '}
                                    <Link href={hrefs.photoRelease}>Photo Release</Link>
                                </>
                            }
                            isChecked={photoRelease}
                            onChange={(event) => setPhotoRelease(event.target.checked)}
                            description="Use of your likeness in PLUS and CMU materials."
                        />
                    </Fieldset>
                    <div ref={submitRef}>
                        <Button
                            appearance="primary"
                            shouldFitContainer
                            isLoading={status === 'saving'}
                            onClick={handleSubmit}
                        >
                            Continue to PLUS
                        </Button>
                    </div>
                </form>
            </Card>
        </LoginShell>
    );
};

BeforeYouStartPage.propTypes = {
    /** The tutor's first name, used in the greeting. */
    firstName: PropTypes.string,
    /** State of the save operation: idle, saving, or failed. */
    status: PropTypes.oneOf(['idle', 'saving', 'failed']),
    /** Called with `{ accepted, tutorConsent, photoRelease }` on valid submit. */
    onSubmit: PropTypes.func,
    /** Where each named document opens. */
    documentHrefs: PropTypes.shape({
        terms: PropTypes.string,
        tutorAgreements: PropTypes.string,
        tutorConsent: PropTypes.string,
        photoRelease: PropTypes.string,
    }),
    /** Href for the Contact us link in the footer. */
    contactHref: PropTypes.string,
    /** Initial checked state of the required agreement checkbox. */
    defaultAccepted: PropTypes.bool,
    /** Initial checked state of the Tutor Consent checkbox. */
    defaultTutorConsent: PropTypes.bool,
    /** Initial checked state of the Photo Release checkbox. */
    defaultPhotoRelease: PropTypes.bool,
    /** Called when the failed save notice is dismissed. */
    onDismissFailed: PropTypes.func,
};

export default BeforeYouStartPage;
