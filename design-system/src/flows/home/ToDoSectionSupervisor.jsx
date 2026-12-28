import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import {
    Avatar,
    ButtonItem,
    Button,
    DropdownMenu,
    EmptyState,
    FilterButton,
    SectionMessage,
    Skeleton,
    Tile,
    Section,
    PanelOverlay,
} from '@/components';
import MissedPanel from '../shared/MissedPanel.jsx';
import ReportPanel from '../shared/ReportPanel.jsx';
import { MISSED_RECORDS } from '../shared/missedSessions.js';
import { useMissedDecisions } from '../shared/useMissedDecisions.jsx';
import { SESSION_REPORTS } from '../shared/sessionReports.js';

import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    SUPERVISOR_TODO_KINDS,
} from './fixtures.js';
import ToDoRow from './ToDoRow.jsx';
import { useHomeCallOffs } from './useHomeCallOffs.jsx';
import { MY_CALL_OFFS } from '../admin/sessions/fixtures.js';
import { useSendOnce } from '../shared/useSendOnce.js';

export const PART_PATTERNS = ['Filtering', 'Common actions'];

/** What a row's word does when it messages tutors: an agent needs a person for this. */
const actionConfirm = ({ action, tutorCount }) => (action === 'remind-slack'
    ? `Messages the tutors on Slack\nAsks ${tutorCount ? `all ${tutorCount}` : 'each one'} for the reflections they owe`
    : undefined);

/**
 * To do section (Supervisor): the supervisor's decisions and jobs, one line each. A call-off's word, Decide,
 * opens the same Panel as in Sessions; Remind sends at once; any other row opens where its job is done.
 * Kind filters the list and shows a count per kind in its menu.
 */
