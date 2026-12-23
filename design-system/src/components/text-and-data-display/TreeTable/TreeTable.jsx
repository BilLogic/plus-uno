import { AnimatePresence, HeightRow } from '@/lib/heightMotion';
import React, { useCallback, useState } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useDisabled } from '@/lib/disabled';
import Spinner from '@/components/progress-and-loading/Spinner';
import HeadCell from '../Table/HeadCell';
import { treeTable } from './treeTableBehavior';
import { TableCell, TableRow, TableMessageRow, TableShell } from '../Table/TableParts';
import Icon from '../../images-and-icons/Icon';
import '../Table/Table.scss';
import '../Table/DynamicTreeTable.scss';
import './TreeTable.scss';

const classes = (...names) => names.filter(Boolean).join(' ');

/** A press on one of these inside a row is the control's own, never the row's. */
const CONTROL = 'a, button, input, select, textarea, [role="button"], [role="checkbox"], [role="switch"], [role="menuitem"]';

/**
 * A row. It takes the `inert` and `aria-hidden` that `HeightRow` clones onto
 * it, and passes them to the `tr`, with the tab stop and the keys. It finds
 * its table by context: a closing row keeps its last props, and an old handle
 * in them would mount the row again and skip its closing motion.
 */
const TreeRow = ({ id, ...props }) => usePart(treeTable, 'row', { id }, { render: <TableRow {...props} /> });

TreeRow.propTypes = {
    id: PropTypes.string.isRequired,
};

/**
 * The rows on screen, in order: each item with its level, its parent and its
 * place among its siblings, and a message row under any expanded parent that
 * is still loading or turned out to have nothing in it.
 */
const flatten = (items, { isExpanded, childrenOf, loading }, level = 0, parentId = null) => items.flatMap((item, index) => {
    const known = childrenOf(item);
    const isParent = Boolean(item.hasChildren) || (known !== undefined && (known.length > 0 || item.children !== undefined));
    const expanded = isParent && isExpanded(item.id);
    const own = { type: 'row', item, level, parentId, posinset: index + 1, setsize: items.length, isParent, expanded };
    if (!expanded) return [own];
    if (loading.has(item.id) || known === undefined) {
        return [own, { type: 'message', id: `${item.id}:loading`, level: level + 1, kind: 'loading' }];
    }
    if (known.length === 0) {
        return [own, { type: 'message', id: `${item.id}:empty`, level: level + 1, kind: 'empty' }];
    }
    return [own, ...flatten(known, { isExpanded, childrenOf, loading }, level + 1, item.id)];
});

/**
 * Tree table. Records that nest: a school, its classes, their students. Each
 * level indents one step and keeps every column, so the nested rows can still
 * be read across. Built on the table shell with `HeadCell`s and the
 * shared `TableRow` and `TableCell` parts.
 *
 * - **Data.** `items` is one `{ id, cells, children, hasChildren, count }`
 *   per row; `cells` is one `{ content }` per column, and `children` nests the
 *   same shape. A row with `hasChildren` and no `children` gets them from
 *   `loadChildren(item)`, which returns them or a promise of them; until they
 *   arrive a loading message row sits under it, and an empty answer leaves an
 *   empty message row.
 * - **Expand and collapse.** The chevron toggles a parent (12 tall in a 24
 *   hit area). `shouldExpandOnClick` lets a press anywhere on the row toggle
 *   it too, but never a press on a control inside the row, so use it only on
 *   rows without controls. `defaultExpanded` seeds the open rows;
 *   `expanded` with `onExpandedChange` hands them to the page.
 * - **Keyboard.** The WAI-ARIA treegrid pattern in row-focus mode, built on
 *   ui-sdk's roving focus (ui-sdk has no treegrid part): the table
 *   is one tab stop; Down and Up move between rows, Home and End to the ends;
 *   Right opens a closed parent, then moves to its first child; Left closes an
 *   open parent, then moves to the parent row; Enter toggles. Every row
 *   carries `aria-level`, `aria-posinset` and `aria-setsize`, and a parent
 *   `aria-expanded`.
 */
