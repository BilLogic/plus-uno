import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { DynamicTable, EmptyState, LinkButton, PanelOverlay, StatusTag, Table } from '@/components';

import { useRowPanel } from '../../shared/useRowPanel.js';
import { PersonAvatar, titleIn } from '../sessions/panelPieces.jsx';
import ReflectionPanel from '../sessions/ReflectionPanel.jsx';
import { loadingTable, LoadFailed } from '../sessions/tableStates.jsx';
import { weekdayTime } from './sessionViewModel.js';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Read-only', 'Empty', 'Loading', 'Errors'];

// Column widths, in steps of the smallest width token: a name with its avatar, "Submitted" with "Escalated", "Wed 12:22 PM", "4 of 5", "Email".
const WIDTH = {
    tutor: 'calc(var(--width-500) * 2)',
    status: 'calc(var(--width-500) * 2)',
    when: 'calc(var(--width-500) * 1.75)',
    rating: 'calc(var(--width-500) * 1.375)',
    contact: 'calc(var(--width-500) * 1.25)',
};

const HEAD = {
    cells: [
        { key: 'tutor', content: 'Tutor', width: WIDTH.tutor },
        { key: 'status', content: 'Status', width: WIDTH.status },
        { key: 'when', content: 'Submitted', width: WIDTH.when },
        { key: 'rating', content: 'Session went', width: WIDTH.rating },
        { key: 'contact', content: 'Contact', width: WIDTH.contact },
    ],
};

const STATUS_TAG = {
    due: { text: 'Not submitted', appearance: 'neutral' },
    overdue: { text: 'Overdue', appearance: 'danger' },
};

/**
 * The reflections one session's tutors owe, for its supervisor: who has sent
 * theirs, when, and who is late. A sent one opens in a Panel to read. One still
 * owed has an email link, to ask for it.
 */
const SessionReflectionsTable = ({
    rows = [],
    isOver = false,
    dueLabel,
    endsAt,
    emailOf,
    defaultSelectedId = null,
    panelContainer,
    onPanelOpenChange,
    onOpenEscalation,
    status = 'ready',
    onRetry,
}) => {
    const [host, setHost] = useState(null);
    const sent = rows.filter((r) => r.reflection);
    const panel = useRowPanel({
        host,
        panel: '[data-reflection-panel]',
        order: sent.map((r) => r.tutor.id),
        linkFor: (id) => host?.querySelector(`[data-reflecting-tutor="${id}"]`)?.closest('a') ?? null,
        fallback: () => titleIn(host),
        defaultSelectedId,
    });
    const selected = status === 'ready' ? sent.find((r) => r.tutor.id === panel.selectedId) ?? null : null;
    const isPanelOpen = Boolean(selected);
    useEffect(() => {
        onPanelOpenChange?.(isPanelOpen);
        return () => onPanelOpenChange?.(false);
    }, [isPanelOpen, onPanelOpenChange]);

    const isEmpty = !isOver || rows.length === 0;
    const overlay = (
        <PanelOverlay
            open={isPanelOpen}
            onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
            placement="end"
            label="Reflection"
            container={panelContainer ?? host}
            triggerRef={panel.triggerRef}
        >
            {selected && (
                <ReflectionPanel
                    reflection={selected.reflection}
                    onOpenEscalation={onOpenEscalation ? () => onOpenEscalation(selected.reflection.escalationId) : undefined}
                    onPrevious={panel.previous}
                    onNext={panel.next}
                    onClose={panel.close}
                />
            )}
        </PanelOverlay>
    );

    return (
        <div ref={setHost} data-testid="session-reflections" style={{ position: 'relative' }}>
            <Table
                title="Reflect"
                description={status === 'ready' && !isEmpty ? `${sent.length} of ${rows.length} submitted${sent.length < rows.length ? ` · due ${dueLabel}` : ''}` : undefined}
                isLoading={status === 'loading'}
            >
                <DynamicTable
                    label="Reflections on this session"
                    isFrozen
                    noun="reflections"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: isEmpty ? [] : rows.map(({ tutor, reflection, status: stands }) => {
                            const email = !reflection && emailOf?.(tutor);
                            return {
                                key: tutor.id,
                                ...(reflection && {
                                    href: `#reflection-${reflection.id}`,
                                    onOpen: () => panel.show(tutor.id),
                                    linkLabel: `${tutor.name}, submitted ${weekdayTime(reflection.submittedAt)}`,
                                }),
                                cells: [
                                    { key: 'tutor', elemBefore: <PersonAvatar name={tutor.name} />, content: <span data-reflecting-tutor={tutor.id}>{tutor.name}</span> },
                                    {
                                        key: 'status',
                                        content: reflection
                                            ? (reflection.escalationId ? <StatusTag appearance="warning">Escalated</StatusTag> : 'Submitted')
                                            : <StatusTag appearance={STATUS_TAG[stands].appearance}>{STATUS_TAG[stands].text}</StatusTag>,
                                    },
                                    { key: 'when', content: reflection ? weekdayTime(reflection.submittedAt) : '—', secondary: reflection?.editedAt ? `Edited ${weekdayTime(reflection.editedAt)}` : undefined },
                                    { key: 'rating', content: reflection ? `${reflection.rating} of 5` : '—' },
                                    {
                                        key: 'contact',
                                        content: email ? (
                                            <LinkButton appearance="link" spacing="compact" href={`mailto:${email}`} text="Email" aria-label={`Email ${tutor.name} about their reflection`} />
                                        ) : '—',
                                    },
                                ],
                            };
                        }),
                    })}
                    highlightedRowIndex={selected ? rows.indexOf(selected) : undefined}
                    state={{ loading: undefined, error: 'error', ready: isEmpty ? 'empty' : undefined }[status]}
                    errorView={<LoadFailed what="Reflections" onRetry={onRetry} />}
                    emptyView={isOver ? (
                        <EmptyState spacing="compact" header="Nobody owes a reflection" description="No tutor came to this session." />
                    ) : (
                        <EmptyState
                            spacing="compact"
                            header="No reflections yet"
                            description={`Tutors write theirs once the session ends at ${endsAt}. They are due ${dueLabel}.`}
                        />
                    )}
                />
            </Table>
            {host && (panelContainer ? createPortal(overlay, panelContainer) : overlay)}
        </div>
    );
};

SessionReflectionsTable.propTypes = {
    /** Everyone who owes one: the `tutor`, their `reflection` or null, and `status`: `submitted`, `due` or `overdue`. */
    rows: PropTypes.arrayOf(PropTypes.shape({
        tutor: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired }).isRequired,
        reflection: PropTypes.object,
        status: PropTypes.oneOf(['submitted', 'due', 'overdue']).isRequired,
    })),
    /** The session has ended. */
    isOver: PropTypes.bool,
    /** When they are due: "Thu 3:10 PM". */
    dueLabel: PropTypes.string,
    /** Its end as the empty state says it: "3:10 PM". */
    endsAt: PropTypes.string,
    /** A tutor's email, or null. */
    emailOf: PropTypes.func,
    /** The tutor whose reflection is open at first, by id. */
    defaultSelectedId: PropTypes.string,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with the escalation's id from "Open escalation". */
    onOpenEscalation: PropTypes.func,
    /** Whether the reflections are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default SessionReflectionsTable;
