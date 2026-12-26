import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';

import { DynamicTable, EmptyState, PanelOverlay, StatusTag, Table } from '@/components';

import { useRowPanel } from '../../shared/useRowPanel.js';
import { PersonAvatar, titleIn } from '../sessions/panelPieces.jsx';
import { loadingTable, LoadFailed } from '../sessions/tableStates.jsx';
import { countOf } from './sessionViewModel.js';
import StudentsPanel from './StudentsPanel.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Read-only', 'Empty', 'Loading', 'Errors'];

// Column widths, in steps of the smallest width token: a name with its avatar, "5 of 5", a count, "5 not marked".
const WIDTH = {
    tutor: 'calc(var(--width-500) * 2)',
    here: 'calc(var(--width-500) * 1.25)',
    count: 'var(--width-500)',
    marked: 'calc(var(--width-500) * 1.75)',
};

const HEAD = {
    cells: [
        { key: 'tutor', content: 'Tutor', width: WIDTH.tutor },
        // First after the name, so a phone shows it without scrolling the table.
        { key: 'marked', content: 'Marking', width: WIDTH.marked },
        { key: 'here', content: 'Here', width: WIDTH.here },
        { key: 'late', content: 'Late', width: WIDTH.count },
        { key: 'absent', content: 'Absent', width: WIDTH.count },
    ],
};

/** "18 of 24 students here · 7 not marked". */
const sumUp = (groups) => {
    const { all, here, unmarked } = countOf(groups.flatMap((group) => group.students));
    return [`${here} of ${all} students here`, ...(unmarked > 0 ? [`${unmarked} not marked`] : [])].join(' · ');
};

/**
 * Work with students as the supervisor follows it: one row for each tutor with
 * how many of their students are here and how many are still to mark. A row
 * opens that tutor's students in a Panel. Nothing here can be changed.
 */
const LiveStudentsTable = ({
    groups = [],
    isBefore = false,
    startsAt,
    defaultSelectedId = null,
    panelContainer,
    onPanelOpenChange,
    onOpenTutor,
    status = 'ready',
    onRetry,
}) => {
    const [host, setHost] = useState(null);
    const order = groups.map((group) => group.tutor.id);
    const panel = useRowPanel({
        host,
        panel: '[data-students-panel]',
        order,
        linkFor: (id) => host?.querySelector(`[data-live-tutor="${id}"]`)?.closest('a') ?? null,
        fallback: () => titleIn(host),
        defaultSelectedId,
    });
    const selected = status === 'ready' ? groups.find((group) => group.tutor.id === panel.selectedId) ?? null : null;
    const isPanelOpen = Boolean(selected);
    useEffect(() => {
        onPanelOpenChange?.(isPanelOpen);
        return () => onPanelOpenChange?.(false);
    }, [isPanelOpen, onPanelOpenChange]);

    const overlay = (
        <PanelOverlay
            open={isPanelOpen}
            onOpenChange={(isOpen) => { if (!isOpen) panel.close(); }}
            placement="end"
            label="Tutor’s students"
            container={panelContainer ?? host}
            triggerRef={panel.triggerRef}
        >
            {selected && (
                <StudentsPanel
                    tutor={selected.tutor}
                    students={selected.students}
                    onOpenTutor={onOpenTutor ? () => onOpenTutor(selected.tutor) : undefined}
                    onPrevious={panel.previous}
                    onNext={panel.next}
                    onClose={panel.close}
                />
            )}
        </PanelOverlay>
    );

    return (
        <div ref={setHost} data-testid="live-students" style={{ position: 'relative' }}>
            <Table title="Work with students" description={status === 'ready' && groups.length > 0 ? sumUp(groups) : undefined} isLoading={status === 'loading'}>
                <DynamicTable
                    label="Students by tutor"
                    isFrozen
                    noun="tutors"
                    {...(status === 'loading' ? loadingTable(HEAD) : {
                        head: HEAD,
                        rows: groups.map(({ tutor, students }) => {
                            const { all, here, late, absent, unmarked } = countOf(students);
                            return {
                                key: tutor.id,
                                href: `#tutor-${tutor.id}`,
                                onOpen: () => panel.show(tutor.id),
                                linkLabel: `${tutor.name}, ${here} of ${all} here${unmarked > 0 ? `, ${unmarked} not marked` : ''}`,
                                cells: [
                                    { key: 'tutor', elemBefore: <PersonAvatar name={tutor.name} />, content: <span data-live-tutor={tutor.id}>{tutor.name}</span> },
                                    { key: 'marked', content: unmarked > 0 ? <StatusTag appearance="warning">{`${unmarked} not marked`}</StatusTag> : 'All marked' },
                                    { key: 'here', content: `${here} of ${all}` },
                                    { key: 'late', content: late },
                                    { key: 'absent', content: absent },
                                ],
                            };
                        }),
                    })}
                    highlightedRowIndex={selected && panel.index >= 0 ? panel.index : undefined}
                    state={{ loading: undefined, error: 'error', ready: groups.length === 0 ? 'empty' : undefined }[status]}
                    errorView={<LoadFailed what="Students" onRetry={onRetry} />}
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            header={isBefore ? 'The session hasn’t started' : 'Students aren’t assigned yet'}
                            description={isBefore
                                ? `From ${startsAt}, what tutors mark for their students shows here.`
                                : 'Each tutor’s students show here once the lead assigns them.'}
                        />
                    )}
                />
            </Table>
            {host && (panelContainer ? createPortal(overlay, panelContainer) : overlay)}
        </div>
    );
};

LiveStudentsTable.propTypes = {
    /** Each tutor with their students, in roster order. A student has `attendance`, `engagement`, `goal` and `note` as far as they are marked. */
    groups: PropTypes.arrayOf(PropTypes.shape({
        tutor: PropTypes.shape({ id: PropTypes.string.isRequired, name: PropTypes.string.isRequired }).isRequired,
        students: PropTypes.arrayOf(PropTypes.object).isRequired,
    })),
    /** The session has not started. */
    isBefore: PropTypes.bool,
    /** Its start as the empty state says it: "2:10 PM". */
    startsAt: PropTypes.string,
    /** The tutor whose Panel is open at first, by id. */
    defaultSelectedId: PropTypes.string,
    /** The positioned element the Panel floats over; its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Called with the tutor from "Open <tutor>'s page". */
    onOpenTutor: PropTypes.func,
    /** Whether the students are ready, on their way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after they failed to load. */
    onRetry: PropTypes.func,
};

export default LiveStudentsTable;
