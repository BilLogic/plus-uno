import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    DynamicTable,
    EmptyState,
    StatusTag,
    Tabs,
    Tooltip,
} from '@/components';
import { Table } from '@/templates';

import { formatRowTime } from '../../shared/sessionTimes.js';
import { OWED_KINDS } from '../fixtures.js';

// The pills over the table, and which rows each keeps.
export const VIEWS = [
    { key: 'all', label: 'All', keep: () => true },
    { key: 'to-write', label: 'To write', keep: (row) => Boolean(row.owed) },
    { key: 'submitted', label: 'Submitted', keep: (row) => !row.owed },
];

// An owed row's Button: the label names what it opens; the accessible name adds the session date.
const OWED_ACTIONS = {
    write: { text: 'Write', name: (date) => `Write the reflection for ${date}` },
    'explain-absence': { text: 'Explain absence', name: (date) => `Explain absence for ${date}` },
    report: { text: 'Report what happened', name: (date) => `Report what happened for ${date}` },
};
const VIEW_ACTION = { text: 'View', name: (date) => `View the reflection for ${date}` };

/** Status sorts owed first: due soon, then overdue, then submitted. */
const statusRank = (row) => (row.owed ? (row.due === 'Overdue' ? 1 : 0) : 2);

const subtle = { color: 'var(--ds-text-subtle)' };

// The columns. Every column but the school holds the width its longest value
// needs, so dates, times, students, tags and buttons show whole; the school
// takes the room left, down to a floor that keeps its teacher readable. A
// narrow page scrolls the table sideways instead of cutting text. The Action
// column draws no heading, as the boards draw it, and is still announced
// as "Action".
export const HEAD = {
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: 'calc(var(--width-500) * 1.3)' },
        { key: 'time', content: 'Time', isSortable: true, width: 'calc(var(--width-500) * 1.4)' },
        { key: 'school', content: 'School and period', isSortable: true, minWidth: 'calc(var(--width-500) * 3)' },
        { key: 'students', content: 'Students', isSortable: true, width: 'calc(var(--width-500) * 1.5)' },
        { key: 'status', content: 'Status', isSortable: true, width: 'calc(var(--width-500) * 2.7)' },
        { key: 'action', content: 'Action', isLabelHidden: true, width: 'calc(var(--width-500) * 2.4)' },
    ],
};

// One table row: date, time, school and period, students, status, and the one Button.
const tableRow = (row, onOpen) => {
    const action = row.owed ? OWED_ACTIONS[row.owed] : VIEW_ACTION;
    const actionId = row.owed ?? 'view';
    return {
        key: row.id,
        'data-drill-row': row.id,
        cells: [
            { key: row.sortDate, content: <span style={{ fontWeight: 'var(--type-weight-medium)' }}>{row.date}</span> },
            { key: row.sortTime, content: formatRowTime(row) },
            {
                key: row.school,
                content: (
                    <span>
                        {row.school}
                        <span style={{ color: 'var(--ds-text-subtlest)' }}> · </span>
                        <span style={subtle}>{row.period}</span>
                    </span>
                ),
            },
            { key: row.students, content: <span style={subtle}>{row.students}</span> },
            {
                key: statusRank(row),
                content: (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                        {row.owed ? (
                            <StatusTag appearance={row.due === 'Overdue' ? 'danger' : 'warning'}>{row.due}</StatusTag>
                        ) : (
                            <StatusTag appearance="success">Submitted</StatusTag>
                        )}
                        {row.escalation ? (
                            <>
                                <Tooltip text={row.escalation}>
                                    <span tabIndex={0} aria-describedby={`${row.id}-escalation`}>
                                        <StatusTag>Escalation · Closed</StatusTag>
                                    </span>
                                </Tooltip>
                                <span id={`${row.id}-escalation`} className="visually-hidden">{row.escalation}</span>
                            </>
                        ) : null}
                    </span>
                ),
            },
            {
                key: 'action',
                align: 'end',
                content: (
                    <Button
                        text={action.text}
                        spacing="compact"
                        aria-label={action.name(row.date)}
                        onClick={() => onOpen?.(row, actionId)}
                    />
                ),
            },
        ],
    };
};

/**
 * The All reflections section: view pills over a table with one row per session, owed first.
 */
const ReflectionsTable = ({ reflections = [], onOpen, view: controlledView, onViewChange }) => {
    const [uncontrolledView, setUncontrolledView] = useState('all');
    const isControlled = controlledView !== undefined;
    const view = isControlled ? controlledView : uncontrolledView;
    const handleSelectView = (nextView) => {
        if (!isControlled) setUncontrolledView(nextView);
        onViewChange?.(nextView);
    };
    const shown = reflections.filter(VIEWS.find((v) => v.key === view).keep);
    return (
        <Table
            data-testid="reflections-table"
            title="All reflections"
            views={(
                <Tabs appearance="pill" activeKey={view} onSelect={handleSelectView} aria-label="Which reflections">
                    {VIEWS.map((v) => <Tabs.Tab key={v.key} eventKey={v.key}>{v.label}</Tabs.Tab>)}
                </Tabs>
            )}
        >
            <DynamicTable
                label="Reflections, owed first"
                head={HEAD}
                rows={shown.map((row) => tableRow(row, onOpen))}
                defaultSortKey="status"
                defaultSortOrder="ascending"
                rowsPerPage={25}
                emptyView={<EmptyState spacing="compact" header="All done" description="No reflections to write right now." />}
            />
        </Table>
    );
};

ReflectionsTable.propTypes = {
    /** The sessions to display: owed reflections first, then submitted newest first. */
    reflections: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
        owed: PropTypes.oneOf(OWED_KINDS),
        due: PropTypes.string,
        escalation: PropTypes.string,
    })).isRequired,
    /** Handler called when a row's action button is clicked, receiving (row, actionId). */
    onOpen: PropTypes.func,
    /** Which view is selected: 'all', 'to-write', or 'submitted'. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called when the selected view changes. */
    onViewChange: PropTypes.func,
};

export { ReflectionsTable };
export default ReflectionsTable;
