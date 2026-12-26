import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    DynamicTable,
    EmptyState,
    ROW_ACTION_WIDTH,
    RowAction,
    StatusTag,
    Tabs,
    Table,
} from '@/components';
import { MissedTag } from '../../shared/MissedFacts.jsx';

import { fitColumns, teacherOf, useNarrowTable } from '../../shared/narrowTable.js';
import { formatRowTime } from '../../shared/sessionTimes.js';
import { OWED_KINDS } from '../fixtures.js';

import { DescribedText } from '@/flows/shared/describedControls.jsx';
import { closedEscalationTip } from '../reflection/escalations.js';

// The pills over the table, and which rows each keeps.
export const VIEWS = [
    { key: 'all', label: 'All', keep: () => true },
    { key: 'to-write', label: 'To write', keep: (row) => Boolean(row.owed) },
    { key: 'submitted', label: 'Submitted', keep: (row) => !row.owed },
];

// What an owed row waits for: the word it draws, and the sentence a screen reader hears.
const OWED_ACTIONS = {
    write: { word: 'Write', label: (date) => `Write the reflection for ${date}` },
    'explain-absence': { word: 'Explain', label: (date) => `Explain absence for ${date}` },
};

/** Status sorts owed first: due soon, then overdue, then submitted. */
const statusRank = (row) => (row.owed ? (row.due === 'Overdue' ? 1 : 0) : 2);

const subtle = { color: 'var(--ds-text-subtle)' };

// The columns. Every column but the school holds the width its longest value
// needs, so dates, times, teachers, students, tags and words show whole; the
// school takes the room left, down to a floor that keeps its name readable. A
// narrow page scrolls the table sideways instead of cutting text. The Action
// column draws no heading, as the boards draw it, and is still announced
// as "Action".
export const HEAD = {
    cells: [
        { key: 'date', content: 'Date', isSortable: true, width: 'calc(var(--width-500) * 1.35)' },
        { key: 'time', content: 'Time', isSortable: true, width: 'calc(var(--width-500) * 1.4)' },
        { key: 'school', content: 'School', isSortable: true, minWidth: 'calc(var(--width-500) * 1.55)' },
        { key: 'period', content: 'Teacher', isSortable: true, width: 'calc(var(--width-500) * 2.1)' },
        { key: 'students', content: 'Students', isSortable: true, width: 'calc(var(--width-500) * 1.5)' },
        { key: 'status', content: 'Status', isSortable: true, width: 'calc(var(--width-500) * 1.4)' },
        { key: 'action', content: 'Action', isLabelHidden: true, width: ROW_ACTION_WIDTH },
    ],
};

// A row's one tag: how long is left, Overdue, or Submitted. A closed escalation adds no second tag; it is in this one's tooltip.
const statusTag = (row) => (row.missed ? <MissedTag decision={row.missed} /> : row.didNotHappen ? <StatusTag appearance="neutral">Didn’t happen</StatusTag> : row.owed
    ? <StatusTag appearance={row.due === 'Overdue' ? 'danger' : 'warning'}>{row.due}</StatusTag>
    : <StatusTag appearance="success">Submitted</StatusTag>);

// One table row: date, time, school, teacher, students, status, and one word while it is owed. The row and its word open the same place.
const tableRow = (row, onOpen, narrow) => {
    const owed = OWED_ACTIONS[row.owed];
    const open = () => onOpen?.(row, row.owed ?? (row.missed ? 'explain-absence' : 'view'));
    return {
        key: row.id,
        'data-drill-row': row.id,
        href: `#reflection-${row.id}`,
        onOpen: open,
        cells: [
            { key: row.sortDate, content: row.date },
            { key: row.sortTime, content: formatRowTime(row) },
            { key: row.school, content: row.school },
            { key: row.period, content: <span style={subtle}>{narrow ? teacherOf(row.period) : row.period}</span> },
            { key: row.students, content: <span style={subtle}>{row.students}</span> },
            {
                key: statusRank(row),
                content: row.escalation
                    ? <DescribedText id={`${row.id}-escalation`} tip={closedEscalationTip(row.escalation)}>{statusTag(row)}</DescribedText>
                    : statusTag(row),
            },
            {
                key: 'action',
                content: owed ? <RowAction word={owed.word} label={owed.label(row.date)} onClick={open} /> : null,
            },
        ],
    };
};

/**
 * The All reflections section: view pills over a table with one row per session, owed first.
 */
const ReflectionsTable = ({ reflections = [], onOpen, view: controlledView, onViewChange, sort, onSortChange, page, onPageChange }) => {
    const [uncontrolledView, setUncontrolledView] = useState('all');
    const isControlled = controlledView !== undefined;
    const view = isControlled ? controlledView : uncontrolledView;
    const handleSelectView = (nextView) => {
        if (!isControlled) setUncontrolledView(nextView);
        onViewChange?.(nextView);
    };
    const shown = reflections.filter(VIEWS.find((v) => v.key === view).keep);
    const box = useRef(null);
    const narrow = useNarrowTable(box);
    const table = fitColumns(HEAD, shown.map((row) => tableRow(row, onOpen, narrow)), narrow ? ['students'] : []);
    return (
        <div ref={box}>
        <Table
            data-testid="reflections-table"
            title="All reflections"
            views={(
                <Tabs appearance="pill" value={view} onValueChange={handleSelectView} aria-label="Which reflections">
                    {VIEWS.map((v) => <Tabs.Tab key={v.key} value={v.key}>{v.label}</Tabs.Tab>)}
                </Tabs>
            )}
        >
            <DynamicTable
                label="Reflections, owed first"
                isEndFrozen
                head={table.head}
                rows={table.rows}
                defaultSortKey="status"
                defaultSortOrder="ascending"
                sortKey={sort && (sort.key ?? null)}
                sortOrder={sort?.sortOrder}
                onSort={onSortChange}
                rowsPerPage={25}
                page={page}
                onPageChange={onPageChange}
                emptyView={<EmptyState spacing="compact" header="All done" description="No reflections to write right now." />}
            />
        </Table>
        </div>
    );
};

ReflectionsTable.propTypes = {
    /** The sessions to display: owed reflections first, then submitted newest first. */
    reflections: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
        owed: PropTypes.oneOf(OWED_KINDS),
        /** The session did not happen and its report is sent. */
        didNotHappen: PropTypes.bool,
        /** The session was missed and its explanation is sent: where the decision stands. */
        missed: PropTypes.oneOf(['pending', 'excused', 'unexcused']),
        due: PropTypes.string,
        escalation: PropTypes.string,
    })).isRequired,
    /** Called when a row or its word is pressed, with the row and what it opens: `write`, `explain-absence` or `view`. */
    onOpen: PropTypes.func,
    /** Which view is selected: 'all', 'to-write', or 'submitted'. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called when the selected view changes. */
    onViewChange: PropTypes.func,
    /** The sorted column and its order, when the page owns them. Left out, the list starts owed first and holds its own. */
    sort: PropTypes.shape({ key: PropTypes.string, sortOrder: PropTypes.oneOf(['ascending', 'descending', 'none']) }),
    /** Called with `{ key, sortOrder }` when a column head is pressed. */
    onSortChange: PropTypes.func,
    /** The page the list is on, when the page owns it. */
    page: PropTypes.number,
    /** Called with the page the pager asks for. */
    onPageChange: PropTypes.func,
};

export { ReflectionsTable };
export default ReflectionsTable;