const ToDoSectionSupervisor = ({
    items = DEFAULT_SUPERVISOR_TODO_ITEMS,
    activeKind: activeKindProp,
    defaultKind = 'all',
    onKindChange,
    onAction,
    callOffs = MY_CALL_OFFS,
    callOffDecisions,
    onDecide,
    onUndo,
    onMakeLead,
    onOpenTutor,
    panelContainer,
    callOffsStatus: callOffsStatusProp,
    defaultCallOffsStatus = 'ready',
    onRetry,
    isLoading = false,
    isFilterOpen: isFilterOpenProp,
    defaultFilterOpen = false,
    onFilterOpenChange,
    moreNotice,
    seeAllLabel,
    onSeeAll,
    missedDecisions,
    onDecideMissed,
}) => {
    const [host, setHost] = useState(null);
    // The session report open in its Panel, and the reports marked read, which leave the list.
    const [reportId, setReportId] = useState(null);
    const [readReports, setReadReports] = useState([]);
    const [reportLayer, setReportLayer] = useState(null);
    const reportTrigger = useRef(null);
    // The missed session open in its Panel, and the decisions, kept here unless a host keeps them.
    const [missedId, setMissedId] = useState(null);
    const missed = useMissedDecisions({
        held: missedDecisions,
        onDecide: onDecideMissed,
        // Undo brings the row back, and focus to it.
        onPutBack: (record) => { putBack.current = record.id; },
    });
    const putBack = useRef(null);
    const sendOnce = useSendOnce();
    const isControlled = activeKindProp !== undefined;
    const [internalKind, setInternalKind] = useState(defaultKind);
    const activeKind = isControlled ? activeKindProp : internalKind;

    const isCallOffsControlled = callOffsStatusProp !== undefined;
    const [internalCallOffsStatus, setInternalCallOffsStatus] = useState(defaultCallOffsStatus);
    const callOffsStatus = isCallOffsControlled ? callOffsStatusProp : internalCallOffsStatus;

    const filterMenuProps = isFilterOpenProp !== undefined
        ? { open: isFilterOpenProp, onOpenChange: onFilterOpenChange }
        : { defaultOpen: defaultFilterOpen, onOpenChange: onFilterOpenChange };

    const handleKindSelect = (kindId) => {
        if (!isControlled) {
            setInternalKind(kindId);
        }
        onKindChange?.(kindId);
    };

    const handleRetry = () => {
        if (!isCallOffsControlled) {
            setInternalCallOffsStatus('ready');
        }
        onRetry?.();
    };

    const listRef = useRef(null);
    const loaded = callOffsStatus === 'failed'
        ? items.filter((item) => !item.callOffId && !item.dependsOnCallOffs)
        : items;
    // Each row's link, by the row's id, so focus can go back to it.
    const links = useRef(new Map());
    const linkOfRow = (id) => links.current.get(id) ?? null;
    const linkFor = (callOffId) => linkOfRow(items.find((item) => item.callOffId === callOffId)?.id);
    const ofKind = (list) => (activeKind === 'all' ? list : list.filter((i) => i.kind === activeKind));
    const decisions = useHomeCallOffs({
        callOffs,
        decisions: callOffDecisions,
        order: ofKind(loaded).filter((i) => i.callOffId).map((i) => i.callOffId),
        linkFor,
        fallbackFocus: () => listRef.current,
        onDecide,
        onUndo,
        onMakeLead,
        onOpenTutor,
        container: panelContainer,
        otherFlags: missed.flags,
        besidePanel: Boolean(missedId || reportId),
    });
    useEffect(() => {
        const id = putBack.current;
        if (!id) return;
        putBack.current = null;
        const item = items.find((i) => i.missedId === id);
        linkOfRow(item?.id)?.focus();
    });
    // A decided call-off leaves the list, and comes back with Undo.
    const visibleItems = loaded.filter((item) => !readReports.includes(item.reportId) && !missed.decisions[item.missedId] && (!item.callOffId
        || (!decisions.isDecided(item.callOffId) && callOffs.some((c) => c.id === item.callOffId))));

    const counts = {
        all: visibleItems.length,
        coaching: visibleItems.filter((i) => i.kind === 'coaching').length,
        training: visibleItems.filter((i) => i.kind === 'training').length,
        'session-management': visibleItems.filter((i) => i.kind === 'session-management').length,
        tutors: visibleItems.filter((i) => i.kind === 'tutors').length,
    };

    const filteredItems = ofKind(visibleItems);

    const activeKindOption = SUPERVISOR_TODO_KINDS.find((k) => k.id === activeKind);
    const activeKindLabel = activeKindOption ? activeKindOption.label : 'All';

    const openReport = (item) => {
        reportTrigger.current = linkOfRow(item.id);
        setReportId(item.reportId);
        onAction?.(item.action, item);
    };
    const markRead = () => {
        // The row goes with the report, so the list takes the focus it would have had.
        reportTrigger.current = listRef.current;
        setReadReports((ids) => [...ids, reportId]);
        setReportId(null);
    };
    const openMissed = (item) => {
        reportTrigger.current = linkOfRow(item.id);
        setMissedId(item.missedId);
        onAction?.(item.action, item);
    };
    const decideMissed = (record, outcome) => {
        reportTrigger.current = listRef.current;
        missed.take(record, outcome);
        setMissedId(null);
    };
    const missedRecord = MISSED_RECORDS.find((record) => record.id === missedId);
    const openRecord = SESSION_REPORTS.find((record) => record.id === reportId);

    const reportElement = (
    <div ref={setReportLayer} style={{ display: 'contents' }}>
        {reportLayer && (
            <PanelOverlay
                open={Boolean(openRecord || missedRecord)}
                onOpenChange={(isOpen) => { if (!isOpen) { setReportId(null); setMissedId(null); } }}
                placement="end"
                label={missedRecord ? 'Missed session' : 'Session report'}
                container={reportLayer}
                triggerRef={reportTrigger}
            >
                {missedRecord && (
                    <MissedPanel
                        record={missedRecord}
                        onClose={() => setMissedId(null)}
                        onDecide={decideMissed}
                        onOpenTutor={onOpenTutor}
                    />
                )}
                {openRecord && (
                    <ReportPanel
                        record={openRecord}
                        onClose={() => setReportId(null)}
                        onRead={markRead}
                        onOpenTutor={onOpenTutor}
                    />
                )}
            </PanelOverlay>
        )}
    </div>
    );

    const renderRow = (item) => {
        const isCallOff = Boolean(item.callOffId);
        const run = (action) => onAction?.(action, item);
        return (
            <ToDoRow
                key={item.id}
                linkRef={(node) => {
                    if (node) links.current.set(item.id, node);
                    else links.current.delete(item.id);
                }}
                data-testid={`supervisor-todo-row-${item.id}`}
                data-call-off={item.callOffId}
                mark={item.avatar
                    ? <Avatar initials={item.avatar.initials} size={24} />
                    : item.tile && <Tile size={24} icon={item.tile.icon} appearance="subtle" />}
                title={item.title}
                href={isCallOff ? `#request-${item.callOffId}` : item.href}
                onOpen={() => {
                    if (item.reportId) openReport(item);
                    else if (item.missedId) openMissed(item);
                    else if (isCallOff) decisions.open(item.callOffId);
                    else run(item.openAction ?? item.action);
                }}
                fact={item.leadFact && decisions.hasLead(item.callOffId) ? item.leadFact : item.fact}
                due={item.due}
                dueTone={item.dueTone}
                word={item.word}
                label={item.label}
                onWord={(event) => {
                    if (item.reportId) openReport(item);
                    else if (item.missedId) openMissed(item);
                    else if (isCallOff) decisions.open(item.callOffId);
                    else sendOnce(event, `${item.id}:${item.action}`, () => run(item.action));
                }}
                confirm={actionConfirm(item)}
            />
        );
    };

    const sectionFilters = isLoading ? undefined : [
        {
            key: 'kind',
            label: 'Kind',
            text: activeKindLabel,
            isSelected: activeKind !== 'all',
            menu: (trigger) => (
                <DropdownMenu
                    {...filterMenuProps}
                    placement="bottom-start"
                    trigger={trigger}
                >
                    {SUPERVISOR_TODO_KINDS.map((kind) => (
                        <ButtonItem
                            key={kind.id}
                            isSelected={activeKind === kind.id}
                            onClick={() => handleKindSelect(kind.id)}
                            elemAfter={(
                                <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)' }}>
                                    {counts[kind.id] ?? 0}
                                </span>
                            )}
                        >
                            {kind.label}
                        </ButtonItem>
                    ))}
                </DropdownMenu>
            ),
        },
    ];

    const sectionCount = activeKind !== 'all'
        ? `${filteredItems.length} of ${visibleItems.length} items`
        : undefined;

    return (
        <div ref={setHost} style={{ position: panelContainer ? undefined : 'relative' }}>
        <Section
            title="To do"
            filters={sectionFilters}
            count={sectionCount}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-md)',
                }}
            >
                {isLoading && (
                    <div
                        data-testid="todo-loading-filter-skeleton"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--inline-md)',
                        }}
                    >
                        <Skeleton
                            shape="rect"
                            width="var(--width-1000)"
                            height="var(--control-md)"
                            radius="element-radius-md"
                        />
                        <Skeleton
                            shape="rect"
                            width="var(--width-500)"
                            height="var(--control-sm)"
                            radius="element-radius-full"
                        />
                    </div>
                )}

                {callOffsStatus === 'failed' && (
                    <SectionMessage
                        appearance="warning"
                        dismissible={false}
                        actions={[
                            {
                                text: 'Try again',
                                onClick: handleRetry,
                            },
                        ]}
                    >
                        Call-offs didn&apos;t load. Nothing was decided. Tutors still see their request as pending.
                    </SectionMessage>
                )}

                {isLoading ? (
                    <div data-testid="supervisor-todo-list" className="plus-todo-list">
                        {Array.from({ length: 5 }).map((_, idx) => (
                            <div
                                key={idx}
                                role="presentation"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    paddingBlock: 'var(--pad-y-md)',
                                    borderBlockEnd: idx < 4 ? 'var(--border-width-default) solid var(--ds-border)' : 'none',
                                    gap: 'var(--inline-md)',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flex: '1 1 0', minInlineSize: 'min(100%, var(--width-1000))' }}>
                                    <Skeleton shape="circle" width="var(--control-md)" height="var(--control-md)" />
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: '1 1 auto', minInlineSize: 0 }}>
                                        <Skeleton shape="text" width="var(--width-1400)" height="var(--control-sm)" />
                                        <Skeleton shape="text" width="var(--width-2500)" height="var(--control-sm)" />
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)', marginInlineStart: 'auto' }}>
                                    <Skeleton shape="rect" width="var(--width-500)" height="var(--control-sm)" />
                                    <Skeleton shape="rect" width="var(--width-500)" height="var(--control-md)" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div data-testid="supervisor-todo-list" ref={listRef} tabIndex={-1} className="plus-todo-list">
                        <EmptyState spacing="compact" header="Nothing to do" />
                    </div>
                ) : (
                    <ul data-testid="supervisor-todo-list" ref={listRef} tabIndex={-1} aria-label="To do" className="plus-todo-list">
                        {filteredItems.map(renderRow)}
                    </ul>
                )}

                {(moreNotice || seeAllLabel) && !isLoading && (
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--inline-sm)',
                            font: 'var(--body-sm)',
                            color: 'var(--ds-text-subtle)',
                        }}
                    >
                        {moreNotice && <span>{moreNotice}</span>}
                        {seeAllLabel && (
                            <Button
                                appearance="link"
                                onClick={onSeeAll}
                            >
                                {seeAllLabel}
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </Section>
        {host && decisions.element}
        {host && (panelContainer ? createPortal(reportElement, panelContainer) : reportElement)}
        </div>
    );
};

