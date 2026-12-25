import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Card,
    DynamicTable,
    EmptyState,
    Frame,
    Illustration,
    Link,
    Page,
    PageHeader,
    Section,
    Sidebar,
    Skeleton,
    Table,
    Tabs,
    VisuallyHidden,
} from '@/components';

import { HELP_CENTER } from '../../shared/helpCenter.js';
import { REFLECTIONS_PAGE, TODAY_SESSION_TAB, TUTOR } from '../fixtures.js';
import ReflectionDueCard, { BANNER } from './ReflectionDueCard.jsx';
import ReflectionChartsCard, { cardRow } from './ReflectionChartsCard.jsx';
import ReflectionsTable, { HEAD, VIEWS } from './ReflectionsTable.jsx';

export { BANNER, ReflectionDueCard, ReflectionDueCard as DueBanner };
export { ReflectionChartsCard, ReflectionChartsCard as PastWeek, ReflectionChartsCard as Charts };
export { ReflectionsTable, ReflectionsTable as AllReflections, VIEWS };

/** The patterns this page follows, declared for its agent view (`npm run generate:flow-views`). */
export const FLOW_PATTERNS = ['Filtering', 'Empty', 'Loading', 'Errors', 'Indicators', 'Navigation'];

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

/** The same rows with no count on Feedback. */
const NEW_TUTOR_GROUPS = REFLECTIONS_SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.map(({ count, countLabel, ...row }) => row),
}));

/** The open tabs the tutor Sidebar draws on Reflections. */
export const REFLECTIONS_SIDEBAR_TABS = {
    sessions: [TODAY_SESSION_TAB],
};

/**
 * The Sidebar as the boards draw it for a tutor on Reflections: the role's
 * rows plus Clips under Training and Reflections and Feedback under the
 * Toolkit, the open session tab under Sessions, and the account row with its
 * notifications bell. There is no Inbox row. A new tutor has no feedback to
 * rate yet, so the Feedback row has no count.
 */
const ReflectionsSidebar = ({ onInbox, isNew }) => (
    <Sidebar
        user="tutor"
        storageKey={null}
        activeId="toolkit-reflections"
        lessonsLeft={2}
        account={TUTOR}
        inboxCount={3}
        onInbox={onInbox}
        groups={isNew ? NEW_TUTOR_GROUPS : REFLECTIONS_SIDEBAR_GROUPS}
        tabs={REFLECTIONS_SIDEBAR_TABS}
    />
);

ReflectionsSidebar.propTypes = {
    onInbox: PropTypes.func.isRequired,
    isNew: PropTypes.bool,
};

const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap: `var(${gap})` });

/** The list's columns while it loads: nothing to sort yet. */
const LOADING_HEAD = { cells: HEAD.cells.map((cell) => ({ ...cell, isSortable: false })) };

/** A bar in each cell, near the width of what the column holds. */
const LOADING_ROWS = Array.from({ length: 8 }, (_, index) => ({
    key: `loading-${index}`,
    cells: [
        { key: 'date', content: <Skeleton shape="text" width={80} /> },
        { key: 'time', content: <Skeleton shape="text" width={92} /> },
        { key: 'school', content: <Skeleton shape="text" width={96} /> },
        { key: 'period', content: <Skeleton shape="text" width={148} /> },
        { key: 'students', content: <Skeleton shape="text" width={104} /> },
        { key: 'status', content: <Skeleton shape="text" width={68} /> },
        { key: 'action', content: null },
    ],
}));

/** Bars that sit side by side and wrap where the text they stand for wraps, so a line that breaks loaded breaks loading. */
const LoadingText = ({ widths }) => widths.flatMap((width, index) => [index ? ' ' : null, <Skeleton key={width} shape="text" width={width} />]);

LoadingText.propTypes = {
    widths: PropTypes.arrayOf(PropTypes.number).isRequired,
};

/** One chart card while it loads: its title, its caption when it has one, and the space its chart takes. */
const LoadingChart = ({ title, caption, children }) => (
    <Card title={<Skeleton shape="text" width={title} />} description={caption && <Skeleton shape="text" width={caption} />}>
        <div style={column('--card-stack-md')}>{children}</div>
    </Card>
);

LoadingChart.propTypes = {
    title: PropTypes.number.isRequired,
    caption: PropTypes.number,
    children: PropTypes.node.isRequired,
};

