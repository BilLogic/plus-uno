import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useDisabled } from '@/lib/disabled';
import { ScrollRegion } from '@/lib/ScrollRegion';
import { cellGrid } from './cellGridBehavior';
import './CellGrid.scss';

const EMPTY = [];

const Cell = ({ row, col, cellProps, children }) => usePart(
    cellGrid,
    'cell',
    { id: `${row}:${col}`, row, col },
    { ...cellProps, children, render: <td /> },
);

Cell.propTypes = {
    row: PropTypes.number.isRequired,
    col: PropTypes.number.isRequired,
    cellProps: PropTypes.object.isRequired,
    children: PropTypes.node,
};

/**
 * CellGrid: a small spreadsheet for typing or pasting many values at once.
 */
const CellGrid = ({
    label,
    columns,
    rowLabels = EMPTY,
    cornerLabel,
    value,
    defaultValue,
    onValueChange,
    readOnly = false,
    disabled: disabledProp = false,
    className = '',
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const blank = () => rowLabels.map(() => columns.map(() => ''));
    const [ownValue, setOwnValue] = useState(() => defaultValue ?? blank());
    const controlled = value !== undefined;
    const current = controlled ? value : ownValue;
    const [editing, setEditing] = useState(null);
    // Which edit is still open. Leaving the input fires its blur, which must not commit twice or after Escape.
    const open = useRef(false);
    // The values before each change, for Control or Command+Z.
    const past = useRef([]);
    const latest = useRef(current);
    latest.current = current;

    const handle = usePrimitive(cellGrid, {
        value: current,
        disabled,
        readOnly,
        onValueChange: (next, details) => {
            onValueChange?.(next, details);
            if (details.canceled) return;
            if (details.reason !== 'undo') past.current = [...past.current.slice(-49), latest.current];
            latest.current = next;
            if (!controlled) setOwnValue(next);
        },
    });
    const { api } = handle;

    const inputRef = useRef(null);
    const editingCell = editing && `${editing.row}:${editing.col}`;
    useEffect(() => {
        const input = inputRef.current;
        if (!input) return;
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
    }, [editingCell]);

    const edit = (row, col, draft) => {
        if (disabled || readOnly) return;
        open.current = true;
        setEditing({ row, col, draft: draft ?? current[row][col] });
    };

    const commit = (move) => {
        if (!open.current) return;
        open.current = false;
        const { row, col, draft } = editing;
        setEditing(null);
        api.write(row, col, draft);
        if (move) {
            api.grid.focus({
                row: Math.min(Math.max(row + move[0], 0), current.length - 1),
                col: Math.min(Math.max(col + move[1], 0), columns.length - 1),
            });
        }
    };

    const onInputKeyDown = (event) => {
        if (event.nativeEvent.isComposing) return;
        const moves = { Enter: [event.shiftKey ? -1 : 1, 0], Tab: [0, event.shiftKey ? -1 : 1] };
        if (moves[event.key]) {
            event.preventDefault();
            commit(moves[event.key]);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            const { row, col } = editing;
            open.current = false;
            setEditing(null);
            api.grid.focus({ row, col });
        }
    };

    const onCellKeyDown = (row, col) => (event) => {
        // Keys typed in the cell's input are the input's.
        if (event.target !== event.currentTarget || disabled) return;
        const command = event.metaKey || event.ctrlKey;
        if (event.key === 'Enter' || event.key === 'F2') {
            event.preventDefault();
            edit(row, col);
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            api.clear();
        } else if (command && event.key.toLowerCase() === 'z') {
            event.preventDefault();
            const before = past.current.pop();
            if (before) api.restore(before);
        } else if (api.range.keydown(event.nativeEvent)) {
            // Moving or selecting.
        } else if (event.key.length === 1 && !command && !event.altKey) {
            event.preventDefault();
            edit(row, col, event.key);
        }
    };

    const onCopy = (event) => {
        if (editing) return;
        const text = api.copy();
        if (!text) return;
        event.preventDefault();
        event.clipboardData.setData('text/plain', text);
    };

    const onCut = (event) => {
        if (editing) return;
        onCopy(event);
        api.clear();
    };

    const onPaste = (event) => {
        if (editing) return;
        const text = event.clipboardData.getData('text/plain');
        if (!text) return;
        event.preventDefault();
        api.paste(text);
    };

    const hasRowLabels = rowLabels.length > 0;
    const table = usePart(handle, 'root', {}, {
        ref: groupRef,
        render: <table />,
        role: 'grid',
        className: 'plus-cell-grid__table',
        'aria-label': label,
        'aria-multiselectable': 'true',
        'aria-readonly': readOnly ? 'true' : undefined,
        'aria-disabled': disabled ? 'true' : undefined,
        onCopy,
        onCut,
        onPaste,
        children: (
            <>
                <thead>
                    <tr>
                        {hasRowLabels && (cornerLabel ? <th scope="col">{cornerLabel}</th> : <td aria-hidden="true" />)}
                        {columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {current.map((cells, row) => (
                        <tr key={rowLabels[row] ?? row}>
                            {hasRowLabels && <th scope="row">{rowLabels[row]}</th>}
                            {columns.map((column, col) => {
                                const isEditing = editing?.row === row && editing.col === col;
                                return (
                                    <Cell
                                        key={column.key}
                                        row={row}
                                        col={col}
                                        cellProps={{
                                            role: 'gridcell',
                                            onKeyDown: onCellKeyDown(row, col),
                                            onPointerDown: (event) => {
                                                if (isEditing || disabled || event.button !== 0) return;
                                                api.range.pointerdown(event.nativeEvent, { row, col });
                                            },
                                            onDoubleClick: () => edit(row, col),
                                            // Tab brings focus in without a press or an arrow; that cell is the active one.
                                            onFocus: (event) => {
                                                if (event.target !== event.currentTarget || disabled) return;
                                                if (!api.grid.isActive(handle.instance.get(), { row, col })) api.grid.focus({ row, col });
                                            },
                                        }}
                                    >
                                        {/* The text stays under the input, so typing never resizes the column. */}
                                        <span className="plus-cell-grid__text">{cells[col]}</span>
                                        {isEditing && (
                                            <input
                                                ref={inputRef}
                                                className="plus-cell-grid__input"
                                                aria-label={`${column.label}, ${rowLabels[row] ?? `row ${row + 1}`}`}
                                                value={editing.draft}
                                                onChange={(event) => setEditing({ row, col, draft: event.target.value })}
                                                onKeyDown={onInputKeyDown}
                                                onBlur={() => commit()}
                                            />
                                        )}
                                    </Cell>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </>
        ),
    });

    return (
        <ScrollRegion
            className={['plus-cell-grid', className].filter(Boolean).join(' ')}
            scrollingProps={{ role: 'group', 'aria-label': `${label}, scrolls` }}
            {...props}
        >
            {table}
        </ScrollRegion>
    );
};

CellGrid.propTypes = {
    /** Accessible name of the grid. */
    label: PropTypes.string.isRequired,
    /** The columns, left to right. */
    columns: PropTypes.arrayOf(PropTypes.shape({
        /** Unique key of the column. */
        key: PropTypes.string.isRequired,
        /** Text of the column header. */
        label: PropTypes.string.isRequired,
    })).isRequired,
    /** One name per row, shown as the row header. */
    rowLabels: PropTypes.arrayOf(PropTypes.string),
    /** Heading over the row names. Without it the corner is an empty cell. Needs `rowLabels`. */
    cornerLabel: PropTypes.string,
    /** Controlled cells: one array per row, with one string per column. */
    value: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string)),
    /** First cells when uncontrolled. Defaults to an empty row per row label. */
    defaultValue: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string)),
    /** Called with `(value, details)` when cells are typed, pasted or cleared. */
    onValueChange: PropTypes.func,
    /** Cells can be selected and copied, not changed. */
    readOnly: PropTypes.bool,
    /** Nothing can be selected or changed. */
    disabled: PropTypes.bool,
    /** Additional class name on the wrapper. */
    className: PropTypes.string,
};

export default CellGrid;
