import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Sidebar } from '@/components';
import { Frame } from '@/templates';

import { FrameOverlayHost } from '../../shared/FrameOverlay.jsx';
import {
    INBOX_COUNT,
    MY_TUTORS,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_SIDEBAR_GROUPS,
} from './fixtures.js';
import useTutorsSession, { createRecordForTutor } from './useTutorsSession.js';
import TutorsViews from './TutorsViews.jsx';

export { createRecordForTutor };
export const FLOW_PATTERNS = ['Common actions', 'Navigation'];

/**
 * TutorsFlow: the supervisor's Tutors journey as a standalone Flow.
 *
 * Hosts TutorsPage and TutorRecordPage inside one Frame and Sidebar,
 * with Drill into a tutor's record and climb back out to the list.
 */
const TutorsFlow = ({
    tutors = MY_TUTORS,
    records = {},
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    initialScreen = 'list',
    initialActiveTutorId = 'ben-carter',
    initialView = 'my-tutors',
    initialRecordTab = 'profile',
    initialProfileStatus = 'view',
    initialRemoveStatus = 'idle',
    initialListStatus = 'ready',
    initialRecordLoadStatus = 'ready',
    saveProfileOutcome = 'success',
    removeOutcome = 'success',
    remindOutcome = 'sent',
    defaultExportModal = false,
    defaultAddTutorsModal = false,
    defaultSelectedRowKeys = [],
    defaultFilters = {},
    defaultSearch = '',
    onOpenTutor,
    onBackToList,
    onRemind,
    onRemindSelected,
    onExport,
    onSaveProfile,
    onRemoveTutor,
    onAddTutorsSuccess,
    onImportTutorsSuccess,
    onInbox = () => {},
}) => {
    const rootRef = useRef(null);

    const session = useTutorsSession({
        tutors,
        records,
        account,
        initialScreen,
        initialActiveTutorId,
        initialView,
        initialRecordTab,
        initialProfileStatus,
        initialRemoveStatus,
        initialListStatus,
        initialRecordLoadStatus,
        saveProfileOutcome,
        removeOutcome,
        remindOutcome,
        defaultExportModal,
        defaultAddTutorsModal,
        defaultSelectedRowKeys,
        defaultFilters,
        defaultSearch,
        onOpenTutor,
        onBackToList,
        onRemind,
        onRemindSelected,
        onExport,
        onSaveProfile,
        onRemoveTutor,
        onAddTutorsSuccess,
        onImportTutorsSuccess,
        onInbox,
    });

    const prevDepthRef = useRef(session.drillController.depth);
    useEffect(() => {
        if (session.drillController.depth > 0 && prevDepthRef.current === 0) {
            const recordH1 = rootRef.current?.querySelector('[data-drill-content] h1') || rootRef.current?.querySelector('h1');
            if (recordH1) {
                recordH1.tabIndex = -1;
                recordH1.focus({ preventScroll: true });
            }
        } else if (session.drillController.depth === 0 && prevDepthRef.current > 0) {
            requestAnimationFrame(() => {
                if (!document.activeElement || document.activeElement === document.body) {
                    const listH1 = rootRef.current?.querySelector('h1');
                    if (listH1) {
                        listH1.tabIndex = -1;
                        listH1.focus({ preventScroll: true });
                    }
                }
            });
        }
        prevDepthRef.current = session.drillController.depth;
    }, [session.drillController.depth]);

    const handleSelect = (rowId) => {
        if (rowId === 'tutors') {
            session.handleBackToList();
        }
    };

    return (
        <div ref={rootRef} style={{ inlineSize: '100%', minBlockSize: '100%' }}>
            <FrameOverlayHost>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={SUPERVISOR_SIDEBAR_GROUPS}
                            tabs={session.sidebarTabs}
                            activeId={session.sidebarActiveId}
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                            onSelect={handleSelect}
                            onSelectTab={session.handleSelectTab}
                            onCloseTab={session.handleCloseTab}
                        />
                    )}
                >
                    <TutorsViews
                        session={session}
                        account={account}
                        inboxCount={inboxCount}
                        onExport={onExport}
                        onImportTutorsSuccess={onImportTutorsSuccess}
                        onInbox={onInbox}
                        onBackToList={onBackToList}
                        defaultExportModal={defaultExportModal}
                        defaultAddTutorsModal={defaultAddTutorsModal}
                    />
                </Frame>
            </FrameOverlayHost>
        </div>
    );
};

TutorsFlow.propTypes = {
    /** The tutor roster. */
    tutors: PropTypes.arrayOf(PropTypes.object),
    /** Pre-built tutor records. */
    records: PropTypes.object,
    /** The logged in user account. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Unread count for notifications. */
    inboxCount: PropTypes.number,
    /** Initial screen: list or record. */
    initialScreen: PropTypes.oneOf(['list', 'record']),
    /** Initial active tutor id when starting on a record. */
    initialActiveTutorId: PropTypes.string,
    /** Initial view for TutorsPage. */
    initialView: PropTypes.oneOf(['my-tutors', 'all-tutors']),
    /** Initial tab for TutorRecordPage. */
    initialRecordTab: PropTypes.oneOf(['profile', 'status', 'schedule']),
    /** Initial profile status. */
    initialProfileStatus: PropTypes.oneOf(['view', 'editing', 'saved', 'failed']),
    /** Initial remove status. */
    initialRemoveStatus: PropTypes.oneOf(['idle', 'confirming', 'failed']),
    /** Initial list loading/error status. */
    initialListStatus: PropTypes.oneOf(['ready', 'loading', 'failed']),
    /** Initial record loading/error status. */
    initialRecordLoadStatus: PropTypes.oneOf(['ready', 'loading', 'failed']),
    /** Outcome when saving a profile. */
    saveProfileOutcome: PropTypes.oneOf(['success', 'failure', 'failed', 'fail-first']),
    /** Outcome when removing a tutor. */
    removeOutcome: PropTypes.oneOf(['success', 'failure', 'failed', 'fail-first']),
    /** Outcome when sending a reminder. */
    remindOutcome: PropTypes.oneOf(['sent', 'failed', 'fail-first']),
    /** Default open state of export modal. */
    defaultExportModal: PropTypes.bool,
    /** Default open state of add tutors modal. */
    defaultAddTutorsModal: PropTypes.bool,
    /** Pre-selected row keys. */
    defaultSelectedRowKeys: PropTypes.arrayOf(PropTypes.string),
    /** Default filters. */
    defaultFilters: PropTypes.object,
    /** Default search query. */
    defaultSearch: PropTypes.string,
    /** Handler called when a tutor row is clicked. */
    onOpenTutor: PropTypes.func,
    /** Handler called when returning to list. */
    onBackToList: PropTypes.func,
    /** Handler called when reminding a single tutor. */
    onRemind: PropTypes.func,
    /** Handler called when reminding selected tutors. */
    onRemindSelected: PropTypes.func,
    /** Handler called on export. */
    onExport: PropTypes.func,
    /** Handler called on saving profile. */
    onSaveProfile: PropTypes.func,
    /** Handler called on removing a tutor. */
    onRemoveTutor: PropTypes.func,
    /** Handler called on adding a single tutor. */
    onAddTutorsSuccess: PropTypes.func,
    /** Handler called on importing CSV tutors. */
    onImportTutorsSuccess: PropTypes.func,
    /** Handler called on inbox click. */
    onInbox: PropTypes.func,
};

export default TutorsFlow;
