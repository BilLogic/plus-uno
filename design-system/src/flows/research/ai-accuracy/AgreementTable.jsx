import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, Illustration, PanelOverlay, StatusTag, Table } from '@/components';

import { monthDay, weekLabel } from '../../toolkit/sessions/slotDates.js';
import { useRowPanel } from '../../shared/useRowPanel.js';
import { column, row, subtle, titleIn } from '../../admin/sessions/panelPieces.jsx';
import SessionsToolbar from '../../admin/sessions/SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from '../../admin/sessions/tableStates.jsx';
import { areaRows, LIVE, summaryOf, topReason } from './accuracyModel.js';
import AreaPanel from './AreaPanel.jsx';
import { Change, Figures, Meter } from './pieces.jsx';
import SpotCheckPanel from './SpotCheckPanel.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Indicators', 'Forms'];

/** What the Panel holds in place of an area while the spot-check is open. */
export const SPOT_CHECK_ID = 'spot-check';
const WEEKS_TO_CHOOSE = 3;
const FIRST_SORT = { key: 'decided', order: 'descending' };

// Column widths, in steps of the smallest width token: the longest area, "Decided", a bar with "30%" and Low agreement,
// "Context makes it fine (6)", "70 to 73%" with its change.
const WIDTH = {
    area: 'calc(var(--width-500) * 2.5)',
    decided: 'calc(var(--width-500) * 1)',
    agreement: 'calc(var(--width-500) * 3)',
    reason: 'calc(var(--width-500) * 2.25)',
    trend: 'calc(var(--width-500) * 2)',
};

const HEAD = {
    cells: [
        { key: 'area', content: 'Area', isSortable: true, minWidth: WIDTH.area },
        { key: 'decided', content: 'Decided', isSortable: true, width: WIDTH.decided, align: 'number' },
        { key: 'agreement', content: 'Agreement', isSortable: true, width: WIDTH.agreement },
        { key: 'reason', content: 'Top reason not a violation', width: WIDTH.reason },
        { key: 'trend', content: 'Over 4 weeks', isSortable: true, width: WIDTH.trend },
    ],
};

// An area with nothing decided has no rate: it sorts under every one that has.
const SORTS = {
    area: (a, b) => a.area.localeCompare(b.area, undefined, { sensitivity: 'base' }),
    decided: (a, b) => a.decided - b.decided,
    agreement: (a, b) => (a.rate ?? -1) - (b.rate ?? -1),
    trend: (a, b) => (a.change ?? -Infinity) - (b.change ?? -Infinity) || 0,
};

const countOf = (entry) => (entry ? `${entry[0]} (${entry[1]})` : 'None');
const flagsWord = (count) => (count === 1 ? 'flag' : 'flags');

const figuresOf = (s) => [
    {
        label: 'Agreement',
        value: s.rate === null ? 'None' : `${s.rate}%`,
        change: s.change === null ? undefined : <Change value={s.change} isSure={!s.isChangeSmall} />,
        note: s.decided === 0 ? 'No flags decided' : `${s.agreed} of ${s.decided} decided ${flagsWord(s.decided)}${s.rateBefore === null ? '' : `, ${s.rateBefore}% the week before`}`,
    },
    { label: 'Not a violation', value: s.notViolation, note: s.top ? `Most often ${s.top[0]} (${s.top[1]})` : `of ${s.decided} decided ${flagsWord(s.decided)}` },
    { label: 'Severity changed', value: s.severityChanged, note: `of ${s.agreed} ${s.agreed === 1 ? 'violation' : 'violations'}` },
    { label: 'Missed by the AI', value: s.missed, note: `${flagsWord(s.missed)} supervisors added` },
];

/**
 * Agreement: how often supervisors called the AI's flags a violation, for one
 * week. Four figures sum it up, then one row for each area, the most decided
 * first. An area's row opens why supervisors disagreed. Spot-check opens a
 * random sample of last week's flags to rate. A small sample gets no verdict.
 */
