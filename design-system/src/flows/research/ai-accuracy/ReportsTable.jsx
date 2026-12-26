import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, Illustration, PanelOverlay, StatusTag, Table } from '@/components';

import { useRowPanel } from '../../shared/useRowPanel.js';
import { PersonAvatar, titleIn } from '../../admin/sessions/panelPieces.jsx';
import SessionsToolbar from '../../admin/sessions/SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from '../../admin/sessions/tableStates.jsx';
import { flagsLine, reportStatus } from './accuracyModel.js';
import ReportPanel from './ReportPanel.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Forms'];

const ROWS_PER_PAGE = 12;
const STATUS_OPTIONS = [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }];

// Column widths, in steps of the smallest width token: the longest area, a name with its avatar, "14 not a violation", "Testing in R-11".
const WIDTH = {
    report: 'calc(var(--width-500) * 3)',
    area: 'calc(var(--width-500) * 2.625)',
    from: 'calc(var(--width-500) * 1.625)',
    flags: 'calc(var(--width-500) * 1.625)',
    status: 'calc(var(--width-500) * 1.375)',
};

// Least widths alone: a fixed one would be squeezed below its words to give a long name its full line.
const HEAD = {
    cells: [
        { key: 'report', content: 'Report', isSortable: true, minWidth: WIDTH.report },
        { key: 'area', content: 'Area', isSortable: true, minWidth: WIDTH.area },
        { key: 'from', content: 'From', isSortable: true, minWidth: WIDTH.from },
        { key: 'flags', content: 'Flags', isSortable: true, minWidth: WIDTH.flags },
        { key: 'status', content: 'Status', isSortable: true, minWidth: WIDTH.status },
    ],
};

const byText = (read) => (a, b) => read(a).localeCompare(read(b), undefined, { sensitivity: 'base' });

/**
 * Reports: what supervisors say the AI gets wrong, new ones first. A row opens
 * the report in a Panel, where a researcher turns it into a draft experiment,
 * watches it, or closes it as not an AI issue. A report that led to an
 * experiment names it and leads there.
 */
