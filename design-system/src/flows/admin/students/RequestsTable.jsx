import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, FlagGroup, Illustration, PanelOverlay, Table } from '@/components';

import GonePanel from '../../shared/GonePanel.jsx';
import { useGoneWhileOpen } from '../../shared/useGoneWhileOpen.js';
import { useRowPanel } from '../../shared/useRowPanel.js';
import { subtle, titleIn } from '../sessions/panelPieces.jsx';
import SessionsToolbar from '../sessions/SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from '../sessions/tableStates.jsx';
import { aboutOf, ALL, askOf, classOf, findStudent, requestSchool, requestsShown, sentWord, TYPES, whyAlone } from './studentModel.js';
import { SCHOOLS } from './studentFixtures.js';
import ApproveMovesModal from './ApproveMovesModal.jsx';
import DecidedTable from './DecidedTable.jsx';
import RequestPanel from './RequestPanel.jsx';
import { useRoster } from './useRoster.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions', 'Notifications'];

const ROWS_PER_PAGE = 10;

const DEFAULT_FILTERS = { type: ALL, school: ALL };
const TYPE_OPTIONS = [{ value: ALL, label: 'All types' }, ...Object.entries(TYPES).map(([value, label]) => ({ value, label }))];
const SCHOOL_OPTIONS = [{ value: ALL, label: 'All schools' }, ...SCHOOLS.map((value) => ({ value, label: value }))];

// Column widths, in steps of the smallest width token: the longest name over its class, "Hannah Brown" over
// "School system", and "Tue, Nov 17". What they ask takes the width left, since the note wraps.
const WIDTH = {
    about: 'calc(var(--width-500) * 3)',
    from: 'calc(var(--width-500) * 2.25)',
    sent: 'calc(var(--width-500) * 1.75)',
};

const HEAD = {
    cells: [
        { key: 'about', content: 'Student', isSortable: true, width: WIDTH.about },
        { key: 'ask', content: 'Request', isSortable: true, minWidth: WIDTH.about },
        { key: 'from', content: 'From', isSortable: true, width: WIDTH.from },
        { key: 'sent', content: 'Sent', isSortable: true, width: WIDTH.sent },
    ],
};

const cellsFor = (request, students, now) => {
    const student = findStudent(students, request.studentId);
    return [
        {
            key: aboutOf(request, students),
            content: <span data-request-id={request.id}>{aboutOf(request, students)}</span>,
            secondary: request.type === 'school-update' ? 'Whole school' : `${classOf(request.classId ?? student?.classId)?.teacher ?? 'No class'} · ${requestSchool(request, students) ?? 'No school'}`,
        },
        {
            key: askOf(request),
            overflow: 'wrap',
            content: (
                <span style={{ display: 'flex', flexDirection: 'column' }}>
                    <span>{askOf(request)}</span>
                    {request.note && <span className="body-sm" style={subtle}>{request.note}</span>}
                </span>
            ),
        },
        request.type === 'school-update'
            ? { key: request.from, content: 'School system' }
            : { key: request.from, content: request.from, secondary: request.role[0].toUpperCase() + request.role.slice(1) },
        { key: request.sentAt, content: sentWord(request.sentAt, now) },
    ];
};