const AgreementTable = ({
    research,
    decisions = [],
    severity = [],
    areas = [],
    weeks = [],
    notes = {},
    defaultWeek,
    defaultConfiguration = LIVE,
    defaultSearch = '',
    defaultSelectedId = null,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    onOpenReport,
    onOpenMoment,
    status = 'ready',
    onRetry,
}) => {
    const { reports, runs, spotCheck } = research;
    const lastWeek = weeks[weeks.length - 1];
    const [host, setHost] = useState(null);
    const [week, setWeek] = useState(defaultWeek ?? lastWeek);
    const [configuration, setConfiguration] = useState(defaultConfiguration);
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState(FIRST_SORT);

    const isLoading = status === 'loading';
    const view = useMemo(() => {
        const at = { decisions, severity, areas, weeks, week, configuration };
        return { rows: areaRows(at), summary: summaryOf(at) };
    }, [decisions, severity, areas, weeks, week, configuration]);
    const query = search.trim().toLowerCase();
    const compare = SORTS[sort.key];
    const found = view.rows.filter((r) => !query || r.area.toLowerCase().includes(query));
    const shown = compare && sort.order !== 'none' ? [...found].sort((a, b) => compare(a, b) * (sort.order === 'descending' ? -1 : 1)) : found;
    const isEmpty = view.summary.decided === 0;

    const linkFor = (id) => (id === SPOT_CHECK_ID
        ? host?.querySelector('[data-spot-check]') ?? null
        : host?.querySelector(`[data-area="${id}"]`)?.closest('a') ?? null);
    const panel = useRowPanel({
        host,
        panel: '[data-area-panel], [data-spot-check-panel]',
        order: isEmpty ? [] : shown.map((r) => r.id),
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
    });
    const isSpotCheck = status === 'ready' && panel.selectedId === SPOT_CHECK_ID;
    const selected = status === 'ready' && !isEmpty ? view.rows.find((r) => r.id === panel.selectedId) ?? null : null;
    const isPanelOpen = Boolean(selected || isSpotCheck);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    const setFilter = (set) => (value) => {
        set(value);
        // An area's Panel would show another week's numbers under the same name.
        if (!isSpotCheck) panel.close();
    };
    const reset = () => setSearch('');

    const weekWords = (monday) => (monday === lastWeek ? `Last week, ${weekLabel(monday)}` : weekLabel(monday));
    const configurations = [
        { value: LIVE, label: 'Live' },
        ...runs.filter((run) => run.status === 'running' || run.status === 'finished').map((run) => ({ value: run.id, label: run.id, description: run.change })),
    ];
    const live = runs.find((run) => run.status === 'live');
    // Live is whatever ran at the time, so a week before the change is another configuration's.
    const changedNote = configuration === LIVE && live && weeks.includes(live.liveSince) && week >= live.liveSince
        ? `Live changed to ${live.id} on ${monthDay(live.liveSince)}. Earlier weeks ran on the one before it.`
        : undefined;
    const reportFor = (area) => reports.find((r) => r.area === area && r.status !== 'closed');
    const rated = spotCheck.sample.length - spotCheck.queue.length;
    const report = selected && reportFor(selected.area);

    const overlay = (
        <PanelOverlay
            open={isPanelOpen}
            onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
            placement="end"
            label={isSpotCheck ? 'Spot-check' : 'Area'}
            container={panelContainer ?? host}
            triggerRef={panel.triggerRef}
        >
            {isSpotCheck && <SpotCheckPanel spotCheck={spotCheck} onOpenMoment={onOpenMoment} onClose={panel.close} />}
            {selected && (
                <AreaPanel
                    row={selected}
                    period={`${weekWords(week)}${configuration === LIVE ? '' : ` · ${configuration}`}`}
                    note={configuration === LIVE && week === lastWeek ? notes[selected.area] : undefined}
                    onOpenReport={report && onOpenReport ? () => onOpenReport(report.id) : undefined}
                    onPrevious={panel.previous}
                    onNext={panel.next}
                    onClose={panel.close}
                />
            )}
        </PanelOverlay>
    );

    return (
        <div ref={setHost} data-testid="agreement" style={{ ...column('var(--page-stack-md)'), position: 'relative' }}>
            {status !== 'error' && <Figures items={figuresOf(view.summary)} isLoading={isLoading} />}
            <Table
                title="Agreement by area"
                description={changedNote}
                isLoading={isLoading}
                actions={status === 'ready' && spotCheck.sample.length > 0 ? (
                    <div style={row}>
                        <span className="body-sm" style={{ ...subtle, whiteSpace: 'nowrap' }}>{`${rated} of ${spotCheck.sample.length} rated`}</span>
                        <Button appearance="primary" text="Spot-check" data-spot-check="" onClick={(event) => panel.show(SPOT_CHECK_ID, event.currentTarget)} />
                    </div>
                ) : undefined}
                search={(
                    <SessionsToolbar
                        searchLabel="Search areas"
                        search={search}
                        onSearch={setSearch}
                        filters={[
                            {
                                key: 'week',
                                label: 'Week',
                                value: week,
                                options: weeks.slice(-WEEKS_TO_CHOOSE).reverse().map((monday) => ({ value: monday, label: weekWords(monday) })),
                                onChange: setFilter(setWeek),
                            },
                            { key: 'configuration', label: 'Configuration', value: configuration, options: configurations, isSelected: configuration !== LIVE, onChange: setFilter(setConfiguration) },
                        ]}
                        count={query && !isEmpty ? `${shown.length} of ${view.rows.length} areas` : undefined}
                        onReset={shown.length > 0 ? reset : undefined}
                    />
                )}
            >
                <DynamicTable
                    label={`Agreement by area, ${weekWords(week)}`}
                    noun="areas"
                    {...(isLoading ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: isEmpty ? [] : shown.map((r) => ({
                            key: r.id,
                            href: `#area-${encodeURIComponent(r.id)}`,
                            onOpen: () => panel.show(r.id),
                            cells: [
                                { key: r.area, content: <span data-area={r.id}>{r.area}</span> },
                                { key: r.decided, content: r.decided },
                                {
                                    key: r.rate ?? -1,
                                    content: r.rate === null ? <span style={subtle}>No flags decided</span> : (
                                        <Meter value={r.rate} label={`${r.area} agreement`} words={`${r.rate}%`}>
                                            <span>{`${r.rate}%`}</span>
                                            {r.isLow && <StatusTag appearance="warning">Low agreement</StatusTag>}
                                            {r.isSmall && <span className="body-sm" style={subtle}>Small sample</span>}
                                        </Meter>
                                    ),
                                },
                                { key: 'reason', content: countOf(topReason(r.reasons)) },
                                {
                                    key: r.change ?? 0,
                                    content: r.change === null ? <span style={subtle}>No earlier data</span> : (
                                        <span style={row}>
                                            <span>{`${r.rateBefore} to ${r.rate}%`}</span>
                                            <Change value={r.change} isSure={!r.isChangeSmall} />
                                        </span>
                                    ),
                                },
                            ],
                        })),
                    })}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: isEmpty ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Agreement" onRetry={onRetry} />}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            header="No flags decided"
                            description={`Supervisors decided no ${configuration === LIVE ? '' : `${configuration} `}flags in ${weekLabel(week)}.`}
                            primaryAction={configuration === LIVE ? undefined : <Button appearance="default" text="Show Live" onClick={() => setConfiguration(LIVE)} />}
                        />
                    )}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header="No match"
                            description={`None of the ${view.rows.length} areas has “${search.trim()}”.`}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                        />
                    )}
                />
            </Table>
            {host && (panelContainer ? createPortal(overlay, panelContainer) : overlay)}
        </div>
    );
};

AgreementTable.propTypes = {
    /** What `useResearch` returns: the reports, the experiments and the spot-check. */
    research: PropTypes.object.isRequired,
    /** What supervisors decided, as `DECISIONS` describes it. */
    decisions: PropTypes.arrayOf(PropTypes.object),
    /** By configuration and week, how many violations had their severity changed. */
    severity: PropTypes.arrayOf(PropTypes.object),
    /** The areas the AI flags: one row each. */
    areas: PropTypes.arrayOf(PropTypes.string),
    /** The Mondays with decided flags, oldest first. */
    weeks: PropTypes.arrayOf(PropTypes.string),
    /** What a supervisor wrote about an area last week, by area. */
    notes: PropTypes.object,
    /** The Monday it opens on. Defaults to last week's. */
    defaultWeek: PropTypes.string,
    /** The configuration it opens on: `live` or an experiment's id. */
    defaultConfiguration: PropTypes.string,
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The area whose Panel is open at first, or `spot-check`. */
    defaultSelectedId: PropTypes.string,
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with the report's id from "Open the report". */
    onOpenReport: PropTypes.func,
    /** Called with a sampled flag from its moment in the recording. */
    onOpenMoment: PropTypes.func,
    /** Whether the counts are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default AgreementTable;