const ReportsTable = ({
    research,
    weekOf = () => undefined,
    areas = [],
    reviewers = [],
    defaultStatus = 'open',
    defaultSearch = '',
    defaultSelectedId = null,
    openRequest,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    onOpenRun = () => {},
    status = 'ready',
    onRetry,
}) => {
    const { reports, runs, runById, settle, formOf, setForm, saveExperiment, isSaving } = research;
    const [host, setHost] = useState(null);
    const [view, setView] = useState(defaultStatus);
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState({ key: undefined, order: 'none' });
    const [page, setPage] = useState(1);

    const statusOf = (report) => reportStatus(report, runById(report.runId));
    const isClosed = (report) => report.status === 'closed';
    const base = reports.filter((report) => isClosed(report) === (view === 'closed'));
    const query = search.trim().toLowerCase();
    const shown = useMemo(() => {
        const compare = {
            report: byText((r) => r.title),
            area: byText((r) => r.area),
            from: byText((r) => r.from),
            flags: (a, b) => a.flags - b.flags,
            status: byText((r) => statusOf(r).label),
        }[sort.key];
        const rows = base.filter((r) => !query || [r.title, r.area, r.from, r.quote].some((text) => text.toLowerCase().includes(query)));
        if (compare && sort.order !== 'none') return [...rows].sort((a, b) => compare(a, b) * (sort.order === 'descending' ? -1 : 1));
        // New ones first, then the newest sent.
        return [...rows].sort((a, b) => Number(b.status === 'new') - Number(a.status === 'new') || b.at.localeCompare(a.at));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `base` and `statusOf` follow the reports, the runs and the view
    }, [reports, runs, view, query, sort]);
    const order = shown.map((r) => r.id);

    const linkFor = (id) => host?.querySelector(`[data-report-id="${id}"]`)?.closest('a') ?? null;
    const panel = useRowPanel({
        host,
        panel: '[data-report-panel]',
        order,
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(Math.floor(order.indexOf(id) / ROWS_PER_PAGE) + 1),
    });
    // Read from every report, not the ones shown: one that was just closed stays open to read, with its way back.
    const selected = status === 'ready' ? reports.find((r) => r.id === panel.selectedId) ?? null : null;
    const isPanelOpen = Boolean(selected);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    // Another tab asks for a report: whatever hides it is cleared.
    const askedFor = openRequest?.at;
    useEffect(() => {
        const report = askedFor && reports.find((r) => r.id === openRequest.id);
        if (!report) return;
        setView(isClosed(report) ? 'closed' : 'open');
        setSearch('');
        setPage(1);
        panel.showFromAfar(report.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each ask
    }, [askedFor]);

    const reset = () => {
        setSearch('');
        setPage(1);
    };

    /** The control that did it left with the choice: focus moves to the Panel's next one, or the Panel. */
    const focusPanel = () => {
        panel.focusNext.current = () => {
            const element = panel.panelElement();
            return element?.querySelector('[data-panel-main]') ?? element;
        };
    };
    const handleSettle = (action) => {
        settle(selected, action);
        focusPanel();
    };

    const overlay = (
        <PanelOverlay
            open={isPanelOpen}
            onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
            placement="end"
            label="Report"
            container={panelContainer ?? host}
            triggerRef={panel.triggerRef}
        >
            {selected && (
                <ReportPanel
                    key={selected.id}
                    report={selected}
                    run={runById(selected.runId)}
                    week={weekOf(selected.area)}
                    form={formOf(selected.id)}
                    baselineOf={weekOf}
                    areas={areas}
                    reviewers={reviewers}
                    runs={runs}
                    isSaving={isSaving(selected.id)}
                    onForm={(form) => setForm(selected.id, form)}
                    onCreate={(form) => {
                        setForm(selected.id, form);
                        saveExperiment(selected.id, form, { report: selected, onSaved: () => { if (panel.panelElement()?.contains(document.activeElement)) focusPanel(); } });
                    }}
                    onSettle={handleSettle}
                    onOpenRun={onOpenRun}
                    onPrevious={panel.previous}
                    onNext={panel.next}
                    onClose={panel.close}
                />
            )}
        </PanelOverlay>
    );

    return (
        <div ref={setHost} data-testid="reports" style={{ position: 'relative' }}>
            <Table
                title="Reports"
                isTitleHidden
                isLoading={status === 'loading'}
                search={(
                    <SessionsToolbar
                        searchLabel="Search reports"
                        search={search}
                        onSearch={(value) => {
                            setSearch(value);
                            setPage(1);
                        }}
                        filters={[{
                            key: 'status',
                            label: 'Status',
                            value: view,
                            options: STATUS_OPTIONS,
                            onChange: (value) => {
                                setView(value);
                                setPage(1);
                                panel.close();
                            },
                        }]}
                        count={query && base.length > 0 ? `${shown.length} of ${base.length} reports` : undefined}
                        onReset={shown.length > 0 ? reset : undefined}
                    />
                )}
            >
                <DynamicTable
                    label={view === 'open' ? 'Open reports' : 'Closed reports'}
                    noun="reports"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: shown.map((report) => {
                            const tag = statusOf(report);
                            return {
                                key: report.id,
                                href: `#report-${report.id}`,
                                onOpen: () => panel.show(report.id),
                                cells: [
                                    { key: report.title, overflow: 'wrap', content: <span data-report-id={report.id}>{report.title}</span> },
                                    { key: report.area, overflow: 'wrap', content: report.area },
                                    { key: report.from, elemBefore: <PersonAvatar name={report.from} />, content: report.from },
                                    { key: report.flags, content: flagsLine(report) },
                                    { key: tag.label, content: <StatusTag appearance={tag.appearance}>{tag.label}</StatusTag> },
                                ],
                            };
                        }),
                    })}
                    rowsPerPage={ROWS_PER_PAGE}
                    page={page}
                    onPageChange={setPage}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: base.length === 0 ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Reports" onRetry={onRetry} />}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            image={view === 'open' ? <Illustration scene="all-caught-up" size={160} /> : undefined}
                            header={view === 'open' ? 'No open reports' : 'No closed reports'}
                            description={view === 'open'
                                ? 'What supervisors say the AI gets wrong shows here.'
                                : 'Reports you close, or finish testing, show here.'}
                        />
                    )}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header="No match"
                            description={`None of the ${base.length} ${view} reports has “${search.trim()}”.`}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                        />
                    )}
                />
            </Table>
            {host && (panelContainer ? createPortal(overlay, panelContainer) : overlay)}
        </div>
    );
};

ReportsTable.propTypes = {
    /** What `useResearch` returns: the reports, the experiments and what a researcher changed. */
    research: PropTypes.object.isRequired,
    /** Live's counts last week for an area. */
    weekOf: PropTypes.func,
    /** The areas the AI flags. */
    areas: PropTypes.arrayOf(PropTypes.string),
    /** Who can review an experiment. */
    reviewers: PropTypes.arrayOf(PropTypes.string),
    /** The Status it opens on. */
    defaultStatus: PropTypes.oneOf(['open', 'closed']),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The report whose Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** A report to open from another tab: its `id`, and `at`, new for each ask. */
    openRequest: PropTypes.shape({ id: PropTypes.string, at: PropTypes.number }),
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with an experiment's id from "Open R-11". */
    onOpenRun: PropTypes.func,
    /** Whether the reports are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default ReportsTable;