/** The table as drawn: `RequestsTable`, given the roster it shows and changes. */
const RequestsView = ({
    held,
    now,
    defaultFilters,
    defaultSearch = '',
    defaultSelectedId = null,
    defaultPickedIds = [],
    defaultIsApproving = false,
    openRequest,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    status = 'ready',
    onRetry,
    onFindOrAdd,
    inlineModal,
}) => {
    const { students, open, standing, asked, decide, approveMoves, undo, askTeacher, draftOf, setDraft, table } = held;
    const [host, setHost] = useState(null);
    const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, ...defaultFilters });
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState({ key: 'sent', order: 'ascending' });
    const [page, setPage] = useState(1);
    const [pickedIds, setPickedIds] = useState(defaultPickedIds);
    // The requests the Modal asks about, by id; null while it is closed.
    const [approving, setApproving] = useState(defaultIsApproving ? defaultPickedIds : null);

    const shown = requestsShown(open, students, filters, search, sort);
    const order = shown.map((r) => r.id);
    const linkFor = (id) => host?.querySelector(`[data-request-id="${id}"]`)?.closest('a') ?? null;
    const panel = useRowPanel({
        host,
        panel: '[data-request-panel]',
        order,
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(Math.floor(order.indexOf(id) / ROWS_PER_PAGE) + 1),
    });
    const selected = status === 'ready' ? open.find((r) => r.id === panel.selectedId) ?? null : null;
    // Settled from this page, by adding the student it asked for: that is no news.
    const requestIsMine = (r) => standing.some((d) => d.request.id === r.id || d.settles?.includes(r.id));
    const gone = useGoneWhileOpen({
        open: selected,
        index: panel.index,
        isGone: (r) => r.id === panel.selectedId && !requestIsMine(r) && !open.some(({ id }) => id === r.id),
        words: (r) => (requestIsMine(r) ? '' : `The request for ${aboutOf(r, students)} was decided by someone else.`),
    });
    const isPanelOpen = Boolean(selected || gone);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);

    // Undo brings a request back: the table turns to its page and focus goes to its row, or the queue's title when a filter hides it.
    table.current.onPutBack = ({ request }) => {
        if (!isActive) return;
        const at = requestsShown([...open, request], students, filters, search, sort).findIndex((r) => r.id === request.id);
        if (at >= 0) setPage(Math.floor(at / ROWS_PER_PAGE) + 1);
        panel.focusNext.current = () => linkFor(request.id) ?? titleIn(host);
    };
    useEffect(() => () => { table.current.onPutBack = undefined; }, [table]);

    // A student's Panel asks for the request that waits on them: whatever hides it is cleared.
    const askedFor = openRequest?.at;
    useEffect(() => {
        if (!askedFor || !open.some((r) => r.id === openRequest.id)) return;
        setFilters(DEFAULT_FILTERS);
        setSearch('');
        setPage(Math.floor(requestsShown(open, students, DEFAULT_FILTERS, '', sort).findIndex((r) => r.id === openRequest.id) / ROWS_PER_PAGE) + 1);
        panel.showFromAfar(openRequest.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each ask
    }, [askedFor]);

    const setFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPage(1);
        panel.close();
    };
    const reset = () => {
        setFilters(DEFAULT_FILTERS);
        setSearch('');
        setPage(1);
    };
    const isNarrowed = open.length > 0 && (search.trim() !== '' || filters.type !== ALL || filters.school !== ALL);

    const handleDecide = (choice) => {
        const at = order.indexOf(selected.id);
        const neighbor = order[at + 1] ?? order[at - 1] ?? null;
        decide(selected, choice);
        panel.close();
        // Its row has left the queue: focus lands on the one now in its place.
        panel.focusNext.current = () => (neighbor && linkFor(neighbor)) ?? titleIn(host);
    };

    // Only rows in view count as picked: a filter or another page never approves a row out of sight.
    const from = (Math.min(page, Math.max(1, Math.ceil(shown.length / ROWS_PER_PAGE))) - 1) * ROWS_PER_PAGE;
    const inView = shown.slice(from, from + ROWS_PER_PAGE);
    const picked = inView.filter((r) => pickedIds.includes(r.id));
    const pickedMoves = picked.filter((r) => !whyAlone(r, students, open));
    const setPicked = (ids) => setPickedIds((prev) => [...prev.filter((id) => !inView.some((r) => r.id === id)), ...ids]);

    const handleApprove = (moves) => {
        const ids = moves.map((r) => r.id);
        const next = order.slice(order.indexOf(ids[0])).find((id) => !ids.includes(id)) ?? order.findLast((id) => !ids.includes(id));
        approveMoves(moves);
        setApproving(null);
        setPickedIds((prev) => prev.filter((id) => !ids.includes(id)));
        panel.close();
        panel.focusNext.current = () => (next && linkFor(next)) ?? titleIn(host);
    };

    const toolbar = (
        <SessionsToolbar
            searchLabel="Search requests"
            search={search}
            onSearch={(value) => {
                setSearch(value);
                setPage(1);
            }}
            filters={[
                { key: 'type', label: 'Type', value: filters.type, options: TYPE_OPTIONS, isSelected: filters.type !== ALL, onChange: (value) => setFilter('type', value) },
                { key: 'school', label: 'School', value: filters.school, options: SCHOOL_OPTIONS, isSelected: filters.school !== ALL, onChange: (value) => setFilter('school', value) },
            ]}
            count={isNarrowed ? `${shown.length} of ${open.length} requests` : undefined}
            onReset={shown.length > 0 ? reset : undefined}
        />
    );

    return (
        <div ref={setHost} data-testid="roster-requests" style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)' }}>
            <Table title="To decide" search={toolbar} isLoading={status === 'loading'}>
                <DynamicTable
                    label="Roster requests to decide"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: shown.map((r) => ({
                            key: r.id,
                            href: `#request-${r.id}`,
                            onOpen: () => panel.show(r.id),
                            linkLabel: `${aboutOf(r, students)}, ${askOf(r)}`,
                            cells: cellsFor(r, students, now),
                        })),
                    })}
                    noun="requests"
                    rowsPerPage={ROWS_PER_PAGE}
                    page={page}
                    onPageChange={setPage}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    isSelectable={status === 'ready' && open.length > 0}
                    selectedRowKeys={picked.map((r) => r.id)}
                    onSelectionChange={setPicked}
                    bulkActions={pickedMoves.length > 0 ? [{ label: `Approve, ${pickedMoves.length}`, onClick: () => setApproving(picked.map((r) => r.id)) }] : []}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: open.length === 0 ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Roster requests" onRetry={onRetry} />}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="all-caught-up" size={160} />}
                            header="Nothing to decide"
                            description="Requests from tutors and teachers, and updates from each school, show here."
                        />
                    )}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header="No match"
                            description={search.trim() ? `None of the ${open.length} requests has “${search.trim()}”.` : 'No request fits these filters.'}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                        />
                    )}
                />
            </Table>
            {status === 'ready' && standing.length > 0 && <DecidedTable decisions={standing} students={students} now={now} onUndo={undo} />}
            {approving && (
                <ApproveMovesModal
                    ids={approving}
                    students={students}
                    open={open}
                    now={now}
                    inline={inlineModal}
                    onApprove={handleApprove}
                    onClose={() => setApproving(null)}
                />
            )}
            {host && (
                <PanelOverlay
                    open={isPanelOpen}
                    onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
                    placement="end"
                    label="Roster request"
                    container={panelContainer ?? host}
                    triggerRef={panel.triggerRef}
                >
                    {selected && (
                        <RequestPanel
                            key={selected.id}
                            request={selected}
                            students={students}
                            open={open}
                            standing={standing}
                            asked={asked}
                            now={now}
                            draft={draftOf(selected.id)}
                            onDraft={(next) => setDraft(selected.id, next)}
                            onDecide={handleDecide}
                            onAskTeacher={(classId) => askTeacher(classId, selected)}
                            onFindOrAdd={() => onFindOrAdd?.(selected)}
                            onPrevious={panel.previous}
                            onNext={panel.next}
                            onClose={panel.close}
                        />
                    )}
                    {gone && (
                        <GonePanel
                            title={aboutOf(gone.record, students)}
                            icon="user-check"
                            header="Someone else decided this"
                            description="Their decision stands. Nothing you picked here was saved."
                            backText="Back to requests"
                            onClose={panel.close}
                        />
                    )}
                </PanelOverlay>
            )}
        </div>
    );
};

