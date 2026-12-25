import React, { useId, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    ButtonItem,
    DropdownMenu,
    DynamicTable,
    EmptyState,
    FilterButton,
    IconButton,
    Illustration,
    PopupSelect,
    SearchField,
    Skeleton,
    StatusTag,
    Tooltip,
    Section,
    Table,
} from '@/components';

import { AREAS, DEFAULT_FILTERS, SEVERITIES } from './fixtures.js';
import './FlagsTable.scss';

import { usePageNarrow } from '@/lib/pageWidth';

import { DescribedText } from '@/flows/shared/describedControls.jsx';
/** The patterns this Part follows, declared for its agent view (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions'];

/** Rows on one page of the table. */
export const ROWS_PER_PAGE = 15;
const ALL = 'All';

// The columns, in the board's proportions: First flagged moment takes the
// room left, the rest hold a width in steps of the smallest width token, held
// fixed so the moment cannot squeeze them, and the longest Area, a
// supervisor's name and the Session header show whole at every width.
const WIDTH = {
    tutor: 'calc(var(--width-500) * 1.8)',
    area: 'calc(var(--width-500) * 2.6)',
    supervisor: 'calc(var(--width-500) * 1.7)',
    session: 'calc(var(--width-500) * 1.3)',
};
const STATUS_OPTIONS = ['To review', 'Decided'];
const SKELETON_WIDTHS = ['62%', '48%', '70%', '55%', '40%', '66%', '52%', '58%'];

const DECISION_APPEARANCE = {
    Unexcused: 'warning',
    Excused: 'neutral',
    'Not a violation': 'neutral',
    Reopened: 'neutral',
};

const subtle = { color: 'var(--ds-text-subtle)' };

/** An ISO day, "2026-11-18", as the table writes it: "Nov 18". */
export const formatDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** The name the Supervisor column shows: "You" for the signed-in supervisor. */
const supervisorName = (r, supervisor) => (r.supervisor === supervisor ? 'You' : r.supervisor);

/** What a sortable column sorts a recording by. ISO days sort in time order as text. */
const SORT_VALUES = {
    tutor: (r) => r.tutor,
    moment: (r) => r.moment,
    area: (r) => r.area,
    supervisor: (r, supervisor) => supervisorName(r, supervisor),
    session: (r) => r.session,
};

const compareText = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });

/**
 * The recordings a Status, Scope, Area, Severity and tutor search leave, in
 * the order the table shows them. With no column sorted, to review lists High
 * first, then the oldest session first; decided keeps its own order. A sorted
 * column (`{ key, order }`) orders them by that column, ties in queue order.
 */
export const visibleRecordings = ({ recordings = [], decided = [], supervisor }, filters, search, sort) => {
    const query = (search ?? '').trim().toLowerCase();
    const source = filters.status === 'Decided' ? decided : recordings;
    const list = source.filter((r) => (filters.scope !== 'Mine' || r.supervisor === supervisor)
        && (!query || r.tutor.toLowerCase().includes(query))
        && (filters.area === ALL || r.area === filters.area)
        && (filters.severity === ALL || r.severity === filters.severity));
    const queue = filters.status === 'Decided' ? list : [...list].sort((a, b) => (a.severity === 'High' ? 0 : 1) - (b.severity === 'High' ? 0 : 1)
        || compareText(a.session, b.session));
    const value = sort && sort.order !== 'none' ? SORT_VALUES[sort.key] : undefined;
    if (!value) return queue;
    const direction = sort.order === 'descending' ? -1 : 1;
    return queue
        .map((r, index) => ({ r, index }))
        .sort((x, y) => compareText(value(x.r, supervisor), value(y.r, supervisor)) * direction || x.index - y.index)
        .map(({ r }) => r);
};

/** The page of the table a row at `index` sits on. */
export const pageOf = (index) => Math.floor(Math.max(0, index) / ROWS_PER_PAGE) + 1;

