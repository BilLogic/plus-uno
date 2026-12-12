import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import { SESSIONS_DEFAULT_NOW, SESSIONS_PAGE, TUTOR, takenFillIn } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../reflections/ReflectionsPage.jsx';
import SessionsList, { RANGES, VIEWS, actionLabel } from './SessionsList.jsx';
import TakeFillInFlag, { TAKE_FILL_IN_FLAGS } from './TakeFillInFlag.jsx';

export { RANGES, SessionsList, TakeFillInFlag, VIEWS };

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

const pad = (n) => String(n).padStart(2, '0');

/** The Monday of a day's week, as `YYYY-MM-DD`: two days in one week share it. */
const mondayOf = (day) => {
    const [y, m, d] = day.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * Mine with the fill-ins the tutor took: each lands, tagged Fill-in, in every
 * range's week that holds a session of the same week. The list orders each
 * week's rows itself.
 */
const withTaken = (mine, taken) => {
    if (!taken.length) return mine;
    return Object.fromEntries(Object.entries(mine).map(([range, weeks]) => [range, weeks.map((week) => {
        const mondays = new Set(week.rows.map((row) => mondayOf(row.day)));
        const landing = taken.filter((row) => mondays.has(mondayOf(row.day)));
        return landing.length ? { ...week, rows: [...week.rows, ...landing] } : week;
    })]));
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

/**
 * The page's sessions with what the tutor took. Take session goes straight
 * through: the fill-in leaves Open to you, lands in Mine tagged Fill-in and
 * reads "You took this" in All sessions, and a Flag offers Undo. A fill-in
 * another tutor took first (`alreadyTaken`) leaves Open to you with a warning
 * Flag and lands nowhere.
 *
 * Focus follows the result: after a take it lands on Undo; after Undo, on the
 * row's Take session again; after a fill-in was taken first, or when the
 * tutor closes a Flag, on the action of the row now in its place.
 */
const SessionsPageContent = ({ state, now, onTakeSession, ...listProps }) => {
    const data = SESSIONS_PAGE[state];
    const [taken, setTaken] = useState([]);
    const [gone, setGone] = useState([]);
    // `next` is the open row now in the taken one's place; `from` the table its Take session was pressed in.
    const [flag, setFlag] = useState({ result: null, session: null, next: null, from: null });
    const pageRef = useRef(null);
    const focusAfterRender = useRef(null);

    useEffect(() => {
        const focus = focusAfterRender.current;
        focusAfterRender.current = null;
        focus?.();
    });

    const byTestId = (testId) => pageRef.current?.querySelector(`[data-testid="${testId}"]`);
    // A Flag's button by its name: Undo by its text, the × by its label.
    const flagButton = (name) => [...(byTestId(TAKE_FILL_IN_FLAGS)?.querySelectorAll('button') ?? [])]
        .find((button) => (button.getAttribute('aria-label') ?? button.textContent) === name);
    const focusInPlace = (next, ...fallbacks) => focusFirst(
        buttonNamed(byTestId('sessions-open'), next && actionLabel(next)),
        byTestId('sessions-open')?.querySelector('tbody button'),
        ...fallbacks,
    );

    const byId = new Map([...data.all, ...data.open].map((row) => [row.id, row]));
    const open = data.open.filter((row) => !taken.includes(row.id) && !gone.includes(row.id));
    const all = data.all.map((row) => (taken.includes(row.id) ? { ...row, kind: 'took' } : row));
    const mine = withTaken(data.mine, taken.map((id) => takenFillIn(byId.get(id))));

    const take = (row) => {
        onTakeSession?.(row);
        const at = open.findIndex((r) => r.id === row.id);
        const next = at < 0 ? null : (open[at + 1] ?? open[at - 1] ?? null);
        const from = document.activeElement?.closest?.('[data-testid^="sessions-"]')?.dataset.testid ?? 'sessions-open';
        if (row.alreadyTaken) {
            setGone((ids) => (ids.includes(row.id) ? ids : [...ids, row.id]));
            setFlag({ result: 'takenFirst', session: row, next, from });
            focusAfterRender.current = () => focusInPlace(next, flagButton('Dismiss flag'));
            return;
        }
        setTaken((ids) => (ids.includes(row.id) ? ids : [...ids, row.id]));
        setFlag({ result: 'taken', session: row, next, from });
        focusAfterRender.current = () => focusFirst(flagButton('Undo'));
    };

    const undo = () => {
        const { session, from } = flag;
        setTaken((ids) => ids.filter((id) => id !== session.id));
        setFlag((current) => ({ ...current, result: null }));
        focusAfterRender.current = () => focusFirst(
            buttonNamed(byTestId(from), actionLabel(session)),
            buttonNamed(pageRef.current, actionLabel(session)),
        );
    };

    const dismiss = () => {
        const hadFocus = byTestId(TAKE_FILL_IN_FLAGS)?.contains(document.activeElement);
        setFlag((current) => ({ ...current, result: null }));
        // A Flag that times out never holds focus; one closed by its × hands it to the row in its place.
        if (hadFocus) focusAfterRender.current = () => focusInPlace(flag.next, pageRef.current?.querySelector('button'));
    };

    return (
        <div ref={pageRef} style={{ display: 'contents' }}>
            <TakeFillInFlag result={flag.result} session={flag.session} onUndo={undo} onDismiss={dismiss} />
            <SessionsList
                open={open}
                mine={mine}
                earlier={data.earlier}
                all={all}
                // A state drawn on another day reads its own "now" unless one is given.
                now={now ?? data.now ?? SESSIONS_DEFAULT_NOW}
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
};

/**
 * The body of the Sessions page (everything inside the Frame): Open to you,
 * then the Schedule, and the Flag a take leaves top right.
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
    /** A fill-in's Take session: called with the row. The page takes it itself and shows the result. */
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
