import React from 'react';
import PropTypes from 'prop-types';

import { Button, EmptyState, Illustration, Skeleton } from '@/components';

const ROWS = 6;
// A cell hugs what it holds, so a share of its width would draw nothing.
const WIDTHS = ['calc(var(--width-500) * 0.75)', 'calc(var(--width-500) * 0.5)', 'calc(var(--width-500) * 0.625)'];

/** A DynamicTable's `head` and `rows` while its records are on their way: the same columns, nothing to sort yet. */
export const loadingTable = (head) => ({
    head: { ...head, cells: head.cells.map(({ isSortable: _isSortable, ...cell }) => cell) },
    rows: Array.from({ length: ROWS }, (_, row) => ({
        key: `loading-${row}`,
        cells: head.cells.map((cell, column) => ({
            key: `${cell.key}-${row}`,
            content: <Skeleton shape="text" width={WIDTHS[(row + column) % WIDTHS.length]} />,
        })),
    })),
});

/** What a tab of Sessions shows in place of its records when they failed to load. */
export const LoadFailed = ({ what, onRetry }) => (
    <EmptyState
        spacing="compact"
        image={<Illustration scene="couldnt-load" size={160} />}
        header={`${what} didn’t load`}
        description="Changes you saved are kept."
        primaryAction={<Button appearance="primary" iconBefore="arrow-rotate-right" text="Try again" onClick={() => onRetry?.()} />}
    />
);

LoadFailed.propTypes = {
    /** The records, as the start of the sentence: "Escalations". */
    what: PropTypes.string.isRequired,
    /** Called when Try again is pressed. */
    onRetry: PropTypes.func,
};
