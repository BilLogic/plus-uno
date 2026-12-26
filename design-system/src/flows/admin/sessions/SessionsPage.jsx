import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import {
    Button,
    ButtonItem,
    DropdownMenu,
    FlagGroup,
    Heading,
    PageHeader,
    Sidebar,
    Frame,
    Page,
    Tabs,
} from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import ApprovalsTable, { DECISION_FLAGS } from './ApprovalsTable.jsx';
import { ESCALATIONS } from './escalationFixtures.js';
import EscalationsTable from './EscalationsTable.jsx';
import { AUTOMATED, CALL_OFFS, DECIDED, INBOX_COUNT, SUPERVISOR_ACCOUNT, sessionsSidebarGroups } from './fixtures.js';
import { BESIDE_PANEL, titleIn } from './panelPieces.jsx';
import { REFLECTIONS } from './reflectionFixtures.js';
import ReflectionsTable from './ReflectionsTable.jsx';
import Schedule from './Schedule.jsx';
import { NOW, SESSIONS } from './scheduleFixtures.js';
import { callOffFor, factsFor } from './scheduleModel.js';
import { useAdminSessions } from './useAdminSessions.jsx';
import { useFocusNext } from '../../shared/useFocusNext.js';
import CancelSessionModal from '../session-view/CancelSessionModal.jsx';
import { SessionViewBody, SessionViewHeader } from '../session-view/SessionView.jsx';
import { emailOf, recordOf } from '../session-view/sessionViewFixtures.js';
import { firstStageOf, hasStarted, stagesOf, switcherOptionsOf } from '../session-view/sessionViewModel.js';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions', 'Notifications'];

/** The page header: the h1 with its one description line and the page's More menu. */
const SessionsHeader = ({ onLoadTerm, onExportView }) => (
    <PageHeader
        disableTitleStyles
        title={(
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <Heading size="xxl">Sessions</Heading>
                <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                    Schedule, gaps, call-offs and escalations.
                </p>
            </div>
        )}
        actions={(
            <DropdownMenu
                trigger={<Button appearance="default" text="More" iconAfter="chevron-down" />}
                placement="bottom-end"
            >
                <ButtonItem onClick={onLoadTerm}>Load term</ButtonItem>
                <ButtonItem onClick={onExportView}>Export this view</ButtonItem>
            </DropdownMenu>
        )}
    />
);

SessionsHeader.propTypes = {
    onLoadTerm: PropTypes.func,
    onExportView: PropTypes.func,
};

