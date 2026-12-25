import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    DateTag,
    DynamicTable,
    EmptyState,
    FilterButton,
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
    Illustration,
    Modal,
    PanelActionGroup,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelDownAction,
    PanelFooter,
    PanelHeader,
    PanelOverlay,
    PanelUpAction,
    RadioGroup,
    Table,
} from '@/components';

import './ApprovalsTable.scss';
import { NO_HISTORY, SCOPE_OPTIONS, VIEW_OPTIONS } from './fixtures.js';
import { formatTime } from '../../shared/sessionTimes.js';
import GonePanel from '../../shared/GonePanel.jsx';
import { useGoneWhileOpen } from '../../shared/useGoneWhileOpen.js';
import { usePendingDecisions } from '../../shared/usePendingDecisions.js';
import { isSecondHalf } from '@/lib/onePress';
import { usePageNarrow } from '@/lib/pageWidth';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Common actions', 'Notifications'];

export const RULE_NOTE = 'Under 12 h and recurring call-offs you decide. One-time 12 h or more is approved automatically.';

/** The stack of Flags the decisions leave, so a page or a test can find it. */
export const DECISION_FLAGS = 'approvals-decision-flags';

const ROWS_PER_PAGE = 8;

// Column widths, in steps of the smallest width token, each as narrow as its widest drawn value with the
// cell's padding: the longest name with its avatar, a weekly change's icon and "Wednesdays 12:50 PM", the
// "Notice" and "Coverage" headers on one line with their sort icons, the Notice tag ("From Nov 27" with its
// icon) in To decide, and the short "Unexcused" header on one line with its sort icon (its full name rides in a
// Tooltip). Reason sets no width, only a
// floor that holds its longest word, so the table gives it all the width left beside the selection column; it
// wraps.
const WIDTH = {
    tutor: 'calc(var(--width-500) * 2.05)',
    session: 'calc(var(--width-500) * 2.35)',
    notice: 'calc(var(--width-500) * 1.25)',
    noticeQueue: 'calc(var(--width-500) * 1.5)',
    unexcused: 'calc(var(--width-500) * 1.45)',
    coverage: 'calc(var(--width-500) * 1.375)',
    reason: 'calc(var(--width-500) * 1.25)',
    // Decided and Automated: a one-line session, the outcome tag, who decided, the rule's wording.
    // Note (Decided) and Decided (Automated) set none and take the width left.
    when: 'calc(var(--width-500) * 2.5)',
    outcome: 'calc(var(--width-500) * 1.375)',
    decidedBy: 'calc(var(--width-500) * 1.875)',
    rule: 'calc(var(--width-500) * 2.25)',
};

/** How each decided outcome reads, and the tag it takes. */
const OUTCOMES = {
    excused: { label: 'Excused', appearance: 'neutral' },
    unexcused: { label: 'Unexcused', appearance: 'warning' },
    auto: { label: 'Auto', appearance: 'neutral' },
};

/** What a decision's Flag calls it. */
const DECISION_WORDS = { excused: 'Excused', unexcused: 'Unexcused', approved: 'Approved', declined: 'Declined' };

/** Clear of the open Panel at the same end, as far as the page has room: the whole Flag stays on it. */
const BESIDE_PANEL = 'min(var(--panel-width-default), calc(100% - var(--flag-width) - 2 * var(--popup-gap-screen)))';

/** The table label each view gives its rows. */
const TABLE_LABELS = {
    'to-decide': 'Call-offs to decide',
    decided: 'Decided call-offs',
    automated: 'Automated call-offs',
};

// How long focus is held on a control that is drawn again (a row coming back): tries, each so many ms apart.
const FOCUS_HOLD_TRIES = 20;
const FOCUS_HOLD_MS = 50;

/** How each request type reads in the Type filter. */
const TYPE_LABELS = { 'one-time': 'One-time', weekly: 'Weekly' };

const firstNameOf = (name) => name.split(' ')[0];

/** A request's start as a Date, read from its `startsAt` in local time. */
const startOf = (request) => new Date(request.startsAt);

/** "2:10 PM", as the Flags write a session's time. */
const timeOf = (request) => formatTime(startOf(request));

/** "Fridays", the weekday a weekly change recurs on. */
const weekdaysOf = (request) => `${startOf(request).toLocaleDateString('en-US', { weekday: 'long' })}s`;

/**
 * How a request's session is staffed without this tutor, worked out from its `seats` and `filled`:
 * the `label` to show, whether it `warns`, and a finite `rank` that sorts problems first
 * (No lead, then the most seats short, then Covered). `leadMade`: its fill-in was made lead here.
 */
export const coverageOf = (request, leadMade = false) => {
    const short = request.seats - request.filled;
    if (request.noLead && !leadMade) return { label: 'No lead', warns: true, rank: Number.MIN_SAFE_INTEGER };
    if (short > 0) return { label: `${short} short`, warns: true, rank: -short };
    return { label: 'Covered', warns: false, rank: 0 };
};

/**
 * Everything the decision Panel and its buttons say about one request,
 * worded from the request's own fields. Who leads is the Panel's own message.
 */
export const describeRequest = (request) => {
    const weekly = request.type === 'weekly';
    const first = firstNameOf(request.name);
    const weeklySeat = `${request.schoolShort} ${weekdaysOf(request)}`;
    return {
        first,
        title: `${request.name} · ${weekly ? 'weekly change' : 'call-off'}`,
        session: `${request.when}, ${request.school}`,
        asked: weekly
            ? `Asked ${request.asked} · leaves from ${request.startsFrom}`
            : `Called off at ${request.asked}, ${request.noticeHours} hours before`,
        // "5 of 5 without her" reads as a count of tutors; a fill-in's name follows as its own sentence.
        staffing: request.staffing
            .replace(/^(\d+ of \d+)/, '$1 tutors')
            .replace(' · ', weekly ? ' · ' : '. '),
        kind: weekly ? 'Weekly change' : 'One-time call-off',
        history: request.history ?? NO_HISTORY,
        unexcusedLabel: `${request.unexcused} unexcused`,
        question: weekly ? 'Approve this change?' : `Does this count against ${first}?`,
        missing: weekly ? 'Choose Approve or Decline.' : 'Choose Excused or Unexcused.',
        answers: weekly
            ? [
                { value: 'approved', label: 'Approve', description: `${first} leaves ${weeklySeat} from ${request.startsFrom}` },
                { value: 'declined', label: 'Decline', description: `${first} stays on ${weeklySeat}` },
            ]
            : [
                { value: 'excused', label: 'Excused', description: `Count stays at ${request.unexcused}` },
                { value: 'unexcused', label: 'Unexcused', description: `Count goes to ${request.unexcused + 1}` },
            ],
        confirms: weekly
            ? {
                approved: `Approves ${request.name}’s weekly change\nTakes ${first} off ${weeklySeat} from ${request.startsFrom}`,
                declined: `Declines ${request.name}’s weekly change\nKeeps ${first} on ${weeklySeat}`,
            }
            : {
                excused: `Excuses ${request.name}’s call-off\nKeeps the unexcused count at ${request.unexcused} this term`,
                unexcused: `Marks ${request.name}’s call-off Unexcused\nMakes ${request.unexcused + 1} unexcused this term`,
            },
    };
};

