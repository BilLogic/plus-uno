import React from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import {
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
    TUTOR,
} from './fixtures.js';
import TodayCard from './TodayCard.jsx';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Indicators', 'Navigation'];

/** The groups the tutor Sidebar draws on Home: Training (Clips) and Toolkit (Reflections, Feedback). */
export const HOME_SIDEBAR_GROUPS = [
    { id: 'training', items: [{ id: 'clips', text: 'Clips', icon: 'circle-play' }] },
    {
        id: 'toolkit',
        items: [
            { id: 'toolkit-reflections', text: 'Reflections', icon: 'file-lines' },
            { id: 'feedback', text: 'Feedback', icon: 'message', count: 2, countLabel: '2 unseen feedback items' },
        ],
    },
];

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
 * Derives time-of-day greeting (e.g. 'Good afternoon, Jordan').
 */
function deriveGreeting(now, name) {
    const firstName = name?.split(' ')[0] || 'Jordan';
    const d = typeof now === 'string' ? new Date(now) : now instanceof Date ? now : new Date();
    const hour = d.getHours();
    if (hour < 12) return `Good morning, ${firstName}`;
    if (hour < 17) return `Good afternoon, ${firstName}`;
    return `Good evening, ${firstName}`;
}

/**
 * The inner body of the Home page (greeting, date line, and Today card).
 */
export const HomePageBody = ({
    now = DEFAULT_NOW,
    session = HOME_SESSION_DEFAULT,
    account = TUTOR,
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onBackToToday,
    onSelectSession,
}) => {
    const greeting = deriveGreeting(now, account?.name);
    const dateLine = session.dateLabel || 'Thursday, Nov 19';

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
                onOpenSession={onOpenSession}
                onJoinZoom={onJoinZoom}
                onBackToSession={onBackToSession}
                onBackToToday={onBackToToday}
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
    /** Handlers for Today card actions. */
    onOpenSession: PropTypes.func,
    onJoinZoom: PropTypes.func,
    onBackToSession: PropTypes.func,
    onBackToToday: PropTypes.func,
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
    lessonsLeft = 3,
    inboxCount = 3,
    onInbox = () => {},
    onOpenSession,
    onJoinZoom,
    onBackToSession,
    onBackToToday,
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
            onOpenSession={onOpenSession}
            onJoinZoom={onJoinZoom}
            onBackToSession={onBackToSession}
            onBackToToday={onBackToToday}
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
