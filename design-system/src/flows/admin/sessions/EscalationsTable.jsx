import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, FlagGroup, Illustration, PanelOverlay, StatusTag, Table } from '@/components';
import { usePageNarrow } from '@/lib/pageWidth';

import GonePanel from '../../shared/GonePanel.jsx';
import { useGoneWhileOpen } from '../../shared/useGoneWhileOpen.js';
import { useRowPanel } from '../../shared/useRowPanel.js';
import { CONCERNS } from './escalationFixtures.js';
import { ALL, dayWord, DEFAULT_FILTERS, dueOf, inView, isOverdue, shortDayOf, shownFrom } from './escalationModel.js';
import EscalationPanel from './EscalationPanel.jsx';
import { SCOPE_OPTIONS } from './fixtures.js';
import { BESIDE_PANEL, column, Person, PersonAvatar, row, subtle, titleIn } from './panelPieces.jsx';
import SessionsToolbar from './SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from './tableStates.jsx';
import { useEscalations } from './useEscalations.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions', 'Notifications'];

export const ESCALATION_FLAGS = 'escalation-flags';

export const DUE_RULE = 'High is due the next school day, Medium and Low in 2 school days.';

const ROWS_PER_PAGE = 8;

const STATUS_OPTIONS = [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }];
const CONCERN_OPTIONS = [{ value: ALL, label: 'All concerns' }, ...CONCERNS.map((value) => ({ value, label: value }))];

const SORT = { open: { key: 'due', order: 'ascending' }, closed: { key: undefined, order: 'none' } };

// Column widths, in steps of the smallest width token: the longest name with its avatar, "Coaching review", "Medium",
// "Tomorrow" beside its Overdue tag. The concern takes the width left, since its summary wraps.
const WIDTH = {
    about: 'calc(var(--width-500) * 2.75)',
    source: 'calc(var(--width-500) * 1.875)',
    priority: 'calc(var(--width-500) * 1.25)',
    owner: 'calc(var(--width-500) * 2.5)',
    due: 'calc(var(--width-500) * 1.75)',
    closed: 'calc(var(--width-500) * 2.5)',
    seen: 'calc(var(--width-500) * 2)',
};

const HEADS = {
    open: {
        cells: [
            { key: 'about', content: 'Who', isSortable: true, width: WIDTH.about },
            { key: 'concern', content: 'Concern', isSortable: true, minWidth: WIDTH.about },
            { key: 'source', content: 'Source', isSortable: true, width: WIDTH.source },
            { key: 'priority', content: 'Priority', isSortable: true, width: WIDTH.priority },
            { key: 'owner', content: 'Owner', isSortable: true, width: WIDTH.owner },
            { key: 'due', content: 'Due', isSortable: true, width: WIDTH.due },
        ],
    },
    closed: {
        cells: [
            { key: 'about', content: 'Who', isSortable: true, width: WIDTH.about },
            { key: 'concern', content: 'Concern', isSortable: true, width: WIDTH.owner },
            { key: 'note', content: 'Closing note', minWidth: WIDTH.about },
            { key: 'closedBy', content: 'Closed by', isSortable: true, width: WIDTH.closed },
            { key: 'seen', content: 'Who sees it', width: WIDTH.seen },
        ],
    },
};

// On a phone the last column is pinned, so it holds what a row is triaged by: Priority joins Due there.
const NARROW_HEAD = { cells: HEADS.open.cells.filter(({ key }) => key !== 'priority') };

const RANK = { High: 0, Medium: 1, Low: 2 };

