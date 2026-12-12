import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    DynamicTable,
    EmptyState,
    FilterButton,
    Flag,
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
    Section,
    Table,
} from '@/templates';

import { NO_HISTORY, SCOPE_OPTIONS } from './fixtures.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Common actions', 'Notifications'];

export const RULE_NOTE = 'Under 12 h and recurring call-offs you decide. One-time 12 h or more is approved automatically.';

const ROWS_PER_PAGE = 8;

const firstNameOf = (name) => name.split(' ')[0];
const schoolShort = (school) => school.replace(/ Middle$/, '');
const timeOf = (when) => when.replace(/^\S+ /, '');

/**
 * Everything the decision Panel and its buttons say about one request,
 * worded from the request's own fields.
 */
export const describeRequest = (request) => {
    const weekly = request.type === 'weekly';
    const first = firstNameOf(request.name);
    const unexcused = weekly ? 0 : request.unexcused;
    let staffTip = 'Staffing is the same either way';
    if (request.coverage === 'No lead') staffTip = 'Excused or Unexcused, the session still needs a lead';
    else if (weekly) staffTip = 'The open seat goes to fill-ins';
    let noTip = `Marked unexcused. Makes ${request.unexcused + 1} this term.`;
    if (weekly) noTip = `${first} stays on ${schoolShort(request.school)} Fridays and gets your note.`;
    else if (request.unexcused === 0) noTip = 'Marked unexcused. Adds 1 this term.';
    return {
        first,
        title: `${request.name} · ${weekly ? 'weekly change' : 'call-off'}`,
        sub: weekly
            ? `Asked ${request.asked} · from ${request.startsFrom}`
            : `One-time · asked ${request.asked}, ${request.notice.replace(' h', ' hours')} before`,
        session: `${request.when} · ${request.school}`,
        staffTip,
        unexcusedLabel: `${unexcused} unexcused this term`,
        history: request.history ?? NO_HISTORY,
        noButton: weekly ? 'Decline' : 'Unexcused',
        yesButton: weekly ? 'Approve and next' : 'Excuse, next',
        noTip,
        yesTip: weekly
            ? `${first} leaves ${schoolShort(request.school)} Fridays from ${request.startsFrom}.`
            : 'Excused. Does not count this term.',
    };
};

/** The two-line flag after a call-off is excused. */
export const excusedFlag = (request, leadMade) => {
    const session = `${schoolShort(request.school)} ${timeOf(request.when)}`;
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
    session: (r) => r.when,
    notice: (r) => r.noticeHours,
    unexcused: (r) => r.unexcused,
    coverage: (r) => r.coverage,
};

const matches = (request, term) => {
    const q = term.trim().toLowerCase();
    return !q || `${request.name} ${request.school} ${request.reason}`.toLowerCase().includes(q);
};

const subtle = { color: 'var(--ds-text-subtle)' };
const rowStyle = { display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minWidth: 0 };

/** One fact row of the Panel's summary: a quiet label, then its value. */
const Fact = ({ label, children }) => (
    <div className="body-sm" style={{ ...rowStyle, justifyContent: 'space-between' }}>
        <dt style={subtle}>{label}</dt>
        <dd style={{ margin: 0 }}>{children}</dd>
    </div>
);

Fact.propTypes = {
    label: PropTypes.string.isRequired,
    children: PropTypes.node,
};

/**
 * The decision Panel's content for one request: the facts, any staffing fix,
 * the tutor's reason and this term's history, then the two decisions.
 */