/** The decisions' Flags over the page, whichever tab made them. Drawn from inside the Page, whose width it reads. */
const PageFlags = ({ flags, hasPanel }) => {
    const isNarrow = usePageNarrow();
    return (
        <FlagGroup
            position="top-end"
            data-testid={DECISION_FLAGS}
            // On a narrow page the Panel leaves no room beside it: the Flags sit over its top.
            style={hasPanel && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
            flags={flags}
        />
    );
};

PageFlags.propTypes = {
    flags: PropTypes.arrayOf(PropTypes.object).isRequired,
    hasPanel: PropTypes.bool,
};

const NONE = [];

/** The page's tabs, in order. */
const TABS = [
    { value: 'schedule', label: 'Schedule' },
    { value: 'approvals', label: 'Approvals' },
    { value: 'escalations', label: 'Escalations' },
    { value: 'reflections', label: 'Reflections' },
];

/** What the Sidebar shows while a session is open: its stages, and today's other sessions to switch to. */
const sidebarFor = (session, stage, sessions, now, onSwitch) => ({
    activeId: stage,
    inner: {
        areaLabel: 'Sessions',
        label: 'Session stages',
        rows: stagesOf(session),
        switcher: { label: 'Switch session', value: session.id, options: switcherOptionsOf(sessions, session, now), onChange: onSwitch },
    },
});

/**
 * The page inside the Frame: its tabs, the session open in their place, the
 * Flags and the Modal. A host that owns the Frame passes what `useAdminSessions`
 * holds, `host` (the positioned element over the Frame, for Panels, Flags and
 * the Modal), and draws the Sidebar's inner mode as `onSidebarChange` reports it.
 */
export const SessionsPageBody = ({
    admin,
    host,
    onSidebarChange,
    decided = DECIDED,
    automated = AUTOMATED,
    reflections = REFLECTIONS,
    status = 'ready',
    onRetry,
    schedule,
    escalationsView,
    reflectionsView,
    defaultView,
    defaultScope,
    defaultSearch,
    defaultSelectedId,
    defaultSelectedIds,
    onLoadTerm,
    onExportView,
    onOpenTutor,
    onSeeAutomated,
    onViewChange,
    defaultOpenSession = null,
    recordFor = recordOf,
    recordStatus = 'ready',
    onRetryRecord,
    updatesStoppedAt,
    onRetryUpdates,
    onJoinZoom,
}) => {
    const { sessions, callOffs, toSettle, withdrawn, now, account, decisions, held, cancellations, tab, go, openIn, askFor, view, setView, canceling, setCanceling } = admin;
    // A tab is drawn from its first visit on, then kept, so its filters and page are there on the way back.
    const visits = useRef(new Set());
    visits.current.add(tab);
    const [openPanels, setOpenPanels] = useState({});

    // What was asked for is open by the time the page is left: coming back doesn't open it again.
    const { forgetAsk } = admin;
    const forget = useRef(forgetAsk);
    forget.current = forgetAsk;
    useEffect(() => () => forget.current(), []);

    const focusNext = useFocusNext(host);
    const surface = () => host?.querySelector('.plus-frame__surface');
    const scrolledTo = useRef(0);
    const titleOfView = () => {
        const title = host?.querySelector('[data-session-view-title] h1') ?? null;
        title?.setAttribute('tabindex', '-1');
        return title;
    };
    const showSession = (session) => {
        setView({ id: session.id, stage: firstStageOf(session, now) });
        focusNext.current = titleOfView;
    };
    const openSession = (session) => {
        scrolledTo.current = surface()?.scrollTop ?? 0;
        showSession(session);
    };
    // A session opens at its top, and the page comes back where it was left.
    const viewKey = view && `${view.id} ${view.stage}`;
    const shownKey = useRef(viewKey);
    useLayoutEffect(() => {
        if (shownKey.current === viewKey) return;
        shownKey.current = viewKey;
        const el = surface();
        if (el) el.scrollTop = viewKey ? 0 : scrolledTo.current;
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each session, stage or way back
    }, [viewKey]);

    const report = useCallback((name, isOpen) => setOpenPanels((prev) => (Boolean(prev[name]) === isOpen ? prev : { ...prev, [name]: isOpen })), []);
    const reporters = useRef({});
    [...TABS.map(({ value }) => value), 'session'].forEach((value) => { reporters.current[value] ??= (isOpen) => report(value, isOpen); });

    const sessionFor = (escalation) => sessions.find((s) => s.startsAt === escalation.sessionAt && s.school === escalation.school);
    const shared = (name) => ({ panelContainer: host, isActive: tab === name && !view, onPanelOpenChange: reporters.current[name], status, onRetry });

    const content = {
        schedule: () => (
            <Schedule
                {...schedule}
                {...shared('schedule')}
                sessions={sessions}
                callOffs={callOffs}
                decisions={decisions}
                now={now}
                openRequest={askFor('schedule')}
                onOpenSession={openSession}
                onDecideCallOff={(request) => openIn('approvals', request.id)}
            />
        ),
        approvals: () => (
            <ApprovalsTable
                {...shared('approvals')}
                callOffs={toSettle}
                decided={decided}
                automated={automated}
                decisions={decisions}
                openRequest={askFor('approvals')}
                defaultView={defaultView}
                defaultScope={defaultScope}
                defaultSearch={defaultSearch}
                defaultSelectedId={defaultSelectedId}
                defaultSelectedIds={defaultSelectedIds}
                onOpenTutor={onOpenTutor}
                onSeeAutomated={onSeeAutomated}
                onViewChange={onViewChange}
            />
        ),
        escalations: () => (
            <EscalationsTable
                {...escalationsView}
                {...shared('escalations')}
                held={held}
                supervisor={account.name}
                now={now}
                openRequest={askFor('escalations')}
                sessionFor={sessionFor}
                onOpenSession={(session) => openIn('schedule', session.id)}
            />
        ),
        reflections: () => (
            <ReflectionsTable
                {...reflectionsView}
                {...shared('reflections')}
                reflections={reflections}
                now={now}
                onOpenEscalation={(id) => openIn('escalations', id)}
            />
        ),
    };

    const flags = [...cancellations.flags, ...decisions.flags, ...held.flags];

    const opened = (view && sessions.find((s) => s.id === view.id)) || null;
    const facts = opened ? factsFor(opened, callOffs, decisions.leadsMade) : {};
    const stages = opened ? stagesOf(opened) : NONE;
    // A session canceled while a later stage shows has only its roster left.
    const stage = opened && (stages.some(({ id }) => id === view.stage) ? view.stage : stages[0].id);

    // The Sidebar's handlers stay the same from draw to draw, so it is told only when what it shows changes.
    const latest = useRef({});
    latest.current = {
        onSelect: (next) => {
            setView((was) => ({ ...was, stage: next }));
            focusNext.current = () => titleIn(host?.querySelector('[data-session-view-stage]'));
        },
        onSwitch: (id) => showSession(sessions.find((s) => s.id === id)),
        onBack: () => {
            const { id } = view;
            setView(null);
            // Where it was opened from, when that still shows; else the tab itself.
            focusNext.current = () => host?.querySelector(`[data-session-id="${id}"]`)?.closest('a, button')
                ?? host?.querySelector('[role="tab"][aria-selected="true"]');
        },
    };
    const inside = useMemo(() => (opened && {
        ...sidebarFor(opened, stage, sessions, now, (id) => latest.current.onSwitch(id)),
        onSelect: (id) => latest.current.onSelect(id),
        onBack: () => latest.current.onBack(),
    }), [opened, stage, sessions, now]);
    useLayoutEffect(() => { onSidebarChange?.(inside); }, [onSidebarChange, inside]);
    useLayoutEffect(() => () => onSidebarChange?.(null), [onSidebarChange]);

    const toCancel = (canceling && sessions.find((s) => s.id === canceling)) || null;
    const isCanceling = Boolean(toCancel);
    // Kept while the Modal closes, so it goes with its words.
    const lastToCancel = useRef(null);
    if (toCancel) lastToCancel.current = toCancel;
    const { setHeld } = decisions;
    useLayoutEffect(() => {
        if (!isCanceling) return undefined;
        setHeld(true);
        return () => {
            setHeld(false);
            // The page takes focus again as the Modal goes: on the button that opened it, or the title once that has gone.
            focusNext.current = () => host?.querySelector('[data-cancel-session]') ?? titleOfView();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each opening
    }, [isCanceling, setHeld]);
    const closeCancel = () => {
        cancellations.forget(canceling);
        setCanceling(null);
    };
    const cancelSession = (answer) => {
        const request = callOffFor(toCancel, toSettle);
        return cancellations.cancel(toCancel, answer, request && !decisions.decided[request.id] ? [request] : []);
    };
    // Saved: the Modal closes on what it did.
    const isDone = isCanceling && cancellations.wasCanceledHere(canceling);
    useLayoutEffect(() => {
        if (isDone) setCanceling(null);
    }, [isDone, setCanceling]);
    const undoCancel = async () => {
        await cancellations.undo(opened);
        focusNext.current = titleOfView;
    };

    const { request } = facts;
    return (
        <Page
            header={opened ? (
                <div data-session-view-title="">
                    <SessionViewHeader session={opened} now={now} onJoinZoom={() => onJoinZoom?.(opened)} onCancel={() => setCanceling(opened.id)} />
                </div>
            ) : <SessionsHeader onLoadTerm={onLoadTerm} onExportView={onExportView} />}
        >
            {opened && host && (
                <SessionViewBody
                    key={opened.id}
                    session={opened}
                    stage={stage}
                    now={now}
                    record={recordFor(opened, now)}
                    reflections={reflections}
                    request={request ?? undefined}
                    leadName={facts.leadName}
                    isWaiting={Boolean(request) && !withdrawn.has(request.id) && !decisions.decided[request.id]}
                    status={recordStatus}
                    onRetry={onRetryRecord}
                    updatesStoppedAt={updatesStoppedAt}
                    onRetryUpdates={onRetryUpdates}
                    emailOf={emailOf}
                    defaultSelectedId={opened.id === defaultOpenSession?.id ? defaultOpenSession.tutorId : undefined}
                    panelContainer={host}
                    onPanelOpenChange={reporters.current.session}
                    onMakeLead={() => {
                        decisions.makeLead(request);
                        // The button goes with the need it met.
                        focusNext.current = titleOfView;
                    }}
                    onDecideCallOff={() => openIn('approvals', request.id)}
                    onUndoCancel={undoCancel}
                    onOpenTutor={onOpenTutor}
                    onOpenEscalation={(id) => openIn('escalations', id)}
                />
            )}
            {/* Kept while a session shows in its place, so its tabs and filters are there on the way back. */}
            <div hidden={Boolean(opened)} style={opened ? undefined : { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }}>
                <Tabs value={tab} onValueChange={go} aria-label="Sessions views">
                    {TABS.map(({ value, label }) => <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>)}
                    {TABS.map(({ value }) => (
                        <Tabs.Panel key={value} value={value} keepMounted style={{ inlineSize: '100%' }}>
                            {/* Tabs aligns its children to the start, so the content asks for the full width, a page stack under the tabs. */}
                            <div style={{ inlineSize: '100%', paddingBlockStart: 'var(--page-stack-md)' }}>
                                {host && visits.current.has(value) && content[value]()}
                            </div>
                        </Tabs.Panel>
                    ))}
                </Tabs>
            </div>
            {host && flags.length > 0 && createPortal(<PageFlags flags={flags} hasPanel={Boolean(openPanels[opened ? 'session' : tab])} />, host)}
            {host && createPortal(
                <CancelSessionModal
                    session={toCancel ?? lastToCancel.current ?? undefined}
                    show={isCanceling}
                    hasStarted={isCanceling && hasStarted(toCancel, now)}
                    sending={isCanceling && cancellations.isSending(canceling)}
                    failed={isCanceling && cancellations.hasFailed(canceling)}
                    onClose={closeCancel}
                    onCancel={cancelSession}
                />,
                host,
            )}
        </Page>
    );
};

/**
 * Admin › Sessions: where a supervisor finds what is about to go wrong and
 * settles it. Schedule shows the week and names the sessions that need them;
 * Approvals holds the call-offs to decide; Escalations the concerns tutors
 * raised; Reflections what tutors submitted, to read.
 *
 * The page keeps what was decided, so a call-off decided in Approvals shows in
 * the Schedule, its Flag and Undo stay through a change of tab, and the
 * Sidebar's count follows. A tab keeps its filters once it has been opened, and
 * a record that belongs to another tab opens there. Everything is read from
 * the fixtures into memory and reported through callbacks.
 *
 * Open session, in a session's Panel, puts that session in the page's place: the
 * Sidebar lists its stages, and Back returns to the Schedule as it was left. A
 * session canceled there shows canceled in the Schedule, and the call-off it no
 * longer needs decided leaves Approvals until the cancellation is undone.
 */
const SessionsPage = ({
    sessions = SESSIONS,
    callOffs = CALL_OFFS,
    escalations = ESCALATIONS,
    now = NOW,
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    onInbox = () => {},
    ...rest
}) => {
    const [host, setHost] = useState(null);
    const admin = useAdminSessions({ ...rest, sessions, callOffs, escalations, now, account });
    // What the Sidebar shows while a session is open.
    const [inside, setInside] = useState(() => {
        const session = admin.view && admin.sessions.find((s) => s.id === admin.view.id);
        return session ? sidebarFor(session, admin.view.stage, admin.sessions, now) : null;
    });
    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={sessionsSidebarGroups(admin.count)}
                            activeId="admin-sessions"
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                            {...inside}
                        />
                    )}
                >
                    <SessionsPageBody {...rest} admin={admin} host={host} onSidebarChange={setInside} />
                </Frame>
            </div>
        </div>
    );
};

