import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    AvatarGroup,
    Button,
    DynamicTable,
    EmptyState,
    Illustration,
    PanelOverlay,
    ROW_ACTION_WIDTH,
    RowAction,
    StatusTag,
    Table,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { useRowPanel } from '../../shared/useRowPanel.js';
import { dateLabel, dateOf, monthDay } from '../../toolkit/sessions/slotDates.js';
import { PersonAvatar, row, subtle, titleIn } from '../sessions/panelPieces.jsx';
import SessionsToolbar from '../sessions/SessionsToolbar.jsx';
import { loadingTable, LoadFailed } from '../sessions/tableStates.jsx';
import { IMPROVEMENT } from './feedbackFixtures.js';
import { SuggestionPanel, WrapPanel } from './FeedbackPanels.jsx';
import { ACCEPTED, SKIPPED, TO_CHECK } from './useFeedback.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions', 'Generative AI', 'Notifications'];

export const SUGGESTION = 'suggestion';
export const TUTOR = 'tutor';
const ROWS_PER_PAGE = 10;

const GROUPS = [{ value: SUGGESTION, label: 'Suggestion' }, { value: TUTOR, label: 'Tutor' }];
const STATUSES = [{ value: TO_CHECK, label: 'To check' }, { value: ACCEPTED, label: 'Accepted' }, { value: SKIPPED, label: 'Skipped' }];

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const initialsOf = (name) => name.split(' ').map((part) => part[0]).join('');
const waitingIn = (group) => group.items.filter((item) => item.status === TO_CHECK);
/** A tutor with more than one improvement says so, or the two groupings seem to disagree. */
const moreOf = (wrap) => {
    const more = wrap.items.filter((item) => item.kind === IMPROVEMENT).length - 1;
    return more > 0 ? ` (and ${more} more)` : '';
};
const firstImprovement = (wrap) => (wrap.items.find((item) => item.kind === IMPROVEMENT && item.status === TO_CHECK) ?? wrap.items.find((item) => item.kind === IMPROVEMENT))?.text ?? '';

const HEADS = {
    [SUGGESTION]: [
        { key: 'text', content: 'Next time, try', isSortable: true, minWidth: 'calc(var(--width-500) * 3)' },
        { key: 'area', content: 'Area', isSortable: true, width: 'calc(var(--width-500) * 2.6)' },
        { key: 'tutors', content: 'Tutors', isSortable: true, width: 'calc(var(--width-500) * 2.2)' },
    ],
    [TUTOR]: [
        { key: 'tutor', content: 'Tutor', isSortable: true, width: 'calc(var(--width-500) * 2.2)' },
        { key: 'text', content: 'Next time, try', isSortable: true, minWidth: 'calc(var(--width-500) * 3)' },
        { key: 'items', content: 'Items', isSortable: true, width: 'var(--width-500)' },
    ],
};
const SORT_BY = {
    [SUGGESTION]: { text: (s) => s.title, area: (s) => s.area, tutors: (s) => s.items.length },
    [TUTOR]: { tutor: (w) => w.tutor, text: firstImprovement, items: (w) => w.items.length },
};
const NO_SORT = { key: undefined, order: undefined };

const sorted = (list, group, { key, order }) => {
    const by = SORT_BY[group][key];
    if (!by || !order || order === 'none') return list;
    const way = order === 'descending' ? -1 : 1;
    return [...list].sort((a, b) => way * (typeof by(a) === 'number' ? by(a) - by(b) : by(a).localeCompare(by(b))));
};

/**
 * Coach reviews to check before tutors read them, one row for each suggestion
 * or for each tutor: the same items, so a choice made in one shows in the
 * other. Accept all ready leaves out what needs a look. A suggestion is edited
 * for everyone it fits; a tutor's review item by item. Before the drafts are
 * ready, it says when they will be and how the last ones went.
 */
