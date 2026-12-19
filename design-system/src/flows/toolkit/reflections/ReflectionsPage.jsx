import React, { useEffect } from 'react';
import PropTypes from 'prop-types';

import { PageHeader, Sidebar } from '@/components';
import { Frame, Page } from '@/templates';

import { REFLECTIONS_PAGE, TODAY_SESSION_TAB, TUTOR } from '../fixtures.js';
import ReflectionDueCard, { BANNER } from './ReflectionDueCard.jsx';
import ReflectionChartsCard, { NeedsSupportBars } from './ReflectionChartsCard.jsx';
import ReflectionsTable, { VIEWS } from './ReflectionsTable.jsx';

export { BANNER, ReflectionDueCard, ReflectionDueCard as DueBanner };
export { ReflectionChartsCard, ReflectionChartsCard as PastWeek, ReflectionChartsCard as Charts, NeedsSupportBars };
export { ReflectionsTable, ReflectionsTable as AllReflections, VIEWS };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Empty', 'Indicators', 'Navigation'];

/** The groups the tutor Sidebar draws on Reflections. */
export const REFLECTIONS_SIDEBAR_GROUPS = [
    { id: 'training', items: [{ id: 'clips', text: 'Clips', icon: 'circle-play' }] },
    {
        id: 'toolkit',
        items: [
            { id: 'toolkit-reflections', text: 'Reflections', icon: 'file-lines' },
            { id: 'feedback', text: 'Feedback', icon: 'message', count: 2, countLabel: '2 unseen feedback items' },
        ],
    },
];

/** The open tabs the tutor Sidebar draws on Reflections. */
export const REFLECTIONS_SIDEBAR_TABS = {
    sessions: [TODAY_SESSION_TAB],
};

/**
 * The Sidebar as the boards draw it for a tutor on Reflections: the role's
 * rows plus Clips under Training and Reflections and Feedback under the
 * Toolkit, the open session tab under Sessions, and the account row with its
 * notifications bell. There is no Inbox row.
 */
const ReflectionsSidebar = ({ onInbox }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="toolkit-reflections"
        lessonsLeft={2}
        account={TUTOR}
        inboxCount={3}
        onInbox={onInbox}
        groups={REFLECTIONS_SIDEBAR_GROUPS}
        tabs={REFLECTIONS_SIDEBAR_TABS}
    />
);

ReflectionsSidebar.propTypes = {
    onInbox: PropTypes.func.isRequired,
};

/**
 * After a form, the Sidebar fades its main rows back in. Focus stays off the
 * opener until that fade finishes, so the rows are read at full contrast.
 * Area-change focus on the page title is left alone.
 * @returns {(() => void) | undefined} Cleanup that stops waiting for the fade.
 */
const holdOpenerFocusUntilSidebarSettles = () => {
    if (typeof document === 'undefined') return undefined;
    const swap = document.querySelector('.plus-template-sidebar__swap');
    const opener = document.activeElement;
    if (
        !swap?.hasAttribute('data-swapping')
        || !(opener instanceof HTMLElement)
        || opener === document.body
        || !opener.closest('[data-drill-row]')
    ) {
        return undefined;
    }
    opener.blur();
    let live = true;
    const restore = () => {
        if (!live || swap.hasAttribute('data-swapping')) return;
        if (opener.isConnected) opener.focus({ preventScroll: true });
    };
    const observer = new MutationObserver(restore);
    observer.observe(swap, { attributes: true, attributeFilter: ['data-swapping'] });
    restore();
    return () => {
        live = false;
        observer.disconnect();
        // A remount must see the opener focused, or the next hold never starts.
        if (opener.isConnected) opener.focus({ preventScroll: true });
    };
};

/**
 * The body of the Reflections page (everything inside the Frame):
 * the Due banner, the Past week charts, and All reflections.
 */
export const ReflectionsPageBody = ({
    state = 'owed',
    returnFocusTo,
    onOpen,
    onWriteReflection,
    view,
    onViewChange,
}) => {
    const data = REFLECTIONS_PAGE[state];
    const owedCount = data.reflections.filter((row) => row.owed).length;
    const firstOwed = data.reflections.find((row) => row.owed);
    // Back from a form, focus lands on the Button that opened it.
    useEffect(() => {
        if (!returnFocusTo) return;
        const originRow = typeof document !== 'undefined'
            ? document.querySelector(`[data-drill-row="${CSS.escape(returnFocusTo)}"]`)
            : null;
        const target = originRow?.querySelector('button') ?? originRow;
        target?.focus();
    }, [returnFocusTo]);
    // Climb focuses the opener as the list returns. Hold that focus until the
    // Sidebar fade ends, which is after this effect and after the climb layout.
    useEffect(() => holdOpenerFocusUntilSidebarSettles(), []);

    return (
        <Page header={<PageHeader title="Reflections" />}>
            <ReflectionDueCard
                owedCount={owedCount}
                oldestOwed={data.oldestOwed}
                onTime={data.onTime}
                onWriteReflection={() => onWriteReflection?.(firstOwed)}
            />
            <ReflectionChartsCard pastWeek={data.pastWeek} />
            <ReflectionsTable
                key={state}
                reflections={data.reflections}
                onOpen={onOpen}
                view={view}
                onViewChange={onViewChange}
            />
        </Page>
    );
};

ReflectionsPageBody.propTypes = {
    /** Which drawn state the page opens in: `owed` (board 1.1) or `caughtUp` (board 1.2). */
    state: PropTypes.oneOf(Object.keys(REFLECTIONS_PAGE)),
    /**
     * The Button that takes focus when the page opens, as it does back from
     * the form it opened: a row's id, or `banner` for the Due banner's Write
     * reflection.
     */
    returnFocusTo: PropTypes.string,
    /** A row's Button: called with the row (from the fixtures) and its action, `write`, `explain-absence`, `report` or `view`. */
    onOpen: PropTypes.func,
    /** The Due banner's Write reflection. Called with the oldest owed reflection row. */
    onWriteReflection: PropTypes.func,
    /** The active filter pill ('all', 'to-write', 'submitted'). When omitted, AllReflections manages its own state. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called when the filter pill changes. */
    onViewChange: PropTypes.func,
};

/**
 * Toolkit › Reflections: the tutor's own reflections in the Frame with the
 * PLUS Sidebar. The Due banner, the Past week charts, then All reflections.
 * Everything is read from the Toolkit fixtures in memory; a row's Button
 * reports which row and action through `onOpen`, and wiring it to the
 * Reflect, No-show and Report forms is the journey's job.
 */
const ReflectionsPage = ({
    state = 'owed',
    returnFocusTo,
    onOpen,
    onWriteReflection,
    view,
    onViewChange,
    onInbox = () => {},
}) => (
    <Frame sidebarDocked sidebar={<ReflectionsSidebar onInbox={onInbox} />}>
        <ReflectionsPageBody
            state={state}
            returnFocusTo={returnFocusTo}
            onOpen={onOpen}
            onWriteReflection={onWriteReflection}
            view={view}
            onViewChange={onViewChange}
        />
    </Frame>
);

ReflectionsPage.propTypes = {
    ...ReflectionsPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default ReflectionsPage;