/** While the reflections load: the top card, the three charts and the list, each in the shape it will have. */
const Loading = () => (
    <div aria-busy="true" aria-hidden="true" inert style={column('--page-stack-md')}>
        <Card
            surface="raised"
            title={<Skeleton shape="text" width={144} />}
            description={<LoadingText widths={[204, 196]} />}
            actions={(
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-xl)' }}>
                    <div style={{ ...column('--stack-sm'), inlineSize: 'var(--width-1500)' }}>
                        <Skeleton shape="text" />
                        <Skeleton shape="rect" width="100%" height="var(--progress-bar-height)" radius="element-radius-full" />
                    </div>
                    <Skeleton shape="rect" width={134} height="var(--control-md)" radius="element-radius-md" />
                </div>
            )}
        />
        <Section title={<Skeleton shape="text" width={88} />} description={<Skeleton shape="text" width={110} />}>
            <div style={cardRow}>
                <LoadingChart title={104}>
                    <Skeleton shape="rect" width="100%" height={200} radius="element-radius-md" />
                </LoadingChart>
                <LoadingChart title={96}>
                    <Skeleton shape="rect" width="100%" height="var(--height-150)" radius="element-radius-md" />
                    <Skeleton shape="text" lines={3} />
                </LoadingChart>
                <LoadingChart title={100} caption={70}>
                    {['first', 'second'].map((student) => (
                        <div key={student} style={{ display: 'flex', alignItems: 'center', blockSize: 'var(--height-100)' }}>
                            <Skeleton shape="text" />
                        </div>
                    ))}
                </LoadingChart>
            </div>
        </Section>
        <Table
            isLoading
            title="All reflections"
            views={(
                <Tabs appearance="pill" value="all" aria-label="Which reflections">
                    {VIEWS.map((v) => <Tabs.Tab key={v.key} value={v.key} disabled>{v.label}</Tabs.Tab>)}
                </Tabs>
            )}
        >
            <DynamicTable label="Reflections" head={LOADING_HEAD} rows={LOADING_ROWS} />
        </Table>
    </div>
);

/** When the reflections fail to load: what happened and Try again, in the empty-state slot as the Errors pattern places a load failure. */
const LoadError = ({ onRetry }) => (
    <div role="alert">
        <EmptyState
            spacing="compact"
            image={<Illustration scene="couldnt-load" size={160} />}
            header="Your reflections didn’t load"
            description="Check your connection, then try again."
            primaryAction={<Button appearance="primary" text="Try again" onClick={onRetry} />}
        />
    </div>
);

LoadError.propTypes = {
    onRetry: PropTypes.func.isRequired,
};

/** A new tutor, before the first session: when the first reflection is due, and the Help Center article on writing one. */
const NewTutor = () => (
    <EmptyState
        image={<Illustration scene="first-sign-in" size={240} />}
        header="No reflections yet"
        description="Your first one is due 24 hours after your first session ends."
        primaryAction={<Link href={HELP_CENTER.reflections} isOpenInNewWindow>How reflections work</Link>}
    />
);

/** The load's hidden status, mounted in every state: "Loading reflections…", then "Reflections loaded". A page that opens loaded says nothing. */
const LoadStatus = ({ status }) => {
    const [text, setText] = useState('');
    const wasLoading = useRef(false);
    useEffect(() => {
        if (status === 'loading') setText('Loading reflections…');
        else setText(wasLoading.current && !status ? 'Reflections loaded' : '');
        wasLoading.current = status === 'loading';
    }, [status]);
    return <VisuallyHidden role="status">{text}</VisuallyHidden>;
};

LoadStatus.propTypes = {
    status: PropTypes.oneOf(['loading', 'error']),
};

/**
 * The body of the Reflections page (everything inside the Frame):
 * the Due banner, the Past week charts, and All reflections; or, in their
 * place, a new tutor's empty state, the loading shapes, or the load that failed.
 */
