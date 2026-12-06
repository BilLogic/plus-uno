import React from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { Frame, Page } from '@/templates';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../toolkit/reflections/ReflectionsPage.jsx';

import {
    DEFAULT_NOW,
    deriveDateLine,
    deriveGreeting,
    HOME_SESSION_DEFAULT,
    TUTOR,
} from './fixtures.js';
import TodayCard from './TodayCard.jsx';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Indicators', 'Navigation'];

/** The groups the tutor Sidebar draws on Home: shared with Reflections. */
export const HOME_SIDEBAR_GROUPS = REFLECTIONS_SIDEBAR_GROUPS;

/**
 * Sidebar as drawn for a tutor on Home: Home is active, Training and Toolkit
 * groups match Reflections, with account notification count.
 */
const HomeSidebar = ({
    onInbox,
    lessonsLeft = 3,
    modulesLeft,
    inboxCount = 3,
    account = TUTOR,
}) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="home"
        lessonsLeft={lessonsLeft}
        modulesLeft={modulesLeft}
        account={account}
        inboxCount={inboxCount}
        onInbox={onInbox}
        groups={HOME_SIDEBAR_GROUPS}
    />
);

HomeSidebar.propTypes = {
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    inboxCount: PropTypes.number,
    lessonsLeft: PropTypes.number,
    modulesLeft: PropTypes.number,
    onInbox: PropTypes.func,
};

/**
 * The inner body of the Home page (greeting, date line, and Today card).
 */
export const HomePageBody = ({
    now = DEFAULT_NOW,
    session = HOME_SESSION_DEFAULT,
    account = TUTOR,
    selectedSessionId,
    selectedSession,
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onSelectSession,
}) => {
    const greeting = deriveGreeting(now, account?.name);
    const dateLine = deriveDateLine(now);

    return (
        <Page
            header={(
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <h1 className="plus-template-page-title">{greeting}</h1>
                    <p style={{ margin: 0, font: 'var(--body-default)', color: 'var(--ds-text-subtle)' }}>
                        {dateLine}
                    </p>
                </div>
            )}
        >
            <TodayCard
                now={now}
                session={session}
                selectedSessionId={selectedSessionId}
                selectedSession={selectedSession}
                onOpenSession={onOpenSession}
                onJoinZoom={onJoinZoom}
                onBackToSession={onBackToSession}
                onSelectSession={onSelectSession}
            />
        </Page>
    );
};

HomePageBody.propTypes = {
    /** Fixed reference now (Date object or ISO string). */
    now: PropTypes.oneOfType([PropTypes.instanceOf(Date), PropTypes.string]),
    /** Session fixture object. */
    session: PropTypes.object,
    /** Tutor account details. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Controlled selected session object. */
    selectedSession: PropTypes.object,
    /** Controlled selected session ID on multi-session days. */
    selectedSessionId: PropTypes.string,
    /** Handlers for Today card actions. */
    onOpenSession: PropTypes.func,
    onJoinZoom: PropTypes.func,
    onBackToSession: PropTypes.func,
    onSelectSession: PropTypes.func,
};

/**
 * Home › Tutor: the tutor's home page inside the Frame with the PLUS Sidebar.
 * The greeting, date line, and the Today card (next session countdown, day timeline,
 * primary action, and Next 5 days).
 */
const HomePage = ({
    now = DEFAULT_NOW,
    session = HOME_SESSION_DEFAULT,
    account = TUTOR,
    selectedSessionId,
    selectedSession,
    lessonsLeft = 3,
    inboxCount = 3,
    onInbox = () => {},
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onSelectSession,
}) => (
    <Frame
        sidebarDocked
        sidebar={(
            <HomeSidebar
                onInbox={onInbox}
                account={account}
                lessonsLeft={lessonsLeft}
                inboxCount={inboxCount}
            />
        )}
    >
        <HomePageBody
            now={now}
            session={session}
            account={account}
            selectedSessionId={selectedSessionId}
            selectedSession={selectedSession}
            onOpenSession={onOpenSession}
            onJoinZoom={onJoinZoom}
            onBackToSession={onBackToSession}
            onSelectSession={onSelectSession}
        />
    </Frame>
);

HomePage.propTypes = {
    ...HomePageBody.propTypes,
    lessonsLeft: PropTypes.number,
    inboxCount: PropTypes.number,
    onInbox: PropTypes.func,
};

export default HomePage;
