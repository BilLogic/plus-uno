import React, { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, FlagGroup, Frame, Heading, Page, PageHeader, Sidebar, Tabs } from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import { BESIDE_PANEL } from '../sessions/panelPieces.jsx';
import { NOW } from '../sessions/scheduleFixtures.js';
import { INBOX_COUNT, SUPERVISOR_ACCOUNT, SUPERVISOR_SIDEBAR_GROUPS } from '../tutors/fixtures.js';
import AddStudentModal from './AddStudentModal.jsx';
import RequestsTable from './RequestsTable.jsx';
import { DECIDED, REQUESTS, STUDENTS } from './studentFixtures.js';
import RosterTable from './RosterTable.jsx';
import { useRoster } from './useRoster.jsx';

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Navigation', 'Filtering', 'Search', 'Forms', 'Empty', 'Loading', 'Errors', 'Common actions', 'Notifications'];

export const ROSTER_FLAGS = 'roster-flags';

/** The supervisor Sidebar, with the Students row counting the requests to decide. */
const sidebarGroups = (waiting) => SUPERVISOR_SIDEBAR_GROUPS.map((group) => (group.id !== 'admin' ? group : {
    ...group,
    items: group.items.map((item) => (item.id !== 'admin-students' ? item : {
        ...item,
        count: waiting || undefined,
        countLabel: `${waiting} roster ${waiting === 1 ? 'request' : 'requests'}`,
    })),
}));