ToDoSectionSupervisor.propTypes = {
    /** The list of to do items. */
    items: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            kind: PropTypes.string.isRequired,
            title: PropTypes.string.isRequired,
            /** The one fact that matters, beside the title. */
            fact: PropTypes.string,
            /** When it is due; `dueTone` colors only what is due within the hour or overdue. */
            due: PropTypes.string,
            dueTone: PropTypes.oneOf(['warning', 'danger']),
            /** The one word the row asks, and the full sentence that names it. */
            word: PropTypes.string,
            label: PropTypes.string,
            /** What the word does, reported to `onAction`. */
            action: PropTypes.string,
            /** A row that opens: where it goes, and `openAction` where the press differs from the word. */
            href: PropTypes.string,
            openAction: PropTypes.string,
            /** The request in `callOffs` this row decides: its word opens the Panel. */
            callOffId: PropTypes.string,
            avatar: PropTypes.shape({
                initials: PropTypes.string,
                name: PropTypes.string,
            }),
            tile: PropTypes.shape({
                icon: PropTypes.string,
            }),
            /** How many tutors a reminder goes to. */
            tutorCount: PropTypes.number,
            dependsOnCallOffs: PropTypes.bool,
        }),
    ),
    /** Controlled active filter kind. */
    activeKind: PropTypes.string,
    /** Uncontrolled default filter kind. */
    defaultKind: PropTypes.string,
    /** Called when the kind filter changes. */
    onKindChange: PropTypes.func,
    /** Called for a row's word or press that is not a decision: (action, item). */
    onAction: PropTypes.func,
    /** The requests the Decide rows open, the same data Sessions reads. */
    callOffs: PropTypes.array,
    /** Decisions a host shares with Sessions, from `useSharedCallOffDecisions`. Left out, the section keeps its own and reports them below. */
    callOffDecisions: PropTypes.object,
    /** Called once a decision holds, as in Sessions: (request, outcome). */
    onDecide: PropTypes.func,
    /** Called with the request when Undo puts it back. */
    onUndo: PropTypes.func,
    /** Called with the request when its fill-in is made lead. */
    onMakeLead: PropTypes.func,
    /** Called with the request from "Open <tutor>'s page" in the Panel. */
    onOpenTutor: PropTypes.func,
    /** The page element the Panel and Flags float in. Without it they sit over the section. */
    panelContainer: PropTypes.object,
    /** Call-offs status: 'ready' | 'failed'. */
    callOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    /** Default call-offs status for uncontrolled usage. */
    defaultCallOffsStatus: PropTypes.oneOf(['ready', 'failed']),
    /** Retry handler when call-offs failed to load. */
    onRetry: PropTypes.func,
    /** Whether the list is loading (renders skeleton). */
    isLoading: PropTypes.bool,
    /** Controlled state for kind filter menu open. */
    isFilterOpen: PropTypes.bool,
    /** Default state for kind filter menu open. */
    defaultFilterOpen: PropTypes.bool,
    /** Called when filter menu open state changes. */
    onFilterOpenChange: PropTypes.func,
    /** Text shown when additional items exist beyond the visible list. */
    moreNotice: PropTypes.string,
    /** Label for the see-all link. */
    seeAllLabel: PropTypes.string,
    /** Callback when see-all link is clicked. */
    onSeeAll: PropTypes.func,
    /** Missed sessions already decided, by record id, from a host that keeps them; their rows leave the list. */
    missedDecisions: PropTypes.object,
    /** `(record, outcome)`: a missed session's decision is final, once its Flag's Undo is gone. */
    onDecideMissed: PropTypes.func,
};

export default ToDoSectionSupervisor;