/** What making the fill-in lead does, for an agent to be refused with. */
const makeLeadConfirm = (request) => `Makes ${request.fillIn} the lead\nMessages them on Slack`;

/** What a decision's Flag says: who it is about, then what follows from it. */
export const decisionFlag = (request, outcome, leadMade) => {
    const first = firstNameOf(request.name);
    const weeklySeat = `${request.schoolShort} ${weekdaysOf(request)}`;
    const session = `${request.schoolShort} ${timeOf(request)}`;
    const line = {
        unexcused: `Makes ${request.unexcused + 1} this term.`,
        approved: `${first} leaves ${weeklySeat} from ${request.startsFrom}.`,
        declined: `${first} stays on ${weeklySeat}.`,
    }[outcome];
    // A Flag holds two lines, so who leads is all it says when that is in question. The Panel has the count.
    const body = request.noLead ? (leadMade ? `${request.fillIn} leads ${session}.` : `${session} still needs a lead.`) : line;
    return { title: `${DECISION_WORDS[outcome]} ${request.name}`, body };
};

/**
 * What to say when requests leave the queue from outside, before this
 * supervisor decides them. The queue can't tell which of the two happened, so
 * it names both.
 */
export const goneWords = (requests) => {
    const [first] = requests;
    const isOne = requests.length === 1;
    const what = first.type === 'weekly' ? 'weekly change' : 'call-off';
    return {
        header: `This ${what} no longer needs a decision`,
        title: isOne ? `${first.name}’s ${what} no longer needs a decision` : `${requests.length} call-offs no longer need a decision`,
        why: isOne ? 'Another supervisor decided it, or the tutor withdrew it.' : 'Another supervisor decided them, or the tutors withdrew them.',
        result: isOne ? 'It stays as it is.' : 'They stay as they are.',
    };
};

const BACK_TO_LIST = 'Back to call-offs';

// The same order the table sorts in: numbers by value, text by locale, ties in arrival order.
const compare = (a, b) => (typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }));

const SORT_VALUES = {
    name: (r) => r.name,
    session: (r) => startOf(r).getTime(),
    notice: (r) => r.noticeHours,
    unexcused: (r) => r.unexcused,
    coverage: (r, leadsMade) => coverageOf(r, leadsMade[r.id]).rank,
};

const includes = (term, ...fields) => {
    const q = term.trim().toLowerCase();
    return !q || fields.join(' ').toLowerCase().includes(q);
};

// Search reads the tutor, the school (in a one-line session) and the reason or note.
const matches = (request, term) => includes(term, request.name, request.school, request.reason);
const matchesDecided = (row, term) => includes(term, row.name, row.session, row.note);
const matchesAutomated = (row, term) => includes(term, row.name, row.session, row.reason);

const initialsOf = (name) => name.split(' ').map((p) => p[0]).join('').slice(0, 2);

const ALL = 'all';
const NO_FILTERS = { school: ALL, type: ALL };

const subtle = { color: 'var(--ds-text-subtle)' };
const rowStyle = { display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minWidth: 0 };
const columnStyle = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' };
const noMargin = { margin: 0 };
const hairline = { borderBlockStart: 'var(--border-width-default) solid var(--ds-border)', paddingBlockStart: 'var(--stack-xl)' };

/** One fact of the Panel: a quiet label above its value, on the Panel's one left edge. */
const Fact = ({ label, children }) => (
    <div style={columnStyle}>
        <h3 className="body-sm" style={{ ...noMargin, ...subtle }}>{label}</h3>
        {children}
    </div>
);

Fact.propTypes = {
    label: PropTypes.string.isRequired,
    children: PropTypes.node,
};

/** What doesn't change the answer, closed until asked for. */
const MoreDetails = ({ lines }) => {
    const [open, setOpen] = useState(false);
    const id = useId();
    return (
        <div style={{ ...columnStyle, alignItems: 'flex-start' }}>
            <Button
                appearance="subtle"
                spacing="compact"
                iconBefore={open ? 'chevron-down' : 'chevron-right'}
                text="More details"
                aria-expanded={open}
                aria-controls={open ? id : undefined}
                onClick={() => setOpen((was) => !was)}
                style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}
            />
            {open && (
                <div id={id} className="body-sm" style={columnStyle}>
                    {lines.map((line) => <span key={line}>{line}</span>)}
                </div>
            )}
        </div>
    );
};

MoreDetails.propTypes = { lines: PropTypes.arrayOf(PropTypes.string).isRequired };

/**
 * The decision Panel's content for one request, in the order a supervisor needs
 * it: the session, what's urgent and its button, the reason, the tutor's record,
 * then the answer. Nothing is recorded until Save.
 */