/** A value the page owns once it passes it, and the table's own until then. */
const useOwnable = (value, defaultValue, onChange) => {
    const [own, setOwn] = useState(defaultValue);
    const controlled = value !== undefined;
    return [controlled ? value : own, (next) => {
        if (!controlled) setOwn(next);
        onChange?.(next);
    }];
};

/** A tag with a tip, reachable by keyboard: New on today's flags, +N more on a recording with several. The tip is read once, as the description. */
const TipTag = ({ id, tip, appearance, children }) => (
    <DescribedText id={id} tip={tip}>
        {appearance ? <StatusTag appearance={appearance}>{children}</StatusTag> : <span style={subtle}>{children}</span>}
    </DescribedText>
);

TipTag.propTypes = {
    id: PropTypes.string.isRequired,
    tip: PropTypes.string.isRequired,
    appearance: PropTypes.string,
    children: PropTypes.node.isRequired,
};

/**
 * Flags table: the recordings in a supervisor's scope that the AI flagged, one
 * row per recording. A title row with More (Export as CSV) and Start
 * reviewing; a View switch (To review, Decided); a search and three filters
 * (Scope, Area, Severity) with a count and Reset filters once filtered; then the table with a pager.
 * A recording's tutor opens it in the page's Panel; its moment opens the full
 * review. Filters, search, sort and page live in memory unless the page owns
 * them.
 */
