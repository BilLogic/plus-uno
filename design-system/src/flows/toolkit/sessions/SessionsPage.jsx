import React from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import { SESSIONS_DEFAULT_NOW, SESSIONS_PAGE, TUTOR } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../reflections/ReflectionsPage.jsx';
import SessionsList, { RANGES, VIEWS } from './SessionsList.jsx';

export { RANGES, SessionsList, VIEWS };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Overflow', 'Indicators', 'Navigation'];

/** Today's session, open as a tab under the Sessions row. */
export const SESSIONS_SIDEBAR_TABS = {
    sessions: [{ id: 'lincoln-middle-today', label: '3:30 pm · Ms. Whitaker', tooltip: 'Lincoln Middle' }],
};

/**
 * The tutor Sidebar on Sessions: the same rows as on Reflections, with
 * the Sessions row selected and today's session open as a tab under it.
 */
const SessionsSidebar = ({ onInbox }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="sessions"
        lessonsLeft={2}
        account={TUTOR}
        inboxCount={3}
        onInbox={onInbox}
        groups={REFLECTIONS_SIDEBAR_GROUPS}
        tabs={SESSIONS_SIDEBAR_TABS}
    />
);

SessionsSidebar.propTypes = {
    onInbox: PropTypes.func.isRequired,
};

/**
 * The body of the Sessions page (everything inside the Frame): Open to you,
 * then the Schedule.
 */
export const SessionsPageBody = ({ state = 'open', now, ...listProps }) => {
    const data = SESSIONS_PAGE[state];
    return (
        <Page title="Sessions">
            <SessionsList
                // A drawn state starts the list afresh: its range, search and Earlier group.
                key={state}
                open={data.open}
                mine={data.mine}
                earlier={data.earlier}
                all={data.all}
                // A state drawn on another day reads its own "now" unless one is given.
                now={now ?? data.now ?? SESSIONS_DEFAULT_NOW}
                {...listProps}
            />
        </Page>
    );
};

SessionsPageBody.propTypes = {
    /** Which drawn state the page opens in: `open` (board 1.1), `nothingOpen` (board 1.2), `earlier` (board 1.3) or `uploadStopped` (Fri, Nov 13, an upload stopped). */
    state: PropTypes.oneOf(Object.keys(SESSIONS_PAGE)),
    /** The fixed "now" (an ISO string or a Date): which row is today and when its Zoom opens. Defaults to the state's own day: Thu, Nov 19, or Fri, Nov 13 for `uploadStopped`. */
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    /** The Schedule's pill, `mine` or `all`. When omitted, the list manages its own. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called with the pill's key when the Schedule's pill changes. */
    onViewChange: PropTypes.func,
    /** The range Mine shows. When omitted, the list manages its own, from This week. */
    range: PropTypes.oneOf(RANGES.map((r) => r.key)),
    /** Called with the range's key when the tutor picks another in "Show:". */
    onRangeChange: PropTypes.func,
    /** The search over Mine. When omitted, the list manages its own. */
    search: PropTypes.string,
    /** Called with the search text on every edit. */
    onSearchChange: PropTypes.func,
    /** A fill-in's Take session: called with the row. */
    onTakeSession: PropTypes.func,
    /** A weekly slot's Sign up: called with the row. */
    onSignUp: PropTypes.func,
    /** Today's Open session, or a scheduled session's school name: called with the row. */
    onOpenSession: PropTypes.func,
    /** An earlier session's Start reflection, when its reflection is owed: called with the row. */
    onStartReflection: PropTypes.func,
    /** An earlier session's Upload, when its recording upload stopped: called with the row. */
    onUpload: PropTypes.func,
    /** A reflected session's read-only open: called with the row. */
    onOpenReflection: PropTypes.func,
};

/**
 * Toolkit › Sessions: what is open to the tutor and their own schedule, in
 * the Frame with the PLUS Sidebar. Everything is read from the Toolkit
 * fixtures in memory; a row's action reports its row through a callback, and
 * nothing opens yet.
 */
const SessionsPage = ({ onInbox = () => {}, ...bodyProps }) => (
    <Frame sidebarDocked sidebar={<SessionsSidebar onInbox={onInbox} />}>
        <SessionsPageBody {...bodyProps} />
    </Frame>
);

SessionsPage.propTypes = {
    ...SessionsPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default SessionsPage;
