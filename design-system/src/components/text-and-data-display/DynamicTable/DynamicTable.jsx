import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import EmptyState from '@/components/messaging/EmptyState';
import Pagination from '@/components/navigation/Pagination';
import Select from '@/components/forms-and-inputs/Select';
import Spinner from '@/components/loading/Spinner';
import Checkbox from '@/components/forms-and-inputs/Checkbox';
import VisuallyHidden from '@/components/text-and-data-display/VisuallyHidden';
import HeadCell from '../Table/HeadCell';
import TableBulkActions from '../Table/TableBulkActions';
import { TableCell, TableRow, TableFooter, TableShell } from '../Table/TableParts';
import '../Table/Table.scss';
import '../Table/DynamicTreeTable.scss';

const classes = (...names) => names.filter(Boolean).join(' ');

const STATES = ['default', 'empty', 'no results', 'loading', 'refreshing', 'error'];

const DEFAULT_MESSAGES = {
    empty: 'Nothing here yet',
    'no results': 'No results. Try other filters.',
    error: 'Couldn’t load the rows. Try again.',
};

/** A cell's sort value: its `key`, else its content when that is plain text or a number. */
const sortValue = (cell) => {
    if (!cell) return '';
    if (cell.key !== undefined) return cell.key;
    return typeof cell.content === 'string' || typeof cell.content === 'number' ? cell.content : '';
};

const compare = (a, b) => {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
};

/** The rows ordered by the column whose head cell has `sortKey`. A stable sort, so ties keep their order. */
export const sortRows = (head, rows, sortKey, sortOrder) => {
    if (!sortKey || sortOrder === 'none' || !sortOrder) return rows;
    const column = head.cells.findIndex((cell) => cell.key === sortKey);
    if (column < 0) return rows;
    const direction = sortOrder === 'descending' ? -1 : 1;
    return rows
        .map((row, index) => ({ row, index }))
        .sort((x, y) => compare(sortValue(x.row.cells[column]), sortValue(y.row.cells[column])) * direction || x.index - y.index)
        .map(({ row }) => row);
};

/** Which state the body draws, from what the table was given. */
const deriveState = (state, isLoading, rowCount) => {
    if (state && STATES.includes(state)) return state;
    if (isLoading) return rowCount > 0 ? 'refreshing' : 'loading';
    return rowCount > 0 ? 'default' : 'empty';
};