/** The decisions' Flags over the page, whichever tab made them. Drawn from inside the Page, whose width it reads. */
const PageFlags = ({ flags, hasPanel }) => {
    const isNarrow = usePageNarrow();
    return (
        <FlagGroup
            position="top-end"
            data-testid={ROSTER_FLAGS}
            // On a narrow page the Panel leaves no room beside it: the Flags sit over its top.
            style={hasPanel && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
            flags={flags}
        />
    );
};

PageFlags.propTypes = { flags: PropTypes.arrayOf(PropTypes.object).isRequired, hasPanel: PropTypes.bool };

const TABS = [{ value: 'students', label: 'All students' }, { value: 'requests', label: 'Roster requests' }];

/**
 * Admin › Students: who is on every roster, and everything waiting to change
 * one. All students finds a student at any school. Roster requests holds what
 * tutors, teachers and each school's own system ask for, decided one at a time
 * in a Panel that shows the change first; what was decided can be taken back
 * for 14 days.
 *
 * The page keeps every decision, so both tabs, the Sidebar's count and each
 * preview read the same records. Everything is read from the fixtures into
 * memory and reported through callbacks.
 */
const StudentsPage = ({
    students = STUDENTS,
    requests = REQUESTS,
    decided = DECIDED,
    now = NOW,
    status = 'ready',
    onRetry,
    account = SUPERVISOR_ACCOUNT,
    inboxCount = INBOX_COUNT,
    defaultTab = 'students',
    onTabChange,
    studentsView,
    requestsView,
    addStudent,
    onExport,
    onDecide,
    onUndo,
    onAskTeacher,
    onAdd,
    onInbox = () => {},
}) => {
    const [host, setHost] = useState(null);
    const [tab, setTab] = useState(defaultTab);
    // A tab is drawn from its first visit on, then kept, so its filters and page are there on the way back.
    const [visited, setVisited] = useState([defaultTab]);
    const [ask, setAsk] = useState(null);
    const asks = useRef(0);
    const [openPanels, setOpenPanels] = useState({});
    const [adding, setAdding] = useState(addStudent ? {} : null);
    const held = useRoster({ students, requests, decided, supervisor: account.name, now, onDecide, onUndo, onAskTeacher, onAdd });

    const go = (next) => {
        setTab(next);
        setVisited((prev) => (prev.includes(next) ? prev : [...prev, next]));
        onTabChange?.(next);
    };
    const openRequest = (id) => {
        asks.current += 1;
        setAsk({ id, at: asks.current });
        go('requests');
    };

    const report = useCallback((name, isOpen) => setOpenPanels((prev) => (Boolean(prev[name]) === isOpen ? prev : { ...prev, [name]: isOpen })), []);
    const reporters = useRef({});
    TABS.forEach(({ value }) => { reporters.current[value] ??= (isOpen) => report(value, isOpen); });
    const shared = (name) => ({ panelContainer: host, isActive: tab === name, onPanelOpenChange: reporters.current[name], status, onRetry, now });

    const content = {
        students: () => (
            <RosterTable
                {...studentsView}
                {...shared('students')}
                students={held.students}
                requests={held.open}
                asked={held.asked}
                onAskTeacher={(classId) => held.askTeacher(classId)}
                onOpenRequest={openRequest}
                onAddStudent={() => setAdding({})}
            />
        ),
        requests: () => <RequestsTable {...requestsView} {...shared('requests')} held={held} onFindOrAdd={(request) => setAdding({ request })} openRequest={ask ?? undefined} />,
    };

    return (
        <div ref={setHost} style={{ position: 'relative', inlineSize: '100%', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <Frame
                    sidebarDocked
                    sidebar={(
                        <Sidebar
                            storageKey={null}
                            groups={sidebarGroups(held.open.length)}
                            activeId="admin-students"
                            account={account}
                            inboxCount={inboxCount}
                            onInbox={onInbox}
                        />
                    )}
                >
                    <Page
                        header={(
                            <PageHeader
                                disableTitleStyles
                                title={(
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <Heading size="xxl">Students</Heading>
                                        <p className="body-default" style={{ margin: 0, color: 'var(--ds-text-subtle)' }}>
                                            Every roster across your schools.
                                        </p>
                                    </div>
                                )}
                                actions={(
                                    <>
                                        <Button appearance="default" text="Export" onClick={() => onExport?.(held.students)} />
                                        <Button appearance="primary" text="Add student" onClick={() => setAdding({})} disabled={status !== 'ready'} />
                                    </>
                                )}
                            />
                        )}
                    >
                        <Tabs value={tab} onValueChange={go} aria-label="Students views">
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
                        {host && held.flags.length > 0 && createPortal(<PageFlags flags={held.flags} hasPanel={Boolean(openPanels[tab])} />, host)}
                    </Page>
                </Frame>
            </div>
            {adding && (
                <AddStudentModal
                    open
                    {...(adding.request ? { defaultSearch: adding.request.name, defaultClassId: adding.request.classId } : addStudent)}
                    students={held.students}
                    onAdd={(choice) => held.add(choice, adding.request)}
                    onClose={() => setAdding(null)}
                />
            )}
        </div>
    );
};

StudentsPage.propTypes = {
    /** Every student. Defaults to the fixtures'. */
    students: RosterTable.propTypes.students,
    /** What waits for a decision. Defaults to the fixtures'. */
    requests: PropTypes.arrayOf(PropTypes.object),
    /** What was decided before, newest first. Defaults to the fixtures'. */
    decided: PropTypes.arrayOf(PropTypes.object),
    /** The moment it is, in local time. */
    now: PropTypes.string,
    /** Whether the records are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
    /** The signed-in supervisor. */
    account: PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, role: PropTypes.string }),
    /** Unread count on the Sidebar's bell. */
    inboxCount: PropTypes.number,
    /** The tab it opens on. */
    defaultTab: PropTypes.oneOf(TABS.map(({ value }) => value)),
    /** Called with the tab when it changes. */
    onTabChange: PropTypes.func,
    /** How All students opens: any of its `default` props. */
    studentsView: PropTypes.object,
    /** How Roster requests opens: any of its `default` props. */
    requestsView: PropTypes.object,
    /** Opens with Add student showing: any of its `default` props. */
    addStudent: PropTypes.object,
    /** Called with every student from Export. */
    onExport: PropTypes.func,
    /** Called at once with the request and the decision, `outcome` first. A promise that fails puts the request back and says so. */
    onDecide: PropTypes.func,
    /** Called with a decision to take back, `before` holding the records of an older one. A promise that fails leaves it standing and says so. */
    onUndo: PropTypes.func,
    /** Called with a class, and the request that asked, when its roster is to be emailed to its teacher. */
    onAskTeacher: PropTypes.func,
    /** Called with the decision that adds a student. A promise that fails keeps the form open with what was typed. */
    onAdd: PropTypes.func,
    /** The Sidebar's bell. */
    onInbox: PropTypes.func,
};

export default StudentsPage;
