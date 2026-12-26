import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, Illustration, PanelOverlay, Table } from '@/components';

import { useRowPanel } from '../../shared/useRowPanel.js';
import { row, subtle, titleIn } from '../../admin/sessions/panelPieces.jsx';
import SessionsToolbar from '../../admin/sessions/SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from '../../admin/sessions/tableStates.jsx';
import { ALL, compared, EMPTY_FORM, formFromRun, RUN_STATUS, STOP_AT } from './accuracyModel.js';
import ExperimentPanel, { ExperimentFormPanel } from './ExperimentPanel.jsx';
import { Change, Meter, RunStatus } from './pieces.jsx';
import { NEW_FORM } from './useResearch.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Indicators', 'Forms'];

const ROWS_PER_PAGE = 12;
const FIRST_SORT = { key: 'run', order: 'descending' };
const STATUS_OPTIONS = [{ value: ALL, label: 'All' }, ...Object.entries(RUN_STATUS).map(([value, { label }]) => ({ value, label }))];

// Column widths, in steps of the smallest width token: "R-12", an area on two lines, a bar with "18 of 30",
// "73 to 89% so far" with its change, "Not shipped". Change takes the width left.
const WIDTH = {
    run: 'calc(var(--width-500) * 0.75)',
    change: 'calc(var(--width-500) * 2.75)',
    area: 'calc(var(--width-500) * 1.75)',
    decided: 'calc(var(--width-500) * 2)',
    agreement: 'calc(var(--width-500) * 2.125)',
    status: 'calc(var(--width-500) * 1.25)',
};

// Least widths alone: a fixed one would be squeezed below its words to give a long name its full line.
const HEAD = {
    cells: [
        { key: 'change', content: 'Change', isSortable: true, minWidth: WIDTH.change },
        { key: 'run', content: 'Run', isSortable: true, minWidth: WIDTH.run },
        { key: 'area', content: 'Area', isSortable: true, minWidth: WIDTH.area },
        { key: 'decided', content: 'Flags decided', isSortable: true, minWidth: WIDTH.decided },
        { key: 'agreement', content: 'Agreement, Live to run', minWidth: WIDTH.agreement },
        { key: 'status', content: 'Status', isSortable: true, minWidth: WIDTH.status },
    ],
};

const numberOf = ({ id }) => Number(id.slice(2)) || 0;
const byText = (read) => (a, b) => read(a).localeCompare(read(b), undefined, { sensitivity: 'base' });
const SORTS = {
    run: (a, b) => numberOf(a) - numberOf(b),
    change: byText((r) => r.change),
    area: byText((r) => r.area),
    decided: (a, b) => a.decided - b.decided,
    status: byText((r) => RUN_STATUS[r.status].label),
};

const AgreementCell = ({ run }) => {
    const { rate, live, change, isClear } = compared(run);
    if (live === null) return <span style={subtle}>No baseline</span>;
    if (rate === null) return <span style={subtle}>{`Live ${live}%`}</span>;
    return (
        <span style={row}>
            <span>{`${live} to ${rate}%`}</span>
            <Change value={change} isSure={isClear && run.status !== 'running'} />
        </span>
    );
};

AgreementCell.propTypes = { run: PropTypes.object.isRequired };

/**
 * Experiments: each change tried on the AI, newest first, with how far along
 * it is and how it compares with Live. A row opens the comparison in a Panel.
 * New experiment opens the form there. A change takes a color only once a
 * finished run beats chance.
 */
