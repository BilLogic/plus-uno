import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    DynamicTable,
    EmptyState,
    FlagGroup,
    Heading,
    HeadingContextProvider,
    Icon,
    LinkButton,
    PopupSelect,
    SearchField,
    SectionMessage,
    StatusTag,
    Tooltip,
    VisuallyHidden,
    useFlagQueue,
} from '@/components';
import {
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelDownAction,
    PanelFooter,
    PanelHeader,
    PanelOverlay,
    PanelSubheader,
    PanelUpAction,
    Table,
} from '@/templates';

import { NO_HISTORY, SCOPE_OPTIONS } from './fixtures.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Common actions', 'Notifications'];

export const RULE_NOTE = 'Under 12 h and recurring call-offs you decide. One-time 12 h or more is approved automatically.';

/** The stack of excused Flags, so a page or a test can find it. */
export const EXCUSED_FLAGS = 'approvals-excused-flags';

const ROWS_PER_PAGE = 8;

// Column widths, in steps of the smallest width token, each as narrow as its widest drawn value:
// the longest name with its avatar, a weekly change's "Every Fri 1:40 pm · weekly" with its icon,
// "From Nov 27", the "Unexcused this term" and "Coverage" headers on one line, and the compact
// Decide button. Reason sets none, so the table gives it all the width left; it wraps.
const WIDTH = {
    tutor: 'var(--width-1000)',
    session: 'calc(var(--width-500) * 2.75)',
    notice: 'calc(var(--width-500) * 1.25)',
    unexcused: 'calc(var(--width-500) * 2.25)',
    coverage: 'calc(var(--width-500) * 1.375)',
    decide: 'calc(var(--width-500) * 1.125)',
};

// How long focus is held on a control that is drawn again (a row coming back): tries, each so many ms apart.
const FOCUS_HOLD_TRIES = 20;
const FOCUS_HOLD_MS = 50;

/** How each request type reads in the Type filter. */
const TYPE_LABELS = { 'one-time': 'One-time', weekly: 'Weekly' };

const firstNameOf = (name) => name.split(' ')[0];

/** A request's start as a Date, read from its `startsAt` in local time. */
const startOf = (request) => new Date(request.startsAt);

