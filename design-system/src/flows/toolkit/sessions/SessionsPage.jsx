import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, PageHeader, Sidebar, Frame, Page } from '@/components';
import { borrowFocus } from '@/lib/focusable';

import { FrameOverlayHost, OverFrame } from '../../shared/FrameOverlay.jsx';
import { SESSIONS_DEFAULT_NOW, SESSIONS_PAGE, TODAY_SESSION_TAB, TUTOR, slotDays } from '../fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../reflections/ReflectionsPage.jsx';
import SessionsTable, {
    FORMATS, OPEN_TITLE, RANGES, VIEWS, actionLabel, useControllable,
} from './SessionsTable.jsx';
import CalendarSyncModal from './CalendarSyncModal.jsx';
import CallOffModal from './CallOffModal.jsx';
import LeaveSlotModal from './LeaveSlotModal.jsx';
import { callOffShape, canCallOff } from './callOff.js';
import { moreLabel } from './CallOffMenu.jsx';
import SignUpModal from './SignUpModal.jsx';
import FillInFlag, { TAKE_FILL_IN_FLAGS } from './FillInFlag.jsx';
import useSessionsSession from './useSessionsSession.js';
import { mondayOf } from './slotDates.js';
import { weekOfNow } from './weekGrid.js';

export {
    CalendarSyncModal, CallOffModal, LeaveSlotModal, FORMATS, RANGES, SessionsTable, SessionsTable as SessionsList, SignUpModal, FillInFlag, FillInFlag as TakeFillInFlag, VIEWS, useSessionsSession,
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

/** What names a session in a table or the Calendar: its row's date, or its block. No control, so pressing again does nothing. */
const placesIn = (table) => [...(table?.querySelectorAll('[data-row-id]') ?? [])].filter((el) => !el.closest('[inert]'));
const placeOf = (table, row) => placesIn(table).find((el) => el.dataset.rowId === row?.id);
const firstRow = (table) => placesIn(table).find((el) => el.closest('tbody'));

/** Focus the first element that is drawn; true when one took focus. */
const focusFirst = (...elements) => {
    const element = elements.find(Boolean);
    borrowFocus(element)?.focus();
    return Boolean(element);
};

/** Stand-ins for the tutor's feed link and the help article: nothing is served at either. A host passes the real ones. */
const SAMPLE_CALENDAR_FEED = 'https://app.example.edu/calendar/feed/sample-token.ics';
const SAMPLE_CALENDAR_HELP = 'https://help.example.edu/calendar-sync';

/** The table each `from` names: Open to you, or the Schedule that holds All sessions and the Calendar. */
const TABLE_OF = { open: 'sessions-open', all: 'sessions-schedule', calendar: 'sessions-schedule' };

/**
 * The page's sessions with what the tutor took and signed up for, held by
 * `useSessionsSession`. Take session goes straight through: the fill-in
 * leaves Open to you, lands in Mine tagged Fill-in and reads "You took this"
 * in All sessions, and its own Flag offers Undo and Add to
 * calendar; the newest one stays until it is dismissed. A fill-in
 * another tutor took first (`alreadyTaken`) leaves Open to you and All
 * sessions with a warning Flag and lands nowhere.
 *
 * Sign up on a weekly slot opens its Modal. Not now or Close changes nothing.
 * Its primary Button signs the tutor up: the slot leaves Open to you, reads
 * "You signed up" in All sessions, its sessions land in Mine tagged New, and
 * its own Flag offers View in schedule, which shows Mine over the Semester,
 * and Add to calendar. A slot that filled while the
 * tutor decided turns the same Modal into its filled state, as the list
 * refreshes or, when only the sign-up finds out (`alreadyFull`), on the press;
 * however it then closes, the slot leaves Open to you and reads "Weekly ·
 * Full" in All sessions. A slot that leaves both lists, or that the tutor is
 * already on, closes the Modal: focus goes to the Open to you title.
 *
 * Focus follows the result, in the table the tutor acted in. When a fill-in
 * comes or goes it lands on a row's date, never on a button, so pressing Enter
 * again takes nothing and gives nothing back; the row's button is one Tab
 * away. After a take that is the row now in its place, or its own row or
 * block where it stays, in All sessions and the Calendar; after Undo, the row
 * that came back; after a fill-in was taken first, a slot found full, or when
 * the tutor closes a Flag, the row now in its place, or, when a refresh had
 * already dropped it, the table's first. The Flag says the take worked, to a
 * screen reader too, and the page scrolls to it if it has to. F6 moves to it
 * and back, and Undo is the next Tab. After a sign-up focus lands on its
 * Flag's View in schedule, and after that on the first new session. Every
 * chain ends on the Open to you title, outside the Flags, so focus
 * never rests on a Flag that is leaving or a row that is gone. Take session
 * and Sign up in the Calendar do what they do in the lists, and focus comes
 * back to the Calendar the same way.
 *
 * Calendar sync in the page header, and Add to calendar on a Flag, open the
 * Calendar sync Modal, the same from each: it subscribes a calendar to all of
 * the tutor's sessions and is never about one. Close or Escape puts focus
 * back on what opened it, or on the header Button when that Flag has left.
 *
 * Call off this session or Ask for a swap in a row's More actions opens the
 * call-off Modal on that choice. Keep session, Close or Escape sends nothing;
 * its primary Button, with a reason, sends the call-off at "now": its Flag
 * joins the stack, the row's status shows it, and the menu keeps only
 * Withdraw call-off, which restores the row, takes the Flag away and says the
 * tutor is back on. Focus
 * goes back to the row's More actions each time. The Modal reads the session
 * as it stands now. When the school cancels it, the Modal stays open and says
 * so, with only a way to close; closing it, or the session being called off
 * elsewhere (which closes the Modal at once), sends nothing and puts focus on
 * the row's status, whose tip says why; when the session leaves the Schedule, to the
 * Open to you title.
 *
 * Leave this weekly slot, in the same menu, opens the leave Modal: with a
 * Reason it asks the supervisor, every session of the slot reads Leave
 * requested, and the menu offers Withdraw leave request until it is approved.
 *
 * A host may answer any of these later (a promise). Until it does, nothing on
 * the page says done: the pressed button or the Modal's primary button waits,
 * takes no second press, and Keep session and Not now take none either. A
 * send that fails is said inside its Modal, which keeps what was chosen and
 * reads Try again; with no Modal, or once it is closed, by a danger Flag with
 * Try again that stays.
 */
/** A failed save's Flag id: this, then the save's key. */
const FAILED = 'failed:';

const SessionsPageContent = ({
    state, session, now, onAddToCalendar,
    view: viewProp, onViewChange, range: rangeProp, onRangeChange,
    format: formatProp, defaultFormat = 'calendar', onFormatChange, week: weekProp, onWeekChange,
    onOpenCalendarSync, ...listProps
}) => {
    // A state drawn on another day reads its own "now" unless one is given.
    const pageNow = now ?? SESSIONS_PAGE[state].now ?? SESSIONS_DEFAULT_NOW;
    // Held here as well as in the list, so View in schedule can turn the Schedule to the new sessions.
    const [view, setView] = useControllable(viewProp, VIEWS[0].key, onViewChange);
    const [range, setRange] = useControllable(rangeProp, RANGES[0].key, onRangeChange);
    const [format, setFormat] = useControllable(formatProp, defaultFormat, onFormatChange);
    const [week, setWeek] = useControllable(weekProp, weekOfNow(pageNow), onWeekChange);
    // The weekly slot whose Modal is open, or closing: `{ row, from, filled, open }`. While it is open the Modal reads
    // the slot from the current lists, below; `row` is what a closing Modal still shows.
    const [signing, setSigning] = useState(null);
    // The session whose call-off Modal is open, or closing: `{ row, mode, open }`, read the same way.
    const [callingOff, setCallingOff] = useState(null);
    // The session whose weekly slot the tutor is asking to leave, or closing: `{ row, open }`.
    const [leavingSlot, setLeavingSlot] = useState(null);
    const pageRef = useRef(null);
    // The Flags are drawn over the Frame, outside `pageRef`.
    const flagsRef = useRef(null);
    const focusAfterRender = useRef(null);

    const inList = (rows, held) => rows.find((row) => row.id === held.row.id);
    const slot = signing?.open && !signing.filled
        ? inList(signing.from === 'open' ? [...session.open, ...session.all] : [...session.all, ...session.open], signing)
        : signing?.row;
    const slotFilled = Boolean(signing?.filled || slot?.full);
    // Full, the Modal says so until it closes. Gone, or already the tutor's, there is nothing left to sign up for.
    const canSignUp = Boolean(signing?.open && (slotFilled || (slot && actionLabel(slot))));
    const leaving = callingOff?.open
        ? inList(Object.values(session.mine).flatMap((weeks) => weeks.flatMap((w) => w.rows)), callingOff)
        : callingOff?.row;
    const canSendCallOff = Boolean(callingOff?.open && leaving && canCallOff(leaving, pageNow, session.callOffs[leaving.id]));
    // Canceled by the school under the open Modal: it stays and says so, with only a way to close.
    const schoolCanceled = (callingOff?.open && leaving?.canceled) || null;

    // What each Modal's send is doing. It reports a failure itself while it is open; closed, its Flag does.
    const callOffKey = callingOff ? `call-off:${callingOff.row.id}` : null;
    const signUpKey = signing ? `sign-up:${signing.row.id}` : null;
    const callOffSending = Boolean(callingOff?.open && session.saveOf(callOffKey) === 'saving');
    const signUpSending = Boolean(signing?.open && session.saveOf(signUpKey) === 'saving');
    const leaveKey = leavingSlot ? `leave:${leavingSlot.row.slot}` : null;
    const slotLeft = leavingSlot ? session.slotOf(leavingSlot.row, pageNow) : null;
    const canLeave = Boolean(leavingSlot?.open && slotLeft);
    const leaveSending = Boolean(leavingSlot?.open && session.saveOf(leaveKey) === 'saving');
    const leaveFailed = Boolean(leavingSlot?.open && leavingSlot.tried && session.saveOf(leaveKey) === 'failed');
    const callOffFailed = Boolean(callingOff?.open && !schoolCanceled && callingOff.tried && session.saveOf(callOffKey) === 'failed');
    const signUpFailed = Boolean(signing?.open && signing.tried && session.saveOf(signUpKey) === 'failed');
    // A Modal that says the school canceled keeps the failed send quiet too: there is nothing left to retry.
    const saidInModal = [(callOffFailed || schoolCanceled) && callOffKey, signUpFailed && signUpKey, leaveFailed && leaveKey];
    const results = [
        ...session.failures
            .filter((failure) => !failure.dismissed && !saidInModal.includes(failure.key))
            .map(({ key, title, about }) => ({ id: `${FAILED}${key}`, result: 'failed', title, about })),
        ...session.flags,
    ];
    // Read by an answer that lands after the render it was sent from.
    const latest = useRef({});
    latest.current = { callingOff, signing, leavingSlot };

    useEffect(() => {
        const focus = focusAfterRender.current;
        focusAfterRender.current = null;
        focus?.();
    });

    const byTestId = (testId) => pageRef.current?.querySelector(`[data-testid="${testId}"]`);
    const flags = () => flagsRef.current?.querySelector(`[data-testid="${TAKE_FILL_IN_FLAGS}"]`);
    // The last place focus goes: the Open to you title, which stays whatever the Flags do.
    const openTitle = () => byTestId(OPEN_TITLE);
    // A button in the Flag with this id, by its name: an action by its text, the × by its label.
    const flagButton = (flagId, name) => [...(flags()?.querySelector(`[id="${flagId}"]`)?.querySelectorAll('button') ?? [])]
        .find((button) => (button.getAttribute('aria-label') ?? button.textContent) === name);
    // The row now in a taken one's place, in the table it was taken from.
    const focusInPlace = (next, from) => {
        const table = byTestId(TABLE_OF[from] ?? TABLE_OF.open);
        return focusFirst(placeOf(table, next), firstRow(table), openTitle());
    };

    // An answer that comes late moves focus only if the person has not moved on from what they pressed.
    const stillThere = (opener) => !document.activeElement || document.activeElement === document.body || document.activeElement === opener;
    const afterSave = () => {
        const opener = document.activeElement;
        let late = false;
        return {
            wait: (pending) => { late = Boolean(pending); },
            focus: (run) => { if (!late || stillThere(opener)) focusAfterRender.current = run; },
        };
    };

    const take = (row, { from = 'open' } = {}) => {
        const after = afterSave();
        const { pending } = session.take(row, {
            from,
            onDone: ({ result, next }) => after.focus(() => {
                // A row that leaves its table hands focus on by the table's own rule. One that stays has lost its button.
                if (from !== 'open' && result === 'taken') focusInPlace(row, from);
                else if (from === 'calendar') focusInPlace(next, from);
                // Then the Flags, which a scrolled host page can hide. The stack, since a Flag still sliding in is not where it will be.
                flags()?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
            }),
        });
        after.wait(pending);
        return pending ?? undefined;
    };

    const undo = (flagId) => {
        const after = afterSave();
        const flag = session.undo(flagId, {
            onDone: ({ from, session: row }) => after.focus(() => focusFirst(
                placeOf(byTestId(TABLE_OF[from]), row),
                placeOf(byTestId(TABLE_OF.open), row),
                openTitle(),
            )),
        });
        after.wait(flag?.pending);
        return flag?.pending ?? undefined;
    };

    const dismiss = (flagId) => {
        const hadFocus = flags()?.querySelector(`[id="${flagId}"]`)?.contains(document.activeElement);
        if (flagId.startsWith(FAILED)) {
            session.dismissFailure(flagId.slice(FAILED.length));
            if (hadFocus) focusAfterRender.current = () => focusFirst(openTitle());
            return;
        }
        const flag = session.dismiss(flagId);
        // A Flag that times out never holds focus; one closed by its × hands it to the row in its place.
        if (hadFocus && flag) focusAfterRender.current = () => focusInPlace(flag.next, flag.from);
    };

    // Try again takes the Flag away, so focus goes to the title that stays.
    const retry = (flagId) => {
        session.retry(flagId.slice(FAILED.length));
        focusAfterRender.current = () => focusFirst(openTitle());
    };

    // See Open to you closes the warning and lands on the first fill-in still open, or on the Open to you title.
    const seeOpen = (flagId) => {
        if (!session.dismiss(flagId)) return;
        focusAfterRender.current = () => focusInPlace(null, 'open');
    };

    // The status of a row in the Schedule, whose tip says why there is nothing left to call off.
    const focusStatus = (row) => () => focusFirst(
        ...['canceled', 'call-off'].map((status) => byTestId(TABLE_OF.all)?.querySelector(`[aria-describedby~="${row.id}-${status}"]`)),
        openTitle(),
    );

    // A row's More actions in the Schedule, where focus goes back after the call-off Modal or Withdraw.
    const focusMore = (row) => () => focusFirst(
        buttonNamed(byTestId(TABLE_OF.all), moreLabel(row)),
        // The Calendar's called-off block has no menu: the block itself takes focus.
        byTestId(TABLE_OF.all)?.querySelector(`[data-block-kind][data-row-id="${row.id}"]`),
        openTitle(),
    );

    // Reopened while its call-off is still on its way, the Modal shows what is being sent, not an empty form
    // whose new choice would be dropped.
    const sentChoices = useRef({});
    const openLeave = (row) => {
        const key = `leave:${row.slot}`;
        const onItsWay = session.saveOf(key) === 'saving' ? sentChoices.current[key] : null;
        setLeavingSlot({ row, ...onItsWay, open: true, tried: Boolean(onItsWay) });
    };
    const openCallOff = (row, mode) => {
        if (mode === 'leave') {
            openLeave(row);
            return;
        }
        const key = `call-off:${row.id}`;
        const onItsWay = session.saveOf(key) === 'saving' ? sentChoices.current[key] : null;
        setCallingOff(onItsWay ? { row, ...onItsWay, open: true, tried: true } : { row, mode, open: true });
    };

    // Keep session, Close or Escape: nothing is sent. Closed while a call-off is on its way, it reports by Flag.
    const closeCallOff = () => {
        if (!callingOff?.open) return;
        // A send that failed for a session since canceled has nothing left to retry.
        if (callOffFailed || (schoolCanceled && session.saveOf(callOffKey) === 'failed')) session.forget(callOffKey);
        focusAfterRender.current = schoolCanceled ? focusStatus(callingOff.row) : focusMore(callingOff.row);
        setCallingOff({ ...callingOff, row: leaving ?? callingOff.row, open: false });
    };

    const sendCallOff = ({ mode, reason }) => {
        if (!canSendCallOff) return undefined;
        const row = leaving;
        const { pending } = session.callOff(row, {
            mode,
            reason,
            at: pageNow,
            // Still the open Modal: it closes. Closed meanwhile, the call-off's Flag is all there is to say.
            onDone: () => {
                const open = latest.current.callingOff;
                if (!open?.open || open.row.id !== row.id) return;
                focusAfterRender.current = focusMore(row);
                setCallingOff({ ...open, row, open: false });
            },
        });
        if (!pending) return undefined;
        sentChoices.current[`call-off:${row.id}`] = { mode, reason };
        setCallingOff({ ...callingOff, mode, reason, tried: true });
        return pending;
    };

    // Keep slot, Close or Escape: nothing is sent. Closed while a request is on its way, it reports by Flag.
    const closeLeave = () => {
        if (!leavingSlot?.open) return;
        if (leaveFailed) session.forget(leaveKey);
        focusAfterRender.current = focusMore(leavingSlot.row);
        setLeavingSlot({ ...leavingSlot, open: false });
    };

    const sendLeave = ({ reason, note }) => {
        if (!canLeave) return undefined;
        const { row } = leavingSlot;
        const { pending } = session.leaveSlot(row, {
            reason,
            note,
            at: pageNow,
            onDone: () => {
                const open = latest.current.leavingSlot;
                if (!open?.open || open.row.id !== row.id) return;
                focusAfterRender.current = focusMore(row);
                setLeavingSlot({ ...open, open: false });
            },
        });
        if (!pending) return undefined;
        sentChoices.current[`leave:${row.slot}`] = { reason, note };
        setLeavingSlot({ ...leavingSlot, reason, note, tried: true });
        return pending;
    };

    const withdrawCallOff = (row, what) => {
        const after = afterSave();
        const { pending } = (what === 'leave' ? session.withdrawLeave : session.withdraw)(row, { onDone: () => after.focus(focusMore(row)) });
        after.wait(pending);
        return pending ?? undefined;
    };

    const openSignUp = (row, { from = 'open' } = {}) => setSigning({ row, from, filled: false, open: true, opener: document.activeElement });

    // Not now, Close, Escape, or See other slots. Focus goes back to the row's Sign up once the page is live
    // again. A slot found full has left Open to you by then, so focus goes to the row now in its place, or to the
    // table's first row when a refresh dropped the slot before it closed.
    const closeSignUp = () => {
        if (!signing?.open) return;
        if (signUpFailed) session.forget(signUpKey);
        if (slotFilled) {
            const { next } = session.markFull(slot, { from: signing.from });
            focusAfterRender.current = () => focusInPlace(next, signing.from);
        } else {
            const { opener, from } = signing;
            focusAfterRender.current = () => (opener?.isConnected ? focusFirst(opener) : focusInPlace(null, from));
        }
        setSigning({ ...signing, row: slot ?? signing.row, filled: slotFilled, open: false });
    };

    const confirmSignUp = () => {
        if (!canSignUp) return undefined;
        const row = slot;
        const { result, pending } = session.signUp(row, {
            from: signing.from,
            onDone: ({ id }) => {
                const open = latest.current.signing;
                if (!open?.open || open.row.id !== row.id) return;
                setSigning({ ...open, row, open: false });
                focusAfterRender.current = () => focusFirst(flagButton(id, 'View in schedule'), openTitle());
            },
        });
        if (result === 'filled') setSigning({ ...signing, filled: true });
        if (!pending) return undefined;
        setSigning({ ...signing, tried: true });
        return pending;
    };

    // What a Modal is about can change under it. When there is nothing left to do, the Modal closes and nothing is sent.
    useEffect(() => {
        if (signing?.open && slotFilled && !signing.filled) setSigning({ ...signing, row: slot, filled: true });
        if (signing?.open && !canSignUp) {
            focusAfterRender.current = () => focusFirst(openTitle());
            setSigning({ ...signing, open: false });
        }
        if (callingOff?.open && !canSendCallOff && !schoolCanceled) {
            focusAfterRender.current = focusStatus(callingOff.row);
            setCallingOff({ ...callingOff, open: false });
        }
        if (leavingSlot?.open && !canLeave) {
            focusAfterRender.current = () => focusFirst(openTitle());
            setLeavingSlot({ ...leavingSlot, open: false });
        }
    });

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
                .find((block) => block.dataset.rowId === flag.session.id || block.dataset.rowId.startsWith(`${flag.session.id}-`));
            return focusFirst(first?.querySelector('button'), openTitle());
        };
    };

    // Add to calendar tells the host which slot and opens Calendar sync, which is never about one slot; the Flag stays.
    const addToCalendar = (flagId) => {
        const flag = session.flags.find((f) => f.id === flagId);
        if (flag) onAddToCalendar?.(flag.session);
        onOpenCalendarSync?.(flagButton(flagId, 'Add to calendar'));
    };

    const modal = (
        <SignUpModal
            slot={slot ?? signing?.row}
            show={canSignUp}
            filled={slotFilled}
            week={session.week}
            sending={signUpSending}
            failed={signUpFailed}
            onClose={closeSignUp}
            onSignUp={confirmSignUp}
            onSeeOtherSlots={closeSignUp}
        />
    );
    const callOffModal = (
        <CallOffModal
            session={leaving ?? callingOff?.row}
            show={canSendCallOff || Boolean(schoolCanceled)}
            canceled={schoolCanceled}
            mode={callingOff?.mode}
            defaultReason={callingOff?.reason}
            now={pageNow}
            sending={callOffSending}
            failed={callOffFailed}
            onClose={closeCallOff}
            onSend={sendCallOff}
        />
    );
    const leaveModal = (
        <LeaveSlotModal
            session={leavingSlot?.row}
            show={canLeave}
            {...slotLeft}
            defaultReason={leavingSlot?.reason}
            defaultNote={leavingSlot?.note}
            sending={leaveSending}
            failed={leaveFailed}
            onClose={closeLeave}
            onSend={sendLeave}
        />
    );

    return (
        <div ref={pageRef} style={{ display: 'contents' }}>
            <OverFrame>
                <div ref={flagsRef} style={{ display: 'contents' }}>
                    <FillInFlag
                        results={results}
                        onUndo={undo}
                        onRetry={retry}
                        onSeeOpen={seeOpen}
                        onViewInSchedule={viewInSchedule}
                        onAddToCalendar={addToCalendar}
                        onDismiss={dismiss}
                    />
                </div>
            </OverFrame>
            <SessionsTable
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
            <OverFrame>{modal}</OverFrame>
            <OverFrame>{callOffModal}</OverFrame>
            <OverFrame>{leaveModal}</OverFrame>
        </div>
    );
};