export const DecisionPanel = ({ request, leadMade, onMakeLead, onPrevious, onNext, onClose, onSave, onOpenTutor }) => {
    const d = describeRequest(request);
    // The answer and its error belong to one request: stepping to another starts clear.
    const [form, setForm] = useState({ id: request.id, answer: null, missed: false });
    const { answer, missed } = form.id === request.id ? form : { answer: null, missed: false };
    const needsLead = Boolean(request.noLead) && !leadMade;
    const save = (event) => {
        if (!answer) {
            setForm({ id: request.id, answer: null, missed: true });
            return;
        }
        onSave?.(answer, event);
    };
    const details = [d.kind, 'If undecided, it stays open, with reminders'];
    if (request.type === 'weekly') details.push('The open seat goes to fill-ins');
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-approvals-panel="">
                <PanelHeader
                    title={d.title}
                    actions={<PanelCloseAction onClick={onClose} />}
                />
                <PanelBody>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                        <div style={columnStyle}>
                            <Heading size="sm" as="h3">{d.session}</Heading>
                            <span className="body-sm" style={subtle}>{d.asked}</span>
                            <span className="body-sm" style={subtle}>{d.staffing}</span>
                        </div>
                        {needsLead && (
                            <div style={{ ...hairline, ...columnStyle, alignItems: 'flex-start', gap: 'var(--stack-md)' }}>
                                <div style={rowStyle}>
                                    <StatusTag appearance="warning">No lead</StatusTag>
                                    <Heading size="xs" as="h3">{`Starts in ${request.startsIn}`}</Heading>
                                </div>
                                <span className="body-sm">{`${request.fillIn} is signed up and has led before`}</span>
                                <Tooltip text={`${firstNameOf(request.fillIn)} gets a Slack message and the lead view`}>
                                    <Button appearance="primary" text={`Make ${firstNameOf(request.fillIn)} lead`} onClick={onMakeLead} data-agent-confirm={makeLeadConfirm(request)} />
                                </Tooltip>
                            </div>
                        )}
                        {request.noLead && leadMade && (
                            <div className="body-sm" style={{ ...hairline, ...rowStyle }}>
                                <Icon name="circle-check" color="success" />
                                <span>{`${request.fillIn} leads this session.`}</span>
                            </div>
                        )}
                        <div style={hairline}>
                            <Fact label="Reason">
                                <p className="body-default" style={noMargin}>{`“${request.reason}”`}</p>
                            </Fact>
                        </div>
                        <Fact label="This term">
                            <span className="body-default">{d.unexcusedLabel}</span>
                            <ul style={{ ...columnStyle, ...noMargin, padding: 0, listStyle: 'none' }}>
                                {d.history.map((h) => (
                                    <li key={`${h.date}-${h.what}`} className="body-sm" style={subtle}>{`${h.date} · ${h.what}`}</li>
                                ))}
                            </ul>
                            <div>
                                <LinkButton
                                    appearance="link"
                                    spacing="compact"
                                    href={`#tutor-${request.id}`}
                                    text={`Open ${d.first}'s page`}
                                    style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}
                                    onClick={(event) => {
                                        event.preventDefault();
                                        onOpenTutor?.(request);
                                    }}
                                />
                            </div>
                        </Fact>
                        <MoreDetails key={request.id} lines={details} />
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', inlineSize: '100%' }}>
                        <RadioGroup
                            key={request.id}
                            className="plus-approvals-answer"
                            legend={d.question}
                            appearance="card"
                            orientation={request.type === 'weekly' ? 'stacked' : 'inline'}
                            options={d.answers}
                            value={answer}
                            onValueChange={(value) => setForm({ id: request.id, answer: value, missed: false })}
                            error={missed ? d.missing : undefined}
                        />
                        <div style={{ ...rowStyle, justifyContent: 'space-between' }}>
                            <div style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}>
                                <PanelActionGroup>
                                    <PanelUpAction label="Previous request" data-panel-step="previous" onClick={onPrevious} disabled={!onPrevious} />
                                    <PanelDownAction label="Next request" data-panel-step="next" onClick={onNext} disabled={!onNext} />
                                </PanelActionGroup>
                            </div>
                            {/* Quiet while the session has no lead, so the lead button is the main one. It still works. */}
                            <Button
                                appearance={needsLead && !answer ? 'default' : 'primary'}
                                text={onNext ? 'Save and next' : 'Save'}
                                onClick={save}
                                data-agent-confirm={answer ? d.confirms[answer] : undefined}
                            />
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
    /** Called with `excused`, `unexcused`, `approved` or `declined`, and the press. */
    onSave: PropTypes.func,
    onOpenTutor: PropTypes.func,
};

const optionsFrom = (values, allLabel, labelOf = (v) => v) => [
    { value: ALL, label: allLabel },
    ...values.map((value) => ({ value, label: labelOf(value) })),
];

/** A tutor cell: the avatar, then the name. */
const TutorCell = ({ name }) => (
    <span style={rowStyle}>
        <Avatar size={24} initials={initialsOf(name)} />
        <span>{name}</span>
    </span>
);

TutorCell.propTypes = {
    name: PropTypes.string.isRequired,
};

/** A coverage cell: a problem in a warning tag, "Covered" as quiet text. */
const CoverageCell = ({ request, leadMade }) => {
    const { label, warns } = coverageOf(request, leadMade);
    return warns
        ? <StatusTag appearance="warning">{label}</StatusTag>
        : <span style={subtle}>{label}</span>;
};

CoverageCell.propTypes = {
    request: PropTypes.object.isRequired,
    leadMade: PropTypes.bool,
};

/**
 * What the bulk Unexcused Modal lists: each selected call-off with its
 * session and the tutor's unexcused count once it is marked.
 */
const UnexcusedList = ({ requests }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
        <p className="body-default" style={{ ...subtle, margin: 0 }}>Each tutor gets your decision in their Inbox.</p>
        <ul style={{ ...columnStyle, gap: 'var(--stack-md)', margin: 0, padding: 0, listStyle: 'none' }}>
            {requests.map((r) => (
                <li key={r.id} style={rowStyle}>
                    <Avatar size={24} initials={initialsOf(r.name)} />
                    <span style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
                        <span>{r.name}</span>
                        <span className="body-sm" style={subtle}>{`${r.when} · ${r.schoolShort}`}</span>
                    </span>
                    <span className="body-sm" style={{ ...subtle, whiteSpace: 'nowrap' }}>{`Makes ${r.unexcused + 1} this term`}</span>
                </li>
            ))}
        </ul>
    </div>
);

UnexcusedList.propTypes = {
    requests: PropTypes.arrayOf(PropTypes.object).isRequired,
};

/** The bulk Unexcused Modal's title, for one call-off or several. */
const unexcusedTitle = (count) => `Mark ${count} call-off${count === 1 ? '' : 's'} Unexcused?`;

/**
 * The bulk Unexcused confirm: the call-offs it marks, then Not now and the
 * decision. Unexcused has a cost and is not a delete, so it takes Warning.
 * Drawn in place over a positioned host, as the queue draws it.
 *
 * A call-off that leaves the queue while the question is open (`gone`) leaves
 * the list, the count and the decision too, and a message says so. When none
 * is left there is nothing to decide, and the one button leads back.
 */
export const UnexcusedModal = ({ requests, gone = [], onConfirm, onCancel }) => {
    const isOver = requests.length === 0;
    const bodyRef = useRef(null);
    // The decision may have had focus when it went: the way back takes it.
    useEffect(() => {
        const dialog = bodyRef.current?.closest('[role="alertdialog"]');
        if (isOver && !dialog?.contains(document.activeElement)) dialog?.querySelector('.plus-dialog-button-secondary')?.focus();
    }, [isOver]);
    const words = gone.length > 0 ? goneWords(gone) : null;
    return (
        <Modal
            type="confirm"
            open
            inline
            width="6-col"
            title={unexcusedTitle(isOver ? gone.length : requests.length)}
            onOpenChange={(open, details) => !open && onCancel?.(details.event)}
            primaryButton={isOver ? undefined : {
                text: `Unexcused, ${requests.length}`,
                appearance: 'warning',
                onClick: onConfirm,
                'data-agent-confirm': 'Marks each call-off listed Unexcused\nTells the tutors',
            }}
            secondaryButton={{ text: isOver ? BACK_TO_LIST : 'Not now', onClick: onCancel }}
        >
            <div ref={bodyRef} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--modal-stack-md)' }}>
                {words && (
                    <SectionMessage appearance="warning" title={words.title} headingLevel={3} dismissible={false}>
                        {`${words.why} ${words.result}`}
                    </SectionMessage>
                )}
                {!isOver && <UnexcusedList requests={requests} />}
            </div>
        </Modal>
    );
};

UnexcusedModal.propTypes = {
    /** The call-offs it marks Unexcused. */
    requests: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** The call-offs it asked about that no longer need a decision: someone else decided them, or the tutor withdrew. */
    gone: PropTypes.arrayOf(PropTypes.object),
    /** Unexcused, N. */
    onConfirm: PropTypes.func,
    /** Not now, the way back and the corner Close. */
    onCancel: PropTypes.func,
};