/** Whether the window is under the 768 desktop floor, where the footer drops its range. */
const NARROW_QUERY = '(max-width: 767.98px)';
const useNarrow = () => {
    const [narrow, setNarrow] = useState(() => (
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        && window.matchMedia(NARROW_QUERY).matches
    ));
    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined;
        const query = window.matchMedia(NARROW_QUERY);
        const update = () => setNarrow(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    return narrow;
};

/**
 * Dynamic table. A table people sort, page or act on, built on the
 * table shell: its `footer` and `emptyState` slots,
 * sortable `HeadCell`s in the head row and the shared `TableRow` and
 * `TableCell` parts in the body.
 *
 * - **Data.** `head` is one object, `{ cells }`, never a list:
 *   `head={{ cells: [...] }}`, with one `{ key, content, isSortable, width, minWidth, align }`
 *   cell per column. `rows` is `{ key, cells, onClick }` with one `{ key, content }`
 *   per column. A column sorts by its cells' `key`.
 * - **Hidden header.** `isLabelHidden` on a head cell keeps its `content` as
 *   the column's header for assistive technology and draws nothing, for a
 *   column of row buttons. The cell keeps its width. A sortable column stays
 *   operable: its sort arrow shows and the button is named by the hidden text.
 * - **Stateful or stateless.** Left alone it holds its own sort and page,
 *   seeded by `defaultSortKey`, `defaultSortOrder` and `defaultPage`. Pass
 *   `sortKey` and `sortOrder`, or `page`, and the page owns that state: the
 *   table reports a press through `onSort` or `onSetPage` and draws only what
 *   it is given. With `totalRows`, `rows` is already the current page (paged
 *   on a server) and the footer counts against `totalRows`.
 * - **States.** `default`, `empty`, `no results`, `loading`, `refreshing` and
 *   `error`. `empty` and `no results` replace the whole table (no head row,
 *   footer or pagination) with `EmptyState`; `loading` and `error` keep the
 *   head row and swap the body for one message row; `refreshing` keeps the rows
 *   at the loading opacity under a spinner. `isLoading` and an empty `rows`
 *   choose the state on their own; `state` names one outright (`no results`
 *   and `error` are only ever named).
 * - **Selection.** `isSelectable` adds a checkbox column as wide as the row
 *   is tall: "Select row N" on each row, "Select all rows" in the head, which
 *   is checked when every row on the page is selected and mixed when only
 *   some are. A selected row carries `aria-selected` and the selected fill.
 *   The keys come back through `onSelectionChange`; pass `selectedRowKeys`
 *   to own them.
 * - **Bulk bar.** While rows are selected, the head row becomes the bulk bar:
 *   select-all stays in its cell, and one cell across the columns says
 *   "N selected" and holds `bulkActions` at the start. The labels cross-fade
 *   in place and the row keeps its height. There is no Clear: the checkboxes
 *   clear the selection, and the head row comes back when none are left.
 * - **Sticky header and frozen column.** `stickyHeader` pins the head row
 *   inside the table's own scroll region, bounded by `maxHeight`. `isFrozen`
 *   pins the first column (with the checkboxes, the title column beside
 *   them) on an opaque surface, with a stronger divider and the overflow
 *   shadow only while the table is scrolled sideways.
 * - **Width.** Under the content minimum the table scrolls sideways instead of
 *   squeezing. The first column fills the room from a minimum width and the
 *   rest size to their content: text that truncates stops at a cap and ends
 *   in an ellipsis; wrapping cells, head labels, tags and buttons are not
 *   capped. A head cell's `width` turns this off; `isFixedSize` holds every
 *   column to its set width. Put the main text column first: it takes the room.
 *   With set widths the table is never narrower than its columns add up to
 *   (a column with no `width` counts its `minWidth`, or the shared minimum):
 *   under that it scrolls sideways.
 */
const DynamicTable = ({
    head,
    rows = [],
    caption,
    label,
    rowsPerPage,
    rowsPerPageOptions,
    onRowsPerPageChange,
    noun,
    page: pageProp,
    defaultPage = 1,
    onSetPage,
    totalRows,
    sortKey: sortKeyProp,
    sortOrder: sortOrderProp,
    defaultSortKey,
    defaultSortOrder = 'ascending',
    onSort,
    isLoading = false,
    state,
    emptyView,
    noResultsView,
    errorView,
    highlightedRowIndex,
    isFixedSize = false,
    verticalLines = false,
    wrap = false,
    size = 40,
    isSelectable = false,
    selectedRowKeys: selectedProp,
    defaultSelectedRowKeys = [],
    onSelectionChange,
    bulkActions = [],
    stickyHeader = false,
    maxHeight,
    isFrozen = false,
    className = '',
    testId,
    ...props
}) => {
    // The key and the order are each the page's once it passes them, and the table's until then.
    const keyControlled = sortKeyProp !== undefined;
    const orderControlled = sortOrderProp !== undefined;
    const [ownSort, setOwnSort] = useState({ key: defaultSortKey, order: defaultSortKey ? defaultSortOrder : 'none' });
    const sortKey = keyControlled ? sortKeyProp : ownSort.key;
    const sortOrder = orderControlled ? sortOrderProp : ownSort.order;

    const pageControlled = pageProp !== undefined;
    const [ownPage, setOwnPage] = useState(defaultPage);
    const page = pageControlled ? pageProp : ownPage;

    const serverPaged = totalRows !== undefined;
    const sorted = useMemo(
        () => (serverPaged ? rows : sortRows(head, rows, sortKey, sortOrder)),
        [head, rows, sortKey, sortOrder, serverPaged]
    );

    const total = serverPaged ? totalRows : sorted.length;
    const pages = rowsPerPage ? Math.max(1, Math.ceil(total / rowsPerPage)) : 1;
    const currentPage = Math.min(Math.max(1, page), pages);
    const start = rowsPerPage ? (currentPage - 1) * rowsPerPage : 0;
    const visible = rowsPerPage && !serverPaged ? sorted.slice(start, start + rowsPerPage) : sorted;

    const rowKey = (row, index) => (row.key !== undefined ? row.key : index);
    const selectionControlled = selectedProp !== undefined;
    const [ownSelection, setOwnSelection] = useState(defaultSelectedRowKeys);
    const selected = selectionControlled ? selectedProp : ownSelection;
    const isSelected = (key) => selected.includes(key);
    const visibleKeys = visible.map((row, index) => rowKey(row, start + index));
    const selectedOnPage = visibleKeys.filter(isSelected).length;
    const allOnPage = visibleKeys.length > 0 && selectedOnPage === visibleKeys.length;

    const setSelection = (next) => {
        if (!selectionControlled) setOwnSelection(next);
        if (onSelectionChange) onSelectionChange(next);
    };
    const toggleRow = (key) => setSelection(
        isSelected(key) ? selected.filter((k) => k !== key) : [...selected, key]
    );
    const toggleAll = () => setSelection(
        allOnPage
            ? selected.filter((k) => !visibleKeys.includes(k))
            : [...selected, ...visibleKeys.filter((k) => !isSelected(k))]
    );

    // While rows are selected the head row is the bulk bar. Once it has been,
    // the column heads fade back in when it goes, as the bar faded in.
    const showsBulkBar = isSelectable && selected.length > 0;
    const [hasShownBulkBar, setHasShownBulkBar] = useState(false);
    if (showsBulkBar && !hasShownBulkBar) setHasShownBulkBar(true);

    // A header on several lines makes the head row taller than a row. The bar
    // takes that height, so the row does not shrink when it swaps in.
    const headRowRef = useRef(null);
    const headRowHeight = useRef(0);
    useLayoutEffect(() => {
        if (!showsBulkBar && headRowRef.current) headRowHeight.current = headRowRef.current.offsetHeight;
    });

    const highlighted = [].concat(highlightedRowIndex ?? []);

    const bodyState = deriveState(state, isLoading, rows.length);
    const isEmptyState = bodyState === 'empty' || bodyState === 'no results';
    const showsBodyMessage = bodyState === 'loading' || bodyState === 'error';
    const showsMessage = isEmptyState || showsBodyMessage;

    const handleSort = (key) => (order) => {
        if (!keyControlled || !orderControlled) setOwnSort({ key, order });
        if (onSort) onSort({ key, sortOrder: order });
    };

    const handlePage = (next) => {
        if (!pageControlled) setOwnPage(next);
        if (onSetPage) onSetPage(next);
    };

    const toEmptyState = (view, fallback) => {
        const content = view ?? fallback;
        return React.isValidElement(content)
            ? content
            : <EmptyState spacing="compact" header={content} />;
    };

    const emptyStateNode = isEmptyState
        ? (bodyState === 'empty'
            ? toEmptyState(emptyView, DEFAULT_MESSAGES.empty)
            : toEmptyState(noResultsView, DEFAULT_MESSAGES['no results']))
        : null;

    const bodyMessage = showsBodyMessage ? {
        error: errorView ?? DEFAULT_MESSAGES.error,
        // The words carry the state; the spinner beside them is not read twice.
        loading: <><span aria-hidden="true"><Spinner size={24} /></span><span>Loading rows</span></>,
    }[bodyState] : null;

    const narrow = useNarrow();
    const rangeText = `${total === 0 ? 0 : start + 1}–${Math.min(start + rowsPerPage, total)} of ${total}${noun ? ` ${noun}` : ''}`;
    // One page shows the count alone: a pager that does nothing is not drawn.
    const pageSizeSelect = rowsPerPageOptions && onRowsPerPageChange ? (
        <Select
            spacing="compact"
            isSearchable={false}
            aria-label="Rows per page"
            value={rowsPerPage}
            options={rowsPerPageOptions.map((size) => ({ value: size, label: `${size} / page` }))}
            onValueChange={(next) => onRowsPerPageChange(Number(next))}
        />
    ) : null;
    const footer = rowsPerPage && !showsMessage ? (
        <TableFooter range={narrow ? null : rangeText}>
            {pageSizeSelect}
            {pages > 1 && (
                <Pagination
                    currentPage={currentPage}
                    totalPages={pages}
                    onPageChange={handlePage}
                    navigator={narrow ? 'text' : 'icon'}
                    // Two tables on a page need two pager landmarks with different names.
                    label={label ? `${label} pages` : undefined}
                />
            )}
        </TableFooter>
    ) : null;

    const anyWidth = head.cells.some((cell) => cell.width);
    // With no width set, every column after the first sizes to its content,
    // and the first fills the rest from its minimum.
    const sizesToContent = !isFixedSize && !anyWidth;
    const fits = (index) => sizesToContent && index > 0;
    const columnClass = (index) => sizesToContent && (index > 0 ? 'plus-dynamic-table-col--fit' : 'plus-dynamic-table-col--fill');
    const columnCount = head.cells.length + (isSelectable ? 1 : 0);

    const tableMinWidth = useMemo(() => {
        if (!anyWidth) return undefined;
        const parts = [
            ...(isSelectable ? ['var(--plus-table-row-height)'] : []),
            ...head.cells.map((cell) => cell.width || cell.minWidth || 'var(--table-fill-cell-min-width)'),
        ];
        return `max(var(--content-min-width), calc(${parts.join(' + ')}))`;
    }, [anyWidth, head.cells, isSelectable]);

    const headCells = head.cells.map((cell, index) => (
        <HeadCell
            key={cell.key ?? index}
            label={typeof cell.content === 'string' ? cell.content : String(cell.key ?? '')}
            icon={cell.icon}
            isSortable={Boolean(cell.isSortable)}
            sort={cell.isSortable && cell.key === sortKey ? sortOrder : 'none'}
            onSort={cell.isSortable ? handleSort(cell.key) : undefined}
            align={cell.align}
            width={cell.width}
            // The column's own floor, so it holds beside other columns with no width.
            style={!cell.width && cell.minWidth ? { minWidth: cell.minWidth } : undefined}
            shouldTruncate={cell.shouldTruncate ?? false}
            // A hidden label is read, not drawn; a type icon or a sort arrow still shows.
            isIconOnlyHeader={Boolean(cell.isLabelHidden)}
            className={classes(columnClass(index))}
        />
    ));

    return (
        <div
            className={classes(
                'plus-dynamic-table',
                wrap && 'plus-dynamic-table--wrap',
                isFrozen && isSelectable && 'plus-dynamic-table--frozen-pair',
                className
            )}
            data-state={bodyState}
            aria-busy={isLoading ? 'true' : undefined}
            data-testid={testId}
            {...props}
        >
            <TableShell
                footer={footer}
                empty={isEmptyState}
                stickyHeader={stickyHeader}
                stickyColumn={isFrozen}
                maxHeight={maxHeight}
                emptyState={emptyStateNode}
                tableProps={{
                    'aria-label': isEmptyState
                        ? (label || (typeof caption === 'string' ? caption : undefined))
                        : (caption ? undefined : label),
                    className: classes(
                        'plus-table',
                        `plus-table-${size}`,
                        'plus-dynamic-table-table',
                        isFixedSize && 'plus-dynamic-table-table--fixed',
                        verticalLines && 'plus-table-vertical-lines'
                    ),
                    style: tableMinWidth ? { '--plus-dynamic-table-min-width': tableMinWidth } : undefined,
                }}
            >
                {caption && <caption className="plus-dynamic-table-caption">{caption}</caption>}
                {/* A set width holds its column here; a column sized by its head is held by the sizer row under the bulk bar. */}
                <colgroup>
                    {isSelectable && <col className="plus-dynamic-table-col--select" />}
                    {head.cells.map((cell, index) => (
                        <col
                            key={cell.key ?? index}
                            className={fits(index) ? 'plus-dynamic-table-col--fit' : undefined}
                            style={cell.width ? { width: cell.width } : undefined}
                        />
                    ))}
                </colgroup>
                <thead>
                    <tr ref={headRowRef} className={classes(showsBulkBar && 'plus-dynamic-table-head--bulk', !showsBulkBar && hasShownBulkBar && 'plus-dynamic-table-head--returned')}>
                        {isSelectable && (
                            <th scope="col" className="plus-table-head-cell plus-table-cell--align-icon plus-dynamic-table-select">
                                <Checkbox
                                    aria-label="Select all rows"
                                    checked={allOnPage}
                                    isIndeterminate={selectedOnPage > 0 && !allOnPage}
                                    disabled={visibleKeys.length === 0}
                                    onCheckedChange={toggleAll}
                                />
                            </th>
                        )}
                        {showsBulkBar ? (
                            <th
                                colSpan={head.cells.length}
                                style={headRowHeight.current ? { height: headRowHeight.current } : undefined}
                                className={classes(
                                    'plus-table-head-cell plus-dynamic-table-bulk',
                                    // A sort button is as tall as the row inside the cell's rule; the bar matches it.
                                    head.cells.some((cell) => cell.isSortable) && 'plus-dynamic-table-bulk--sortable'
                                )}
                            >
                                <TableBulkActions count={selected.length} actions={bulkActions} />
                            </th>
                        ) : headCells}
                    </tr>
                    {showsBulkBar && (
                        // The column heads stay under the bar at no height, so a column sized
                        // by its head keeps its width. The row's styles hide it (visibility),
                        // which also takes its sort buttons out of the tab order.
                        <tr className="plus-dynamic-table-sizer" aria-hidden="true">
                            {isSelectable && <th className="plus-dynamic-table-select" />}
                            {headCells}
                        </tr>
                    )}
                </thead>
                <tbody>
                    {showsBodyMessage ? (
                        <tr className="plus-table-shell-message-row">
                            <td className="plus-table-shell-message" colSpan={columnCount}>
                                <div className="plus-table-shell-message-body">
                                    <span className={classes('plus-dynamic-table-message', `plus-dynamic-table-message--${bodyState.replace(/\s+/g, '-')}`)}>
                                        {bodyMessage}
                                    </span>
                                </div>
                            </td>
                        </tr>
                    ) : visible.map((row, rowIndex) => {
                        const key = rowKey(row, start + rowIndex);
                        const rowSelected = isSelectable && isSelected(key);
                        return (
                            <TableRow
                                key={key}
                                state={rowSelected ? 'selected' : 'rest'}
                                className={classes(
                                    highlighted.includes(start + rowIndex) && 'plus-dynamic-table-row--highlighted'
                                )}
                                onClick={row.onClick}
                                data-drill-row={row['data-drill-row']}
                            >
                                {isSelectable && (
                                    <td
                                        className="plus-table-cell plus-table-cell--align-icon plus-dynamic-table-select"
                                        // A press on the box selects; it does not open the row.
                                        onClick={(event) => event.stopPropagation()}
                                    >
                                        <Checkbox
                                            aria-label={`Select row ${start + rowIndex + 1}`}
                                            checked={rowSelected}
                                            onCheckedChange={() => toggleRow(key)}
                                        />
                                    </td>
                                )}
                                {row.cells.map((cell, cellIndex) => {
                                    const { key, content, className: cellClassName, ...rest } = cell || {};
                                    return (
                                        <TableCell
                                            key={cellIndex}
                                            align={head.cells[cellIndex]?.align}
                                            emphasis={cellIndex === 0 ? 'title' : 'default'}
                                            overflow={wrap ? 'wrap' : 'truncate'}
                                            className={classes(columnClass(cellIndex), cellClassName)}
                                            {...rest}
                                        >
                                            {content}
                                        </TableCell>
                                    );
                                })}
                            </TableRow>
                        );
                    })}
                </tbody>
            </TableShell>
            {isSelectable && (
                // Mounted from the start, so the first selection is announced too.
                <VisuallyHidden role="status">{selected.length > 0 ? `${selected.length} selected` : ''}</VisuallyHidden>
            )}
            {bodyState === 'refreshing' && (
                <div className="plus-dynamic-table-overlay">
                    <Spinner size={24} label="Refreshing rows" />
                </div>
            )}
        </div>
    );
};

const cellAlign = PropTypes.oneOf(['text', 'number', 'icon']);

DynamicTable.propTypes = {
    /** The head row: one object, `{ cells }`, never a list, with one cell per column (`head={{ cells: [...] }}`). `key` names the column for sorting; `isLabelHidden` keeps `content` as the column's header for assistive technology without drawing it. */
    head: PropTypes.shape({
        cells: PropTypes.arrayOf(PropTypes.shape({
            key: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
            content: PropTypes.string,
            isSortable: PropTypes.bool,
            /** The column's width, as a CSS length. */
            width: PropTypes.string,
            /** For a column with no `width`, in a table where other columns set one: the least room its content needs, as a CSS length. It raises the table's minimum width, so the table scrolls sideways before the column gets narrower. */
            minWidth: PropTypes.string,
            align: cellAlign,
            icon: PropTypes.string,
            shouldTruncate: PropTypes.bool,
            isLabelHidden: PropTypes.bool,
        })).isRequired,
    }).isRequired,
    /** One `{ key, cells, onClick }` per row; each cell `{ key, content }` plus any `TableCell` prop. A column sorts by its cells' `key`. */
    rows: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        cells: PropTypes.arrayOf(PropTypes.object).isRequired,
        onClick: PropTypes.func,
        /** Marks the row a Drill grows from. */
        'data-drill-row': PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    })),
    /** A visible caption that names the table. */
    caption: PropTypes.node,
    /** The table's accessible name when there is no caption. */
    label: PropTypes.string,
    /** Rows per page; leave it out and the table does not page. */
    rowsPerPage: PropTypes.number,
    /** Page sizes offered in the footer's "25 / page" Select; with `onRowsPerPageChange`. */
    rowsPerPageOptions: PropTypes.arrayOf(PropTypes.number),
    /** Called with the chosen page size. */
    onRowsPerPageChange: PropTypes.func,
    /** The table's noun in the footer range, "1–25 of 140 sessions". */
    noun: PropTypes.string,
    /** The current page, owned by the page (stateless). */
    page: PropTypes.number,
    /** The first page when the table holds its own page. */
    defaultPage: PropTypes.number,
    /** Called with the page the pager asks for. */
    onSetPage: PropTypes.func,
    /** The full count when `rows` is already one page, paged on a server. */
    totalRows: PropTypes.number,
    /** The sorted column's key, owned by the page (stateless). */
    sortKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The sort direction, owned by the page. */
    sortOrder: PropTypes.oneOf(['ascending', 'descending', 'none']),
    /** The column the table starts sorted by when it holds its own sort. */
    defaultSortKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The direction the table starts sorted in when it holds its own sort. */
    defaultSortOrder: PropTypes.oneOf(['ascending', 'descending']),
    /** Called with `{ key, sortOrder }` when a head cell asks for a sort. */
    onSort: PropTypes.func,
    /** Rows are on their way: `loading` with no rows, `refreshing` over them. */
    isLoading: PropTypes.bool,
    /** Names the body's state outright. */
    state: PropTypes.oneOf(STATES),
    /** The `EmptyState` (or heading text) rendered in place of the table for the `empty` state. */
    emptyView: PropTypes.node,
    /** The `EmptyState` (or heading text) rendered in place of the table for the `no results` state. */
    noResultsView: PropTypes.node,
    /** The message for the `error` state. */
    errorView: PropTypes.node,
    /** The index (across every page) of the row to highlight, or a list of them. */
    highlightedRowIndex: PropTypes.oneOfType([PropTypes.number, PropTypes.arrayOf(PropTypes.number)]),
    /** Hold every column to its head cell's `width`. */
    isFixedSize: PropTypes.bool,
    /** Rules between the columns. */
    verticalLines: PropTypes.bool,
    /** Every cell wraps instead of truncating. */
    wrap: PropTypes.bool,
    /** Row height: 32, 40 or 48. */
    size: PropTypes.oneOf([32, 40, 48]),
    /** A checkbox column with select-all in the head. */
    isSelectable: PropTypes.bool,
    /** The selected rows' keys, owned by the page. */
    selectedRowKeys: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
    /** The rows selected at first when the table holds its own selection. */
    defaultSelectedRowKeys: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
    /** Called with every selected key when the selection changes. */
    onSelectionChange: PropTypes.func,
    /** The bulk bar's actions, one `{ label, onClick }` each: the first three show as buttons, the rest in an overflow menu. */
    bulkActions: PropTypes.arrayOf(PropTypes.shape({
        label: PropTypes.string.isRequired,
        onClick: PropTypes.func,
    })),
    /** Pin the head row inside the table's own scroll region; needs `maxHeight`. */
    stickyHeader: PropTypes.bool,
    /** Bound the scroll region's height (px or any CSS length). */
    maxHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** Pin the first column (the title column too, beside the checkboxes). */
    isFrozen: PropTypes.bool,
    /** Extra class names added to the table's wrapper beside the component's own. */
    className: PropTypes.string,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default DynamicTable;