/** Two lines at most: the Panel has the whole text. */
const twoLines = { ...subtle, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' };

/** Who it is about, with who raised it and where. */
const whoCell = (e) => ({
    key: e.about,
    elemBefore: <PersonAvatar name={e.about} />,
    content: <span data-escalation-id={e.id}>{e.about}</span>,
    secondary: `${e.reporter ? `${e.reporter} · ` : ''}${e.school}`,
});

const PriorityTag = ({ priority }) => <StatusTag appearance={priority === 'High' ? 'danger' : 'neutral'}>{priority}</StatusTag>;

PriorityTag.propTypes = {
    priority: PropTypes.string.isRequired,
};

const cellsFor = {
    open: (e, { supervisor, now, isNarrow }) => {
        const due = isOverdue(e, now)
            ? <span style={{ ...row, flexWrap: 'wrap', rowGap: 'var(--stack-sm)' }}><StatusTag appearance="warning">Overdue</StatusTag><span style={subtle}>{shortDayOf(dueOf(e))}</span></span>
            : dayWord(dueOf(e), now);
        return [
            whoCell(e),
            {
                key: e.concern,
                overflow: 'wrap',
                content: (
                    <span style={column('0')}>
                        <span>{e.concern}</span>
                        <span className="body-sm" style={twoLines}>{e.quote}</span>
                    </span>
                ),
            },
            { key: e.source, content: e.source },
            ...(isNarrow ? [] : [{ key: RANK[e.priority], content: <PriorityTag priority={e.priority} /> }]),
            { key: e.owner, content: <Person name={e.owner} suffix={e.owner === supervisor ? ' (you)' : ''} /> },
            {
                key: dueOf(e),
                overflow: isNarrow ? 'wrap' : undefined,
                content: isNarrow
                    ? <span style={{ ...column(), alignItems: 'flex-start' }}><PriorityTag priority={e.priority} /><span>{due}</span></span>
                    : due,
            },
        ];
    },
    closed: (e) => [
        whoCell(e),
        { key: e.concern, content: e.concern },
        { key: 'note', overflow: 'wrap', content: <span className="body-sm" style={twoLines}>{e.closed.note}</span> },
        { key: e.closed.by, content: <span style={row}><span>{e.closed.by}</span><span className="body-sm" style={subtle}>{shortDayOf(e.closed.at)}</span></span> },
        { key: 'seen', content: <StatusTag>{e.closed.isShared ? 'Shared' : 'Supervisors only'}</StatusTag> },
    ],
};

/** The table as drawn: `EscalationsTable`, given the changes it shows and makes. */
const EscalationsView = ({
    held,
    supervisor,
    now,
    defaultFilters,
    defaultSearch = '',
    defaultSelectedId = null,
    openRequest,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    sessionFor,
    onOpenSession,
    status = 'ready',
    onRetry,
    ownsFlags,
}) => {
    const { rows, draftOf, setDraft, change, close, flags, table } = held;
    const [host, setHost] = useState(null);
    const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, ...defaultFilters });
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState(SORT[filters.status]);
    const [page, setPage] = useState(1);
    const isNarrow = usePageNarrow();

    const base = inView(rows, filters, supervisor);
    const shown = shownFrom(rows, filters, supervisor, search, sort);
    const order = shown.map((e) => e.id);
    const linkFor = (id) => host?.querySelector(`[data-escalation-id="${id}"]`)?.closest('a') ?? null;
    const panel = useRowPanel({
        host,
        panel: '[data-escalation-panel]',
        order,
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(Math.floor(order.indexOf(id) / ROWS_PER_PAGE) + 1),
    });
    // Read from every row, not the ones shown: giving one to someone else may take it out of view while it is still being read.
    const selected = status === 'ready' ? rows.find((e) => e.id === panel.selectedId) ?? null : null;
    const gone = useGoneWhileOpen({
        open: selected,
        index: panel.index,
        isGone: (e) => e.id === panel.selectedId && !rows.some((r) => r.id === e.id),
        words: (e) => `${e.about}’s escalation is no longer here.`,
    });
    const isPanelOpen = Boolean(selected || gone);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    table.current = { onPutBack: (e) => { if (isActive && filters.status === 'open') panel.focusNext.current = () => linkFor(e.id); } };
    useEffect(() => () => { table.current = {}; }, [table]);

    // A reflection asks for the escalation it raised: whatever hides it is cleared.
    const askedFor = openRequest?.at;
    useEffect(() => {
        const e = askedFor && rows.find((r) => r.id === openRequest.id);
        if (!e) return;
        const nextStatus = e.closed ? 'closed' : 'open';
        setFilters({ status: nextStatus, scope: inView([e], { status: nextStatus, scope: 'mine' }, supervisor).length ? filters.scope : ALL, concern: ALL });
        setSort(SORT[nextStatus]);
        setSearch('');
        setPage(1);
        panel.showFromAfar(e.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each ask
    }, [askedFor]);

    const setFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        if (key === 'status') setSort(SORT[value]);
        setPage(1);
        panel.close();
    };
    const reset = () => {
        setFilters((prev) => ({ ...prev, concern: ALL }));
        setSearch('');
        setPage(1);
    };

    const isNarrowed = (search.trim() !== '' || filters.concern !== ALL) && base.length > 0;
    const others = filters.scope === ALL ? 0 : inView(rows, { ...filters, scope: ALL }, supervisor).length - base.length;
    const showAll = <Button appearance="default" text="Show all tutors" onClick={() => setFilter('scope', ALL)} />;

    const toolbar = (
        <SessionsToolbar
            searchLabel="Search escalations"
            search={search}
            onSearch={(value) => {
                setSearch(value);
                setPage(1);
            }}
            filters={[
                { key: 'status', label: 'Status', value: filters.status, options: STATUS_OPTIONS, onChange: (value) => setFilter('status', value) },
                { key: 'scope', label: 'Scope', value: filters.scope, options: SCOPE_OPTIONS, onChange: (value) => setFilter('scope', value) },
                { key: 'concern', label: 'Concern', value: filters.concern, options: CONCERN_OPTIONS, isSelected: filters.concern !== ALL, onChange: (value) => setFilter('concern', value) },
            ]}
            count={isNarrowed ? `${shown.length} of ${base.length} escalations` : undefined}
            onReset={shown.length > 0 ? reset : undefined}
        />
    );

    const nextTo = (id) => {
        const at = order.indexOf(id);
        return order[at + 1] ?? order[at - 1] ?? null;
    };

    const handleClose = (closing) => {
        const neighbor = nextTo(selected.id);
        close(selected, closing);
        panel.close();
        // Its row has left the open queue: focus lands on the one now in its place.
        panel.focusNext.current = () => (neighbor && linkFor(neighbor)) ?? titleIn(host);
    };

    const head = isNarrow && filters.status === 'open' ? NARROW_HEAD : HEADS[filters.status];
    const session = selected && sessionFor?.(selected);
    const floating = (
        <>
            {ownsFlags && flags.length > 0 && (
                <FlagGroup
                    position="top-end"
                    data-testid={ESCALATION_FLAGS}
                    // On a narrow page the Panel leaves no room beside it: the Flags sit over its top.
                    style={isPanelOpen && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
                    flags={flags}
                />
            )}
            <PanelOverlay
                open={isPanelOpen}
                onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
                placement="end"
                label="Escalation"
                container={panelContainer ?? host}
                triggerRef={panel.triggerRef}
            >
                {selected && (
                    <EscalationPanel
                        escalation={selected}
                        supervisor={supervisor}
                        now={now}
                        draft={draftOf(selected.id)}
                        onDraft={(next) => setDraft(selected.id, next)}
                        onChange={(field, value) => change(selected, field, value)}
                        onCloseEscalation={handleClose}
                        onOpenSession={session && onOpenSession ? () => onOpenSession(session) : undefined}
                        onPrevious={panel.previous}
                        onNext={panel.next}
                        onClose={panel.close}
                    />
                )}
                {gone && (
                    <GonePanel
                        title={gone.record.about}
                        icon="flag"
                        header="This escalation is no longer here"
                        description="Another supervisor removed it, or it moved to another program."
                        backText="Back to escalations"
                        onClose={panel.close}
                    />
                )}
            </PanelOverlay>
        </>
    );

    return (
        <div ref={setHost} data-testid="escalations" style={{ position: 'relative' }}>
            <Table title="Escalations" isTitleHidden description={DUE_RULE} search={toolbar} isLoading={status === 'loading'}>
                <DynamicTable
                    key={filters.status}
                    isEndFrozen={filters.status === 'open'}
                    label={filters.status === 'open' ? 'Open escalations' : 'Closed escalations'}
                    {...(status === 'loading' ? loadingTable(head) : {
                        head,
                        rows: shown.map((e) => ({
                            key: e.id,
                            href: `#escalation-${e.id}`,
                            onOpen: () => panel.show(e.id),
                            linkLabel: `${e.about}, ${e.concern}`,
                            cells: cellsFor[filters.status](e, { supervisor, now, isNarrow }),
                        })),
                    })}
                    rowsPerPage={ROWS_PER_PAGE}
                    page={page}
                    onPageChange={setPage}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: base.length === 0 ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Escalations" onRetry={onRetry} />}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            image={filters.status === 'open' ? <Illustration scene="all-caught-up" size={160} /> : undefined}
                            header={filters.status === 'open' ? 'No open escalations' : 'No closed escalations'}
                            description={others > 0
                                ? `${others} ${filters.status === 'open' ? (others === 1 ? 'is open' : 'are open') : 'closed'} for other supervisors’ tutors.`
                                : 'Concerns raised in reflections and coaching reviews show here.'}
                            primaryAction={others > 0 ? showAll : undefined}
                        />
                    )}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header="No match"
                            description={search.trim() ? `None of the ${base.length} ${filters.status} escalations has “${search.trim()}”.` : undefined}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                        />
                    )}
                />
                {status === 'ready' && base.length > 0 && others > 0 && (
                    <div style={{ ...row, flexWrap: 'wrap' }}>
                        <span className="body-sm" style={subtle}>{`${others} more ${filters.status === 'open' ? (others === 1 ? 'is open' : 'are open') : 'closed'} for other supervisors’ tutors.`}</span>
                        <Button appearance="link" spacing="compact" text="Show all tutors" onClick={() => setFilter('scope', ALL)} />
                    </div>
                )}
            </Table>
            {host && (panelContainer ? createPortal(floating, panelContainer) : floating)}
        </div>
    );
};