/**
 * Approvals: the queue of call-offs and weekly changes a supervisor decides.
 * A filtered table, one row per request; a row opens the decision Panel,
 * which decides Excused or Unexcused (Approve or Decline for a weekly
 * change).
 *
 * A decided request leaves the queue at once and lands as its own Flag,
 * newest on top, with a countdown and Undo. The decision is reported once:
 * when the Flag's time ends, when it is dismissed, or when the supervisor
 * leaves the page before that. Undo puts the request back in the queue
 * instead. Decisions live in memory and are reported through callbacks.
 *
 * Rows can be selected: the head row becomes the bulk bar, which excuses
 * every selected call-off at once (each with its own Flag and Undo) or marks
 * them Unexcused after one confirming Modal, which reports them at once. A weekly change is decided in
 * the Panel only, so the bulk decisions leave it out; either one clears every
 * row in view. Only rows in view count: a choice that search, a filter, the
 * Scope or another page hides is kept, never decided, and comes back with its
 * row. Search, a filter or the Scope sends the table back to page 1.
 *
 * A request that leaves `callOffs` from outside, because another supervisor
 * decided it or the tutor withdrew it, is never decided here. If it was open,
 * the Panel says so and leads back to the queue, and stays until the
 * supervisor closes it; if the Unexcused question was open, the question drops
 * it and says so, and only the rest are recorded. A decision still counting
 * down on its Flag is dropped with the Flag, and another Flag says why.
 *
 * While the Modal is open everything behind it is out of reach, the Flags and
 * the Panel included, and a decision whose Flag's time ends under it is held:
 * it is reported once the Modal closes.
 *
 * The View select beside Search switches the table: To decide (the queue),
 * Decided (this week's decisions, with who decided) and Automated (the
 * rule's approvals). Decided and Automated are read only.
 */
