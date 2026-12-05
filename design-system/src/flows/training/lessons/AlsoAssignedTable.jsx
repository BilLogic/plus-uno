import React from 'react';
import PropTypes from 'prop-types';

import { AiIcon, Button, DynamicTable, Tile } from '@/components';
import { Table } from '@/templates';

const HEAD = {
    cells: [
        { key: 'lesson', content: 'Lesson', isSortable: true },
        { key: 'details', content: 'Details', isSortable: true, width: 'var(--width-2000)' },
        { key: 'length', content: 'Length', isSortable: true, width: 'var(--width-1000)' },
        { key: 'action', content: 'Action', isLabelHidden: true, align: 'end', width: 'var(--width-1000)' },
    ],
};

/**
 * Also assigned to you: a sortable table paged three rows at a time, listing
 * lessons a supervisor assigned or next in onboarding.
 */
export const AlsoAssignedTable = ({ assigned = [], onStart }) => {
    if (!assigned || assigned.length === 0) return null;

    const isOnboarding = Boolean(assigned[0]?.isOnboarding);
    const title = isOnboarding ? 'Next in onboarding' : 'Also assigned to you';
    const countText = `${assigned.length} ${assigned.length === 1 ? 'lesson' : 'lessons'}`;
    const shouldPage = assigned.length > 3;

    const rows = assigned.map((row) => ({
        key: row.id,
        cells: [
            {
                key: row.title,
                content: (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                        <Tile size={32} icon={row.hasAi ? <AiIcon size={16} /> : 'book'} style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 'var(--type-weight-medium)' }}>{row.title}</span>
                    </div>
                ),
            },
            {
                key: row.details || '',
                content: <span style={{ color: 'var(--ds-text-subtle)' }}>{row.details}</span>,
            },
            {
                key: row.minutes ?? parseInt(row.length, 10) ?? 0,
                content: <span style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>{row.length}</span>,
            },
            {
                content: <Button text="Start" appearance="default" onClick={() => onStart?.(row.id)} />,
            },
        ],
    }));

    return (
        <Table title={title} description={countText}>
            <DynamicTable
                head={HEAD}
                rows={rows}
                rowsPerPage={shouldPage ? 3 : undefined}
                noun={shouldPage ? 'lessons' : undefined}
                label={title}
            />
        </Table>
    );
};

AlsoAssignedTable.propTypes = {
    assigned: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        details: PropTypes.string,
        length: PropTypes.string,
        minutes: PropTypes.number,
        hasAi: PropTypes.bool,
        isOnboarding: PropTypes.bool,
    })),
    onStart: PropTypes.func,
};

export default AlsoAssignedTable;
