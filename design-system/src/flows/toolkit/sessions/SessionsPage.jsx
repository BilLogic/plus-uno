import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, PageHeader, Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import { SESSIONS_DEFAULT_NOW, SESSIONS_PAGE, TODAY_SESSION_TAB, TUTOR, slotDays } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../reflections/ReflectionsPage.jsx';
import SessionsList, {
    FORMATS, OPEN_TITLE, RANGES, VIEWS, actionLabel, useControllable,
} from './SessionsList.jsx';
import CalendarSyncModal from './CalendarSyncModal.jsx';
import CallOffModal from './CallOffModal.jsx';
import { callOffShape } from './callOff.js';
import { moreLabel } from './CallOffMenu.jsx';
import SignUpModal from './SignUpModal.jsx';
import TakeFillInFlag, { TAKE_FILL_IN_FLAGS } from './TakeFillInFlag.jsx';
import useSessionsSession from './useSessionsSession.js';
import { mondayOf } from './slotDates.js';
import { weekOfNow } from './weekGrid.js';

export {
    CalendarSyncModal, CallOffModal, FORMATS, RANGES, SessionsList, SignUpModal, TakeFillInFlag, VIEWS, useSessionsSession,
};

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Search', 'Empty', 'Overflow', 'Indicators', 'Navigation', 'Notifications', 'Common actions', 'Forms'];

export { TODAY_SESSION_TAB };

/** Today's session on Fri, Nov 13, the day `uploadStopped` is drawn on. */
const NOV_13_SESSION_TAB = { id: 'westview-today', label: '2:15 PM · Mr. Okafor', tooltip: 'Westview K-8' };

/** The session tabs the Open tabs board draws: today's, and Monday's session the tutor opened. */
export const OPEN_SESSION_TABS = [
    TODAY_SESSION_TAB,
    { id: 'westview-mon-nov-23', label: 'Mon · Mr. Okafor', tooltip: 'Westview K-8' },
];

/** The session tab open from sign-in on the day a drawn state is drawn on. */
export const todaysSessionTabs = (state = 'open') => [state === 'uploadStopped' ? NOV_13_SESSION_TAB : TODAY_SESSION_TAB];

/** How many reflections an Earlier group owes, which the Sidebar's Reflections row counts. */
export const owedReflectionsOf = (earlier) => earlier.rows.filter((row) => row.reflection === 'owed').length;

/** The Reflections row count's name: "1 reflection to file", "2 reflections to file". */
export const owedReflectionsLabel = (count) => (count === 1 ? '1 reflection to file' : `${count} reflections to file`);