const ApprovalsTable = ({
    callOffs = [],
    decided: decidedRows = [],
    automated = [],
    defaultView = 'to-decide',
    defaultScope = 'mine',
    defaultSearch = '',
    defaultSelectedId = null,
    defaultSelectedIds = [],
    panelContainer,
    onDecide,
    onUndo,
    onMakeLead,
    onOpenTutor,
    onSeeAutomated,
    onViewChange,
    onQueueChange,
}) => {
    const [host, setHost] = useState(null);
    // Where the Flags and the Panel float: put out of reach with the page while the Modal is open.
    const [layer, setLayer] = useState(null);
    const [view, setView] = useState(defaultView);
    const [page, setPage] = useState(1);
    const [scope, setScope] = useState(defaultScope);
    const [search, setSearch] = useState(defaultSearch);
    const [filters, setFilters] = useState(NO_FILTERS);
    const [sort, setSort] = useState({ key: 'session', order: 'ascending' });
    const [decided, setDecided] = useState({});
    const [leadsMade, setLeadsMade] = useState({});
    const [selectedId, setSelectedId] = useState(defaultSelectedId);
    const [selectedIds, setSelectedIds] = useState(defaultSelectedIds);
    // The call-offs the bulk Unexcused Modal asks about; null while it is closed.
    const [confirming, setConfirming] = useState(null);
    const isNarrow = usePageNarrow();
    // The control the Panel was opened from: closing returns focus to it.
    const triggerRef = useRef(null);
    // Where focus goes once the next render lands (a row's link, the Panel, a step button).
    const focusNext = useRef(null);
    // The bulk button the Modal was opened from.
    const openerRef = useRef(null);
    // Where the first call-off it asks about sat in the queue.
    const askedAtRef = useRef(0);

    const isQueue = view === 'to-decide';
    const waiting = callOffs.filter((c) => !decided[c.id]);
    const inScope = waiting.filter((c) => scope === ALL || c.isMine);
    const isFiltered = isQueue && (filters.school !== ALL || filters.type !== ALL);
    const shown = useMemo(() => {
        const list = inScope.filter((c) => matches(c, search)
            && (filters.school === ALL || c.school === filters.school)
            && (filters.type === ALL || c.type === filters.type));
        const value = SORT_VALUES[sort.key];
        if (!value || sort.order === 'none') return list;
        const direction = sort.order === 'descending' ? -1 : 1;
        return list
            .map((r, i) => ({ r, i }))
            .sort((x, y) => compare(value(x.r, leadsMade), value(y.r, leadsMade)) * direction || x.i - y.i)
            .map(({ r }) => r);
    }, [inScope, search, filters, sort, leadsMade]);

    const decidedInScope = decidedRows.filter((d) => scope === ALL || d.isMine);
    const decidedShown = decidedInScope.filter((d) => matchesDecided(d, search));
    const automatedInScope = automated.filter((a) => scope === ALL || a.isMine);
    const automatedShown = automatedInScope.filter((a) => matchesAutomated(a, search));

    const selectedIndex = isQueue ? shown.findIndex((r) => r.id === selectedId) : -1;
    const selected = selectedIndex >= 0 ? shown[selectedIndex] : null;

    // Only rows in view count as selected: a filter, search or another page never decides a row out of sight.
    const pages = Math.max(1, Math.ceil(shown.length / ROWS_PER_PAGE));
    const queuePage = Math.min(Math.max(1, page), pages);
    const inView = isQueue ? shown.slice((queuePage - 1) * ROWS_PER_PAGE, queuePage * ROWS_PER_PAGE) : [];
    const shownSelection = inView.filter((r) => selectedIds.includes(r.id));
    const selectedCallOffs = shownSelection.filter((r) => r.type === 'one-time');

    // The rest of the choice waits for its rows to come back in view.
    const setShownSelection = (ids) => setSelectedIds((prev) => [...prev.filter((id) => !inView.some((r) => r.id === id)), ...ids]);

    // The link a request's row opens by, its tutor's name.
    const decideButton = (id) => host?.querySelector(`[data-decide-id="${id}"]`)?.closest('a') ?? null;
    const sectionTitle = () => {
        const title = host?.querySelector('.plus-container-section-title') ?? null;
        if (title && !title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
        return title;
    };
    const panelElement = () => host?.ownerDocument.querySelector('[data-approvals-panel]')?.closest('[role="complementary"]') ?? null;
    const bulkUnexcusedButton = () => [...(host?.querySelectorAll('.plus-table-bulk-actions button') ?? [])]
        .find((b) => b.textContent.startsWith('Unexcused')) ?? null;

    // A row that comes back is drawn again once the table's entry motion settles, so focus is held on it
    // for a short while: put back whenever it falls to the page, until it lands somewhere else. Until the
    // target has had focus once, a place the table chose doesn't count as somewhere else: it gives a
    // removed row's focus to the next name or the empty state, and may do so while the Modal still covers the target.
    const holding = useRef(null);
    useEffect(() => () => clearTimeout(holding.current), []);
    useEffect(() => {
        const target = focusNext.current;
        if (!target) return;
        focusNext.current = null;
        clearTimeout(holding.current);
        const doc = host?.ownerDocument ?? document;
        let tries = 0;
        let landed = false;
        const hold = () => {
            const el = target();
            const active = doc.activeElement;
            landed = landed || (Boolean(el) && active === el);
            const isHandedOver = !landed && active?.tabIndex < 0 && host?.contains(active);
            const lost = !active || active === doc.body || !active.isConnected || isHandedOver;
            if (el && active !== el && (tries === 0 || lost)) el.focus();
            else if (tries > 0 && !lost && active !== el) return;
            tries += 1;
            if (tries < FOCUS_HOLD_TRIES) holding.current = setTimeout(hold, FOCUS_HOLD_MS);
        };
        hold();
    });

    // Read from the queue as it is now, so a call-off someone else decided meanwhile is no longer among them.
    const asked = (confirming ?? []).map((r) => callOffs.find((c) => c.id === r.id) ?? r);
    const askedOpen = asked.filter((r) => callOffs.includes(r));
    const askedGone = asked.filter((r) => !callOffs.includes(r));
    // What the question has already said is gone, so the Panel under it doesn't say it again.
    const toldRef = useRef(new Set());
    askedGone.forEach((r) => toldRef.current.add(r.id));

    // The open request, once it leaves the queue from outside: the Panel says why until it is closed.
    const gone = useGoneWhileOpen({
        open: selected,
        index: selectedIndex,
        isGone: (r) => isQueue && r.id === selectedId && !decided[r.id] && !callOffs.some((c) => c.id === r.id),
        words: (r) => {
            const { title, why } = goneWords([r]);
            return toldRef.current.has(r.id) ? '' : `${title}. ${why}`;
        },
    });

    // The link of the request now at a place in the queue, or the title when none is drawn there.
    const placeAt = (index) => decideButton(shown[Math.min(index, shown.length - 1)]?.id) ?? sectionTitle();
    const closePanel = () => {
        if (gone) triggerRef.current = placeAt(gone.index);
        setSelectedId(null);
    };

    const covered = Boolean(confirming);
    // Read by handlers that run before the next render: a Flag's timer, the Panel's dismissal.
    const coveredRef = useRef(covered);
    coveredRef.current = covered;

    // Read and written between renders, so two changes in one go both count.
    const decidedRef = useRef(decided);
    const changeDecided = (change) => {
        const next = { ...decidedRef.current };
        change(next);
        decidedRef.current = next;
        setDecided(next);
        onQueueChange?.(callOffs.filter((c) => !next[c.id]));
    };

    // The queue also changes from outside. What the page counts follows.
    const callOffIds = callOffs.map((c) => c.id).join(' ');
    const reportedIds = useRef(callOffIds);
    useEffect(() => {
        if (reportedIds.current === callOffIds) return;
        reportedIds.current = callOffIds;
        onQueueChange?.(callOffs.filter((c) => !decidedRef.current[c.id]));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only a request that came or went is news
    }, [callOffIds]);

    /**
     * Takes requests out of the queue. With `advance`, the Panel moves on to the
     * request after the one decided; otherwise it closes and focus lands on the
     * link of the request now in the first one's place, or on the title
     * when none is left.
     */
    const leaveQueue = (requests, outcome, { advance = false } = {}) => {
        requests.forEach((r) => {
            if (failed.current.has(r.id)) pending.commit(failed.current.get(r.id));
            failed.current.delete(r.id);
        });
        const ids = new Set(requests.map((r) => r.id));
        const at = shown.findIndex((r) => ids.has(r.id));
        const rest = shown.filter((r) => !ids.has(r.id));
        // The request now in its place, else the one before it.
        const neighbor = rest[at] ?? rest[at - 1] ?? null;
        changeDecided((next) => requests.forEach((r) => { next[r.id] = outcome; }));
        setSelectedIds((prev) => prev.filter((id) => !ids.has(id)));
        // A Panel saying its request is gone stays until it is closed, with its way back as it was.
        if (gone) return;
        if (advance && shown[at + 1]) {
            const next = shown[at + 1];
            setSelectedId(next.id);
            triggerRef.current = decideButton(next.id);
            focusNext.current = panelElement;
            return;
        }
        const target = neighbor ? () => decideButton(neighbor.id) : sectionTitle;
        triggerRef.current = target();
        focusNext.current = target;
        if (!selected || ids.has(selected.id)) setSelectedId(null);
    };

    const putBack = ({ request }) => {
        changeDecided((next) => { delete next[request.id]; });
        if (isQueue) focusNext.current = () => decideButton(request.id);
        onUndo?.(request);
    };

    // A send can fail long after this render, when the queue has moved on.
    const latest = useRef({});
    latest.current = { callOffs, onQueueChange };
    // The Flag of each decision that did not save, by request id: deciding it again closes its Flag.
    const failed = useRef(new Map());
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    /** A decision that did not save was not made: its request goes back in the queue, and a Flag says so. */
    const decisionFailed = (decision) => {
        const { request } = decision;
        if (!mounted.current || !latest.current.callOffs.some((c) => c.id === request.id)) return;
        const next = { ...decidedRef.current };
        delete next[request.id];
        decidedRef.current = next;
        setDecided(next);
        latest.current.onQueueChange?.(latest.current.callOffs.filter((c) => !next[c.id]));
        if (decision.flagId) pending.commit(decision.flagId);
        failed.current.set(request.id, pending.note({ unsaved: decision }));
    };

    const pending = usePendingDecisions({
        onCommit: (decision) => new Promise((resolve) => resolve(onDecide?.(decision.request, decision.outcome)))
            .catch((error) => {
                decisionFailed(decision);
                throw error;
            }),
        onUndo: putBack,
        isHeld: covered,
    });

    // A decision still waiting on its Flag never overrules someone who got there first: once its request
    // has left `callOffs`, it is neither sent nor undone, and a Flag says why. A sent one is left as it is.
    // Before paint, so no timer or way out of the page can send it first.
    useLayoutEffect(() => {
        const ids = new Set(callOffs.map((c) => c.id));
        const dropped = pending.drop(({ request }) => !ids.has(request.id)).map(({ request }) => request);
        if (dropped.length === 0) return;
        const next = { ...decidedRef.current };
        dropped.forEach((r) => { delete next[r.id]; });
        decidedRef.current = next;
        setDecided(next);
        // Call-offs share one Flag. There are words for one weekly change at a time, so each has its own.
        const callOffsGone = dropped.filter((r) => r.type !== 'weekly');
        [callOffsGone, ...dropped.filter((r) => r.type === 'weekly').map((r) => [r])]
            .filter((group) => group.length > 0)
            .forEach((group) => pending.note(goneWords(group)));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only a request that came or went is news
    }, [callOffIds]);

    /** Decides requests with a Flag and Undo for each; `advance` as in `leaveQueue`. */
    const decide = (requests, outcome, options) => {
        requests.forEach((request) => pending.add({ request, outcome }));
        leaveQueue(requests, outcome, options);
    };

    // The Panel moves on under the pointer, so the second half of a double press would decide someone unread.
    const handleSave = (outcome, event) => {
        if (isSecondHalf(event)) return;
        decide([selected], outcome, { advance: true });
    };

    // Bulk Excused: each call-off lands as its own Flag with Undo, reported as a single excuse is.
    // A bulk decision clears the rows in view, a weekly change left out of it included.
    const excuseSelected = () => {
        decide(selectedCallOffs, 'excused');
        setShownSelection([]);
    };

    const askUnexcused = (event) => {
        openerRef.current = event?.currentTarget ?? bulkUnexcusedButton();
        askedAtRef.current = shown.findIndex((r) => r.id === selectedCallOffs[0].id);
        setConfirming(selectedCallOffs);
    };

    const cancelUnexcused = () => {
        setConfirming(null);
        // With nothing left selected the bulk bar is gone: focus lands where the first of them was.
        focusNext.current = () => (openerRef.current?.isConnected ? openerRef.current : bulkUnexcusedButton() ?? placeAt(askedAtRef.current));
    };

    const confirmUnexcused = () => {
        const requests = askedOpen;
        setConfirming(null);
        leaveQueue(requests, 'unexcused');
        setShownSelection([]);
        requests.forEach((request) => sendNow({ request, outcome: 'unexcused' }));
    };

    const sendNow = (decision) => {
        const sent = { ...decision };
        sent.flagId = pending.sendNow(sent);
    };

    const tryAgain = ({ request, outcome }) => {
        leaveQueue([request], outcome);
        sendNow({ request, outcome });
    };

    const makeLead = (request) => {
        setLeadsMade((prev) => ({ ...prev, [request.id]: true }));
        onMakeLead?.(request);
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

    const changeView = (next) => {
        setView(next);
        setPage(1);
        setSelectedId(null);
        // School and Type sort the queue only: a view without them starts clear.
        setFilters(NO_FILTERS);
        onViewChange?.(next);
    };

    const seeAutomated = () => {
        changeView('automated');
        onSeeAutomated?.();
    };

    const flags = pending.waiting.map(({ id, isSent, decision, news }) => {
        // Normal, not warning: a warning Flag folds its line away behind Expand, and the line is the news.
        if (news?.unsaved) {
            const { request, outcome } = news.unsaved;
            return {
                id,
                appearance: 'error',
                icon: <Icon name="triangle-exclamation" color="danger" />,
                defaultExpanded: true,
                sound: false,
                autohide: false,
                title: `${request.name}’s decision didn’t save`,
                children: 'It is back in the queue.',
                actions: [{ text: 'Try again', onClick: () => tryAgain(news.unsaved), 'data-agent-confirm': `Marks ${request.name}’s request ${DECISION_WORDS[outcome]}` }],
                onDismiss: pending.commit,
            };
        }
        if (news) return { id, icon: <Icon name="calendar-xmark" />, title: news.title, children: news.why, onDismiss: pending.commit };
        const { request, outcome } = decision;
        const leadMade = Boolean(leadsMade[request.id]);
        const text = decisionFlag(request, outcome, leadMade);
        const what = request.type === 'weekly' ? 'weekly change' : 'call-off';
        return {
            id,
            icon: <Icon name="circle-check" color="success" />,
            title: text.title,
            children: text.body,
            actions: [
                ...(request.noLead && !leadMade
                    ? [{ text: `Make ${firstNameOf(request.fillIn)} lead`, onClick: () => makeLead(request), 'data-agent-confirm': makeLeadConfirm(request) }]
                    : []),
                ...(isSent
                    ? []
                    : [{ text: 'Undo', onClick: () => pending.undo(id), 'data-agent-confirm': `Takes back the decision on ${request.name}’s ${what}\nReturns it to the queue` }]),
            ],
            onDismiss: pending.commit,
            // Undo with a countdown: the decision is reported when it ends or the Flag is dismissed, and
            // dismissing it early makes it final, so an agent is refused that too.
            ...(!isSent && {
                timer: true,
                'data-agent-confirm': `Makes the decision on ${request.name}’s ${what} final\nYou can’t undo this`,
            }),
        };
    });

    const queueHead = {
        cells: [
            { key: 'name', content: 'Tutor', isSortable: true, width: WIDTH.tutor },
            { key: 'session', content: 'Session', isSortable: true, width: WIDTH.session },
            { key: 'notice', content: 'Notice', isSortable: true, width: WIDTH.noticeQueue },
            { key: 'unexcused', content: 'Unexcused this term', shortLabel: 'Unexcused', isSortable: true, width: WIDTH.unexcused },
            { key: 'coverage', content: 'Coverage', isSortable: true, width: WIDTH.coverage },
            // Reason wraps, so it can give room back: the table fits a 1280 screen before it scrolls sideways.
            { key: 'reason', content: 'Reason', minWidth: WIDTH.reason },
        ],
    };

    const queueRows = shown.map((r) => ({
        key: r.id,
        // The row opens: its tutor's name is the link, and a press anywhere else on it follows.
        href: `#request-${r.id}`,
        onOpen: () => open(r),
        linkLabel: `${r.name}, decide`,
        cells: [
            // The avatar stays outside the link, so the link's name holds all of its words.
            { key: r.name, elemBefore: <Avatar size={24} initials={initialsOf(r.name)} />, content: <span data-decide-id={r.id}>{r.name}</span> },
            {
                key: startOf(r).getTime(),
                content: (
                    <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span style={rowStyle}>
                            {r.type === 'weekly' && (
                                <Tooltip text="Weekly change"><Icon name="repeat" label="Weekly change" /></Tooltip>
                            )}
                            <span>{r.type === 'weekly' ? `${weekdaysOf(r)} ${timeOf(r)}` : r.when}</span>
                        </span>
                        <span className="body-sm" style={subtle}>{r.school}</span>
                    </span>
                ),
            },
            {
                key: r.noticeHours,
                // Always neutral: yellow in this table marks only a session that still needs someone.
                content: <DateTag>{r.type === 'weekly' ? `From ${r.startsFrom}` : `${r.noticeHours} h before`}</DateTag>,
            },
            { key: r.unexcused, content: String(r.unexcused) },
            { key: coverageOf(r, leadsMade[r.id]).rank, content: <CoverageCell request={r} leadMade={leadsMade[r.id]} /> },
            // The reason is the one free-text cell: it wraps rather than clips.
            { key: r.reason, content: <span style={subtle}>{r.reason}</span>, overflow: 'wrap' },
        ],
    }));

    const decidedHead = {
        cells: [
            { key: 'name', content: 'Tutor', isSortable: true, width: WIDTH.tutor },
            { key: 'session', content: 'Session', width: WIDTH.when },
            { key: 'outcome', content: 'Outcome', isSortable: true, width: WIDTH.outcome },
            { key: 'decidedBy', content: 'Decided by', width: WIDTH.decidedBy },
            { key: 'note', content: 'Note' },
        ],
    };

    const decidedTableRows = decidedShown.map((d) => {
        const outcome = OUTCOMES[d.outcome];
        return {
            key: d.id,
            cells: [
                { key: d.name, content: <TutorCell name={d.name} /> },
                { key: d.session, content: d.session },
                { key: outcome.label, content: <StatusTag appearance={outcome.appearance}>{outcome.label}</StatusTag> },
                { key: 'by', content: <span style={subtle}>{d.outcome === 'auto' ? `Rule · ${d.decidedAt}` : d.decidedBy}</span> },
                // The note is free text: it wraps rather than clips.
                { key: 'note', content: <span style={subtle}>{d.note}</span>, overflow: 'wrap' },
            ],
        };
    });

    const automatedHead = {
        cells: [
            { key: 'name', content: 'Tutor', isSortable: true, width: WIDTH.tutor },
            { key: 'session', content: 'Session', width: WIDTH.when },
            { key: 'notice', content: 'Notice', isSortable: true, align: 'end', width: WIDTH.notice },
            { key: 'unexcused', content: 'Unexcused this term', shortLabel: 'Unexcused', isSortable: true, width: WIDTH.unexcused },
            { key: 'rule', content: 'Rule', width: WIDTH.rule },
            { key: 'decided', content: 'Decided' },
        ],
    };

    const automatedTableRows = automatedShown.map((a) => ({
        key: a.id,
        cells: [
            { key: a.name, content: <TutorCell name={a.name} /> },
            { key: a.session, content: a.session },
            { key: a.noticeHours, content: `${a.noticeHours} h`, align: 'end' },
            { key: a.unexcused, content: String(a.unexcused) },
            { key: a.rule, content: <span style={subtle}>{a.rule}</span> },
            {
                key: 'decided',
                content: (
                    <span style={rowStyle}>
                        <StatusTag appearance="neutral">Auto</StatusTag>
                        <span style={subtle}>{a.decidedAt}</span>
                    </span>
                ),
            },
        ],
    }));

    const viewLabel = VIEW_OPTIONS.find((o) => o.value === view)?.label;
    const scopeLabel = SCOPE_OPTIONS.find((o) => o.value === scope)?.label;
    const schools = [...new Set(callOffs.map((c) => c.school))].sort((a, b) => a.localeCompare(b));
    const types = Object.keys(TYPE_LABELS).filter((type) => callOffs.some((c) => c.type === type));
    const schoolOptions = optionsFrom(schools, 'All schools');
    const typeOptions = optionsFrom(types, 'All types', (type) => TYPE_LABELS[type]);
    const searching = search.trim() !== '';
    const nothingToDecide = inScope.length === 0;

    // What the view at hand holds before search and filters, and what it keeps.
    const [baseCount, shownCount] = {
        'to-decide': [inScope.length, shown.length],
        decided: [decidedInScope.length, decidedShown.length],
        automated: [automatedInScope.length, automatedShown.length],
    }[view];
    const noMatches = baseCount > 0 && shownCount === 0;
    const showsCount = (searching || isFiltered) && baseCount > 0;

    // Search, a filter or the Scope changing starts the table on page 1 again, as Tutors does.
    const setFilter = (key, value) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPage(1);
        setSelectedId(null);
    };
    const changeSearch = (value) => {
        setSearch(value);
        setPage(1);
    };
    const changeScope = (value) => {
        setScope(value);
        setPage(1);
        setSelectedId(null);
    };
    const clearAll = () => {
        setFilters(NO_FILTERS);
        setSearch('');
        setPage(1);
    };

    // Tutors' wording, with the tutors the view holds before search and filters.
    const tutorCount = new Set({
        'to-decide': inScope,
        decided: decidedInScope,
        automated: automatedInScope,
    }[view].map((r) => r.name)).size;
    let searchMiss;
    if (searching) {
        searchMiss = scope === ALL
            ? `“${search.trim()}” is not one of the ${tutorCount} tutors.`
            : `“${search.trim()}” is not one of your ${tutorCount} tutors.`;
    }

    const filterTriggers = [
        {
            key: 'view',
            label: 'View',
            text: viewLabel,
            menu: (trigger) => (
                <PopupSelect
                    trigger={trigger}
                    label="View"
                    value={view}
                    options={VIEW_OPTIONS}
                    onValueChange={changeView}
                    isSearchable={false}
                />
            ),
        },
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
                    onValueChange={changeScope}
                    isSearchable={false}
                />
            ),
        },
        ...(isQueue ? [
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
                        onValueChange={(value) => setFilter('school', value)}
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
                        onValueChange={(value) => setFilter('type', value)}
                        isSearchable={false}
                    />
                ),
            },
        ] : []),
    ];

    // Composed in the search slot: the Section folds four or more triggers into one Filter button,
    // and these stay labeled buttons, side by side after Search.
    const toolbar = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flexWrap: 'wrap', inlineSize: '100%' }}>
            <SearchField placeholder="Search" label="Search requests" spacing="compact" value={search} onValueChange={changeSearch} />
            {filterTriggers.map(({ key, menu, ...filter }) => (
                <React.Fragment key={key}>{menu(<FilterButton {...filter} />)}</React.Fragment>
            ))}
            {showsCount && (
                <div style={{ ...rowStyle, marginInlineStart: 'auto' }}>
                    <span className="body-sm" style={subtle} role="status">{`${shownCount} of ${baseCount} call-offs`}</span>
                    {shownCount > 0 && <Button text="Reset filters" appearance="subtle" onClick={clearAll} />}
                </div>
            )}
        </div>
    );

    const noResultsView = (
        <EmptyState
            spacing="compact"
            image={<Illustration scene="no-matches" size={160} />}
            header={`No match in ${scopeLabel}`}
            description={searchMiss}
            primaryAction={<Button appearance="default" text="Reset filters" onClick={clearAll} />}
        />
    );

    const bulkActions = selectedCallOffs.length > 0 ? [
        { label: `Excused, ${selectedCallOffs.length}`, onClick: excuseSelected, 'data-agent-confirm': `Excuses ${selectedCallOffs.length} ${selectedCallOffs.length === 1 ? 'call-off' : 'call-offs'}\nLeaves unexcused counts as they are` },
        { label: `Unexcused, ${selectedCallOffs.length}`, onClick: askUnexcused },
    ] : [];

    const table = {
        'to-decide': (
            <DynamicTable
                key="to-decide"
                label={TABLE_LABELS['to-decide']}
                head={queueHead}
                rows={queueRows}
                rowsPerPage={ROWS_PER_PAGE}
                page={page}
                onPageChange={setPage}
                sortKey={sort.key}
                sortOrder={sort.order}
                onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
                highlightedRowIndex={selectedIndex >= 0 ? selectedIndex : undefined}
                isSelectable={!nothingToDecide}
                selectedRowKeys={shownSelection.map((r) => r.id)}
                onSelectionChange={setShownSelection}
                bulkActions={bulkActions}
                state={nothingToDecide ? 'empty' : (noMatches ? 'no results' : undefined)}
                emptyView={(
                    <EmptyState
                        spacing="compact"
                        header="Nothing to decide"
                        description="Call-offs under 12 hours and recurring call-offs show up here to decide."
                        primaryAction={<Button appearance="default" text="See automated" onClick={seeAutomated} />}
                    />
                )}
                noResultsView={noResultsView}
            />
        ),
        decided: (
            <DynamicTable
                key="decided"
                label={TABLE_LABELS.decided}
                head={decidedHead}
                rows={decidedTableRows}
                rowsPerPage={ROWS_PER_PAGE}
                page={page}
                onPageChange={setPage}
                state={noMatches ? 'no results' : undefined}
                noResultsView={noResultsView}
            />
        ),
        automated: (
            <DynamicTable
                key="automated"
                label={TABLE_LABELS.automated}
                head={automatedHead}
                rows={automatedTableRows}
                rowsPerPage={ROWS_PER_PAGE}
                page={page}
                onPageChange={setPage}
                state={noMatches ? 'no results' : undefined}
                noResultsView={noResultsView}
            />
        ),
    }[view];

    const flagGroup = flags.length > 0 && (
        <FlagGroup
            position="top-end"
            containerPosition="absolute"
            data-testid={DECISION_FLAGS}
            // On a narrow page the Panel leaves no room beside it: the Flags sit over its top.
            style={(selected || gone) && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
            flags={flags}
        />
    );
    // With a page to float in, the Flags, the Panel and the Modal sit over the page; otherwise over the queue's own box.
    const overlayHost = panelContainer ?? host;

    const modal = confirming && (
        // Drawn in place over the page. Escape closes it as Not now does, and is spent there: the Panel under it stays open.
        <UnexcusedModal requests={askedOpen} gone={askedGone} onConfirm={confirmUnexcused} onCancel={cancelUnexcused} />
    );

    // The Flags and the Panel float in one layer that adds no box of its own.
    const floating = (
        <div ref={setLayer} style={{ display: 'contents' }}>
            {flagGroup}
        </div>
    );

    return (
        <div ref={setHost} data-testid="approvals-queue" style={{ position: 'relative' }}>
            {panelContainer ? createPortal(floating, panelContainer) : floating}
            <Table
                title="Approvals"
                isTitleHidden
                description={isQueue ? RULE_NOTE : undefined}
                search={toolbar}
            >
                {table}
            </Table>
            {overlayHost && modal && createPortal(modal, overlayHost)}
            {layer && (
                <PanelOverlay
                    open={Boolean(selected || gone)}
                    // Under the Modal nothing closes the Panel: a press or an Escape there is the Modal's.
                    onOpenChange={(isOpen) => { if (!isOpen && !coveredRef.current) closePanel(); }}
                    placement="end"
                    label="Decide a call-off"
                    container={layer}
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
                            onSave={handleSave}
                            onOpenTutor={onOpenTutor}
                        />
                    )}
                    {gone && (
                        <GonePanel
                            title={describeRequest(gone.record).title}
                            icon="calendar-xmark"
                            header={goneWords([gone.record]).header}
                            description={goneWords([gone.record]).why}
                            backText={BACK_TO_LIST}
                            onClose={closePanel}
                        />
                    )}
                </PanelOverlay>
            )}
        </div>
    );
};

