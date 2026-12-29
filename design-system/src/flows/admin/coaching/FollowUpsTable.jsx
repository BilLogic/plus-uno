import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Button, DynamicTable, EmptyState, Illustration, ROW_ACTION_WIDTH, RowAction, StatusTag, Table } from '@/components';

import { useFocusNext } from '../../shared/useFocusNext.js';
import { monthDay } from '../../toolkit/sessions/slotDates.js';
import { PersonAvatar, subtle, titleIn } from '../sessions/panelPieces.jsx';
import SessionsToolbar from '../sessions/SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from '../sessions/tableStates.jsx';
import { AssignLessonModal, RemindModal, SendNoteModal } from './FollowUpModals.jsx';
import { lessonOf } from './useFollowUps.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions', 'Forms', 'Notifications'];

const ALL = 'all';
const STATUSES = [{ value: ALL, label: 'All' }, { value: 'todo', label: 'To do' }, { value: 'progress', label: 'In progress' }];
const TYPES = [{ value: ALL, label: 'All' }, { value: 'lesson', label: 'Lesson' }, { value: 'note', label: 'Note' }];

const HEAD = {
    cells: [
        { key: 'tutor', content: 'Tutor', isSortable: true, width: 'calc(var(--width-500) * 2.2)' },
        { key: 'what', content: 'Follow-up', minWidth: 'calc(var(--width-500) * 4.2)' },
        { key: 'status', content: 'Status', isSortable: true, width: 'calc(var(--width-500) * 1.4)' },
        { key: 'done', content: 'Advice followed', isSortable: true, width: 'calc(var(--width-500) * 1.4)' },
        { key: 'last', content: 'Last advice', isSortable: true, width: 'calc(var(--width-500) * 1.6)' },
        { key: 'landed', content: 'Flags since', width: 'calc(var(--width-500) * 1.6)' },
        { key: 'action', content: 'Actions', isScreenReaderOnly: true, width: ROW_ACTION_WIDTH },
    ],
};
const SORT_BY = {
    tutor: (f) => f.tutor,
    status: (f) => (f.status === 'todo' ? '0' : '1'),
    done: (f) => String(f.done[0] / f.done[1]),
    last: (f) => f.last.day,
};

const whatOf = (f) => {
    if (f.kind === 'note') return f.status === 'todo' ? 'Send a note' : 'Note sent';
    return `${f.status === 'todo' ? 'Assign' : 'Assigned'} “${lessonOf(f.lesson).label}”`;
};
const detailOf = (f) => (f.kind === 'note' ? f.note : f.reason);

/** What flags in the same area did since the advice. Colored only where it tells the supervisor to act. */
const Landed = ({ followUp: { landed, more } }) => {
    if (landed === 'up') return <StatusTag appearance="warning">{`${more} more`}</StatusTag>;
    return <span style={subtle}>{{ same: 'No change', down: 'Fewer', early: 'Too early to tell' }[landed]}</span>;
};

Landed.propTypes = { followUp: PropTypes.object.isRequired };

/**
 * Follow-ups: tutors whose earlier advice hasn't landed, and the next thing to
 * try with each. A row's action assigns the lesson or sends the note, with its
 * words and channel in a Modal, or reminds a tutor of what is under way.
 */
