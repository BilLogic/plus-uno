import React from 'react';
import PropTypes from 'prop-types';

import { Button, DynamicTable, Tile, Table } from '@/components';
import './AlsoAssignedTable.scss';

// Details, Length and Start hold the width their text needs; the lesson takes the rest.
const HEAD = {
    cells: [
        { key: 'lesson', content: 'Lesson', isSortable: true },
        { key: 'details', content: 'Details', isSortable: true, width: 'calc(var(--width-500) * 2.5)' },
        { key: 'length', content: 'Length', isSortable: true, width: 'calc(var(--width-500) * 1.2)' },
        { key: 'action', content: 'Action', isLabelHidden: true, align: 'end', width: 'var(--width-500)' },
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

    const rows = assigned.map((row) => {
        const parsedLength = parseInt(row.length, 10);
        const sortLength = Number.isFinite(row.minutes)
            ? row.minutes
            : (Number.isFinite(parsedLength) ? parsedLength : 0);

        return {
            key: row.id,
            'data-drill-row': row.id,
            cells: [
                {
                    key: row.title,
                    content: (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            <Tile
                                size={32}
                                icon={row.hasAi ? 'wand-magic-sparkles' : 'book'}
                                label={row.hasAi ? 'AI feedback' : 'Lesson'}
                                style={{ flexShrink: 0 }}
                            />
                            <span style={{ fontWeight: 'var(--type-weight-medium)' }}>{row.title}</span>
                        </div>
                    ),
                },
                {
                    key: row.details || '',
                    content: <span style={{ color: 'var(--ds-text-subtle)' }}>{row.details}</span>,
                },
                {
                    key: sortLength,
                    content: <span style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>{row.length}</span>,
                },
                {
                    key: 'action',
                    content: (
                        <Button
                            text="Start"
                            appearance="default"
                            onClick={() => onStart?.(row.id)}
                        />
                    ),
                },
            ],
        };
    });

    return (
        <Table className="plus-also-assigned" title={title} description={countText}>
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