SessionsPageContent.propTypes = {
    state: PropTypes.oneOf(Object.keys(SESSIONS_PAGE)).isRequired,
    session: PropTypes.object.isRequired,
    now: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    onAddToCalendar: PropTypes.func,
    onOpenCalendarSync: PropTypes.func,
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
    state, onTakeSession, onUndoTake, onSignUp, onSlotFilled, onCallOff, onWithdrawCallOff, onLeaveSlot, onWithdrawLeave, callOffs, ...props
}) => {
    const session = useSessionsSession(SESSIONS_PAGE[state], {
        onTakeSession, onUndoTake, onSignUp, onSlotFilled, onCallOff, onWithdrawCallOff, onLeaveSlot, onWithdrawLeave, callOffs,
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
    onLeaveSlot: PropTypes.func,
    onWithdrawLeave: PropTypes.func,
    callOffs: PropTypes.objectOf(callOffShape),
};

/**
 * The body of the Sessions page (everything inside the Frame): Open to you,
 * then the Schedule, and the Flags each take leaves top right.
 */
export const SessionsPageBody = ({
    state = 'open',
    session,
    calendarFeedHref = SAMPLE_CALENDAR_FEED,
    calendarHelpHref = SAMPLE_CALENDAR_HELP,
    calendarSync,
    ...props
}) => {
    const [syncOpen, setSyncOpen] = useState(false);
    const headerButton = useRef(null);
    // What opened Calendar sync: the header Button, or a Flag's Add to calendar.
    const opener = useRef(null);

    const openSync = (from) => {
        opener.current = from ?? headerButton.current;
        setSyncOpen(true);
    };

    const closeSync = () => setSyncOpen(false);

    // Focus goes back to what opened it; a Flag that left meanwhile hands it to the header Button.
    const wasSyncOpen = useRef(syncOpen);
    useEffect(() => {
        if (wasSyncOpen.current && !syncOpen) (opener.current?.isConnected ? opener.current : headerButton.current)?.focus();
        wasSyncOpen.current = syncOpen;
    }, [syncOpen]);

    const syncModal = (
        <CalendarSyncModal show={syncOpen} feedHref={calendarFeedHref} helpHref={calendarHelpHref} onClose={closeSync} {...calendarSync} />
    );
    const contentProps = { ...props, onOpenCalendarSync: openSync };

    return (
        <Page header={<PageHeader title="Sessions" actions={<Button ref={headerButton} text="Calendar sync" onClick={() => openSync()} />} />}>
            {/* A drawn state starts the page afresh: what was taken, the range, search and Earlier group. A host's session outlives the page. */}
            {session
                ? <SessionsPageContent key={state} state={state} session={session} {...contentProps} />
                : <OwnSessionsPageContent key={state} state={state} {...contentProps} />}
            <OverFrame>{syncModal}</OverFrame>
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
    /** Which drawn state the page opens in: `open` (seven sessions open to the tutor), `nothingOpen` (nothing open), `earlier` (the last two weeks under Earlier, a reflection owed), `uploadStopped` (Fri, Nov 13, an upload stopped), `takenFirst` (another tutor already took the Lincoln Middle fill-in), `slotFilled` (the Westview K-8 Tuesdays fill while the tutor decides), `overlap` (two weekly slots in All sessions run into the tutor's Tuesdays), `busyWeek` (nine sessions in the week of Dec 7) or `mostInAWeek` (23 sessions in the week of Dec 14). */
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
    /** Add to calendar on a taken or signed-up Flag: called with the fill-in or slot. The page opens Calendar sync itself, and the Flag stays. */
    onAddToCalendar: PropTypes.func,
    /** A call-off sent from its Modal: called with the session and `{ mode, reason, late, sentAt }`, where `mode` is `calloff` or `swap`, `late` says it is under 12 hours before the session and `sentAt`, a Date, is when it was sent. Save it under that `sentAt` in `callOffs`: after a Withdraw, a late record with the same time is known as the one taken back. The page shows the result itself. */
    onCallOff: PropTypes.func,
    /** Withdraw call-off in a row's More actions: called with the session. The page restores the row itself. */
    onWithdrawCallOff: PropTypes.func,
    /** Ask to leave in the leave Modal: called with the session's row and `{ reason, note, instant, sentAt }`, `instant` when a mistaken sign-up needs no approval. */
    onLeaveSlot: PropTypes.func,
    /** Withdraw leave request in the row menu: called with the row, to take a waiting request back. */
    onWithdrawLeave: PropTypes.func,
    /** The tutor's calendar feed link, over HTTPS, which Calendar sync copies and hands to Apple Calendar. A sample link until a host gives the tutor's own. */
    calendarFeedHref: PropTypes.string,
    /** The help article Calendar sync's Learn more opens. A sample link until a host gives the real one. */
    calendarHelpHref: PropTypes.string,
    /** How Calendar sync copies and hands over the link, when a host or a test replaces the browser's own: `{ copy, openApple }`. */
    calendarSync: PropTypes.shape({ copy: PropTypes.func, openApple: PropTypes.func }),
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
const SessionsPage = ({ onInbox = () => {}, ...bodyProps }) => (
    <FrameOverlayHost>
        <Frame sidebarDocked sidebar={<SessionsSidebar onInbox={onInbox} />}>
            <SessionsPageBody {...bodyProps} />
        </Frame>
    </FrameOverlayHost>
);

SessionsPage.propTypes = {
    ...SessionsPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default SessionsPage;
