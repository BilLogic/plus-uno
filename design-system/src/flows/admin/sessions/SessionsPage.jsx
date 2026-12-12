import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Button, ButtonItem, DropdownMenu, Heading, PageHeader, Sidebar, Tabs } from '@/components';
import { Frame, Page } from '@/templates';

import ApprovalsQueue from './ApprovalsQueue.jsx';
import { CALL_OFFS, INBOX_COUNT, SUPERVISOR_ACCOUNT, sessionsSidebarGroups } from './fixtures.js';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Filtering', 'Search', 'Empty', 'Common actions', 'Notifications'];

/** The page tabs, in the order they are drawn. Only Approvals is built so far. */
export const SESSIONS_TABS = [
    { key: 'schedule', label: 'Schedule' },
    { key: 'approvals', label: 'Approvals' },
    { key: 'escalations', label: 'Escalations' },
    { key: 'reflections', label: 'Reflections' },
];

/**
 * The page header: the h1 with its one description line, the page's More
 * menu, and the page tabs.
 */
const SessionsHeader = ({ onSelectTab, onLoadTerm, onExportView }) => (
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
        bottomBar={(
            // Approvals is the one tab built: another tab is reported and the page stays here.
            <Tabs activeKey="approvals" onSelect={(key) => { if (key !== 'approvals') onSelectTab?.(key); }} aria-label="Sessions">
                {SESSIONS_TABS.map((tab) => (
                    <Tabs.Tab key={tab.key} eventKey={tab.key}>{tab.label}</Tabs.Tab>
                ))}
            </Tabs>
        )}
    />
);

SessionsHeader.propTypes = {
    onSelectTab: PropTypes.func,
    onLoadTerm: PropTypes.func,
    onExportView: PropTypes.func,
};

/**
 * Admin › Sessions, on its Approvals tab: where a supervisor decides late
 * call-offs and weekly changes, Excused or Unexcused, in the Frame with the
 * supervisor Sidebar. The Sidebar's Sessions count follows the decisions.
 * Everything is read from the fixtures into memory and reported through
 * callbacks.
 */
const SessionsPage = ({
    callOffs = CALL_OFFS,
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    defaultScope,
    defaultSearch,
    defaultSelectedId,
    onSelectTab,
    onLoadTerm,
    onExportView,
    onDecide,
    onUndo,
    onMakeLead,
    onOpenTutor,
    onSeeAutomated,
    onInbox = () => {},
}) => {
    const [host, setHost] = useState(null);
    const [decidedIds, setDecidedIds] = useState([]);
    const toDecide = callOffs.filter((c) => c.isMine && !decidedIds.includes(c.id)).length;

    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', minBlockSize: '100%' }}>
            <Frame
                sidebarDocked
                sidebar={(
                    <Sidebar
                        storageKey={null}
                        groups={sessionsSidebarGroups(toDecide)}
                        activeId="admin-sessions"
                        account={account}
                        inboxCount={inboxCount}
                        onInbox={onInbox}
                    />
                )}
            >
                <Page header={<SessionsHeader onSelectTab={onSelectTab} onLoadTerm={onLoadTerm} onExportView={onExportView} />}>
                    {host && (
                        <ApprovalsQueue
                            callOffs={callOffs}
                            defaultScope={defaultScope}
                            defaultSearch={defaultSearch}
                            defaultSelectedId={defaultSelectedId}
                            panelContainer={host}
                            onDecide={(request, outcome) => {
                                setDecidedIds((prev) => [...prev, request.id]);
                                onDecide?.(request, outcome);
                            }}
                            onUndo={(request) => {
                                setDecidedIds((prev) => prev.filter((id) => id !== request.id));
                                onUndo?.(request);
                            }}
                            onMakeLead={onMakeLead}
                            onOpenTutor={onOpenTutor}
                            onSeeAutomated={onSeeAutomated}
                        />
                    )}
                </Page>
            </Frame>
        </div>
    );
};

SessionsPage.propTypes = {
    /** Every request waiting for a decision. Defaults to the fixtures' six, three of them Sam's. */
    callOffs: ApprovalsQueue.propTypes.callOffs,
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
    /** Called with the key of a page tab other than Approvals (`schedule`, `escalations`, `reflections`). */
    onSelectTab: PropTypes.func,
    /** More › Load term. */
    onLoadTerm: PropTypes.func,
    /** More › Export this view. */
    onExportView: PropTypes.func,
    /** Called with the request and `excused`, `unexcused`, `approved` or `declined`. */
    onDecide: PropTypes.func,
    /** Called with the request when Undo puts it back in the queue. */
    onUndo: PropTypes.func,
    /** Called with the request when its fill-in is made lead. */
    onMakeLead: PropTypes.func,
    /** Called with the request from "Open <tutor>'s page". */
    onOpenTutor: PropTypes.func,
    /** Called from "See automated" on Nothing to decide. */
    onSeeAutomated: PropTypes.func,
    /** The Sidebar's bell. */
    onInbox: PropTypes.func,
};

export default SessionsPage;