/** A table on its own keeps its own changes, and draws their Flags. */
const OwnEscalations = ({ escalations = [], onChange, onClose, onUndoClose, ...props }) => {
    const held = useEscalations({ escalations, supervisor: props.supervisor, now: props.now, onChange, onClose, onUndoClose });
    return <EscalationsView {...props} held={held} ownsFlags />;
};

/**
 * Escalations: the concerns raised in reflections and coaching reviews, and the
 * Panel where a supervisor says how urgent one is, who handles it and by when,
 * then closes it with a note.
 *
 * It opens on what is theirs: their own tutors' and any they own, whoever's
 * tutor raised it. What is due soonest comes first. Priority, owner and due
 * date save as they change. Closing asks for a note, then leaves the queue with
 * a Flag and Undo; the tutor who raised it gets the note only when it is shared.
 */
const EscalationsTable = ({ held, ...props }) => (held ? <EscalationsView {...props} held={held} /> : <OwnEscalations {...props} />);

EscalationsTable.propTypes = {
    /** Every escalation, open and closed, as `ESCALATIONS` describes them. */
    escalations: PropTypes.arrayOf(PropTypes.object),
    /** The changes a page shares with its other tabs, from `useEscalations`. The page then draws their Flags; left out, the table keeps its own. */
    held: PropTypes.object,
    /** The signed-in supervisor's name. */
    supervisor: PropTypes.string.isRequired,
    /** The moment it is, in local time. */
    now: PropTypes.string.isRequired,
    /** Filters it opens with: `status`, `scope` and `concern`. */
    defaultFilters: PropTypes.shape({ status: PropTypes.oneOf(['open', 'closed']), scope: PropTypes.oneOf(['mine', 'all']), concern: PropTypes.string }),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The escalation whose Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** An escalation to open in the Panel, asked for from elsewhere: its `id`, and `at`, a number that is new for each ask. */
    openRequest: PropTypes.shape({ id: PropTypes.string.isRequired, at: PropTypes.number.isRequired }),
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** The Schedule's session for an escalation, or nothing when it holds none. */
    sessionFor: PropTypes.func,
    /** Called with that session from the Session link. */
    onOpenSession: PropTypes.func,
    /** Called with the escalation and the one field that changed. A promise that fails puts the field back and says so. */
    onChange: PropTypes.func,
    /** Called with the escalation and `{ note, isShared }` once closing holds. A promise that fails opens it again and says so. */
    onClose: PropTypes.func,
    /** Called with the escalation when Undo opens it again. */
    onUndoClose: PropTypes.func,
    /** Whether the escalations are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default EscalationsTable;
