import React, { useId, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    ButtonItem,
    DropdownMenu,
    DynamicTable,
    EmptyState,
    FilterButton,
    IconButton,
    PopupSelect,
    SearchField,
    Skeleton,
    StatusTag,
    Tooltip,
} from '@/components';
import { Section, Table } from '@/templates';

import { AREAS, DEFAULT_FILTERS, ME, SCOPE_OPTIONS, SCOPE_TEXT, SCOPES, SEVERITIES, STATUS_OPTIONS } from './fixtures.js';

/** The patterns this Part follows, declared for its agent view (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions'];

const ROWS_PER_PAGE = 15;
const ALL = 'All';
const SKELETON_WIDTHS = ['62%', '48%', '70%', '55%', '40%', '66%', '52%', '58%'];

const DECISION_APPEARANCE = {
    Unexcused: 'danger',
    Excused: 'success',
    'Not a violation': 'neutral',
    Reopened: 'neutral',
};

const subtle = { color: 'var(--ds-text-subtle)' };

/** A session date as a number that sorts in time order: "Oct 29" before "Nov 15". */
export const sessionOrder = (session) => {
    const [month, day] = session.split(' ');
    return (month === 'Oct' ? 0 : 100) + Number(day);
};

/**
 * The recordings a Status, Scope, Area, Severity and tutor search leave, in
 * queue order: to review lists High first, then the oldest session first;
 * decided keeps its own order.
 */
export const visibleRecordings = ({ recordings = [], decided = [] }, filters, search) => {
    const query = (search ?? '').trim().toLowerCase();
    const source = filters.status === 'Decided' ? decided : recordings;
    const list = source.filter((r) => (filters.scope !== 'Mine' || r.supervisor === ME)
        && (!query || r.tutor.toLowerCase().includes(query))
        && (filters.area === ALL || r.area === filters.area)
        && (filters.severity === ALL || r.severity === filters.severity));
    if (filters.status === 'Decided') return list;
    return [...list].sort((a, b) => (a.severity === 'High' ? 0 : 1) - (b.severity === 'High' ? 0 : 1)
        || sessionOrder(a.session) - sessionOrder(b.session));
};