/** A table on its own keeps its own decisions, and draws their Flags. */
const OwnRequests = ({ students = [], requests = [], decided = [], supervisor, onDecide, onUndo, onAskTeacher, ...props }) => {
    const held = useRoster({ students, requests, decided, supervisor, now: props.now, onDecide, onUndo, onAskTeacher });
    return (
        <div style={{ position: 'relative' }}>
            <RequestsView {...props} held={held} />
            {held.flags.length > 0 && <FlagGroup position="top-end" flags={held.flags} />}
        </div>
    );
};

/**
 * Roster requests: everything that would change a roster and waits for a
 * supervisor, whoever sent it. A row opens the request in a floating Panel that
 * shows what changes before anything is saved. Several simple moves can be
 * approved together, after one list of what each changes. Below the queue, Recently
 * decided keeps each decision with its Undo for 14 days.
 */
const RequestsTable = ({ held, ...props }) => (held ? <RequestsView {...props} held={held} /> : <OwnRequests {...props} />);

RequestsTable.propTypes = {
    /** The roster with every decision made on the page, from `useRoster`. The page then draws their Flags; left out, the table keeps its own. */
    held: PropTypes.object,
    /** Every student, as `STUDENTS` describes them. Read without `held`, as are the next six. */
    students: PropTypes.arrayOf(PropTypes.object),
    /** What waits for a decision, as `REQUESTS` describes them. */
    requests: PropTypes.arrayOf(PropTypes.object),
    /** What was decided before, newest first. */
    decided: PropTypes.arrayOf(PropTypes.object),
    /** The signed-in supervisor's name. */
    supervisor: PropTypes.string,
    /** Called at once with the request and the decision. A promise that fails puts the request back and says so. */
    onDecide: PropTypes.func,
    /** Called with a decision to take back. */
    onUndo: PropTypes.func,
    /** Called with a class when its roster is to be emailed to its teacher. */
    onAskTeacher: PropTypes.func,
    /** The moment it is, in local time. */
    now: PropTypes.string.isRequired,
    /** Filters it opens with: `type` and `school`. */
    defaultFilters: PropTypes.shape({ type: PropTypes.string, school: PropTypes.string }),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The request whose Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** The requests ticked at first, by id. */
    defaultPickedIds: PropTypes.arrayOf(PropTypes.string),
    /** Opens asking about the ticked requests. */
    defaultIsApproving: PropTypes.bool,
    /** Draws the approval Modal in its nearest positioned ancestor, for docs and stories. */
    inlineModal: PropTypes.oneOf([true, false, 'static']),
    /** A request to open in the Panel, asked for from elsewhere: its `id`, and `at`, a number that is new for each ask. */
    openRequest: PropTypes.shape({ id: PropTypes.string.isRequired, at: PropTypes.number.isRequired }),
    /** False while another tab shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with a request for a missing student, to look for them and add them. */
    onFindOrAdd: PropTypes.func,
    /** Whether the requests are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default RequestsTable;