export const ReflectionsPageBody = ({
    state = 'owed',
    returnFocusTo,
    onOpen,
    onWriteReflection,
    onRetry,
    view,
    onViewChange,
    sort,
    onSortChange,
    page,
    onPageChange,
    listed = (drawn) => drawn,
}) => {
    const data = REFLECTIONS_PAGE[state];
    const rows = listed(data.reflections ?? []);
    const owedCount = rows.filter((row) => row.owed).length;
    const firstOwed = rows.find((row) => row.owed);
    // Back from a form, focus lands on the row's name, or on the banner's Button.
    useEffect(() => {
        if (!returnFocusTo) return;
        const originRow = typeof document !== 'undefined'
            ? document.querySelector(`[data-drill-row="${CSS.escape(returnFocusTo)}"]`)
            : null;
        const target = originRow?.querySelector('a[href], button') ?? originRow;
        target?.focus();
    }, [returnFocusTo]);

    // Try again goes away with the error it sits in, so focus moves to the page title.
    const headerRef = useRef(null);
    const hasRetried = useRef(false);
    useEffect(() => {
        if (!hasRetried.current || data.status === 'error') return;
        hasRetried.current = false;
        const title = headerRef.current?.querySelector('h1');
        if (!title) return;
        title.tabIndex = -1;
        title.focus();
    }, [data.status]);
    const retry = () => {
        hasRetried.current = true;
        onRetry?.();
    };

    return (
        <Page header={<PageHeader ref={headerRef} title="Reflections" />}>
            <LoadStatus status={data.status} />
            {data.status === 'loading' ? <Loading /> : null}
            {data.status === 'error' ? <LoadError onRetry={retry} /> : null}
            {data.isNew ? <NewTutor /> : null}
            {data.reflections ? (
                <>
                    <ReflectionDueCard
                        owedCount={owedCount}
                        nextOwed={firstOwed}
                        oldestOwed={data.oldestOwed}
                        onTime={data.onTime}
                        onWriteReflection={() => onWriteReflection?.(firstOwed)}
                    />
                    <ReflectionChartsCard pastWeek={data.pastWeek} />
                    <ReflectionsTable
                        key={state}
                        reflections={rows}
                        onOpen={onOpen}
                        view={view}
                        onViewChange={onViewChange}
                        sort={sort}
                        onSortChange={onSortChange}
                        page={page}
                        onPageChange={onPageChange}
                    />
                </>
            ) : null}
        </Page>
    );
};

ReflectionsPageBody.propTypes = {
    /** Which state the page opens in: `owed` (board 1.1), `caughtUp` (board 1.2), `new` (a new tutor, nothing to write yet), `loading` or `error`. */
    state: PropTypes.oneOf(Object.keys(REFLECTIONS_PAGE)),
    /**
     * What takes focus when the page opens, as it does back from a form: a
     * row's id for that row's name, or `banner` for the Due banner's Write
     * reflection.
     */
    returnFocusTo: PropTypes.string,
    /** A row, or its word: called with the row (from the fixtures) and what it opens, `write`, `explain-absence` or `view`. */
    onOpen: PropTypes.func,
    /** The Due banner's Write reflection. Called with the first owed row in list order, the one the banner names as next. */
    onWriteReflection: PropTypes.func,
    /** Try again, when the reflections failed to load. */
    onRetry: PropTypes.func,
    /** The active filter pill ('all', 'to-write', 'submitted'). When omitted, AllReflections manages its own state. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called when the filter pill changes. */
    onViewChange: PropTypes.func,
    /** The sorted column and its order, `{ key, sortOrder }`. When omitted, the list holds its own, as it does its page. */
    sort: ReflectionsTable.propTypes.sort,
    /** Called when the tutor sorts a column. */
    onSortChange: PropTypes.func,
    /** The page of the list, from 1. */
    page: PropTypes.number,
    /** Called when the tutor turns the page. */
    onPageChange: PropTypes.func,
    /** The drawn rows as they stand now: a host marks the ones reported this visit (`useSessionForms`). */
    listed: PropTypes.func,
};

/**
 * Toolkit › Reflections: the tutor's own reflections in the Frame with the
 * PLUS Sidebar. The Due banner, the Past week charts, then All reflections.
 * Everything is read from the Toolkit fixtures in memory; a row, or its word,
 * reports which row and action through `onOpen`, and wiring it to the
 * Reflect and No-show forms is the journey's job.
 */
const ReflectionsPage = ({
    state = 'owed',
    returnFocusTo,
    onOpen,
    onWriteReflection,
    onRetry,
    view,
    onViewChange,
    sort,
    onSortChange,
    page,
    onPageChange,
    listed,
    onInbox = () => {},
}) => (
    <Frame sidebarDocked sidebar={<ReflectionsSidebar onInbox={onInbox} isNew={state === 'new'} />}>
        <ReflectionsPageBody
            state={state}
            returnFocusTo={returnFocusTo}
            onOpen={onOpen}
            onWriteReflection={onWriteReflection}
            onRetry={onRetry}
            view={view}
            onViewChange={onViewChange}
            sort={sort}
            onSortChange={onSortChange}
            page={page}
            onPageChange={onPageChange}
            listed={listed}
        />
    </Frame>
);

ReflectionsPage.propTypes = {
    ...ReflectionsPageBody.propTypes,
    /** The account row's notifications bell. */
    onInbox: PropTypes.func,
};

export default ReflectionsPage;