/** A tag with a tip, reachable by keyboard: New on today's flags, +N more on a recording with several. */
const TipTag = ({ id, tip, appearance, children }) => (
    <>
        <Tooltip text={tip}>
            <span tabIndex={0} aria-describedby={id}>
                {appearance ? <StatusTag appearance={appearance}>{children}</StatusTag> : <span style={subtle}>{children}</span>}
            </span>
        </Tooltip>
        <span id={id} className="visually-hidden">{tip}</span>
    </>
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
 * reviewing; a search and filter row (Status, Scope, Area, Severity) with a
 * count and Reset filters once filtered; then the table with a pager. A
 * recording's tutor opens it in the page's Panel; its moment opens the full
 * review. Filters and search live in memory unless the page owns them.
 */
const FlagsTable = ({
    recordings = [],
    decided = [],
    totals = { open: 0, decided: 0 },
    today = { short: '', long: '' },
    status = 'ready',
    filters: filtersProp,
    defaultFilters,
    onFilterChange,
    search: searchProp,
    defaultSearch = '',
    onSearchChange,
    openId = null,
    onOpenRecording,
    onReviewRecording,
    onStartReviewing,
    onExport,
    onRetry,
    moreButtonRef,
}) => {
    const id = useId();

    const [ownFilters, setOwnFilters] = useState(() => ({ ...DEFAULT_FILTERS, ...defaultFilters }));
    const filters = filtersProp ?? ownFilters;
    const [ownSearch, setOwnSearch] = useState(defaultSearch);
    const search = searchProp ?? ownSearch;

    const setFilters = (next) => {
        if (filtersProp === undefined) setOwnFilters(next);
        onFilterChange?.(next);
    };
    const setFilter = (key, value) => setFilters({ ...filters, [key]: value });
    const setSearch = (value) => {
        if (searchProp === undefined) setOwnSearch(value);
        onSearchChange?.(value);
    };

    const isDecided = filters.status === 'Decided';
    const isMine = filters.scope === 'Mine';
    const busy = status !== 'ready';
    const list = useMemo(() => visibleRecordings({ recordings, decided }, filters, search), [recordings, decided, filters, search]);
    const filteredLocally = Boolean(search.trim()) || filters.area !== ALL || filters.severity !== ALL;
    const caughtUp = !busy && !isDecided && isMine && !filteredLocally && list.length === 0;
    const allTotal = isDecided ? totals.decided : totals.open;
    const showsCount = !busy && (isMine || isDecided || filteredLocally);
    const showsSupervisor = !isMine;

    const resetFilters = () => {
        setSearch('');
        setFilters({ ...filters, scope: 'All tutors', area: ALL, severity: ALL });
    };

    const openIndex = openId ? list.findIndex((r) => r.id === openId) : -1;
    const oldestHigh = list.find((r) => r.severity === 'High') ?? list[0];

    const head = {
        cells: [
            { key: 'tutor', content: 'Tutor', isSortable: !busy },
            { key: 'moment', content: 'First flagged moment', isSortable: !busy },
            { key: 'area', content: 'Area', isSortable: !busy },
            ...(showsSupervisor ? [{ key: 'supervisor', content: 'Supervisor', isSortable: !busy }] : []),
            { key: 'session', content: 'Session', isSortable: !busy },
        ],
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
        : list.map((r) => {
            const isNew = !isDecided && r.flagged === today.short;
            const more = r.flags - 1;
            return {
                key: r.id,
                onClick: isDecided ? undefined : () => onOpenRecording?.(r),
                cells: [
                    {
                        key: r.tutor,
                        content: isDecided ? r.tutor : (
                            <Button
                                appearance="link"
                                text={r.tutor}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onOpenRecording?.(r);
                                }}
                            />
                        ),
                    },
                    {
                        key: r.moment,
                        overflow: 'wrap',
                        content: (
                            <span style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                {r.severity === 'High' && <StatusTag appearance="danger">High</StatusTag>}
                                {isNew && <TipTag id={`${id}-${r.id}-new`} tip={`Flagged today, ${today.long}`} appearance="success">New</TipTag>}
                                <Button
                                    appearance="link"
                                    text={r.moment}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onReviewRecording?.(r);
                                    }}
                                />
                                {!isDecided && more > 0 && (
                                    <TipTag id={`${id}-${r.id}-more`} tip={`${r.flags} flags in this recording; you decide them in order`}>
                                        {`+${more} more`}
                                    </TipTag>
                                )}
                                {isDecided && <StatusTag appearance={DECISION_APPEARANCE[r.decision]}>{r.decision}</StatusTag>}
                            </span>
                        ),
                    },
                    { key: r.area, content: r.area },
                    ...(showsSupervisor ? [{ key: r.supervisor === ME ? 'You' : r.supervisor, content: r.supervisor === ME ? 'You' : r.supervisor }] : []),
                    { key: sessionOrder(r.session), content: <span style={subtle}>{r.session}</span> },
                ],
            };
        });

    const options = (values) => [ALL, ...values].map((value) => ({ label: value, value }));
    const filterButtons = [
        { key: 'status', label: 'Status', text: filters.status, options: STATUS_OPTIONS },
        {
            key: 'scope',
            label: 'Scope',
            text: SCOPE_TEXT[filters.scope],
            options: SCOPE_OPTIONS,
        },
        { key: 'area', label: 'Area', text: filters.area, options: options(AREAS) },
        { key: 'severity', label: 'Severity', text: filters.severity, options: options(SEVERITIES) },
    ];

    const toolbar = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flexWrap: 'wrap', inlineSize: '100%' }}>
            <SearchField placeholder="Search tutor" label="Search flags by tutor" spacing="compact" value={search} onValueChange={setSearch} />
            {filterButtons.map((filter) => (
                <PopupSelect
                    key={filter.key}
                    id={`${id}-${filter.key}`}
                    trigger={<FilterButton label={filter.label} text={filter.text} />}
                    value={filters[filter.key]}
                    options={filter.options}
                    onChange={(value) => setFilter(filter.key, value)}
                    isSearchable={false}
                />
            ))}
            {showsCount && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', marginInlineStart: 'auto' }}>
                    <span className="body-sm" style={subtle} role="status">{`${list.length} of ${allTotal} recordings`}</span>
                    <Button appearance="subtle" text="Reset filters" onClick={resetFilters} />
                </div>
            )}
        </div>
    );

    const actions = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
            <DropdownMenu
                trigger={<IconButton ref={moreButtonRef} icon="ellipsis" label="More actions" appearance="default" />}
                placement="bottom-end"
            >
                <ButtonItem onClick={() => onExport?.()}>Export as CSV</ButtonItem>
            </DropdownMenu>
            {!isDecided && !caughtUp && status !== 'error' && (
                <Tooltip text={status === 'loading' ? 'Waits for the queue to load' : 'Opens the oldest High first'}>
                    <Button
                        appearance="primary"
                        text="Start reviewing"
                        isDisabled={status === 'loading'}
                        onClick={() => onStartReviewing?.(oldestHigh)}
                    />
                </Tooltip>
            )}
        </div>
    );

    const [otherSupervisor, otherScope] = Object.entries(SCOPES).find(([name]) => name !== ME);
    const caughtUpView = (
        <EmptyState
            header="You’re caught up"
            description={`Every recording in your scope (${SCOPES[ME].long}) is decided. ${totals.open} recordings wait in ${otherSupervisor}’s scope (${otherScope.long}).`}
            primaryAction={<Button appearance="default" text="See all tutors" onClick={() => setFilter('scope', 'All tutors')} />}
        />
    );

    const errorView = (
        <EmptyState
            spacing="compact"
            header="Flags didn’t load"
            description="The recordings service didn’t respond. Decisions you saved are kept."
            primaryAction={<Button appearance="default" text="Try again" onClick={() => onRetry?.()} />}
        />
    );

    return (
        <div data-testid="flags-table">
            <Section title="Flagged recordings" actions={actions} search={toolbar} hasNoMatches={list.length === 0}>
                {caughtUp ? caughtUpView : (
                    <Table>
                        <DynamicTable
                            key={`${filters.status}-${filters.scope}`}
                            head={head}
                            rows={rows}
                            label="Flagged recordings"
                            noun="recordings"
                            rowsPerPage={status === 'ready' ? ROWS_PER_PAGE : undefined}
                            highlightedRowIndex={openIndex >= 0 ? openIndex : undefined}
                            state={status === 'error' ? 'error' : (list.length === 0 && status === 'ready' ? 'no results' : undefined)}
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
    session: PropTypes.string.isRequired,
    flagged: PropTypes.string,
    at: PropTypes.string,
    flags: PropTypes.number,
    decision: PropTypes.string,
});

FlagsTable.propTypes = {
    /** Recordings still to review, in every scope. */
    recordings: PropTypes.arrayOf(recordingShape),
    /** Recordings already decided, in every scope. */
    decided: PropTypes.arrayOf(recordingShape),
    /** How many recordings each Status holds across every scope: `{ open, decided }`. */
    totals: PropTypes.shape({ open: PropTypes.number, decided: PropTypes.number }),
    /** Today's date, `{ short: 'Nov 19', long: 'Thu Nov 19' }`: a flag from today is New. */
    today: PropTypes.shape({ short: PropTypes.string, long: PropTypes.string }),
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
    /** The recording open in the page's Panel, marked in the table. */
    openId: PropTypes.string,
    /** Called with a recording when its row or tutor is pressed. */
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
