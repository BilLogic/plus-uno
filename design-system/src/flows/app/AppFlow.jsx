import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { AreaStage, Frame } from '@/templates';

import LoginFlow from '../login/LoginFlow.jsx';
import { ReflectionsPageBody, REFLECTIONS_SIDEBAR_GROUPS, REFLECTIONS_SIDEBAR_TABS } from '../toolkit/reflections/ReflectionsPage.jsx';
import { deriveLessonsCount, LessonsPageBody } from '../training/lessons/LessonsPage.jsx';

/** The patterns the Connected App follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation'];

/**
 * Connected app: hosts the built Flows under a single Frame.
 *
 * Runs LoginFlow unchanged first; when LoginFlow completes with onDone,
 * enters the app. A tutor lands on Reflections.
 *
 * Inside the app there is exactly one Frame and one Sidebar, owned by AppFlow,
 * which stay mounted across area changes. Moving between areas uses the Go to
 * another area fade via Frame's areaKey.
 *
 * Moving between Log in and the app uses the same Go to another area fade via
 * AreaStage keyed on signed-out vs signed-in.
 */
const AppFlow = ({
    role = 'tutor',
    hasAccepted = false,
    initialSignedIn = false,
    initialArea = 'reflections',
    initialScreen = 'login',
    initialNotice = 'none',
    contactHref = '#contact',
    onDone,
    account,
    lessons = [],
    assigned = [],
    reflectionsState,
    inboxCount,
    onInbox = () => {},
}) => {
    const [signedIn, setSignedIn] = useState(initialSignedIn);
    const [area, setArea] = useState(initialArea);
    const [hasLoggedOut, setHasLoggedOut] = useState(false);

    const rootRef = useRef(null);
    const isFirstMountRef = useRef(true);

    const lessonsLeft = deriveLessonsCount({ lessons, assigned });

    useEffect(() => {
        if (isFirstMountRef.current) {
            isFirstMountRef.current = false;
            if (!signedIn) return;
        }

        let observer = null;

        const tryFocus = () => {
            const headings = rootRef.current?.querySelectorAll('h1');
            const h1 = headings?.[headings.length - 1];
            if (!h1) return false;

            if (signedIn && !h1.textContent?.includes(area === 'lessons' ? 'Lessons' : 'Reflections')) {
                return false;
            }
            if (!signedIn && !h1.textContent?.includes('Log in')) {
                return false;
            }

            h1.tabIndex = -1;
            h1.focus();
            observer?.disconnect();
            return true;
        };

        if (!tryFocus() && typeof MutationObserver !== 'undefined' && rootRef.current) {
            observer = new MutationObserver(() => {
                tryFocus();
            });
            observer.observe(rootRef.current, { childList: true, subtree: true });
        }

        return () => {
            observer?.disconnect();
        };
    }, [signedIn, area]);

    const handleLoginDone = (dest) => {
        setHasLoggedOut(false);
        setSignedIn(true);
        // Tutor role lands on Reflections (supervisor landing belongs to a later ticket)
        setArea('reflections');
        onDone?.(dest);
    };

    const handleSignOut = () => {
        setHasLoggedOut(true);
        setSignedIn(false);
        setArea('reflections');
    };

    const handleSelect = (rowId) => {
        if (rowId === 'toolkit-reflections') {
            setArea('reflections');
        } else if (rowId === 'lessons') {
            setArea('lessons');
        }
        // Unbuilt areas do nothing
    };

    const activeId = area === 'lessons' ? 'lessons' : 'toolkit-reflections';

    return (
        <div ref={rootRef} style={{ blockSize: '100%' }}>
            <AreaStage areaKey={signedIn ? 'signed-in' : 'signed-out'}>
                {signedIn ? (
                    <Frame
                        areaKey={area}
                        sidebarDocked
                        sidebar={(
                            <Sidebar
                                user="tutor"
                                storageKey={null}
                                activeId={activeId}
                                lessonsLeft={lessonsLeft}
                                account={account}
                                inboxCount={inboxCount}
                                onInbox={onInbox}
                                groups={REFLECTIONS_SIDEBAR_GROUPS}
                                tabs={REFLECTIONS_SIDEBAR_TABS}
                                onSelect={handleSelect}
                                onSignOut={handleSignOut}
                            />
                        )}
                    >
                        {area === 'lessons' ? (
                            <LessonsPageBody
                                lessons={lessons}
                                assigned={assigned}
                            />
                        ) : (
                            <ReflectionsPageBody state={reflectionsState} />
                        )}
                    </Frame>
                ) : (
                    <LoginFlow
                        role={role}
                        hasAccepted={hasAccepted}
                        initialScreen={initialScreen}
                        initialNotice={hasLoggedOut ? 'logged-out' : initialNotice}
                        contactHref={contactHref}
                        onDone={handleLoginDone}
                    />
                )}
            </AreaStage>
        </div>
    );
};

AppFlow.propTypes = {
    /** The user's role: tutor (supervisor landing belongs to a later ticket). */
    role: PropTypes.oneOf(['tutor', 'supervisor', 'school-admin']),
    /** Whether agreements were previously accepted. */
    hasAccepted: PropTypes.bool,
    /** Whether the app starts in the signed-in state. */
    initialSignedIn: PropTypes.bool,
    /** Initial area when signed in. */
    initialArea: PropTypes.oneOf(['reflections', 'lessons']),
    /** Initial screen for LoginFlow. */
    initialScreen: PropTypes.oneOf(['login', 'before-you-start', 'demo']),
    /** Initial notice banner for LoginFlow. */
    initialNotice: PropTypes.oneOf(['none', 'logged-out', 'session-ended']),
    /** Contact help href on Log in. */
    contactHref: PropTypes.string,
    /** Called when login journey completes. */
    onDone: PropTypes.func,
    /** Account details for Sidebar. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Lessons catalog for LessonsPage and Sidebar badge derivation. */
    lessons: PropTypes.array,
    /** Assigned lessons for LessonsPage and Sidebar badge derivation. */
    assigned: PropTypes.array,
    /** State for ReflectionsPageBody ('owed' or 'caughtUp'). */
    reflectionsState: PropTypes.string,
    /** Inbox notification count for Sidebar. */
    inboxCount: PropTypes.number,
    /** Notifications bell click handler. */
    onInbox: PropTypes.func,
};

export default AppFlow;
