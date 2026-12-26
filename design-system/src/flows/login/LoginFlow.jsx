import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { useToldAgain } from '../shared/useToldAgain.js';
import BeforeYouStartPage from './BeforeYouStartPage.jsx';
import DemoPage from './DemoPage.jsx';
import LoginView from './LoginView.jsx';
import LoginPage from './LoginPage.jsx';

/** The patterns the Login journey follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Forms', 'Errors', 'Notifications', 'Navigation'];

const DESTINATIONS = { supervisor: 'Home as a supervisor', 'school-admin': 'Home as a supervisor', researcher: 'AI accuracy' };
const destinationFor = (role) => DESTINATIONS[role] ?? 'Home';

/**
 * The Login journey: wires Log in, Before you start, and Try a demo together
 * with in-memory state. Role decides whether Before you start shows: tutors who
 * have not accepted see it; supervisors, school admins, researchers, and returning tutors
 * who already accepted skip it. A log-in that fails again is told again.
 */
const LoginFlow = ({
    role = 'tutor',
    hasAccepted = false,
    initialScreen = 'login',
    initialNotice = 'none',
    googleOutcome = 'success',
    saveOutcome = 'success',
    onDone,
    email,
    firstName,
    contactHref = '#contact',
}) => {
    const [screen, setScreen] = useState(initialScreen);
    const [notice, setNotice] = useState(initialNotice);
    const [failedLogins, setFailedLogins] = useState(0);
    const isTold = useToldAgain(failedLogins);
    const [saveStatus, setSaveStatus] = useState('idle');
    const [destination, setDestination] = useState(() => destinationFor(role));

    const rootRef = useRef(null);
    const returnToDemoRef = useRef(false);
    const prevScreenRef = useRef(screen);

    useEffect(() => { setNotice(initialNotice); }, [initialNotice]);
    useEffect(() => { setScreen(initialScreen); }, [initialScreen]);

    useEffect(() => {
        if (saveStatus === 'saving' && saveOutcome === 'rejected') {
            setSaveStatus('failed');
        }
    }, [saveStatus, saveOutcome]);

    useEffect(() => {
        if (prevScreenRef.current === screen) return;
        prevScreenRef.current = screen;

        if (returnToDemoRef.current && screen === 'login') {
            returnToDemoRef.current = false;
            // LoginPage gives no ref to that button, so it is found by its text.
            const buttons = rootRef.current?.querySelectorAll('button') ?? [];
            const demoBtn = Array.from(buttons).find((b) => b.textContent?.trim() === 'Try a demo');
            demoBtn?.focus();
        } else {
            const h1 = rootRef.current?.querySelector('h1');
            if (h1) {
                h1.tabIndex = -1;
                h1.focus();
            }
        }
    }, [screen]);

    const handleGoogle = () => {
        if (googleOutcome === 'failed' || googleOutcome === 'no-invite') {
            setNotice(googleOutcome);
            setFailedLogins((times) => times + 1);
            return;
        }
        if (role === 'tutor' && !hasAccepted) {
            setScreen('before-you-start');
        } else {
            const dest = destinationFor(role);
            setDestination(dest);
            setScreen('done');
            onDone?.(dest);
        }
    };

    const handleClever = () => {
        const dest = 'Home as a supervisor';
        setDestination(dest);
        setScreen('done');
        onDone?.(dest);
    };

    const handleDemo = () => {
        setScreen('demo');
    };

    const handleDemoContinue = (chosenRole) => {
        const dest = destinationFor(chosenRole);
        setDestination(dest);
        setScreen('done');
        onDone?.(dest);
    };

    const handleDemoBack = () => {
        returnToDemoRef.current = true;
        setScreen('login');
    };

    const handleSubmitAgreements = () => {
        if (saveOutcome === 'rejected') {
            setSaveStatus('saving');
            return;
        }
        setSaveStatus('idle');
        const dest = destinationFor(role);
        setDestination(dest);
        setScreen('done');
        onDone?.(dest);
    };

    const renderScreen = () => {
        switch (screen) {
            case 'before-you-start':
                return (
                    <BeforeYouStartPage
                        firstName={firstName}
                        status={saveStatus}
                        contactHref={contactHref}
                        onSubmit={handleSubmitAgreements}
                        onDismissFailed={() => setSaveStatus('idle')}
                    />
                );
            case 'demo':
                return (
                    <DemoPage
                        contactHref={contactHref}
                        onContinue={handleDemoContinue}
                        onBack={handleDemoBack}
                    />
                );
            case 'done':
                return (
                    <LoginPage
                        title={destination}
                        description={`You would land on ${destination}.`}
                        contactHref={contactHref}
                    />
                );
            case 'login':
            default:
                return (
                    <LoginView
                        notice={isTold ? notice : 'none'}
                        email={email}
                        contactHref={contactHref}
                        onGoogle={handleGoogle}
                        onClever={handleClever}
                        onDemo={handleDemo}
                        onDismissNotice={() => setNotice('none')}
                    />
                );
        }
    };

    return (
        <div ref={rootRef} style={{ display: 'contents' }}>
            {renderScreen()}
        </div>
    );
};

LoginFlow.propTypes = {
    /** The person's role: tutor, supervisor, school-admin or researcher. */
    role: PropTypes.oneOf(['tutor', 'supervisor', 'school-admin', 'researcher']),
    /** Whether the tutor has already accepted the agreements. */
    hasAccepted: PropTypes.bool,
    /** Which screen to show first: login, before-you-start, demo, or done. */
    initialScreen: PropTypes.oneOf(['login', 'before-you-start', 'demo', 'done']),
    /** Notice banner to show on Log in on load. */
    initialNotice: PropTypes.oneOf(['none', 'logged-out', 'session-ended']),
    /** Outcome when Continue with Google is clicked. */
    googleOutcome: PropTypes.oneOf(['success', 'failed', 'no-invite']),
    /** Outcome when Continue to PLUS is clicked on Before you start. */
    saveOutcome: PropTypes.oneOf(['success', 'rejected']),
    /** Callback called when reaching done with the destination name. */
    onDone: PropTypes.func,
    /** Google email address for the no-invitation message. */
    email: PropTypes.string,
    /** Tutor's first name for the greeting. */
    firstName: PropTypes.string,
    /** Where "Contact us" links go. */
    contactHref: PropTypes.string,
};

export default LoginFlow;
