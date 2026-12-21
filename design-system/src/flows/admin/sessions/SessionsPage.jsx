import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    ButtonItem,
    DropdownMenu,
    Heading,
    PageHeader,
    Sidebar,
    Frame,
    Page,
} from '@/components';

import ApprovalsTable from './ApprovalsTable.jsx';
import { AUTOMATED, CALL_OFFS, DECIDED, INBOX_COUNT, SUPERVISOR_ACCOUNT, sessionsSidebarGroups } from './fixtures.js';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Filtering', 'Search', 'Empty', 'Common actions', 'Notifications'];

/**
 * The page header: the h1 with its one description line and the page's More
 * menu. The page's other tabs (Schedule, Escalations, Reflections) join it
 * once they are built: a strip with Approvals alone would switch nothing.
 */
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

/**
 * Admin › Sessions, its Approvals slice: where a supervisor decides late
 * call-offs and weekly changes, Excused or Unexcused, in the Frame with the
 * supervisor Sidebar. The Sidebar's Sessions count follows the queue. A
 * View select switches the queue to this week's Decided and Automated
 * call-offs, and selected rows are decided together from the bulk bar.
 * Everything is read from the fixtures into memory and reported through
 * callbacks.
 */
const SessionsPage = ({
    callOffs = CALL_OFFS,
    decided = DECIDED,
    automated = AUTOMATED,
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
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
    onInbox = () => {},
}) => {
    const [host, setHost] = useState(null);
    const [waiting, setWaiting] = useState(callOffs);
    // While the bulk Unexcused Modal is open, the page behind it is out of reach.
    const [covered, setCovered] = useState(false);
    const toDecide = waiting.filter((c) => c.isMine).length;

    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', minBlockSize: '100%' }}>
            <div inert={covered ? true : undefined} aria-hidden={covered ? true : undefined} style={{ blockSize: '100%' }}>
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
                    <Page header={<SessionsHeader onLoadTerm={onLoadTerm} onExportView={onExportView} />}>
                        {host && (
                            <ApprovalsTable
                                callOffs={callOffs}
                                decided={decided}
                                automated={automated}
                                defaultView={defaultView}
                                defaultScope={defaultScope}
                                defaultSearch={defaultSearch}
                                defaultSelectedId={defaultSelectedId}
                                defaultSelectedIds={defaultSelectedIds}
                                panelContainer={host}
                                onDecide={onDecide}
                                onUndo={onUndo}
                                onQueueChange={setWaiting}
                                onMakeLead={onMakeLead}
                                onOpenTutor={onOpenTutor}
                                onSeeAutomated={onSeeAutomated}
                                onViewChange={onViewChange}
                                onCoverChange={setCovered}
                            />
                        )}
                    </Page>
                </Frame>
            </div>
        </div>
    );
};

SessionsPage.propTypes = {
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
    /** Called once a decision holds, with the request and `excused` (when its Flag's time ends or it is dismissed), `unexcused`, `approved` or `declined`; a bulk decision reports once per call-off. */
    onDecide: PropTypes.func,
    /** Called with the request when Undo on its excused Flag puts it back in the queue. */
    onUndo: PropTypes.func,
    /** Called with the request when its fill-in is made lead. */
    onMakeLead: PropTypes.func,
    /** Called with the request from "Open <tutor>'s page". */
    onOpenTutor: PropTypes.func,
    /** Called from "See automated" on Nothing to decide, which also switches to the Automated view. */
    onSeeAutomated: PropTypes.func,
    /** Called with `to-decide`, `decided` or `automated` when the View select changes. */
    onViewChange: PropTypes.func,
    /** The Sidebar's bell. */
    onInbox: PropTypes.func,
};

export default SessionsPage;
