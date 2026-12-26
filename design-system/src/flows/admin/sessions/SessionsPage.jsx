import React, { useCallback, useRef, useState } from 'react';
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
import { isFor } from './escalationModel.js';
import EscalationsTable from './EscalationsTable.jsx';
import { AUTOMATED, CALL_OFFS, DECIDED, INBOX_COUNT, SUPERVISOR_ACCOUNT, sessionsSidebarGroups } from './fixtures.js';
import { BESIDE_PANEL } from './panelPieces.jsx';
import { REFLECTIONS } from './reflectionFixtures.js';
import ReflectionsTable from './ReflectionsTable.jsx';
import Schedule from './Schedule.jsx';
import { NOW, SESSIONS } from './scheduleFixtures.js';
import { useSharedCallOffDecisions } from './useCallOffDecisions.jsx';
import { useEscalations } from './useEscalations.jsx';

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

/** The page's tabs, in order. */
const TABS = [
    { value: 'schedule', label: 'Schedule' },
    { value: 'approvals', label: 'Approvals' },
    { value: 'escalations', label: 'Escalations' },
    { value: 'reflections', label: 'Reflections' },
];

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
 */
const SessionsPage = ({
    sessions = SESSIONS,
    callOffs = CALL_OFFS,
    decided = DECIDED,
    automated = AUTOMATED,
    escalations = ESCALATIONS,
    reflections = REFLECTIONS,
    now = NOW,
    status = 'ready',
    onRetry,
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    defaultTab = 'schedule',
    onTabChange,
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
    onDecide,
    onUndo,
    onMakeLead,
    onOpenTutor,
    onSeeAutomated,
    onViewChange,
    onChangeEscalation,
    onCloseEscalation,
    onUndoCloseEscalation,
    onInbox = () => {},
}) => {
    const [host, setHost] = useState(null);
    const [tab, setTab] = useState(defaultTab);
    // A tab is drawn from its first visit on, then kept, so its filters and page are there on the way back.
    const [visited, setVisited] = useState([defaultTab]);
    // A record asked for from another tab: which tab opens it, and a number that is new for each ask.
    const [ask, setAsk] = useState(null);
    const asks = useRef(0);
    const [openPanels, setOpenPanels] = useState({});

    const [waiting, setWaiting] = useState(callOffs);
    const decisions = useSharedCallOffDecisions({ callOffs, onDecide, onUndo, onMakeLead, onQueueChange: setWaiting });
    const held = useEscalations({
        escalations,
        supervisor: account.name,
        now,
        onChange: onChangeEscalation,
        onClose: onCloseEscalation,
        onUndoClose: onUndoCloseEscalation,
        isHeld: decisions.isHeld,
    });
    const toDecide = waiting.filter((c) => c.isMine).length;
    const openEscalations = held.rows.filter((e) => !e.closed && isFor(e, account.name)).length;

    const go = (next) => {
        setTab(next);
        setVisited((prev) => (prev.includes(next) ? prev : [...prev, next]));
        onTabChange?.(next);
    };
    const openIn = (next, id) => {
        asks.current += 1;
        setAsk({ tab: next, id, at: asks.current });
        go(next);
    };
    const askFor = (name) => (ask?.tab === name ? ask : undefined);

    const report = useCallback((name, isOpen) => setOpenPanels((prev) => (Boolean(prev[name]) === isOpen ? prev : { ...prev, [name]: isOpen })), []);
    const reporters = useRef({});
    TABS.forEach(({ value }) => { reporters.current[value] ??= (isOpen) => report(value, isOpen); });

    const sessionFor = (escalation) => sessions.find((s) => s.startsAt === escalation.sessionAt && s.school === escalation.school);
    const shared = (name) => ({ panelContainer: host, isActive: tab === name, onPanelOpenChange: reporters.current[name], status, onRetry });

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
                onDecideCallOff={(request) => openIn('approvals', request.id)}
            />
        ),
        approvals: () => (
            <ApprovalsTable
                {...shared('approvals')}
                callOffs={callOffs}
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

    const flags = [...decisions.flags, ...held.flags];

    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={sessionsSidebarGroups(toDecide + openEscalations)}
                            activeId="admin-sessions"
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                        />
                    )}
                >
                    <Page header={<SessionsHeader onLoadTerm={onLoadTerm} onExportView={onExportView} />}>
                        <Tabs value={tab} onValueChange={go} aria-label="Sessions views">
                            {TABS.map(({ value, label }) => <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>)}
                            {TABS.map(({ value }) => (
                                <Tabs.Panel key={value} value={value} keepMounted style={{ inlineSize: '100%' }}>
                                    {/* Tabs aligns its children to the start, so the content asks for the full width, a page stack under the tabs. */}
                                    <div style={{ inlineSize: '100%', paddingBlockStart: 'var(--page-stack-md)' }}>
                                        {host && visited.includes(value) && content[value]()}
                                    </div>
                                </Tabs.Panel>
                            ))}
                        </Tabs>
                        {host && flags.length > 0 && createPortal(<PageFlags flags={flags} hasPanel={Boolean(openPanels[tab])} />, host)}
                    </Page>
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
};

export default SessionsPage;