const FollowUpsTable = ({
    follow,
    now,
    viewFilter,
    defaultStatus = ALL,
    defaultType = ALL,
    defaultSearch = '',
    defaultOpenId = null,
    status = 'ready',
    onRetry,
}) => {
    const { rows, send } = follow;
    const [host, setHost] = useState(null);
    const [filters, setFilters] = useState({ status: defaultStatus, type: defaultType });
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState({ key: undefined, order: undefined });
    const [openId, setOpenId] = useState(defaultOpenId);
    const focusNext = useFocusNext(host);
    const query = search.trim().toLowerCase();

    const shown = rows.filter((f) => (filters.status === ALL || f.status === filters.status)
        && (filters.type === ALL || f.kind === filters.type)
        && (!query || [f.tutor, whatOf(f), detailOf(f)].some((text) => text?.toLowerCase().includes(query))));
    const by = SORT_BY[sort.key];
    const way = sort.order === 'descending' ? -1 : 1;
    const list = by && sort.order !== 'none' ? [...shown].sort((a, b) => way * by(a).localeCompare(by(b))) : shown;

    const isNarrowed = Boolean(query) || filters.status !== ALL || filters.type !== ALL;
    const reset = () => {
        setFilters({ status: ALL, type: ALL });
        setSearch('');
    };
    const open = rows.find((f) => f.id === openId);
    // Focus goes back to the row's action, or to the list's title once the row has none.
    const close = () => {
        const id = openId;
        setOpenId(null);
        focusNext.current = () => host?.querySelector(`[data-follow-up="${id}"] button`) ?? titleIn(host);
    };
    const sendOne = (message) => {
        send(message);
        close();
    };

    const action = (f) => {
        if (f.status === 'todo') return f.kind === 'lesson'
            ? <RowAction word="Assign" label={`Assign a lesson to ${f.tutor}`} onClick={() => setOpenId(f.id)} />
            : <RowAction word="Send" label={`Send a note to ${f.tutor}`} onClick={() => setOpenId(f.id)} />;
        if (f.remindedOn) return <span className="body-sm" style={subtle}>{f.remindedOn === now.slice(0, 10) ? 'Reminded today' : `Reminded ${monthDay(f.remindedOn)}`}</span>;
        // What was only just sent needs no reminder yet.
        if (f.sentOn === now.slice(0, 10)) return null;
        return <RowAction word="Remind" label={`Remind ${f.tutor}`} onClick={() => setOpenId(f.id)} />;
    };

    const toolbar = (
        <SessionsToolbar
            searchLabel="Search follow-ups"
            search={search}
            onSearch={setSearch}
            filters={[
                viewFilter,
                { key: 'status', label: 'Status', value: filters.status, options: STATUSES, isSelected: filters.status !== ALL, onChange: (value) => setFilters({ ...filters, status: value }) },
                { key: 'type', label: 'Type', value: filters.type, options: TYPES, isSelected: filters.type !== ALL, onChange: (value) => setFilters({ ...filters, type: value }) },
            ].filter(Boolean)}
            count={isNarrowed && rows.length > 0 ? `${shown.length} of ${rows.length} follow-ups` : undefined}
            onReset={shown.length > 0 ? reset : undefined}
        />
    );

    return (
        <div ref={setHost} data-testid="follow-ups" style={{ position: 'relative' }}>
            <Table title="Follow-ups" description="Tutors whose earlier advice hasn’t landed yet." search={toolbar} isLoading={status === 'loading'}>
                <DynamicTable
                    label="Follow-ups"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: list.map((f) => ({
                            key: f.id,
                            cells: [
                                { key: f.tutor, elemBefore: <PersonAvatar name={f.tutor} />, content: f.tutor },
                                { key: `${f.id}-what`, content: whatOf(f), secondary: detailOf(f) || undefined },
                                { key: `${f.id}-status`, content: <StatusTag appearance={f.status === 'todo' ? 'info' : 'neutral'}>{f.status === 'todo' ? 'To do' : 'In progress'}</StatusTag> },
                                { key: `${f.id}-done`, content: `${f.done[0]} of ${f.done[1]}` },
                                { key: `${f.id}-last`, content: f.last.what, secondary: monthDay(f.last.day) },
                                { key: `${f.id}-landed`, content: <Landed followUp={f} /> },
                                { key: `${f.id}-action`, content: <span data-follow-up={f.id}>{action(f)}</span> },
                            ],
                        })),
                    })}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    state={{ loading: undefined, error: 'error', ready: rows.length === 0 ? 'empty' : shown.length === 0 ? 'no results' : undefined }[status]}
                    errorView={<LoadFailed what="Follow-ups" onRetry={onRetry} />}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="all-caught-up" size={160} />}
                            header="No follow-ups"
                            description="A tutor shows here when the same thing is flagged again after they got advice on it."
                        />
                    )}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            image={<Illustration scene="no-matches" size={160} />}
                            header={query ? `No follow-ups match “${search.trim()}”` : 'No follow-ups match these filters'}
                            primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                        />
                    )}
                />
            </Table>
            {open && status === 'ready' && (open.status === 'progress'
                ? <RemindModal followUp={open} onSend={sendOne} onClose={close} />
                : open.kind === 'lesson'
                    ? <AssignLessonModal followUp={open} now={now} onSend={sendOne} onClose={close} />
                    : <SendNoteModal followUp={open} now={now} onSend={sendOne} onClose={close} />)}
        </div>
    );
};

FollowUpsTable.propTypes = {
    /** What `useFollowUps` returns, kept by the page. */
    follow: PropTypes.object.isRequired,
    /** The moment it is, in local time. */
    now: PropTypes.string.isRequired,
    /** A quick filter the page puts first, to switch to its other list. */
    viewFilter: PropTypes.object,
    /** The status filter at first: all, to do or in progress. */
    defaultStatus: PropTypes.oneOf(STATUSES.map(({ value }) => value)),
    /** The type filter at first: all, lesson or note. */
    defaultType: PropTypes.oneOf(TYPES.map(({ value }) => value)),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The follow-up whose Modal is open at first. */
    defaultOpenId: PropTypes.string,
    /** Whether it is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after it failed to load. */
    onRetry: PropTypes.func,
};

export default FollowUpsTable;
