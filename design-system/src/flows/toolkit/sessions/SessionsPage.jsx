import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import { SESSIONS_DEFAULT_NOW, SESSIONS_PAGE, TUTOR } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../reflections/ReflectionsPage.jsx';
import SessionsList, { OPEN_TITLE, RANGES, VIEWS, actionLabel } from './SessionsList.jsx';
import TakeFillInFlag, { TAKE_FILL_IN_FLAGS } from './TakeFillInFlag.jsx';
import useSessionsSession from './useSessionsSession.js';

export { RANGES, SessionsList, TakeFillInFlag, VIEWS, useSessionsSession };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Overflow', 'Indicators', 'Navigation', 'Notifications'];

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

/** The button with this accessible name in `scope`, if it is drawn. */
const buttonNamed = (scope, name) => (name && scope
    ? [...scope.querySelectorAll('button[aria-label]')].find((button) => button.getAttribute('aria-label') === name)
    : null);

/** Focus the first element that is drawn; true when one took focus. */
const focusFirst = (...elements) => {
    const element = elements.find(Boolean);
    element?.focus();
    return Boolean(element);
};

/** The table each `from` names: Open to you, or the Schedule that holds All sessions. */
const TABLE_OF = { open: 'sessions-open', all: 'sessions-schedule' };

/**
 * The page's sessions with what the tutor took, held by `useSessionsSession`.
 * Take session goes straight through: the fill-in leaves Open to you, lands
 * in Mine tagged Fill-in and reads "You took this" in All sessions, and its
 * own Flag, with a countdown, offers Undo. A fill-in another tutor took first
 * (`alreadyTaken`) leaves Open to you and All sessions with a warning Flag
 * and lands nowhere.
 *
 * Focus follows the result, in the table the tutor acted in: after a take it
 * lands on that Flag's Undo; after Undo, on the row's Take session again;
 * after a fill-in was taken first, or when the tutor closes a Flag, on the
 * action of the row now in its place. Every chain ends on the Open to you
 * title, outside the Flags, so focus never rests on a Flag that is leaving.
 */
const SessionsPageContent = ({ state, now, onTakeSession, onUndoTake, ...listProps }) => {
    const session = useSessionsSession(SESSIONS_PAGE[state], { onTakeSession, onUndoTake });
    const pageRef = useRef(null);
    const focusAfterRender = useRef(null);

    useEffect(() => {
        const focus = focusAfterRender.current;
        focusAfterRender.current = null;
        focus?.();
    });

    const byTestId = (testId) => pageRef.current?.querySelector(`[data-testid="${testId}"]`);
    const flags = () => byTestId(TAKE_FILL_IN_FLAGS);
    // The last place focus goes: the Open to you title, which stays whatever the Flags do.
    const openTitle = () => byTestId(OPEN_TITLE);
    // A button in the Flag with this id, by its name: Undo by its text, the × by its label.
    const flagButton = (flagId, name) => [...(flags()?.querySelector(`[id="${flagId}"]`)?.querySelectorAll('button') ?? [])]
        .find((button) => (button.getAttribute('aria-label') ?? button.textContent) === name);
    // The action of the row now in a taken one's place, in the table it was taken from.
    const focusInPlace = (next, from) => {
        const table = byTestId(TABLE_OF[from] ?? TABLE_OF.open);
        return focusFirst(
            buttonNamed(table, next && actionLabel(next)),
            table?.querySelector('tbody button'),
            openTitle(),
        );
    };

    const take = (row, { from = 'open' } = {}) => {
        const { id, result, next } = session.take(row, { from });
        focusAfterRender.current = result === 'taken'
            ? () => focusFirst(flagButton(id, 'Undo'), openTitle())
            : () => focusInPlace(next, from);
    };

    const undo = (flagId) => {
        const flag = session.undo(flagId);
        if (!flag) return;
        focusAfterRender.current = () => focusFirst(
            buttonNamed(byTestId(TABLE_OF[flag.from]), actionLabel(flag.session)),
            buttonNamed(byTestId(TABLE_OF.open), actionLabel(flag.session)),
            openTitle(),
        );
    };

    const dismiss = (flagId) => {
        const hadFocus = flags()?.querySelector(`[id="${flagId}"]`)?.contains(document.activeElement);
        const flag = session.dismiss(flagId);
        // A Flag that times out never holds focus; one closed by its × hands it to the row in its place.
        if (hadFocus && flag) focusAfterRender.current = () => focusInPlace(flag.next, flag.from);
    };

    // See Open to you closes the warning and lands on the first fill-in still open, or on the Open to you title.
    const seeOpen = (flagId) => {
        if (!session.dismiss(flagId)) return;
        focusAfterRender.current = () => focusFirst(byTestId(TABLE_OF.open)?.querySelector('tbody button'), openTitle());
    };

    return (
        <div ref={pageRef} style={{ display: 'contents' }}>
            <TakeFillInFlag results={session.flags} onUndo={undo} onSeeOpen={seeOpen} onDismiss={dismiss} />
            <SessionsList
                open={session.open}
                mine={session.mine}
                earlier={SESSIONS_PAGE[state].earlier}
                all={session.all}
                // A state drawn on another day reads its own "now" unless one is given.
                now={now ?? SESSIONS_PAGE[state].now ?? SESSIONS_DEFAULT_NOW}
                onTakeSession={take}
                {...listProps}
            />
        </div>
    );
};

SessionsPageContent.propTypes = {
    state: PropTypes.oneOf(Object.keys(SESSIONS_PAGE)).isRequired,
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    onTakeSession: PropTypes.func,
    onUndoTake: PropTypes.func,
};

/**
 * The body of the Sessions page (everything inside the Frame): Open to you,
 * then the Schedule, and the Flags each take leaves top right.
 */
export const SessionsPageBody = ({ state = 'open', ...props }) => (
    <Page title="Sessions">
        {/* A drawn state starts the page afresh: what was taken, the range, search and Earlier group. */}
        <SessionsPageContent key={state} state={state} {...props} />
    </Page>
);

SessionsPageBody.propTypes = {
    /** Which drawn state the page opens in: `open` (board 1.1), `nothingOpen` (board 1.2), `earlier` (board 1.3), `uploadStopped` (Fri, Nov 13, an upload stopped) or `takenFirst` (another tutor already took the Lincoln Middle fill-in). */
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
    /** A fill-in's Take session: called with the row and the table it was pressed in, `{ from }`: `open` or `all`. The page takes it itself and shows the result. */
    onTakeSession: PropTypes.func,
    /** Undo on a taken Flag: called with the fill-in given back and the table it was taken from, `{ from }`: `open` or `all`. */
    onUndoTake: PropTypes.func,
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
 * fixtures in memory. Take session takes a fill-in in place, with Undo;
 * every other row action reports its row through a callback, and nothing
 * opens yet.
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