SessionsPage.propTypes = {
    /** The tab it opens on. */
    defaultTab: PropTypes.oneOf(TABS.map(({ value }) => value)),
    /** Called with the tab when it changes. */
    onTabChange: PropTypes.func,
    /** Every session of the term, for the Schedule. Defaults to the fixtures'. */
    sessions: Schedule.propTypes.sessions,
    /** Every escalation, open and closed. Defaults to the fixtures'. */
    escalations: EscalationsTable.propTypes.escalations,
    /** Every submitted reflection. Defaults to the fixtures'. */
    reflections: ReflectionsTable.propTypes.reflections,
    /** The moment it is, in local time. */
    now: PropTypes.string,
    /** Whether the page's records are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
    /** How the Schedule opens: any of its `default` props. */
    schedule: PropTypes.object,
    /** How Escalations opens: any of its `default` props. */
    escalationsView: PropTypes.object,
    /** How Reflections opens: any of its `default` props. */
    reflectionsView: PropTypes.object,
    /** Every request waiting for a decision. Defaults to the fixtures' six, three of them the supervisor's own. */
    callOffs: ApprovalsTable.propTypes.callOffs,
    /** This week's decided call-offs, for the Decided view. Defaults to the fixtures' nine, eight of them the supervisor's own. */
    decided: ApprovalsTable.propTypes.decided,
    /** The call-offs the rule approved, for the Automated view. Defaults to the fixtures' eighteen, fourteen of them the supervisor's own. */
    automated: ApprovalsTable.propTypes.automated,
    /** The view the queue opens on: `to-decide`, `decided` or `automated`. */
    defaultView: PropTypes.oneOf(['to-decide', 'decided', 'automated']),
    /** The signed-in supervisor. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Unread count on the Sidebar's bell. */
    inboxCount: PropTypes.number,
    /** The Scope the queue opens on: `mine` (My tutors) or `all` (All tutors). */
    defaultScope: PropTypes.oneOf(['mine', 'all']),
    /** Search text the queue opens with. */
    defaultSearch: PropTypes.string,
    /** The request whose decision Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** The requests selected at first, by id: the bulk bar shows while any is. */
    defaultSelectedIds: PropTypes.arrayOf(PropTypes.string),
    /** More › Load term. */
    onLoadTerm: PropTypes.func,
    /** More › Export this view. */
    onExportView: PropTypes.func,
    /** Called once a decision holds, with the request and `excused`, `unexcused`, `approved` or `declined`: when its Flag's time ends, the Flag is dismissed or the page is left. A bulk Unexcused reports once per call-off, on confirm. It can be called as the tab closes, so a request it starts then has to use `navigator.sendBeacon` or `fetch` with `keepalive: true`. */
    onDecide: PropTypes.func,
    /** Called with the request when Undo on its Flag puts it back in the queue. */
    onUndo: PropTypes.func,
    /** Called with the request when its fill-in is made lead. */
    onMakeLead: PropTypes.func,
    /** Called with the request from "Open <tutor>'s page". */
    onOpenTutor: PropTypes.func,
    /** Called from "See automated" on Nothing to decide, which also switches to the Automated view. */
    onSeeAutomated: PropTypes.func,
    /** Called with `to-decide`, `decided` or `automated` when the View select changes. */
    onViewChange: PropTypes.func,
    /** Called with the escalation and the one field a supervisor changed: `priority`, `owner` or `due`. A promise that fails puts it back and says so. */
    onChangeEscalation: PropTypes.func,
    /** Called with the escalation and `{ note, isShared }` once closing holds. A promise that fails opens it again and says so. */
    onCloseEscalation: PropTypes.func,
    /** Called with the escalation when Undo opens it again. */
    onUndoCloseEscalation: PropTypes.func,
    /** The Sidebar's bell. */
    onInbox: PropTypes.func,
    /** A session open at first in the page's place: its `id`, the `stage` (`roster`, `assignments`, `work`, `reflect`; what is happening now when left out) and `tutorId`, whose Panel is open. */
    defaultOpenSession: PropTypes.shape({ id: PropTypes.string.isRequired, stage: PropTypes.string, tutorId: PropTypes.string }),
    /** What a session's lead and tutors have marked by a moment, or null before it starts: called with the session and `now`. Defaults to the fixtures'. */
    recordFor: PropTypes.func,
    /** Whether the open session's record is ready, on its way, or failed to load. */
    recordStatus: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after it failed to load. */
    onRetryRecord: PropTypes.func,
    /** When the open session's live updates stopped, while they are stopped, in local time. */
    updatesStoppedAt: PropTypes.string,
    /** Called when Try again is pressed on stopped updates. */
    onRetryUpdates: PropTypes.func,
    /** Called with the session from Join Zoom. */
    onJoinZoom: PropTypes.func,
    /** Called with the session and `{ reason, note }` to cancel it. A promise that fails leaves it on and says so. */
    onCancelSession: PropTypes.func,
    /** Called with the session to put it back on. A promise that fails leaves it canceled and says so. */
    onUndoCancelSession: PropTypes.func,
};

const {
    sessions: _sessions, callOffs: _callOffs, escalations: _escalations, now: _now, account: _account, inboxCount: _inboxCount, onInbox: _onInbox, defaultTab: _defaultTab, onTabChange: _onTabChange,
    onDecide: _onDecide, onUndo: _onUndo, onMakeLead: _onMakeLead, onChangeEscalation: _onChange, onCloseEscalation: _onClose, onUndoCloseEscalation: _onUndoClose,
    onCancelSession: _onCancel, onUndoCancelSession: _onUndoCancel,
    ...bodyPropTypes
} = SessionsPage.propTypes;
SessionsPageBody.propTypes = {
    ...bodyPropTypes,
    /** What `useAdminSessions` holds. */
    admin: PropTypes.object.isRequired,
    /** The positioned element over the Frame that Panels, Flags and the Modal are drawn in; the page waits for it. */
    host: PropTypes.object,
    /** Called with what the Sidebar shows while a session is open (`inner`, `activeId`, `onSelect`, `onBack`), and null when none is. */
    onSidebarChange: PropTypes.func,
};

export default SessionsPage;