const FlagsTable = ({
    recordings = [],
    decided = [],
    supervisor = '',
    scopes = {},
    scopeOptions = [],
    today = { date: '', long: '' },
    status = 'ready',
    filters: filtersProp,
    defaultFilters,
    onFilterChange,
    search: searchProp,
    defaultSearch = '',
    onSearchChange,
    sort: sortProp,
    onSortChange,
    page: pageProp,
    onPageChange,
    openId = null,
    onOpenRecording,
    onReviewRecording,
    onStartReviewing,
    onExport,
    onRetry,
    moreButtonRef,
}) => {
    const id = useId();

    const [filters, setOwnFilters] = useOwnable(filtersProp, { ...DEFAULT_FILTERS, ...defaultFilters }, onFilterChange);
    const [search, setOwnSearch] = useOwnable(searchProp, defaultSearch, onSearchChange);
    const [sort, setSort] = useOwnable(sortProp, { key: undefined, order: 'none' }, onSortChange);
    const [page, setPage] = useOwnable(pageProp, 1, onPageChange);

    const setFilters = (next) => {
        setOwnFilters(next);
        setPage(1);
    };
    const setSearch = (next) => {
        setOwnSearch(next);
        setPage(1);
    };

    const isDecided = filters.status === 'Decided';
    const isMine = filters.scope === 'Mine';
    const busy = status !== 'ready';
    const data = { recordings, decided, supervisor };
    const queue = visibleRecordings(data, filters, search);
    const list = visibleRecordings(data, filters, search, sort);
    const filteredLocally = Boolean(search.trim()) || filters.area !== ALL || filters.severity !== ALL;
    const caughtUp = !busy && !isDecided && isMine && !filteredLocally && list.length === 0;
    // Counted within the scope in view, so the total is of what the list can show.
    const allTotal = (isDecided ? decided : recordings).filter((r) => !isMine || r.supervisor === supervisor).length;
    // Only what the person narrowed is counted: their own scope is where the page starts.
    const showsCount = !busy && filteredLocally;
    const showsSupervisor = !isMine;

    const resetFilters = () => {
        setSearch('');
        setFilters({ ...filters, area: ALL, severity: ALL });
    };

    const pages = Math.max(1, Math.ceil(list.length / ROWS_PER_PAGE));
    const currentPage = Math.min(Math.max(1, page), pages);
    const pageRows = list.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);
    const openIndex = openId ? list.findIndex((r) => r.id === openId) : -1;
    const oldestHigh = queue[0];

    const head = {
        cells: [
            { key: 'tutor', content: 'Tutor', isSortable: !busy, width: WIDTH.tutor },
            { key: 'moment', content: 'First flagged moment', isSortable: !busy, minWidth: 'calc(var(--width-500) * 3)' },
            { key: 'area', content: 'Area', isSortable: !busy, width: WIDTH.area },
            ...(showsSupervisor ? [{ key: 'supervisor', content: 'Supervisor', isSortable: !busy, width: WIDTH.supervisor }] : []),
            { key: 'session', content: 'Session', isSortable: !busy, width: WIDTH.session },
        ],
    };

    const open = (r) => (event) => {
        event?.stopPropagation?.();
        const row = event?.currentTarget?.closest?.('tr');
        onOpenRecording?.(r, row?.querySelector('[data-recording-id]') ?? null);
    };

    const rows = status === 'loading'
        ? SKELETON_WIDTHS.map((width, index) => ({
            key: `skeleton-${index}`,
            cells: [
                { key: 'tutor', content: <Skeleton shape="text" width="var(--width-1400)" /> },
                { key: 'moment', content: <Skeleton shape="text" width={width} /> },
                { key: 'area', content: <Skeleton shape="text" width="var(--width-1500)" /> },
                ...(showsSupervisor ? [{ key: 'supervisor', content: null }] : []),
                { key: 'session', content: <Skeleton shape="text" width="var(--width-500)" /> },
            ],
        }))
        : pageRows.map((r) => {
            const isNew = !isDecided && r.flagged === today.date;
            const more = r.flags - 1;
            return {
                key: r.id,
                onClick: isDecided ? undefined : open(r),
                cells: [
                    {
                        key: r.tutor,
                        content: isDecided ? r.tutor : (
                            <Button appearance="link" text={r.tutor} data-recording-id={r.id} onClick={open(r)} />
                        ),
                    },
                    {
                        key: r.moment,
                        overflow: 'wrap',
                        content: (
                            // One line: the tags, the quote taking the room left, then "+N more". In a narrow
                            // column the tags and "+N more" share the first line and the quote wraps under them.
                            <span className="plus-flag-moment">
                                <span className="plus-flag-moment__line">
                                    {r.severity === 'High' && <span className="plus-flag-moment__note"><StatusTag appearance="danger">High</StatusTag></span>}
                                    {isNew && <span className="plus-flag-moment__note"><TipTag id={`${id}-${r.id}-new`} tip={`Flagged today, ${today.long}`} appearance="discovery">New</TipTag></span>}
                                    <Button
                                        appearance="link"
                                        className="plus-flag-moment__quote"
                                        text={r.moment}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            onReviewRecording?.(r);
                                        }}
                                    />
                                    {!isDecided && more > 0 && (
                                        <span className="plus-flag-moment__note">
                                            <TipTag id={`${id}-${r.id}-more`} tip={`${r.flags} flags in this recording; you decide them in order`}>
                                                {`+${more} more`}
                                            </TipTag>
                                        </span>
                                    )}
                                    {isDecided && <span className="plus-flag-moment__note"><StatusTag appearance={DECISION_APPEARANCE[r.decision]}>{r.decision}</StatusTag></span>}
                                </span>
                            </span>
                        ),
                    },
                    { key: r.area, content: r.area },
                    ...(showsSupervisor ? [{ key: supervisorName(r, supervisor), content: supervisorName(r, supervisor) }] : []),
                    { key: r.session, content: <span style={subtle}>{formatDay(r.session)}</span> },
                ],
            };
        });

    const select = (key, value, options) => (trigger) => (
        <PopupSelect
            id={`${id}-${key}`}
            trigger={trigger}
            value={value}
            options={options}
            onValueChange={(next) => setFilters({ ...filters, [key]: next })}
            isSearchable={false}
        />
    );
    // Status is the one view switch, a View select as on the Tutors list; Scope, Area and Severity are quick filters.
    const narrow = usePageNarrow();
    const viewSwitch = select('status', filters.status, STATUS_OPTIONS)(<FilterButton label="View" text={filters.status} />);
    const searchField = <SearchField placeholder="Search tutor" label="Search flags by tutor" spacing="compact" value={search} onValueChange={setSearch} />;
    const scopeOption = scopeOptions.find((option) => option.value === filters.scope);
    const sectionFilters = [
        { key: 'scope', label: 'Scope', text: scopeOption?.text ?? filters.scope, isSelected: false, menu: select('scope', filters.scope, scopeOptions) },
        { key: 'area', label: 'Area', text: filters.area, isSelected: filters.area !== ALL, menu: select('area', filters.area, [{ value: ALL, label: 'All areas' }, ...AREAS]) },
        { key: 'severity', label: 'Severity', text: filters.severity, isSelected: filters.severity !== ALL, menu: select('severity', filters.severity, [{ value: ALL, label: 'All severities' }, ...SEVERITIES]) },
    ];

    const actions = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
            <DropdownMenu
                trigger={<IconButton ref={moreButtonRef} icon="ellipsis" label="More actions" appearance="default" />}
                placement="bottom-end"
            >
                <ButtonItem onClick={() => onExport?.()}>Export as CSV</ButtonItem>
            </DropdownMenu>
            {!isDecided && !caughtUp && !busy && (
                <Tooltip text="Opens the oldest High first">
                    <Button appearance="primary" text="Start reviewing" onClick={() => onStartReviewing?.(oldestHigh)} />
                </Tooltip>
            )}
        </div>
    );

    const [otherSupervisor] = Object.keys(scopes).filter((name) => name !== supervisor);
    const waiting = recordings.filter((r) => r.supervisor === otherSupervisor).length;
    const caughtUpView = (
        <EmptyState
            image={<Illustration scene="all-caught-up" size={240} />}
            header="You’re caught up"
            description={`Every recording in your scope (${scopes[supervisor]}) is decided. ${waiting} recordings wait in ${otherSupervisor}’s scope (${scopes[otherSupervisor]}).`}
            primaryAction={<Button appearance="primary" text="See all tutors" onClick={() => setFilters({ ...filters, scope: 'All tutors' })} />}
        />
    );

    const noResultsView = (
        <EmptyState
            spacing="compact"
            image={<Illustration scene="no-matches" size={160} />}
            header="No results. Try other filters."
            primaryAction={<Button appearance="default" text="Reset filters" onClick={resetFilters} />}
        />
    );

    const errorView = (
        <EmptyState
            spacing="compact"
            image={<Illustration scene="couldnt-load" size={160} />}
            header="Flags didn’t load"
            description="The recordings service didn’t respond. Decisions you saved are kept."
            primaryAction={<Button appearance="primary" iconBefore="arrow-rotate-right" text="Try again" onClick={() => onRetry?.()} />}
        />
    );

    return (
        <div data-testid="flags-table">
            <Section
                title="Flagged recordings"
                isLoading={status === 'loading'}
                actions={actions}
                // The View select sits beside Search, as on the Tutors list, so the three filters stay in their
                // own slot. On a narrow page it takes the views row, so Search keeps room to type in.
                views={narrow ? viewSwitch : undefined}
                search={narrow ? searchField : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                        {searchField}
                        {viewSwitch}
                    </div>
                )}
                filters={sectionFilters}
                count={showsCount ? `${list.length} of ${allTotal} recordings` : undefined}
                onClearAll={resetFilters}
                hasNoMatches={list.length === 0}
            >
                {caughtUp ? caughtUpView : (
                    <Table>
                        <DynamicTable
                            head={head}
                            isFixedSize
                            rows={rows}
                            label="Flagged recordings"
                            noun="recordings"
                            rowsPerPage={status === 'ready' ? ROWS_PER_PAGE : undefined}
                            totalRows={status === 'ready' ? list.length : undefined}
                            page={currentPage}
                            onPageChange={setPage}
                            sortKey={sort.key}
                            sortOrder={sort.order}
                            onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                            highlightedRowIndex={openIndex >= 0 ? openIndex : undefined}
                            state={status === 'error' ? 'error' : (list.length === 0 && status === 'ready' ? 'no results' : undefined)}
                            noResultsView={noResultsView}
                            errorView={errorView}
                        />
                    </Table>
                )}
            </Section>
        </div>
    );
};

const recordingShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    supervisor: PropTypes.string.isRequired,
    tutor: PropTypes.string.isRequired,
    moment: PropTypes.string.isRequired,
    area: PropTypes.string.isRequired,
    severity: PropTypes.oneOf(SEVERITIES).isRequired,
    /** The session's ISO day, "2026-11-18". */
    session: PropTypes.string.isRequired,
    /** The ISO day the flag landed. */
    flagged: PropTypes.string,
    at: PropTypes.string,
    flags: PropTypes.number,
    decision: PropTypes.string,
});

FlagsTable.propTypes = {
    /** Recordings still to review, in every scope. Every count and the pager come from these rows. */
    recordings: PropTypes.arrayOf(recordingShape),
    /** Recordings already decided, in every scope. */
    decided: PropTypes.arrayOf(recordingShape),
    /** The signed-in supervisor: Mine is their scope, and the Supervisor column names them "You". */
    supervisor: PropTypes.string,
    /** Each supervisor's scope as a sentence names it, by supervisor: `{ 'Sam Rivera': 'CMU, surnames A to K' }`. */
    scopes: PropTypes.objectOf(PropTypes.string),
    /** The Scope filter's options, Mine then All tutors: `{ value, label, text, description }`, `text` the button's. */
    scopeOptions: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.oneOf(['Mine', 'All tutors']).isRequired,
        label: PropTypes.string.isRequired,
        text: PropTypes.string,
        description: PropTypes.string,
    })),
    /** Today, `{ date: '2026-11-19', long: 'Thu Nov 19' }`: a flag from this day is New. */
    today: PropTypes.shape({ date: PropTypes.string, long: PropTypes.string }),
    /** Whether the list is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Controlled filters: `{ status, scope, area, severity }`. */
    filters: PropTypes.shape({
        status: PropTypes.oneOf(['To review', 'Decided']),
        scope: PropTypes.oneOf(['Mine', 'All tutors']),
        area: PropTypes.string,
        severity: PropTypes.string,
    }),
    /** Filters the table starts with; anything left out is To review, Mine, all areas and severities. */
    defaultFilters: PropTypes.object,
    /** Called with every filter when one changes. */
    onFilterChange: PropTypes.func,
    /** Controlled tutor search. */
    search: PropTypes.string,
    /** The search the table starts with. */
    defaultSearch: PropTypes.string,
    /** Called with the search as it is typed. */
    onSearchChange: PropTypes.func,
    /** Controlled sort: `{ key, order }`, a column key and ascending, descending or none. */
    sort: PropTypes.shape({ key: PropTypes.string, order: PropTypes.oneOf(['ascending', 'descending', 'none']) }),
    /** Called with `{ key, order }` when a column head is pressed. */
    onSortChange: PropTypes.func,
    /** Controlled page of the table, from 1. */
    page: PropTypes.number,
    /** Called with the page the pager asks for, and with 1 when the filters or search change. */
    onPageChange: PropTypes.func,
    /** The recording open in the page's Panel, marked in the table. */
    openId: PropTypes.string,
    /** Called with a recording and its row's tutor button when the row or tutor is pressed. */
    onOpenRecording: PropTypes.func,
    /** Called with a recording when its first flagged moment is pressed: the full review. */
    onReviewRecording: PropTypes.func,
    /** Called with the oldest High recording when Start reviewing is pressed. */
    onStartReviewing: PropTypes.func,
    /** Called when Export as CSV is chosen from More actions. */
    onExport: PropTypes.func,
    /** Called when Try again is pressed after the list failed to load. */
    onRetry: PropTypes.func,
    /** A ref to the More actions button, for focus to return to. */
    moreButtonRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
};

export { FlagsTable };
export default FlagsTable;