const CoachReviewTable = ({
    held,
    now,
    viewFilter,
    defaultGroup = SUGGESTION,
    defaultStatus = TO_CHECK,
    defaultSearch = '',
    defaultSelectedId = null,
    defaultIsAdding = false,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    status = 'ready',
    onRetry,
}) => {
    const { wraps, suggestions, tutors, decide } = held;
    const [host, setHost] = useState(null);
    const [group, setGroup] = useState(defaultGroup);
    const [filter, setFilter] = useState(defaultStatus);
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState(NO_SORT);
    const [page, setPage] = useState(1);
    const query = search.trim().toLowerCase();
    const isBySuggestion = group === SUGGESTION;
    const noun = isBySuggestion ? 'suggestion' : 'coach review';
    const isDrafted = now >= wraps.draftedAt;
    // The one open stays in the list while it is read, though deciding it took it out of view.
    const [kept, setKept] = useState(null);

    const all = isBySuggestion ? suggestions : tutors;
    const base = all.filter((g) => g.status === filter || g.id === kept);
    const has = (g) => [g.title, g.area, g.tutor, ...g.items.flatMap((item) => [isBySuggestion ? item.tutor : item.text])].some((text) => text?.toLowerCase().includes(query));
    const shown = sorted(query ? base.filter(has) : base, group, sort);
    const order = shown.map((g) => g.id);
    const linkFor = (id) => host?.querySelector(`[data-group-id="${id}"]`)?.closest('a') ?? null;
    const panel = useRowPanel({
        host,
        panel: '[data-feedback-panel]',
        order,
        linkFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
        onStep: (id) => setPage(Math.floor(order.indexOf(id) / ROWS_PER_PAGE) + 1),
    });
    const selected = status === 'ready' && isDrafted ? all.find((g) => g.id === panel.selectedId) ?? null : null;
    const isPanelOpen = Boolean(selected);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);
    const selectedId = selected?.id ?? null;
    useEffect(() => setKept(selectedId), [selectedId]);

    const neighborOf = (id) => {
        const at = order.indexOf(id);
        return order[at + 1] ?? order[at - 1] ?? null;
    };
    const leave = (id) => {
        const neighbor = neighborOf(id);
        panel.close();
        setKept(null);
        panel.focusNext.current = () => (neighbor && linkFor(neighbor)) ?? titleIn(host);
    };
    const narrow = (change) => {
        change();
        setPage(1);
        panel.close();
    };

    const acceptGroup = (g) => (event) => {
        if (isSecondHalf(event)) return;
        const waiting = waitingIn(g).filter((item) => !isBySuggestion || !held.leftOut(g.id).includes(item.tutor));
        const skipped = waitingIn(g).filter((item) => !waiting.includes(item));
        decide(
            Object.fromEntries([...waiting.map((item) => [item.id, ACCEPTED]), ...skipped.map((item) => [item.id, SKIPPED])]),
            isBySuggestion
                ? { title: 'Suggestion accepted', why: `“${g.title}”, for ${plural(waiting.length, 'tutor')}.` }
                : { title: `${g.tutor}’s review accepted`, why: `${plural(waiting.length, 'item')}. It goes out today.` },
        );
        leave(g.id);
    };

    const ready = shown.filter((g) => g.status === TO_CHECK && !g.look);
    const acceptReady = (event) => {
        if (isSecondHalf(event)) return;
        const items = ready.flatMap((g) => waitingIn(g).map((item) => [item.id, isBySuggestion && held.leftOut(g.id).includes(item.tutor) ? SKIPPED : ACCEPTED]));
        const names = new Set(ready.flatMap((g) => waitingIn(g).map((item) => item.tutor)));
        const left = shown.length - ready.length;
        decide(Object.fromEntries(items), {
            title: `${plural(ready.length, noun)} accepted`,
            why: [isBySuggestion && `In ${plural(names.size, 'tutor')}’ reviews.`, left > 0 && `${left} ${left === 1 ? 'needs' : 'need'} a look.`].filter(Boolean).join(' '),
        });
        panel.close();
        panel.focusNext.current = () => titleIn(host);
    };

    const action = (g) => {
        if (g.status !== TO_CHECK) return null;
        const name = isBySuggestion ? g.title : `${g.tutor}’s review`;
        return g.look
            ? <RowAction word="Review" label={`Review ${name}`} onClick={() => panel.show(g.id)} />
            : <RowAction word="Accept" label={`Accept ${name}`} onClick={acceptGroup(g)} />;
    };
    const cells = (g) => {
        const names = [...new Set(g.items.map((item) => item.tutor))];
        const look = g.look && g.status === TO_CHECK && <StatusTag appearance="warning">Needs a look</StatusTag>;
        const text = (words) => <span style={{ ...row, flexWrap: 'wrap' }}><span data-group-id={isBySuggestion ? g.id : undefined}>{words}</span>{' '}{look}</span>;
        return [
            ...(isBySuggestion ? [
                { key: g.title, content: text(g.title) },
                { key: g.area, content: g.area },
                { key: `${g.id}-tutors`, content: <span style={row}><AvatarGroup size={24} max={3} label={names.join(', ')}>{names.map((name) => <Avatar key={name} name={name} initials={initialsOf(name)} />)}</AvatarGroup>{plural(names.length, 'tutor')}</span> },
            ] : [
                { key: g.tutor, elemBefore: <PersonAvatar name={g.tutor} />, content: <span data-group-id={g.id}>{g.tutor}</span> },
                { key: `${g.id}-text`, content: text(`${firstImprovement(g)}${moreOf(g)}`) },
                { key: `${g.id}-items`, content: g.items.length },
            ]),
            { key: `${g.id}-action`, content: action(g) },
        ];
    };
    const head = { cells: [...HEADS[group], { key: 'action', content: 'Actions', isScreenReaderOnly: true, width: ROW_ACTION_WIDTH }] };

    const toolbar = (
        <SessionsToolbar
            searchLabel={isBySuggestion ? 'Search suggestions' : 'Search tutors'}
            search={search}
            onSearch={(value) => {
                setSearch(value);
                setPage(1);
            }}
            filters={[
                viewFilter,
                ...(isDrafted ? [
                    { key: 'group', label: 'Group', value: group, options: GROUPS, onChange: (value) => narrow(() => {
                        setGroup(value);
                        setSort(NO_SORT);
                        setSearch('');
                    }) },
                    { key: 'status', label: 'Status', value: filter, options: STATUSES, onChange: (value) => narrow(() => setFilter(value)) },
                ] : []),
            ].filter(Boolean)}
            count={query && base.length > 0 ? `${shown.length} of ${plural(base.length, noun)}` : undefined}
        />
    );

    const span = `${monthDay(wraps.from)} to ${monthDay(wraps.to)}`;
    const day = (iso) => dateLabel(dateOf(iso.slice(0, 10)));

    return (
        <div ref={setHost} data-testid="coach-reviews" style={{ position: 'relative' }}>
            <Table
                title="Coach reviews"
                description={isDrafted ? `Sessions ${span}. Each one goes to its tutor today, once it’s checked.` : undefined}
                search={toolbar}
                isLoading={status === 'loading'}
                actions={status === 'ready' && isDrafted && filter === TO_CHECK && ready.length > 0
                    ? <Button appearance="default" text={`Accept all ready (${ready.length})`} onClick={acceptReady} data-agent-confirm={`Accepts ${plural(ready.length, noun)}`} />
                    : undefined}
            >
                {status !== 'loading' && status !== 'error' && !isDrafted ? (
                    <EmptyState
                        spacing="compact"
                        image={<Illustration scene="all-caught-up" size={160} />}
                        header="No coach reviews to check yet"
                        description={`Drafts for sessions ${span} are ready ${day(wraps.draftedAt)}. Last time, ${day(wraps.last.sentOn)}, you accepted ${wraps.last.accepted}, edited ${wraps.last.edited} and skipped ${wraps.last.skipped}.`}
                    />
                ) : (
                    <DynamicTable
                        key={`${group}-${filter}`}
                        label={isBySuggestion ? 'Suggestions' : 'Coach reviews by tutor'}
                        {...(status === 'loading' ? loadingTable(head) : {
                            head,
                            rows: shown.map((g) => ({
                                key: g.id,
                                href: `#review-${g.id}`,
                                onOpen: () => panel.show(g.id),
                                cells: cells(g),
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
                        errorView={<LoadFailed what="Coach reviews" onRetry={onRetry} />}
                        emptyView={(
                            <EmptyState
                                spacing="compact"
                                image={filter === TO_CHECK ? <Illustration scene="all-caught-up" size={160} /> : undefined}
                                header={{ [TO_CHECK]: 'Every coach review is checked', [ACCEPTED]: 'None accepted yet', [SKIPPED]: 'None skipped' }[filter]}
                                description={filter === TO_CHECK ? 'They go to tutors today.' : undefined}
                            />
                        )}
                        noResultsView={(
                            <EmptyState
                                spacing="compact"
                                image={<Illustration scene="no-matches" size={160} />}
                                header={`No ${noun}s match “${search.trim()}”`}
                                primaryAction={<Button appearance="default" text="Clear search" onClick={() => setSearch('')} />}
                            />
                        )}
                    />
                )}
            </Table>
            {(panelContainer ?? host) && (
                <PanelOverlay
                    open={isPanelOpen}
                    onOpenChange={(open) => { if (!open) panel.close(); }}
                    placement="end"
                    label={isBySuggestion ? 'Suggestion' : 'Coach review'}
                    container={panelContainer ?? host}
                    triggerRef={panel.triggerRef}
                >
                    {selected && isBySuggestion && (
                        <SuggestionPanel
                            suggestion={selected}
                            leftOut={held.leftOut(selected.id)}
                            onEdit={(change) => held.edit(selected.id, change)}
                            onLeftOut={(names) => held.setLeftOut(selected.id, names)}
                            onDecide={(changes, words) => {
                                decide(changes, words);
                                leave(selected.id);
                            }}
                            onPrevious={panel.previous}
                            onNext={panel.next}
                            onClose={panel.close}
                        />
                    )}
                    {selected && !isBySuggestion && (
                        <WrapPanel
                            wrap={selected}
                            defaultIsAdding={defaultIsAdding}
                            onEdit={held.edit}
                            onDecide={(changes, words, isAll) => {
                                decide(changes, words);
                                if (isAll) leave(selected.id);
                            }}
                            onAdd={(item) => held.add(selected.tutor, item)}
                            onRemove={held.remove}
                            onReopen={held.reopen}
                            onPrevious={panel.previous}
                            onNext={panel.next}
                            onClose={panel.close}
                        />
                    )}
                </PanelOverlay>
            )}
        </div>
    );
};

CoachReviewTable.propTypes = {
    /** What `useFeedback` returns, kept by the page. */
    held: PropTypes.object.isRequired,
    /** The moment it is, in local time: before the drafts are ready, there is nothing to check. */
    now: PropTypes.string.isRequired,
    /** A quick filter the page puts first, to switch to its other lists. */
    viewFilter: PropTypes.object,
    /** One row for each suggestion or for each tutor, at first. */
    defaultGroup: PropTypes.oneOf([SUGGESTION, TUTOR]),
    /** The status filter at first: to check, accepted or skipped. */
    defaultStatus: PropTypes.oneOf([TO_CHECK, ACCEPTED, SKIPPED]),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The suggestion, by id, or the tutor, by name, open at first. */
    defaultSelectedId: PropTypes.string,
    /** Opens a tutor's Panel with Add an item started. */
    defaultIsAdding: PropTypes.bool,
    /** False while another list shows, which closes the Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats in. Its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Whether it is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after it failed to load. */
    onRetry: PropTypes.func,
};

export default CoachReviewTable;