const TreeTable = ({
    head,
    items = [],
    label,
    loadChildren,
    shouldExpandOnClick = false,
    expanded: expandedProp,
    defaultExpanded: defaultExpandedIds = [],
    onExpandedChange,
    emptyMessage = 'Nothing in here yet',
    size = 40,
    className = '',
    testId,
    ...props
}) => {
    const controlled = expandedProp !== undefined;
    const [ownExpanded, setOwnExpanded] = useState(defaultExpandedIds);
    const expanded = controlled ? expandedProp : ownExpanded;
    const [loaded, setLoaded] = useState({});
    const [loading, setLoading] = useState(() => new Set());

    const childrenOf = useCallback(
        (item) => (item.children !== undefined ? item.children : loaded[item.id]),
        [loaded]
    );

    const load = (item) => {
        if (item.children !== undefined || loaded[item.id] || loading.has(item.id)) return;
        // With nothing to load from, or a load that fails, the row opens onto its empty message.
        if (!loadChildren) {
            setLoaded((prev) => ({ ...prev, [item.id]: [] }));
            return;
        }
        setLoading((prev) => new Set(prev).add(item.id));
        let pending;
        try {
            pending = Promise.resolve(loadChildren(item));
        } catch (error) {
            pending = Promise.reject(error);
        }
        pending.then((children) => {
            setLoaded((prev) => ({ ...prev, [item.id]: children || [] }));
        }, () => {
            setLoaded((prev) => ({ ...prev, [item.id]: [] }));
        }).finally(() => {
            setLoading((prev) => {
                const next = new Set(prev);
                next.delete(item.id);
                return next;
            });
        });
    };

    const rows = flatten(items, { isExpanded: (id) => expanded.includes(id), childrenOf, loading });
    const treeRows = rows.filter((row) => row.type === 'row');

    // The behavior works in string ids; the page gets its own ids back.
    const idMap = new Map([...treeRows.map((row) => row.item.id), ...expanded].map((id) => [String(id), id]));

    // The page hears the request first; the table keeps its own state unless the page cancels it.
    // A row that opens starts loading its children, whoever opened it.
    const onExpandedRequest = (ids, details) => {
        const next = ids.map((id) => idMap.get(id) ?? id);
        if (onExpandedChange) onExpandedChange(next, details);
        if (details.canceled) return;
        if (!controlled) setOwnExpanded(next);
        treeRows
            .filter((row) => next.includes(row.item.id) && !expanded.includes(row.item.id))
            .forEach((row) => load(row.item));
    };

    const [disabled, groupRef] = useDisabled();
    const handle = usePrimitive(treeTable, {
        disabled,
        expanded: expanded.map(String),
        onExpandedChange: onExpandedRequest,
        rows: treeRows.map((row) => ({
            id: String(row.item.id),
            parentId: row.parentId === null ? null : String(row.parentId),
            isParent: row.isParent,
            expanded: Boolean(row.expanded),
        })),
    });
    const { api } = handle;

    const onRowClick = (row) => (event) => {
        api.roving.remember(String(row.item.id));
        if (!shouldExpandOnClick || !row.isParent) return;
        // Clipped text is a button for the keyboard only: a pointer press on it still expands the row.
        const control = event.target.closest(CONTROL);
        if (control && !control.matches('[data-toggletip="in-place"]')) return;
        api.toggle(String(row.item.id), event.nativeEvent);
    };

    const columnCount = head.cells.length;
    const anyWidth = head.cells.some((cell) => cell.width);
    // With no width set, every column after the first sizes to its content,
    // and the first fills the rest from its minimum.
    const columnClass = (index) => !anyWidth && (index > 0 ? 'plus-dynamic-table-col--fit' : 'plus-dynamic-table-col--fill');

    const renderTable = (rootProps) => {
        const { id: ignoredId, className: rootClass, ...tableAttrs } = rootProps;
        return (
            <TableShell
            // Right and Left open and close rows, so the scroll region needs a stop where they scroll.
            ownTabStop
                tableProps={{
                    ...tableAttrs,
                    role: 'treegrid',
                    'aria-label': label,
                    className: classes(rootClass, 'plus-table', `plus-table-${size}`, 'plus-dynamic-table-table', 'plus-tree-table-table'),
                }}
            >
                <thead>
                    <tr>
                        {head.cells.map((cell, index) => (
                            <HeadCell
                                key={cell.key ?? index}
                                label={cell.content}
                                align={cell.align}
                                width={cell.width}
                                className={classes(columnClass(index))}
                            />
                        ))}
                    </tr>
                </thead>
                <tbody>
                    <AnimatePresence initial={false}>
                    {rows.map((row) => {
                        if (row.type === 'message') {
                            return (
                                <TableMessageRow
                                    key={row.id}
                                    type={row.kind}
                                    colSpan={columnCount}
                                    className="plus-tree-table-message-row"
                                >
                                    <span
                                        className="plus-tree-table-message"
                                        style={{ '--plus-tree-table-level': row.level }}
                                    >
                                        {row.kind === 'loading'
                                            ? <><span aria-hidden="true"><Spinner size={16} /></span><span>Loading</span></>
                                            : emptyMessage}
                                    </span>
                                </TableMessageRow>
                            );
                        }
                        const { item, level } = row;
                        const isLoading = loading.has(item.id);
                        const toggleState = !row.isParent ? 'leaf' : (isLoading ? 'loading' : (row.expanded ? 'expanded' : 'collapsed'));
                        return (
                            <HeightRow key={item.id}><TreeRow
                                id={String(item.id)}
                                className={classes('plus-tree-table-row', level > 0 && 'plus-tree-table-row--motion', shouldExpandOnClick && row.isParent && 'plus-tree-table-row--expands')}
                                aria-level={level + 1}
                                aria-posinset={row.posinset}
                                aria-setsize={row.setsize}
                                aria-expanded={row.isParent ? String(row.expanded) : undefined}
                                aria-busy={isLoading ? 'true' : undefined}
                                onClick={onRowClick(row)}
                            >
                                {item.cells.map((cell, cellIndex) => {
                                    const { content, key, className: cellClassName, ...rest } = cell || {};
                                    if (cellIndex > 0) {
                                        return (
                                            <TableCell
                                                key={cellIndex}
                                                role="gridcell"
                                                align={head.cells[cellIndex]?.align}
                                                className={classes(columnClass(cellIndex), cellClassName)}
                                                {...rest}
                                            >
                                                {content}
                                            </TableCell>
                                        );
                                    }
                                    return (
                                        <TableCell
                                            key={cellIndex}
                                            role="gridcell"
                                            emphasis="title"
                                            className={classes(columnClass(cellIndex), cellClassName)}
                                            {...rest}
                                            elemBefore={(
                                                <>
                                                    <span
                                                        aria-hidden="true"
                                                        className="plus-tree-table-indent"
                                                        style={{ '--plus-tree-table-level': level }}
                                                    />
                                                    <span
                                                        aria-hidden="true"
                                                        className={classes('plus-tree-table-toggle', `plus-tree-table-toggle--${toggleState}`)}
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            api.roving.remember(String(item.id));
                                                            api.toggle(String(item.id), event.nativeEvent);
                                                        }}
                                                    >
                                                        {toggleState === 'loading' && <Spinner size={16} />}
                                                        {(toggleState === 'expanded' || toggleState === 'collapsed') && (
                                                            <Icon name={toggleState === 'expanded' ? 'chevron-down' : 'chevron-right'} size={12} />
                                                        )}
                                                    </span>
                                                </>
                                            )}
                                        >
                                            {content}
                                            {item.count !== undefined && <span className="plus-tree-table-count">{item.count}</span>}
                                        </TableCell>
                                    );
                                })}
                            </TreeRow></HeightRow>
                        );
                    })}
                    </AnimatePresence>
                </tbody>
            </TableShell>
        );
    };

    const table = usePart(handle, 'root', {}, { render: renderTable, ref: groupRef });

    return (
        <div className={classes('plus-tree-table', className)} data-testid={testId} {...props}>
            {table}
        </div>
    );
};