const ExperimentsTable = ({
    research,
    weekOf = () => undefined,
    areas = [],
    reviewers = [],
    defaultStatus = ALL,
    defaultSearch = '',
    defaultSelectedId = null,
    defaultEditing = false,
    openRequest,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    onOpenReport,
    status = 'ready',
    onRetry,
}) => {
    const { reports, runs, discard, formOf, setForm, saveExperiment, isSaving } = research;
    const [host, setHost] = useState(null);
    const [view, setView] = useState(defaultStatus);
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState(FIRST_SORT);
    const [page, setPage] = useState(1);
    const [editingId, setEditingId] = useState(defaultEditing ? defaultSelectedId : null);

    const query = search.trim().toLowerCase();
    const shown = useMemo(() => {
        const rows = runs.filter((r) => (view === ALL || r.status === view) && (!query || [r.id, r.change, r.area].some((text) => text.toLowerCase().includes(query))));
        const compare = SORTS[sort.key];
        return compare && sort.order !== 'none' ? [...rows].sort((a, b) => compare(a, b) * (sort.order === 'descending' ? -1 : 1)) : rows;
    }, [runs, view, query, sort]);
    const order = shown.map((r) => r.id);

    const linkFor = (id) => (id === NEW_FORM
        ? host?.querySelector('[data-new-experiment]') ?? null
        : host?.querySelector(`[data-run-id="${id}"]`)?.closest('a') ?? null);
    const panel = useRowPanel({
        host,
        panel: '[data-experiment-panel]',
        order,
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(Math.floor(order.indexOf(id) / ROWS_PER_PAGE) + 1),
    });
    const isNew = status === 'ready' && panel.selectedId === NEW_FORM;
    // Read from every run, not the ones shown, so a new filter never empties the Panel mid-read.
    const selected = status === 'ready' ? runs.find((r) => r.id === panel.selectedId) ?? null : null;
    const isEditing = Boolean(selected) && editingId === selected.id && selected.status === 'draft';
    const isPanelOpen = Boolean(selected || isNew);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    const clearFilters = () => {
        setView(ALL);
        setSearch('');
        setPage(1);
    };
    const askedFor = openRequest?.at;
    useEffect(() => {
        if (!askedFor || !runs.some((r) => r.id === openRequest.id)) return;
        clearFilters();
        panel.showFromAfar(openRequest.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each ask
    }, [askedFor]);

    const focusPanel = () => {
        panel.focusNext.current = () => {
            const element = panel.panelElement();
            return element?.querySelector('[data-panel-main]') ?? element;
        };
    };
    // Read when a save comes back: by then the person may have opened something else.
    const openId = useRef(panel.selectedId);
    openId.current = panel.selectedId;
    const isFocusInPanel = () => Boolean(panel.panelElement()?.contains(document.activeElement));

    const handleDiscard = () => {
        const at = order.indexOf(selected.id);
        const neighbor = order[at + 1] ?? order[at - 1];
        discard(selected);
        panel.close();
        // Its row has left the table: focus lands on the one now in its place.
        panel.focusNext.current = () => (neighbor && linkFor(neighbor)) ?? titleIn(host);
    };
    const leaveForm = (key) => {
        setForm(key, null);
        if (key === NEW_FORM) {
            panel.close();
            return;
        }
        setEditingId(null);
        focusPanel();
    };

    const formPanel = (key, first, props) => (
        <ExperimentFormPanel
            key={`form-${key}`}
            form={formOf(key) ?? first}
            baselineOf={weekOf}
            areas={areas}
            reviewers={reviewers}
            runs={runs.filter((r) => r.id !== key)}
            isSaving={isSaving(key)}
            onForm={(form) => setForm(key, form)}
            onCancel={() => leaveForm(key)}
            onClose={panel.close}
            {...props}
        />
    );

    const report = selected && reports.find((r) => r.runId === selected.id);
    const overlay = (
        <PanelOverlay
            open={isPanelOpen}
            onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
            placement="end"
            label="Experiment"
            container={panelContainer ?? host}
            triggerRef={panel.triggerRef}
        >
            {isNew && formPanel(NEW_FORM, EMPTY_FORM, {
                title: 'New experiment',
                saveText: 'Create experiment',
                onSave: (form) => {
                    setForm(NEW_FORM, form);
                    saveExperiment(NEW_FORM, form, {
                        onSaved: ({ id }) => {
                            // A person who moved on keeps what they opened and is told by the Flag.
                            if (openId.current !== NEW_FORM) return;
                            clearFilters();
                            if (isFocusInPanel()) panel.showFromAfar(id);
                            else panel.show(id);
                        },
                    });
                },
            })}
            {isEditing && formPanel(selected.id, formFromRun(selected), {
                title: `Edit ${selected.id}`,
                saveText: 'Save',
                onSave: (form) => {
                    setForm(selected.id, form);
                    saveExperiment(selected.id, form, {
                        run: selected,
                        onSaved: () => {
                            setEditingId((id) => (id === selected.id ? null : id));
                            if (openId.current === selected.id && isFocusInPanel()) focusPanel();
                        },
                    });
                },
            })}
            {selected && !isEditing && (
                <ExperimentPanel
                    run={selected}
                    report={report || undefined}
                    onOpenReport={onOpenReport}
                    onEdit={() => {
                        setEditingId(selected.id);
                        panel.focusNext.current = panel.panelElement;
                    }}
                    onDiscard={handleDiscard}
                    onPrevious={panel.previous}
                    onNext={panel.next}
                    onClose={panel.close}
                />
            )}
        </PanelOverlay>
    );

    const newExperiment = <Button appearance="primary" iconBefore="plus" text="New experiment" data-new-experiment="" onClick={(event) => panel.show(NEW_FORM, event.currentTarget)} />;
    const isNarrowed = (query !== '' || view !== ALL) && runs.length > 0;

    return (
        <div ref={setHost} data-testid="experiments" style={{ position: 'relative' }}>
            <Table
                title="Experiments"
                actions={status === 'ready' ? newExperiment : undefined}
                isLoading={status === 'loading'}
                search={(
                    <SessionsToolbar
                        searchLabel="Search experiments"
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
                            isSelected: view !== ALL,
                            onChange: (value) => {
                                setView(value);
                                setPage(1);
                                panel.close();
                            },
                        }]}
                        count={isNarrowed ? `${shown.length} of ${runs.length} experiments` : undefined}
                        onReset={shown.length > 0 ? clearFilters : undefined}
                    />
                )}
            >
                <DynamicTable
                    label="Experiments"
                    noun="experiments"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: shown.map((r) => ({
                            key: r.id,
                            href: `#experiment-${r.id}`,
                            onOpen: () => panel.show(r.id),
                            cells: [
                                { key: r.change, overflow: 'wrap', content: <span data-run-id={r.id}>{r.change}</span> },
                                { key: numberOf(r), content: r.id },
                                { key: r.area, overflow: 'wrap', content: r.area },
                                {
                                    key: r.decided,
                                    content: (
                                        <Meter value={r.decided} max={STOP_AT} label={`${r.id} flags decided`} words={`${r.decided} of ${STOP_AT}`}>
                                            <span>{`${r.decided} of ${STOP_AT}`}</span>
                                        </Meter>
                                    ),
                                },
                                { key: 'agreement', content: <AgreementCell run={r} /> },
                                { key: RUN_STATUS[r.status].label, content: <RunStatus status={r.status} /> },
                            ],
                        })),
                    })}
                    rowsPerPage={ROWS_PER_PAGE}
                    page={page}
                    onPageChange={setPage}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: runs.length === 0 ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Experiments" onRetry={onRetry} />}
                    emptyView={<EmptyState spacing="compact" header="No experiments yet" description="Try one change to the AI and see whether supervisors agree with it more often." />}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header="No match"
                            description={query ? `None of the ${runs.length} experiments has “${search.trim()}”${view === ALL ? '' : ' with this status'}.` : 'No experiment has this status.'}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={clearFilters} />}
                        />
                    )}
                />
            </Table>
            {host && (panelContainer ? createPortal(overlay, panelContainer) : overlay)}
        </div>
    );
};

ExperimentsTable.propTypes = {
    /** What `useResearch` returns: the experiments, the reports and what a researcher changed. */
    research: PropTypes.object.isRequired,
    /** Live's counts last week for an area. */
    weekOf: PropTypes.func,
    /** The areas the AI flags. */
    areas: PropTypes.arrayOf(PropTypes.string),
    /** Who can review an experiment. */
    reviewers: PropTypes.arrayOf(PropTypes.string),
    /** The Status it opens on: `all` or one of `RUN_STATUS`. */
    defaultStatus: PropTypes.oneOf([ALL, ...Object.keys(RUN_STATUS)]),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The experiment whose Panel is open at first, or `new` for the form. */
    defaultSelectedId: PropTypes.string,
    /** Opens that draft in its form. */
    defaultEditing: PropTypes.bool,
    /** An experiment to open from another tab: its `id`, and `at`, new for each ask. */
    openRequest: PropTypes.shape({ id: PropTypes.string, at: PropTypes.number }),
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with the report's id from "From Dana Morris's report". */
    onOpenReport: PropTypes.func,
    /** Whether the experiments are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default ExperimentsTable;