/** Today's session, open as a tab under the Sessions row. */
export const SESSIONS_SIDEBAR_TABS = {
    sessions: [TODAY_SESSION_TAB],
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

/**
 * Where the page draws its Modal, from the page that owns the Frame: `host`,
 * the layer over the whole Frame, and `setCovered`, which makes the Frame
 * behind it inert and hidden from assistive tech while the Modal is open.
 * Without it (the body alone), the Modal draws in place over the page body.
 */
export const SessionsOverlay = createContext(null);

/** The table each `from` names: Open to you, or the Schedule that holds All sessions and the Calendar. */
const TABLE_OF = { open: 'sessions-open', all: 'sessions-schedule', calendar: 'sessions-schedule' };

/**
 * The page's sessions with what the tutor took and signed up for, held by
 * `useSessionsSession`. Take session goes straight through: the fill-in
 * leaves Open to you, lands in Mine tagged Fill-in and reads "You took this"
 * in All sessions, and its own Flag, with a countdown, offers Undo. A fill-in
 * another tutor took first (`alreadyTaken`) leaves Open to you and All
 * sessions with a warning Flag and lands nowhere.
 *
 * Sign up on a weekly slot opens its Modal. Not now or Close changes nothing.
 * Its primary Button signs the tutor up: the slot leaves Open to you, reads
 * "You signed up" in All sessions, its sessions land in Mine tagged New, and
 * its own Flag offers View in schedule, which shows Mine over the Semester,
 * and Add to calendar, which reports the slot. A slot that filled while the
 * tutor decided (`alreadyFull`) turns the same Modal into its filled state;
 * however it then closes, the slot leaves Open to you and reads "Weekly ·
 * Full" in All sessions.
 *
 * Focus follows the result, in the table the tutor acted in: after a take it
 * lands on that Flag's Undo, and after a sign-up on its View in schedule;
 * after Undo, on the row's Take session again; after a fill-in was taken
 * first, a slot found full, or when the tutor closes a Flag, on the action of
 * the row now in its place; after View in schedule, on the first new session.
 * Every chain ends on the Open to you title, outside the Flags, so focus
 * never rests on a Flag that is leaving or a row that is gone. Take session
 * and Sign up in the Calendar do what they do in the lists, and focus comes
 * back to the Calendar the same way.
 *
 * Call off this session or Ask for a swap in a row's More actions opens the
 * call-off Modal on that choice. Keep session, Close or Escape sends nothing;
 * its primary Button, with a reason, sends the call-off at "now": its Flag
 * joins the stack, the row's status shows it, and the menu keeps only
 * Withdraw call-off, which restores the row and takes the Flag away. Focus
 * goes back to the row's More actions each time.
 */
const SessionsPageContent = ({
    state, session, now, onAddToCalendar,
    view: viewProp, onViewChange, range: rangeProp, onRangeChange,
    format: formatProp, defaultFormat = 'calendar', onFormatChange, week: weekProp, onWeekChange,
    openCalendarSync, syncOpen, ...listProps
}) => {
    // A state drawn on another day reads its own "now" unless one is given.
    const pageNow = now ?? SESSIONS_PAGE[state].now ?? SESSIONS_DEFAULT_NOW;
    // Held here as well as in the list, so View in schedule can turn the Schedule to the new sessions.
    const [view, setView] = useControllable(viewProp, VIEWS[0].key, onViewChange);
    const [range, setRange] = useControllable(rangeProp, RANGES[0].key, onRangeChange);
    const [format, setFormat] = useControllable(formatProp, defaultFormat, onFormatChange);
    const [week, setWeek] = useControllable(weekProp, weekOfNow(pageNow), onWeekChange);
    // The weekly slot whose Modal is open, or closing: `{ row, from, filled, open }`.
    const [signing, setSigning] = useState(null);
    // The session whose call-off Modal is open, or closing: `{ row, mode, open }`.
    const [callingOff, setCallingOff] = useState(null);
    const overlay = useContext(SessionsOverlay);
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
    // A button in the Flag with this id, by its name: an action by its text, the × by its label.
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

    // The Modal covers the page while it is open: everything behind it is inert, the whole Frame when the page owns one.
    const showSignUp = (next) => {
        setSigning(next);
        overlay?.setCovered(Boolean(next.open));
    };
    const showCallOff = (next) => {
        setCallingOff(next);
        overlay?.setCovered(Boolean(next.open));
    };

    // A row's More actions in the Schedule, where focus goes back after the call-off Modal or Withdraw.
    const focusMore = (row) => () => focusFirst(buttonNamed(byTestId(TABLE_OF.all), moreLabel(row)), openTitle());

    const openCallOff = (row, mode) => showCallOff({ row, mode, open: true });

    // Keep session, Close or Escape: nothing is sent.
    const closeCallOff = () => {
        if (!callingOff?.open) return;
        focusAfterRender.current = focusMore(callingOff.row);
        showCallOff({ ...callingOff, open: false });
    };

    const sendCallOff = ({ mode, reason }) => {
        if (!callingOff?.open) return;
        session.callOff(callingOff.row, { mode, reason, at: pageNow });
        focusAfterRender.current = focusMore(callingOff.row);
        showCallOff({ ...callingOff, open: false });
    };

    const withdrawCallOff = (row) => {
        session.withdraw(row);
        focusAfterRender.current = focusMore(row);
    };

    const openSignUp = (row, { from = 'open' } = {}) => showSignUp({ row, from, filled: false, open: true, opener: document.activeElement });

    // Not now, Close, Escape, or See other slots. Focus goes back to the row's Sign up once the page is live
    // again; a slot found full has left Open to you by then, so focus goes to the row now in its place.
    const closeSignUp = () => {
        if (!signing?.open) return;
        if (signing.filled) {
            const { next } = session.markFull(signing.row, { from: signing.from });
            focusAfterRender.current = () => focusInPlace(next, signing.from);
        } else {
            const { opener, from } = signing;
            focusAfterRender.current = () => focusFirst(opener?.isConnected ? opener : null, byTestId(TABLE_OF[from])?.querySelector('tbody button'), openTitle());
        }
        showSignUp({ ...signing, open: false });
    };

    const confirmSignUp = () => {
        if (!signing?.open) return;
        const { row, from } = signing;
        const { id, result } = session.signUp(row, { from });
        if (result === 'filled') {
            showSignUp({ ...signing, filled: true });
            return;
        }
        showSignUp({ ...signing, open: false });
        focusAfterRender.current = () => focusFirst(flagButton(id, 'View in schedule'), openTitle());
    };

    // View in schedule opens Mine on the Calendar at the slot's first week, the list's range on the Semester, and lands on that slot's first new session.
    const viewInSchedule = (flagId) => {
        const flag = session.dismiss(flagId);
        if (!flag) return;
        setView('mine');
        setRange('semester');
        setFormat('calendar');
        setWeek(mondayOf(slotDays(flag.session)[0]));
        focusAfterRender.current = () => {
            const schedule = byTestId(TABLE_OF.all);
            const first = [...(schedule?.querySelectorAll('[data-block-kind="new"]') ?? [])]
                .find((block) => block.dataset.rowId === flag.session.id);
            return focusFirst(first?.querySelector('button'), openTitle());
        };
    };

    // Add to calendar hands the slot to the host and opens the Calendar sync Modal.
    const addToCalendar = (flagId) => {
        const flag = session.flags.find((f) => f.id === flagId);
        if (flag) onAddToCalendar?.(flag.session);
        const opener = flagButton(flagId, 'Add to calendar') || document.activeElement;
        openCalendarSync?.(opener);
    };

    const modal = (
        <SignUpModal
            slot={signing?.row}
            show={Boolean(signing?.open)}
            filled={Boolean(signing?.filled)}
            week={session.week}
            onClose={closeSignUp}
            onSignUp={confirmSignUp}
            onSeeOtherSlots={closeSignUp}
        />
    );
    const callOffModal = (
        <CallOffModal
            session={callingOff?.row}
            show={Boolean(callingOff?.open)}
            mode={callingOff?.mode}
            now={pageNow}
            onClose={closeCallOff}
            onSend={sendCallOff}
        />
    );
    const covered = Boolean(signing?.open || callingOff?.open || syncOpen);

    return (
        <div ref={pageRef} style={{ display: 'contents' }}>
            <div inert={covered || undefined} aria-hidden={covered || undefined} style={{ display: 'contents' }}>
                <TakeFillInFlag
                    results={session.flags}
                    onUndo={undo}
                    onSeeOpen={seeOpen}
                    onViewInSchedule={viewInSchedule}
                    onAddToCalendar={addToCalendar}
                    onDismiss={dismiss}
                />
                <SessionsList
                    open={session.open}
                    mine={session.mine}
                    earlier={session.earlier ?? SESSIONS_PAGE[state].earlier}
                    all={session.all}
                    now={pageNow}
                    view={view}
                    onViewChange={setView}
                    range={range}
                    onRangeChange={setRange}
                    format={format}
                    onFormatChange={setFormat}
                    week={week}
                    onWeekChange={setWeek}
                    onTakeSession={take}
                    onSignUp={openSignUp}
                    callOffs={session.callOffs}
                    onCallOff={openCallOff}
                    onWithdrawCallOff={withdrawCallOff}
                    {...listProps}
                />
            </div>
            {overlay?.host ? createPortal(modal, overlay.host) : modal}
            {overlay?.host ? createPortal(callOffModal, overlay.host) : callOffModal}
        </div>
    );
};

SessionsPageContent.propTypes = {
    state: PropTypes.oneOf(Object.keys(SESSIONS_PAGE)).isRequired,
    session: PropTypes.object.isRequired,
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    onAddToCalendar: PropTypes.func,
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    onViewChange: PropTypes.func,
    range: PropTypes.oneOf(RANGES.map((r) => r.key)),
    onRangeChange: PropTypes.func,
    format: PropTypes.oneOf(FORMATS.map((f) => f.key)),
    defaultFormat: PropTypes.oneOf(FORMATS.map((f) => f.key)),
    onFormatChange: PropTypes.func,
    week: PropTypes.string,
    onWeekChange: PropTypes.func,
};

/** The page's own session, when no host holds one: a drawn state starts it afresh. */
const OwnSessionsPageContent = ({
    state, onTakeSession, onUndoTake, onSignUp, onSlotFilled, onCallOff, onWithdrawCallOff, callOffs, ...props
}) => {
    const session = useSessionsSession(SESSIONS_PAGE[state], {
        onTakeSession, onUndoTake, onSignUp, onSlotFilled, onCallOff, onWithdrawCallOff, callOffs,
    });
    return <SessionsPageContent state={state} session={session} {...props} />;
};

OwnSessionsPageContent.propTypes = {
    state: PropTypes.oneOf(Object.keys(SESSIONS_PAGE)).isRequired,
    onTakeSession: PropTypes.func,
    onUndoTake: PropTypes.func,
    onSignUp: PropTypes.func,
    onSlotFilled: PropTypes.func,
    onCallOff: PropTypes.func,
    onWithdrawCallOff: PropTypes.func,
    callOffs: PropTypes.objectOf(callOffShape),
};

/**
 * The body of the Sessions page (everything inside the Frame): Open to you,
 * then the Schedule, and the Flags each take leaves top right.
 */
export const SessionsPageBody = ({
    state = 'open',
    session,
    calendarFeedHref = 'https://app.example.edu/calendar/feed/sample-token.ics',
    calendarHelpHref = 'https://help.example.edu/calendar-sync',
    calendarSync,
    ...props
}) => {
    const [syncOpen, setSyncOpen] = useState(false);
    const [syncOpener, setSyncOpener] = useState(null);
    const headerActionRef = useRef(null);
    const overlay = useContext(SessionsOverlay);

    const getHeaderButton = () => headerActionRef.current?.querySelector('button') || document.querySelector('.plus-page-header-actions button');

    const openSync = (opener) => {
        setSyncOpener(opener ?? getHeaderButton());
        setSyncOpen(true);
        overlay?.setCovered(true);
    };

    const closeSync = () => {
        setSyncOpen(false);
        overlay?.setCovered(false);
        requestAnimationFrame(() => {
            if (syncOpener?.isConnected) {
                syncOpener.focus();
            } else {
                getHeaderButton()?.focus();
            }
        });
    };

    const syncModal = (
        <CalendarSyncModal
            isOpen={syncOpen}
            feedHref={calendarFeedHref}
            helpHref={calendarHelpHref}
            onClose={closeSync}
            {...calendarSync}
        />
    );

    const contentProps = {
        ...props,
        calendarFeedHref,
        calendarHelpHref,
        calendarSync,
        openCalendarSync: openSync,
        syncOpen,
    };

    return (
        <Page
            header={(
                <PageHeader
                    title="Sessions"
                    actions={(
                        <div ref={headerActionRef} style={{ display: 'contents' }}>
                            <Button
                                iconBefore="calendar"
                                text="Calendar sync"
                                appearance="default"
                                onClick={(e) => openSync(e.currentTarget)}
                            />
                        </div>
                    )}
                />
            )}
        >
            {/* A drawn state starts the page afresh: what was taken, the range, search and Earlier group. A host's session outlives the page. */}
            <div inert={syncOpen || undefined} aria-hidden={syncOpen || undefined} style={{ display: 'contents' }}>
                {session
                    ? <SessionsPageContent key={state} state={state} session={session} {...contentProps} />
                    : <OwnSessionsPageContent key={state} state={state} {...contentProps} />}
            </div>
            {overlay?.host ? createPortal(syncModal, overlay.host) : syncModal}
        </Page>
    );
};

SessionsPageBody.propTypes = {
    /**
     * The page's session from `useSessionsSession`, when a host holds it, as the app does so that what was taken,
     * signed up for and called off outlives a move to another area or a drill into a reflection. The host then
     * hears the take, sign-up and call-off callbacks through its own hook. When omitted, the page holds its own.
     */
    session: PropTypes.object,
    /** Which drawn state the page opens in: `open` (seven sessions open to the tutor), `nothingOpen` (nothing open), `earlier` (the last two weeks under Earlier, a reflection owed), `uploadStopped` (Fri, Nov 13, an upload stopped), `takenFirst` (another tutor already took the Lincoln Middle fill-in), `slotFilled` (the Westview K-8 Tuesdays fill while the tutor decides), `busyWeek` (nine sessions in the week of Dec 7) or `mostInAWeek` (23 sessions in the week of Dec 14). */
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
    /** The Schedule's format, `list` or `calendar`. When omitted, the page manages its own, from `defaultFormat`; View in schedule turns it to Calendar. */
    format: PropTypes.oneOf(FORMATS.map((f) => f.key)),
    /** The format the page opens in when it manages its own: `calendar`, as the board draws the Schedule, or `list`. */
    defaultFormat: PropTypes.oneOf(FORMATS.map((f) => f.key)),
    /** Called with the format's key when the tutor picks another, or View in schedule turns it to Calendar. */
    onFormatChange: PropTypes.func,
    /** The week the Calendar shows, by its Monday (`YYYY-MM-DD`). When omitted, the page manages its own, from the week `now` falls in. */
    week: PropTypes.string,
    /** Called with the new week's Monday on Today, Previous week, Next week and View in schedule. */
    onWeekChange: PropTypes.func,
    /** A fill-in's Take session: called with the row and where it was pressed, `{ from }`: `open`, `all` or `calendar`. The page takes it itself and shows the result. */
    onTakeSession: PropTypes.func,
    /** Undo on a taken Flag: called with the fill-in given back and where it was taken, `{ from }`: `open`, `all` or `calendar`. */
    onUndoTake: PropTypes.func,
    /** A weekly slot's sign-up, once the tutor is signed up from its Modal's primary Button: called with the slot and where its Sign up was pressed, `{ from }`: `open`, `all` or `calendar`. The page signs the tutor up itself and shows the result. Not called when the slot filled meanwhile. */
    onSignUp: PropTypes.func,
    /** A weekly slot found full when the tutor pressed its Modal's primary Button: called with the slot and the table, `{ from }`. No one is signed up; the Modal says the slot just filled. */
    onSlotFilled: PropTypes.func,
    /** Add to calendar on the signed-up Flag: called with the slot. The page adds nothing to a calendar itself, and the Flag stays. */
    onAddToCalendar: PropTypes.func,
    /** A call-off sent from its Modal: called with the session and `{ mode, reason, late }`, where `mode` is `calloff` or `swap` and `late` says it is under 12 hours before the session. The page shows the result itself. */
    onCallOff: PropTypes.func,
    /** Withdraw call-off in a row's More actions: called with the session. The page restores the row itself. */
    onWithdrawCallOff: PropTypes.func,
    /** The calendar feed link (HTTPS). */
    calendarFeedHref: PropTypes.string,
    /** The Help article link (HTTPS). */
    calendarHelpHref: PropTypes.string,
    /** Injectable handlers and overrides for the Calendar sync modal. */
    calendarSync: PropTypes.shape({
        copy: PropTypes.func,
        copyText: PropTypes.func,
        openApple: PropTypes.func,
        openWebcal: PropTypes.func,
        onCopyLink: PropTypes.func,
        onOpenApple: PropTypes.func,
        alertMs: PropTypes.number,
        handoffMs: PropTypes.number,
    }),
    /**
     * The call-offs the host holds, by session id: each `{ mode, reason, sentAt, decision? }`, `sentAt` when it was sent
     * and `decision` the supervisor's, `{ outcome: 'excused' | 'unexcused', at }`. Read on every render, so a decision
     * recorded after the page opens shows in its row; those sent this visit join them, and the host's record wins.
     */
    callOffs: PropTypes.objectOf(callOffShape),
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
 * fixtures in memory. Take session takes a fill-in in place, with Undo,
 * Sign up signs the tutor up for a weekly slot from its Modal, and a
 * scheduled session's More actions calls it off or asks for a swap from the
 * call-off Modal, with Withdraw call-off after; every other row action
 * reports its row through a callback, and nothing opens yet.
 */
const SessionsPage = ({ onInbox = () => {}, ...bodyProps }) => {
    const [host, setHost] = useState(null);
    const [covered, setCovered] = useState(false);
    return (
        <div style={{ position: 'relative', blockSize: '100%' }}>
            {/* The sign-up or call-off Modal covers the whole Frame: the Sidebar and page behind it are inert and hidden from assistive tech. */}
            <div inert={covered || undefined} aria-hidden={covered || undefined} style={{ blockSize: '100%' }}>
                <SessionsOverlay.Provider value={{ host, setCovered }}>
                    <Frame sidebarDocked sidebar={<SessionsSidebar onInbox={onInbox} />}>
                        <SessionsPageBody {...bodyProps} />
                    </Frame>
                </SessionsOverlay.Provider>
            </div>
            <div ref={setHost} />
        </div>
    );
};

SessionsPage.propTypes = {
    ...SessionsPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default SessionsPage;