const itemShape = {
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    cells: PropTypes.arrayOf(PropTypes.object).isRequired,
    hasChildren: PropTypes.bool,
    count: PropTypes.node,
};
itemShape.children = PropTypes.arrayOf(PropTypes.shape(itemShape));

TreeTable.propTypes = {
    /** The head row: one object, `{ cells }`, never a list, with one `{ key, content, width, align }` cell per column (`head={{ cells: [...] }}`). */
    head: PropTypes.shape({
        cells: PropTypes.arrayOf(PropTypes.shape({
            key: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
            content: PropTypes.string.isRequired,
            width: PropTypes.string,
            align: PropTypes.oneOf(['text', 'number', 'icon']),
        })).isRequired,
    }).isRequired,
    /** The top-level rows; each `{ id, cells, children, hasChildren, count }`. */
    items: PropTypes.arrayOf(PropTypes.shape(itemShape)),
    /** The treegrid's accessible name. */
    label: PropTypes.string,
    /** Returns a row's children, or a promise of them, the first time it opens. */
    loadChildren: PropTypes.func,
    /** A press anywhere on a parent row toggles it; never a press on a control in the row. */
    shouldExpandOnClick: PropTypes.bool,
    /** The open rows' ids, owned by the page. */
    expanded: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
    /** The rows open at first when the table holds its own expansion. */
    defaultExpanded: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
    /** Called with every open row's id when a row opens or closes. */
    onExpandedChange: PropTypes.func,
    /** The message under an open parent with nothing in it. */
    emptyMessage: PropTypes.node,
    /** Row height: 32, 40 or 48. */
    size: PropTypes.oneOf([32, 40, 48]),
    /** Extra class names added to the table's wrapper beside the component's own. */
    className: PropTypes.string,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default TreeTable;