/** "2:10 pm", as the Flags write a session's time. */
const timeOf = (request) => {
    const start = startOf(request);
    const hours = start.getHours();
    const minutes = String(start.getMinutes()).padStart(2, '0');
    return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'am' : 'pm'}`;
};

/** "Fridays", the weekday a weekly change recurs on. */
const weekdaysOf = (request) => `${startOf(request).toLocaleDateString('en-US', { weekday: 'long' })}s`;

/**
 * Everything the decision Panel and its buttons say about one request,
 * worded from the request's own fields.
 */
export const describeRequest = (request) => {
    const weekly = request.type === 'weekly';
    const first = firstNameOf(request.name);
    const unexcused = weekly ? 0 : request.unexcused;
    let staffTip = 'Staffing is the same either way';
    if (request.noLead) staffTip = 'Excused or Unexcused, the session still needs a lead';
    else if (weekly) staffTip = 'The open seat goes to fill-ins';
    let noTip = `Marked unexcused. Makes ${request.unexcused + 1} this term.`;
    if (weekly) noTip = `${first} stays on ${request.schoolShort} ${weekdaysOf(request)} and gets your note.`;
    else if (request.unexcused === 0) noTip = 'Marked unexcused. Adds 1 this term.';
    return {
        first,
        title: `${request.name} · ${weekly ? 'weekly change' : 'call-off'}`,
        sub: weekly
            ? `Asked ${request.asked} · from ${request.startsFrom}`
            : `One-time · asked ${request.asked}, ${request.noticeHours} hours before`,
        session: `${request.when} · ${request.school}`,
        staffTip,
        unexcusedLabel: `${unexcused} unexcused this term`,
        history: request.history ?? NO_HISTORY,
        noButton: weekly ? 'Decline' : 'Unexcused',
        yesButton: weekly ? 'Approve and next' : 'Excuse, next',
        noTip,
        yesTip: weekly
            ? `${first} leaves ${request.schoolShort} ${weekdaysOf(request)} from ${request.startsFrom}.`
            : 'Excused. Does not count this term.',
    };
};

/** The two-line flag after a call-off is excused. */
export const excusedFlag = (request, leadMade) => {
    const session = `${request.schoolShort} ${timeOf(request)}`;
    if (!request.noLead) return { title: `Excused ${request.name}` };
    return {
        title: `Excused ${request.name}`,
        body: leadMade ? `${request.fillIn} leads ${session}.` : `${session} still needs a lead.`,
    };
};

// The same order the table sorts in: numbers by value, text by locale, ties in arrival order.
const compare = (a, b) => (typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }));

const SORT_VALUES = {
    name: (r) => r.name,
    session: (r) => startOf(r).getTime(),
    notice: (r) => r.noticeHours,
    unexcused: (r) => r.unexcused,
    coverage: (r) => r.coverage,
};

const matches = (request, term) => {
    const q = term.trim().toLowerCase();
    return !q || `${request.name} ${request.school} ${request.reason}`.toLowerCase().includes(q);
};

const ALL = 'all';
const NO_FILTERS = { school: ALL, type: ALL };

const subtle = { color: 'var(--ds-text-subtle)' };
const rowStyle = { display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minWidth: 0 };
const columnStyle = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' };

/** One fact row of the Panel's summary: a quiet label, then its value. */
const Fact = ({ label, children }) => (
    <div className="body-sm" style={{ ...rowStyle, alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <dt style={subtle}>{label}</dt>
        <dd style={{ margin: 0, textAlign: 'end' }}>{children}</dd>
    </div>
);

Fact.propTypes = {
    label: PropTypes.string.isRequired,
    children: PropTypes.node,
};

/**
 * The decision Panel's content for one request: the facts, any staffing fix,
 * the tutor's reason and this term's history, then the two decisions, each
 * with what it does written beside it.
 */
export const DecisionPanel = ({ request, leadMade, onMakeLead, onPrevious, onNext, onClose, onNo, onYes, onOpenTutor }) => {
    const d = describeRequest(request);
    const noId = `approvals-no-${request.id}`;
    const yesId = `approvals-yes-${request.id}`;
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-approvals-panel="">
                <PanelHeader
                    title={d.title}
                    actions={(
                        <>
                            <PanelUpAction label="Previous request" data-panel-step="previous" onClick={onPrevious} isDisabled={!onPrevious} />
                            <PanelDownAction label="Next request" data-panel-step="next" onClick={onNext} isDisabled={!onNext} />
                            <PanelCloseAction onClick={onClose} />
                        </>
                    )}
                />
                <PanelSubheader>
                    <span className="body-sm" style={subtle}>{d.sub}</span>
                </PanelSubheader>
                <PanelBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                        <dl style={{ ...columnStyle, margin: 0 }}>
                            <Fact label="Session">{d.session}</Fact>
                            <Fact label="Staffing">
                                <span style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span>{request.staffing}</span>
                                    <span style={subtle}>{d.staffTip}</span>
                                </span>
                            </Fact>
                            <Fact label="If undecided">Stays open, with reminders</Fact>
                        </dl>
                        {request.noLead && !leadMade && (
                            <SectionMessage appearance="warning" title={`Starts in ${request.startsIn} with no lead.`} headingLevel={3} dismissible={false}>
                                <div style={{ ...columnStyle, alignItems: 'flex-start' }}>
                                    <span>{`${request.fillIn} is signed up and has led before.`}</span>
                                    <Tooltip text={`${firstNameOf(request.fillIn)} gets a Slack message and the lead view`}>
                                        <Button appearance="default" text={`Make ${firstNameOf(request.fillIn)} lead`} onClick={onMakeLead} />
                                    </Tooltip>
                                </div>
                            </SectionMessage>
                        )}
                        {request.noLead && leadMade && (
                            <div className="body-sm" style={rowStyle}>
                                <Icon name="circle-check" color="success" />
                                <span>{`${request.fillIn} leads this session. Now decide the call-off.`}</span>
                            </div>
                        )}
                        {request.filledBy && (
                            <p className="body-sm" style={{ margin: 0 }}>
                                {`${request.filledBy} fills in. A filled call-off is still yours to decide: Excused or Unexcused.`}
                            </p>
                        )}
                        <section style={columnStyle}>
                            <Heading size="xs" as="h3">Reason</Heading>
                            <p style={{ margin: 0, padding: 'var(--card-pad)', borderRadius: 'var(--radius-md)', background: 'var(--ds-surface-sunken)' }}>
                                {`“${request.reason}”`}
                            </p>
                        </section>
                        <section style={columnStyle}>
                            <div style={{ ...rowStyle, justifyContent: 'space-between' }}>
                                <Heading size="xs" as="h3">This term</Heading>
                                <span className="body-sm" style={subtle}>{d.unexcusedLabel}</span>
                            </div>
                            <ul style={{ ...columnStyle, margin: 0, padding: 0, listStyle: 'none' }}>
                                {d.history.map((h) => (
                                    <li key={`${h.date}-${h.what}`} className="body-sm" style={{ display: 'flex', gap: 'var(--inline-md)' }}>
                                        <span style={{ ...subtle, whiteSpace: 'nowrap', flexShrink: 0 }}>{h.date}</span>
                                        <span>{h.what}</span>
                                    </li>
                                ))}
                            </ul>
                            <div>
                                <LinkButton
                                    appearance="link"
                                    spacing="compact"
                                    href={`#tutor-${request.id}`}
                                    text={`Open ${d.first}'s page`}
                                    onClick={(event) => {
                                        event.preventDefault();
                                        onOpenTutor?.(request);
                                    }}
                                />
                            </div>
                        </section>
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...columnStyle, inlineSize: '100%' }}>
                        {/* What each decision does, in words beside the buttons rather than only in a tooltip. */}
                        <ul className="body-sm" style={{ ...columnStyle, ...subtle, margin: 0, padding: 0, listStyle: 'none' }}>
                            <li id={noId}>{d.noTip}</li>
                            <li id={yesId}>{d.yesTip}</li>
                        </ul>
                        <div style={{ ...rowStyle, justifyContent: 'flex-end' }}>
                            <Button appearance="default" text={d.noButton} aria-describedby={noId} onClick={onNo} />
                            <Button appearance="primary" text={d.yesButton} aria-describedby={yesId} onClick={onYes} />
                        </div>
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