ApprovalsTable.propTypes = {
    /** Every request waiting for a decision, the supervisor's own and other supervisors' (`isMine` tells them apart). See `CALL_OFFS` in the fixtures for the shape. */
    callOffs: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        type: PropTypes.oneOf(['one-time', 'weekly']).isRequired,
        when: PropTypes.string.isRequired,
        startsAt: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
        schoolShort: PropTypes.string.isRequired,
        noticeHours: PropTypes.number.isRequired,
        startsFrom: PropTypes.string,
        unexcused: PropTypes.number.isRequired,
        seats: PropTypes.number.isRequired,
        filled: PropTypes.number.isRequired,
        noLead: PropTypes.bool,
        reason: PropTypes.string.isRequired,
        isMine: PropTypes.bool,
    })),
    /** This week's decided call-offs, newest first, for the Decided view. See `DECIDED` in the fixtures for the shape. */
    decided: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        session: PropTypes.string.isRequired,
        outcome: PropTypes.oneOf(['excused', 'unexcused', 'auto']).isRequired,
        decidedBy: PropTypes.string,
        decidedAt: PropTypes.string,
        note: PropTypes.string,
        isMine: PropTypes.bool,
    })),
    /** The call-offs the rule approved, newest first, for the Automated view. See `AUTOMATED` in the fixtures for the shape. */
    automated: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        session: PropTypes.string.isRequired,
        noticeHours: PropTypes.number.isRequired,
        rule: PropTypes.string.isRequired,
        unexcused: PropTypes.number.isRequired,
        decidedAt: PropTypes.string.isRequired,
        reason: PropTypes.string,
        isMine: PropTypes.bool,
    })),
    /** The view the queue opens on: `to-decide`, `decided` or `automated`. */
    defaultView: PropTypes.oneOf(['to-decide', 'decided', 'automated']),
    /** The Scope the queue opens on: `mine` (My tutors) or `all` (All tutors). */
    defaultScope: PropTypes.oneOf(['mine', 'all']),
    /** Search text the queue opens with. */
    defaultSearch: PropTypes.string,
    /** The request whose decision Panel is open at first. */
    defaultSelectedId: PropTypes.string,
    /** The requests selected at first, by id: the bulk bar shows while any is. */
    defaultSelectedIds: PropTypes.arrayOf(PropTypes.string),
    /** The positioned page element the Panel, the Modal and the Flags float in; the queue's own box when left out. */
    panelContainer: PropTypes.object,
    /** Called once a decision holds, with the request and `excused`, `unexcused`, `approved` or `declined`: when its Flag's time ends, the Flag is dismissed or the page is left. A bulk Unexcused reports once per call-off, on confirm. It can be called as the tab closes, so a request it starts then has to use `navigator.sendBeacon` or `fetch` with `keepalive: true`. */
    onDecide: PropTypes.func,
    /** Called with the request when Undo on its Flag puts it back in the queue. */
    onUndo: PropTypes.func,
    /** Called with the request when its fill-in is made lead. */
    onMakeLead: PropTypes.func,
    /** Called with the request from "Open <tutor>'s page". */
    onOpenTutor: PropTypes.func,
    /** Called from "See automated" on Nothing to decide, which also switches to the Automated view. */
    onSeeAutomated: PropTypes.func,
    /** Called with `to-decide`, `decided` or `automated` when the View select changes. */
    onViewChange: PropTypes.func,
    /** Called with the requests still waiting for a decision whenever one leaves the queue or comes back, `callOffs` changing included. */
    onQueueChange: PropTypes.func,
};

export default ApprovalsTable;