export const DecisionPanel = ({ request, leadMade, onMakeLead, onPrevious, onNext, onClose, onNo, onYes, onOpenTutor }) => {
    const d = describeRequest(request);
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer>
                <PanelHeader
                    title={d.title}
                    actions={(
                        <>
                            <PanelUpAction label="Previous request" onClick={onPrevious} isDisabled={!onPrevious} />
                            <PanelDownAction label="Next request" onClick={onNext} isDisabled={!onNext} />
                            <PanelCloseAction onClick={onClose} />
                        </>
                    )}
                />
                <PanelSubheader>
                    <span className="body-sm" style={subtle}>{d.sub}</span>
                </PanelSubheader>
                <PanelBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                        <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Fact label="Session">{d.session}</Fact>
                            <Fact label="Staffing">
                                <Tooltip text={d.staffTip}><span>{request.staffing}</span></Tooltip>
                            </Fact>
                            <Fact label="If undecided">Stays open, with reminders</Fact>
                        </dl>
                        {request.noLead && !leadMade && (
                            <SectionMessage appearance="warning" dismissible={false}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-sm)' }}>
                                    <span>{`Starts in ${request.startsIn} with no lead. ${request.fillIn} is signed up and has led before.`}</span>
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
                        <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading size="xs" as="h3">Reason</Heading>
                            <p style={{ margin: 0, padding: 'var(--card-pad)', borderRadius: 'var(--radius-md)', background: 'var(--ds-surface-sunken)' }}>
                                {`“${request.reason}”`}
                            </p>
                        </section>
                        <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <div style={{ ...rowStyle, justifyContent: 'space-between' }}>
                                <Heading size="xs" as="h3">This term</Heading>
                                <span className="body-sm" style={subtle}>{d.unexcusedLabel}</span>
                            </div>
                            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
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
                    <Tooltip text={d.noTip}>
                        <Button appearance="default" text={d.noButton} onClick={onNo} />
                    </Tooltip>
                    <Tooltip text={d.yesTip}>
                        <Button appearance="primary" text={d.yesButton} onClick={onYes} />
                    </Tooltip>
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

/**
 * Approvals: the queue of call-offs and weekly changes a supervisor decides.
 * A filtered table, one row per request; a row opens the decision Panel,
 * which decides Excused or Unexcused (Approve or Decline for a weekly
 * change), and an excused call-off lands as a flag with Undo. Decisions live
 * in memory and are reported through callbacks.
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
}) => {
    const [host, setHost] = useState(null);
    const [scope, setScope] = useState(defaultScope);
    const [search, setSearch] = useState(defaultSearch);
    const [sort, setSort] = useState({ key: 'notice', order: 'ascending' });
    const [decided, setDecided] = useState({});
    const [leadsMade, setLeadsMade] = useState({});
    const [selectedId, setSelectedId] = useState(defaultSelectedId);
    const [flag, setFlag] = useState(null);

    const inScope = callOffs.filter((c) => !decided[c.id] && (scope === 'all' || c.isMine));
    const shown = useMemo(() => {
        const list = inScope.filter((c) => matches(c, search));
        const value = SORT_VALUES[sort.key];
        if (!value || sort.order === 'none') return list;
        const direction = sort.order === 'descending' ? -1 : 1;
        return list
            .map((r, i) => ({ r, i }))
            .sort((x, y) => compare(value(x.r), value(y.r)) * direction || x.i - y.i)
            .map(({ r }) => r);
    }, [inScope, search, sort]);

    const selectedIndex = shown.findIndex((r) => r.id === selectedId);
    const selected = selectedIndex >= 0 ? shown[selectedIndex] : null;

    const decide = (request, outcome, { advance }) => {
        const next = advance ? shown[selectedIndex + 1] ?? null : null;
        setDecided((prev) => ({ ...prev, [request.id]: outcome }));
        setSelectedId(next ? next.id : null);
        setFlag(outcome === 'excused' ? { id: request.id } : null);
        onDecide?.(request, outcome);
    };

    const handleYes = () => decide(selected, selected.type === 'weekly' ? 'approved' : 'excused', { advance: true });
    const handleNo = () => decide(selected, selected.type === 'weekly' ? 'declined' : 'unexcused', { advance: false });

    const makeLead = (request) => {
        setLeadsMade((prev) => ({ ...prev, [request.id]: true }));
        onMakeLead?.(request);
    };

    const undo = (id) => {
        const request = callOffs.find((c) => c.id === id);
        setDecided((prev) => {
            const rest = { ...prev };
            delete rest[id];
            return rest;
        });
        setFlag(null);
        onUndo?.(request);
    };

    const flagRequest = flag ? callOffs.find((c) => c.id === flag.id) : null;
    const flagText = flagRequest ? excusedFlag(flagRequest, Boolean(leadsMade[flagRequest.id])) : null;

    const head = {
        cells: [
            { key: 'name', content: 'Tutor', isSortable: true },
            { key: 'session', content: 'Session', isSortable: true },
            { key: 'notice', content: 'Notice', isSortable: true, align: 'end' },
            { key: 'unexcused', content: 'Unexcused this term', isSortable: true },
            { key: 'coverage', content: 'Coverage', isSortable: true },
            { key: 'reason', content: 'Reason' },
            { key: 'decide', content: 'Decide', isLabelHidden: true },
        ],
    };

    const rows = shown.map((r) => ({
        key: r.id,
        onClick: () => setSelectedId(r.id),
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
                key: r.when,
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
            { key: r.reason, content: <span style={subtle}>{r.reason}</span> },
            {
                key: 'decide',
                content: (
                    <Button appearance="default" spacing="compact" onClick={() => setSelectedId(r.id)}>
                        Decide{' '}
                        <VisuallyHidden>{r.name}</VisuallyHidden>
                    </Button>
                ),
            },
        ],
    }));

    const scopeLabel = SCOPE_OPTIONS.find((o) => o.value === scope)?.label;
    const searching = search.trim() !== '';
    const nothingToDecide = inScope.length === 0;

    const toolbar = (
        <div style={{ ...rowStyle, flexWrap: 'wrap' }}>
            <SearchField placeholder="Search" label="Search requests" spacing="compact" value={search} onValueChange={setSearch} />
            <PopupSelect
                trigger={<FilterButton label="Scope" text={scopeLabel} />}
                label="Scope"
                value={scope}
                options={SCOPE_OPTIONS}
                onChange={(value) => {
                    setScope(value);
                    setSelectedId(null);
                }}
                isSearchable={false}
            />
        </div>
    );

    return (
        <div ref={setHost} data-testid="approvals-queue" style={{ position: 'relative' }}>
            {flagText && (
                <FlagGroup position="top-end" containerPosition="absolute">
                    <Flag
                        id="approvals-excused-flag"
                        icon={<Icon name="circle-check" color="success" />}
                        title={flagText.title}
                        actions={[
                            ...(flagRequest.noLead && !leadsMade[flagRequest.id]
                                ? [{ text: `Make ${firstNameOf(flagRequest.fillIn)} lead`, onClick: () => makeLead(flagRequest) }]
                                : []),
                            { text: 'Undo', onClick: () => undo(flagRequest.id) },
                        ]}
                        onDismiss={() => setFlag(null)}
                    >
                        {flagText.body}
                    </Flag>
                </FlagGroup>
            )}
            <Section
                title="Approvals"
                isTitleHidden
                description={RULE_NOTE}
                search={toolbar}
                count={searching && !nothingToDecide ? `${shown.length} of ${inScope.length} call-offs` : undefined}
            >
                {nothingToDecide ? (
                    <EmptyState
                        spacing="compact"
                        header="Nothing to decide"
                        description="Call-offs under 12 hours and recurring call-offs show up here to decide."
                        primaryAction={<Button appearance="default" text="See automated" onClick={onSeeAutomated} />}
                    />
                ) : (
                    <Table>
                        <DynamicTable
                            label="Call-offs to decide"
                            head={head}
                            rows={rows}
                            rowsPerPage={ROWS_PER_PAGE}
                            sortKey={sort.key}
                            sortOrder={sort.order}
                            onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                            highlightedRowIndex={selectedIndex >= 0 ? selectedIndex : undefined}
                            state={shown.length === 0 ? 'no results' : undefined}
                        />
                    </Table>
                )}
            </Section>
            {(panelContainer ?? host) && (
                <PanelOverlay
                    isOpen={Boolean(selected)}
                    onOpenChange={(open) => { if (!open) setSelectedId(null); }}
                    placement="end"
                    label="Decide a call-off"
                    container={panelContainer ?? host}
                >
                    {selected && (
                        <DecisionPanel
                            request={selected}
                            leadMade={Boolean(leadsMade[selected.id])}
                            onMakeLead={() => makeLead(selected)}
                            onPrevious={selectedIndex > 0 ? () => setSelectedId(shown[selectedIndex - 1].id) : undefined}
                            onNext={selectedIndex < shown.length - 1 ? () => setSelectedId(shown[selectedIndex + 1].id) : undefined}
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
    /** Every request waiting for a decision, Sam's and other supervisors' (`isMine` tells them apart). See `CALL_OFFS` in the fixtures for the shape. */
    callOffs: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        type: PropTypes.oneOf(['one-time', 'weekly']).isRequired,
        when: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
        notice: PropTypes.string.isRequired,
        noticeHours: PropTypes.number.isRequired,
        unexcused: PropTypes.number.isRequired,
        coverage: PropTypes.string.isRequired,
        coverageWarns: PropTypes.bool,
        reason: PropTypes.string.isRequired,
        isMine: PropTypes.bool,
    })),
    /** The Scope the queue opens on: `mine` (My tutors) or `all` (All tutors). */
    defaultScope: PropTypes.oneOf(['mine', 'all']),
    /** Search text the queue opens with. */
    defaultSearch: PropTypes.string,
    /** The request whose decision Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** The positioned element the Panel floats in; the queue's own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with the request and `excused`, `unexcused`, `approved` or `declined`. */
    onDecide: PropTypes.func,
    /** Called with the request when Undo on the flag puts it back in the queue. */
    onUndo: PropTypes.func,
    /** Called with the request when its fill-in is made lead. */
    onMakeLead: PropTypes.func,
    /** Called with the request from "Open <tutor>'s page". */
    onOpenTutor: PropTypes.func,
    /** Called from "See automated" on Nothing to decide. */
    onSeeAutomated: PropTypes.func,
};

export default ApprovalsQueue;