DecisionPanel.propTypes = {
    request: PropTypes.object.isRequired,
    leadMade: PropTypes.bool,
    onMakeLead: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func,
    onNo: PropTypes.func,
    onYes: PropTypes.func,
    onOpenTutor: PropTypes.func,
};

/** The options of a filter built from the rows: "All …" first, then each value the rows hold. */
const optionsFrom = (values, allLabel, labelOf = (v) => v) => [
    { value: ALL, label: allLabel },
    ...values.map((value) => ({ value, label: labelOf(value) })),
];

/**
 * Approvals: the queue of call-offs and weekly changes a supervisor decides.
 * A filtered table, one row per request; a row opens the decision Panel,
 * which decides Excused or Unexcused (Approve or Decline for a weekly
 * change).
 *
 * An excused call-off leaves the queue at once and lands as its own Flag,
 * newest on top, with a countdown and Undo: the decision is reported once,
 * when the Flag's time ends or it is dismissed, and Undo puts the request
 * back in the queue instead. Unexcused, Approve and Decline are reported as
 * they are pressed. Decisions live in memory and are reported through
 * callbacks.
 */
const ApprovalsQueue = ({
    callOffs = [],
    defaultScope = 'mine',
    defaultSearch = '',
    defaultSelectedId = null,
    panelContainer,
    onDecide,
    onUndo,
    onMakeLead,
    onOpenTutor,
    onSeeAutomated,
    onQueueChange,
}) => {
    const [host, setHost] = useState(null);
    const [scope, setScope] = useState(defaultScope);
    const [search, setSearch] = useState(defaultSearch);
    const [filters, setFilters] = useState(NO_FILTERS);
    const [sort, setSort] = useState({ key: 'notice', order: 'ascending' });
    const [decided, setDecided] = useState({});
    const [leadsMade, setLeadsMade] = useState({});
    const [selectedId, setSelectedId] = useState(defaultSelectedId);
    const flagQueue = useFlagQueue();
    const flagSeq = useRef(0);
    // The control the Panel was opened from: closing returns focus to it.
    const triggerRef = useRef(null);
    // Where focus goes once the next render lands (a row's Decide button, the Panel, a step button).
    const focusNext = useRef(null);

    const waiting = callOffs.filter((c) => !decided[c.id]);
    const inScope = waiting.filter((c) => scope === ALL || c.isMine);
    const isFiltered = filters.school !== ALL || filters.type !== ALL;
    const shown = useMemo(() => {
        const list = inScope.filter((c) => matches(c, search)
            && (filters.school === ALL || c.school === filters.school)
            && (filters.type === ALL || c.type === filters.type));
        const value = SORT_VALUES[sort.key];
        if (!value || sort.order === 'none') return list;
        const direction = sort.order === 'descending' ? -1 : 1;
        return list
            .map((r, i) => ({ r, i }))
            .sort((x, y) => compare(value(x.r), value(y.r)) * direction || x.i - y.i)
            .map(({ r }) => r);
    }, [inScope, search, filters, sort]);

    const selectedIndex = shown.findIndex((r) => r.id === selectedId);
    const selected = selectedIndex >= 0 ? shown[selectedIndex] : null;

    const decideButton = (id) => host?.querySelector(`[data-decide-id="${id}"]`) ?? null;
    const sectionTitle = () => {
        const title = host?.querySelector('.plus-template-section-title') ?? null;
        if (title && !title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
        return title;
    };
    const panelElement = () => host?.ownerDocument.querySelector('[data-approvals-panel]')?.closest('[role="complementary"]') ?? null;

    // A row that comes back is drawn again once the table's entry motion settles, so focus is held on it
    // for a short while: put back whenever it falls to the page, until it lands somewhere else.
    const holding = useRef(null);
    useEffect(() => () => clearTimeout(holding.current), []);
    useEffect(() => {
        const target = focusNext.current;
        if (!target) return;
        focusNext.current = null;
        clearTimeout(holding.current);
        const doc = host?.ownerDocument ?? document;
        let tries = 0;
        const hold = () => {
            const el = target();
            const active = doc.activeElement;
            const lost = !active || active === doc.body || !active.isConnected;
            if (el && active !== el && (tries === 0 || lost)) el.focus();
            else if (tries > 0 && !lost && active !== el) return;
            tries += 1;
            if (tries < FOCUS_HOLD_TRIES) holding.current = setTimeout(hold, FOCUS_HOLD_MS);
        };
        hold();
    });

    const report = (nextDecided) => onQueueChange?.(callOffs.filter((c) => !nextDecided[c.id]));

    const leaveQueue = (request, outcome, { advance }) => {
        const at = shown.findIndex((r) => r.id === request.id);
        const rest = shown.filter((r) => r.id !== request.id);
        // The request now in its place, else the one before it.
        const neighbor = rest[at] ?? rest[at - 1] ?? null;
        const nextDecided = { ...decided, [request.id]: outcome };
        setDecided(nextDecided);
        report(nextDecided);
        if (advance && shown[at + 1]) {
            const next = shown[at + 1];
            setSelectedId(next.id);
            triggerRef.current = decideButton(next.id);
            focusNext.current = panelElement;
            return;
        }
        // The Panel closes: focus lands on the next request's Decide button, or on the title when none is left.
        const target = neighbor ? () => decideButton(neighbor.id) : sectionTitle;
        triggerRef.current = target();
        focusNext.current = target;
        setSelectedId(null);
    };

    const commitExcused = (flagId) => {
        const flag = flagQueue.visible.find((f) => f.id === flagId) ?? flagQueue.queued.find((f) => f.id === flagId);
        flagQueue.dismiss(flagId);
        if (flag) onDecide?.(flag.request, 'excused');
    };

    const excuse = (request) => {
        flagSeq.current += 1;
        flagQueue.push({ id: `approvals-excused-${request.id}-${flagSeq.current}`, request });
        leaveQueue(request, 'excused', { advance: true });
    };

    const decideNow = (request, outcome, options) => {
        leaveQueue(request, outcome, options);
        onDecide?.(request, outcome);
    };

    const handleYes = () => (selected.type === 'weekly'
        ? decideNow(selected, 'approved', { advance: true })
        : excuse(selected));
    const handleNo = () => decideNow(selected, selected.type === 'weekly' ? 'declined' : 'unexcused', { advance: false });

    const makeLead = (request) => {
        setLeadsMade((prev) => ({ ...prev, [request.id]: true }));
        onMakeLead?.(request);
    };

    const undo = (flagId) => {
        const flag = flagQueue.visible.find((f) => f.id === flagId);
        if (!flag) return;
        flagQueue.dismiss(flagId);
        const nextDecided = { ...decided };
        delete nextDecided[flag.request.id];
        setDecided(nextDecided);
        report(nextDecided);
        focusNext.current = () => decideButton(flag.request.id);
        onUndo?.(flag.request);
    };

    const open = (request, from) => {
        triggerRef.current = from ?? decideButton(request.id);
        setSelectedId(request.id);
    };

    // A step that lands on the first or last request disables its own button: focus moves to the other one.
    const step = (by) => {
        const to = selectedIndex + by;
        setSelectedId(shown[to].id);
        triggerRef.current = decideButton(shown[to].id);
        const atEdge = by > 0 ? to === shown.length - 1 : to === 0;
        if (atEdge) {
            const other = by > 0 ? 'previous' : 'next';
            focusNext.current = () => panelElement()?.querySelector(`[data-panel-step="${other}"]`);
        }
    };

    const flags = flagQueue.visible.map((flag) => {
        const { request } = flag;
        const leadMade = Boolean(leadsMade[request.id]);
        const text = excusedFlag(request, leadMade);
        return {
            id: flag.id,
            icon: <Icon name="circle-check" color="success" />,
            title: text.title,
            children: text.body,
            actions: [
                ...(request.noLead && !leadMade
                    ? [{ text: `Make ${firstNameOf(request.fillIn)} lead`, onClick: () => makeLead(request) }]
                    : []),
                { text: 'Undo', onClick: () => undo(flag.id) },
            ],
            // Undo with a countdown: the excuse is reported when it ends or the Flag is dismissed.
            timer: true,
            onDismiss: commitExcused,
        };
    });

    const head = {
        cells: [
            { key: 'name', content: 'Tutor', isSortable: true, width: WIDTH.tutor },
            { key: 'session', content: 'Session', isSortable: true, width: WIDTH.session },
            { key: 'notice', content: 'Notice', isSortable: true, align: 'end', width: WIDTH.notice },
            { key: 'unexcused', content: 'Unexcused this term', isSortable: true, width: WIDTH.unexcused },
            { key: 'coverage', content: 'Coverage', isSortable: true, width: WIDTH.coverage },
            { key: 'reason', content: 'Reason' },
            { key: 'decide', content: 'Decide', isLabelHidden: true, width: WIDTH.decide },
        ],
    };

    const rows = shown.map((r) => ({
        key: r.id,
        onClick: () => open(r),
        cells: [
            {
                key: r.name,
                content: (
                    <span style={rowStyle}>
                        <Avatar size={24} initials={r.name.split(' ').map((p) => p[0]).join('').slice(0, 2)} />
                        <span>{r.name}</span>
                    </span>
                ),
            },
            {
                key: startOf(r).getTime(),
                content: (
                    <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span style={rowStyle}>
                            {r.type === 'weekly' && (
                                <Tooltip text="Weekly change"><span><Icon name="repeat" label="Weekly change" /></span></Tooltip>
                            )}
                            <span>{r.type === 'weekly' ? `${r.when} · weekly` : r.when}</span>
                        </span>
                        <span className="body-sm" style={subtle}>{r.school}</span>
                    </span>
                ),
            },
            { key: r.noticeHours, content: r.notice, align: 'end' },
            { key: r.unexcused, content: String(r.unexcused) },
            {
                key: r.coverage,
                content: r.coverageWarns
                    ? <StatusTag appearance="warning">{r.coverage}</StatusTag>
                    : <span style={subtle}>{r.coverage}</span>,
            },
            // The reason is the one free-text cell: it wraps rather than clips.
            { key: r.reason, content: <span style={subtle}>{r.reason}</span>, overflow: 'wrap' },
            {
                key: 'decide',
                content: (
                    <Button
                        appearance="default"
                        spacing="compact"
                        data-decide-id={r.id}
                        onClick={(event) => {
                            event.stopPropagation();
                            open(r, event.currentTarget);
                        }}
                    >
                        Decide{' '}
                        <VisuallyHidden>{r.name}</VisuallyHidden>
                    </Button>
                ),
            },
        ],
    }));

    const scopeLabel = SCOPE_OPTIONS.find((o) => o.value === scope)?.label;
    const schools = [...new Set(callOffs.map((c) => c.school))].sort((a, b) => a.localeCompare(b));
    const types = Object.keys(TYPE_LABELS).filter((type) => callOffs.some((c) => c.type === type));
    const schoolOptions = optionsFrom(schools, 'All schools');
    const typeOptions = optionsFrom(types, 'All types', (type) => TYPE_LABELS[type]);
    const searching = search.trim() !== '';
    const nothingToDecide = inScope.length === 0;
    const noMatches = !nothingToDecide && shown.length === 0;

    const setFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setSelectedId(null);
    };
    const clearAll = () => {
        setFilters(NO_FILTERS);
        setSearch('');
    };

    const filterTriggers = [
        {
            key: 'scope',
            label: 'Scope',
            text: scopeLabel,
            menu: (trigger) => (
                <PopupSelect
                    trigger={trigger}
                    label="Scope"
                    value={scope}
                    options={SCOPE_OPTIONS}
                    onChange={(value) => {
                        setScope(value);
                        setSelectedId(null);
                    }}
                    isSearchable={false}
                />
            ),
        },
        {
            key: 'school',
            label: 'School',
            text: schoolOptions.find((o) => o.value === filters.school)?.label,
            isSelected: filters.school !== ALL,
            menu: (trigger) => (
                <PopupSelect
                    trigger={trigger}
                    label="School"
                    value={filters.school}
                    options={schoolOptions}
                    onChange={(value) => setFilter('school', value)}
                    isSearchable={false}
                />
            ),
        },
        {
            key: 'type',
            label: 'Type',
            text: typeOptions.find((o) => o.value === filters.type)?.label,
            isSelected: filters.type !== ALL,
            menu: (trigger) => (
                <PopupSelect
                    trigger={trigger}
                    label="Type"
                    value={filters.type}
                    options={typeOptions}
                    onChange={(value) => setFilter('type', value)}
                    isSearchable={false}
                />
            ),
        },
    ];

    const noResultsView = (
        <EmptyState
            spacing="compact"
            header={`No match in ${scopeLabel}`}
            primaryAction={<Button appearance="default" text="Reset filters" onClick={clearAll} />}
        />
    );

    const flagGroup = flags.length > 0 && (
        <FlagGroup
            position="top-end"
            containerPosition="absolute"
            data-testid={EXCUSED_FLAGS}
            // Clear of the open Panel, which floats at the same end.
            style={selected ? { insetInlineEnd: 'var(--panel-width-default)' } : undefined}
            flags={flags}
        />
    );
    // With a page to float in, the Flags sit at the page's top end; otherwise at the queue's own.
    const flagHost = panelContainer ?? null;

    return (
        <div ref={setHost} data-testid="approvals-queue" style={{ position: 'relative' }}>
            {flagHost ? (flagGroup && createPortal(flagGroup, flagHost)) : flagGroup}
            <Table
                title="Approvals"
                isTitleHidden
                description={RULE_NOTE}
                search={<SearchField placeholder="Search" label="Search requests" spacing="compact" value={search} onValueChange={setSearch} />}
                filters={filterTriggers}
                count={(searching || isFiltered) && !nothingToDecide ? `${shown.length} of ${inScope.length} call-offs` : undefined}
                onClearAll={clearAll}
                hasNoMatches={noMatches}
            >
                <DynamicTable
                    label="Call-offs to decide"
                    head={head}
                    rows={rows}
                    rowsPerPage={ROWS_PER_PAGE}
                    sortKey={sort.key}
                    sortOrder={sort.order}
                    onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                    highlightedRowIndex={selectedIndex >= 0 ? selectedIndex : undefined}
                    state={nothingToDecide ? 'empty' : (noMatches ? 'no results' : undefined)}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            header="Nothing to decide"
                            description="Call-offs under 12 hours and recurring call-offs show up here to decide."
                            primaryAction={<Button appearance="default" text="See automated" onClick={onSeeAutomated} />}
                        />
                    )}
                    noResultsView={noResultsView}
                />
            </Table>
            {(panelContainer ?? host) && (
                <PanelOverlay
                    isOpen={Boolean(selected)}
                    onOpenChange={(isOpen) => { if (!isOpen) setSelectedId(null); }}
                    placement="end"
                    label="Decide a call-off"
                    container={panelContainer ?? host}
                    triggerRef={triggerRef}
                >
                    {selected && (
                        <DecisionPanel
                            request={selected}
                            leadMade={Boolean(leadsMade[selected.id])}
                            onMakeLead={() => makeLead(selected)}
                            onPrevious={selectedIndex > 0 ? () => step(-1) : undefined}
                            onNext={selectedIndex < shown.length - 1 ? () => step(1) : undefined}
                            onClose={() => setSelectedId(null)}
                            onNo={handleNo}
                            onYes={handleYes}
                            onOpenTutor={onOpenTutor}
                        />
                    )}
                </PanelOverlay>
            )}
        </div>
    );
};

ApprovalsQueue.propTypes = {
    /** Every request waiting for a decision, the supervisor's own and other supervisors' (`isMine` tells them apart). See `CALL_OFFS` in the fixtures for the shape. */
    callOffs: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        type: PropTypes.oneOf(['one-time', 'weekly']).isRequired,
        when: PropTypes.string.isRequired,
        startsAt: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
        schoolShort: PropTypes.string.isRequired,
        notice: PropTypes.string.isRequired,
        noticeHours: PropTypes.number.isRequired,
        unexcused: PropTypes.number.isRequired,
        coverage: PropTypes.string.isRequired,
        coverageWarns: PropTypes.bool,
        noLead: PropTypes.bool,
        reason: PropTypes.string.isRequired,
        isMine: PropTypes.bool,
    })),
    /** The Scope the queue opens on: `mine` (My tutors) or `all` (All tutors). */
    defaultScope: PropTypes.oneOf(['mine', 'all']),
    /** Search text the queue opens with. */
    defaultSearch: PropTypes.string,
    /** The request whose decision Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** The positioned page element the Panel and the excused Flags float in; the queue's own box when left out. */
    panelContainer: PropTypes.object,
    /** Called once a decision holds, with the request and `excused`, `unexcused`, `approved` or `declined`: Excused when its Flag's time ends or the Flag is dismissed, the others as they are pressed. */
    onDecide: PropTypes.func,
    /** Called with the request when Undo on its excused Flag puts it back in the queue. */
    onUndo: PropTypes.func,
    /** Called with the request when its fill-in is made lead. */
    onMakeLead: PropTypes.func,
    /** Called with the request from "Open <tutor>'s page". */
    onOpenTutor: PropTypes.func,
    /** Called from "See automated" on Nothing to decide. */
    onSeeAutomated: PropTypes.func,
    /** Called with the requests still waiting for a decision whenever one leaves the queue or comes back. */
    onQueueChange: PropTypes.func,
};

export default ApprovalsQueue;
