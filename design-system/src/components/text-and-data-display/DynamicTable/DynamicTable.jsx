import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';
import EmptyState from '@/components/messaging/EmptyState';
import Pagination from '@/components/navigation/Pagination';
import Select from '@/components/forms-and-inputs/Select';
import Spinner from '@/components/progress-and-loading/Spinner';
import Checkbox from '@/components/forms-and-inputs/Checkbox';
import { changeDetails } from '@/lib/overlay';
import { useDisabled } from '@/lib/disabled';
import { useWindowNarrow } from '@/lib/pageWidth';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import HeadCell from '../Table/HeadCell';
import TableBulkActions from '../Table/TableBulkActions';
import { isFocusNowhere } from '@/lib/personBusy';
import { isRecoveryPending } from '@/lib/focusSuccessor';
import { dynamicTable } from '../Table/tableBehavior';
import { RowLink } from '../Table/RowParts';
import { isRowPress } from '../Table/rowPress';
import { TableCell, TableRow, TableFooter, TableShell } from '../Table/TableParts';
import '../Table/Table.scss';
import '../Table/DynamicTreeTable.scss';

const classes = (...names) => names.filter(Boolean).join(' ');

/**
 * More rows than this on one page and the checkboxes change without their
 * fade: the browser has to start several transitions for every box, and Select
 * all then takes longer than a person waits.
 */
const MAX_FADING_CHECKBOXES = 100;

const STATES = ['default', 'empty', 'no results', 'loading', 'refreshing', 'error'];

const DEFAULT_MESSAGES = {
    empty: 'Nothing here yet',
    'no results': 'No results. Try other filters.',
    error: 'The rows didn’t load. Try again.',
};

/** A column's key as the behavior sees it: a string, the index when the head cell has no key. */
const columnKey = (cell, index) => String(cell.key ?? index);

/** The row's checkbox: one tab stop for all of them, arrows between them. */
const RowCheckbox = ({ handle, rowKey, onCheckedChange, ...props }) => usePart(
    handle,
    'row',
    { id: rowKey },
    { render: <Checkbox onCheckedChange={onCheckedChange} {...props} /> }
);

RowCheckbox.propTypes = {
    handle: PropTypes.object.isRequired,
    rowKey: PropTypes.string.isRequired,
    onCheckedChange: PropTypes.func.isRequired,
};

/** A column's resize handle, on the end edge of its head cell. */
const ResizeHandle = ({ handle, id, label }) => usePart(
    handle,
    'resize',
    { id },
    {
        render: (
            <span
                role="separator"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label={`Resize ${label}`}
                className="plus-table-head-cell-resize"
            />
        ),
    }
);

ResizeHandle.propTypes = {
    handle: PropTypes.object.isRequired,
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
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
    // A column keyed 0 is a column too.
    if (sortKey === undefined || sortKey === null || sortOrder === 'none' || !sortOrder) return rows;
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

/**
 * Dynamic table. A table people sort, page or act on, built on the
 * table shell: its `footer` and `emptyState` slots,
 * sortable `HeadCell`s in the head row and the shared `TableRow` and
 * `TableCell` parts in the body.
 *
 * - **Data.** `head` is one object, `{ cells }`, never a list:
 *   `head={{ cells: [...] }}`, with one `{ key, content, isSortable, width, minWidth, align }`
 *   cell per column. `rows` is `{ key, cells, href, onOpen }` with one `{ key, content }`
 *   per column. A column sorts by its cells' `key`. A head cell's `shortLabel`
 *   is drawn in place of `content`, which stays the full name for the tooltip and screen readers.
 * - **Rows that open.** Give a row an `href`, and `onOpen` to open it in place (and `linkLabel`, which starts with the cell's words, where two rows' first cells read alike):
 *   its first cell's `content` becomes the row's one link, and a press anywhere
 *   on the row is a press on it. An avatar goes in that cell's `elemBefore`. A
 *   row with no `href` does not react to the pointer. What a row asks of the
 *   person is a `RowAction` in the last cell.
 * - **Hidden header.** `isLabelHidden` on a head cell keeps its `content` as
 *   the column's header for assistive technology and draws nothing, for a
 *   column of row actions. The cell keeps its width. A sortable column stays
 *   operable: its sort arrow shows and the button is named by the hidden text.
 * - **Stateful or stateless.** Left alone it holds its own sort and page,
 *   seeded by `defaultSortKey`, `defaultSortOrder` and `defaultPage`. While
 *   `head` leaves the sorted column out, the default sort stands in. Pass
 *   `sortKey` and `sortOrder`, or `page`, and the page owns that state: the
 *   table reports a press through `onSort` or `onPageChange` and draws only what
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
 *   to own them. A choice whose row leaves `rows`, as a search or a filter
 *   hides it, is kept and comes back with the row; until then it isn't counted.
 *   A table that holds its own selection reports only keys in `rows`, again
 *   whenever the rows change which those are. With `selectedRowKeys` the page
 *   gets every key back, hidden ones too, so its actions take only those in its
 *   list, and it drops the key of a record that is gone. With `totalRows`,
 *   `rows` is one page, so every key counts, and clearing Select all clears the
 *   other pages too.
 * - **Select every row.** With `canSelectAllRows` on a table that pages its own
 *   `rows`, checking the whole page adds "Select all N" to the bulk bar, which
 *   picks the rows on every page of the list as a search or filter leaves it.
 *   While they are all selected the button reads "Clear selection", and it and
 *   "Select all rows" clear them all. A server-paged table has no such button,
 *   since it holds one page of keys.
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
 *   capped. A head label stays on one line and its column is never narrower
 *   than the label and sort icon. A head cell's `width` turns this off;
 *   `isFixedSize` and resized columns hold their set widths, and there a head
 *   label ends in an ellipsis with its tooltip. Put the main text column first: it takes the room.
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
    onPageChange: onSetPage,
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
    canSelectAllRows = false,
    selectedRowKeys: selectedProp,
    defaultSelectedRowKeys = [],
    onSelectionChange,
    bulkActions = [],
    stickyHeader = false,
    maxHeight,
    isFrozen = false,
    isEndFrozen = false,
    columnWidths: widthsProp,
    defaultColumnWidths = {},
    onColumnWidthsChange,
    className = '',
    testId,
    ...props
}) => {
    // The key and the order are each the page's once it passes them, and the table's until then.
    const keyControlled = sortKeyProp !== undefined;
    const orderControlled = sortOrderProp !== undefined;
    // A column keyed 0 is a column too.
    const hasDefault = (defaultSortKey ?? '') !== '';
    const [ownSort, setOwnSort] = useState({ key: defaultSortKey, order: hasDefault ? defaultSortOrder : 'none' });
    const askedKey = keyControlled ? sortKeyProp : ownSort.key;
    const askedOrder = orderControlled ? sortOrderProp : ownSort.order;
    // A head can lose the sorted column, as on a narrow screen: the default sort stands in until it returns.
    const lost = askedKey !== undefined && askedKey !== null && !head.cells.some((cell) => cell.key === askedKey);
    const sortKey = lost ? defaultSortKey : askedKey;
    const sortOrder = lost ? (hasDefault ? defaultSortOrder : 'none') : askedOrder;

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
    const askedSelection = selectionControlled ? selectedProp : ownSelection;
    const bodyState = deriveState(state, isLoading, rows.length);
    const isWaiting = isLoading || bodyState === 'loading' || bodyState === 'refreshing';
    // A message in place of the rows hides any that are still passed in, so none of them can be selected or acted on.
    const isEmptyState = bodyState === 'empty' || bodyState === 'no results';
    const showsBodyMessage = bodyState === 'loading' || bodyState === 'error';
    const showsMessage = isEmptyState || showsBodyMessage;
    // A key counts only while its row is in the table. One page of a server's rows can't say which others exist.
    const presentKeys = serverPaged ? null : new Set(showsMessage ? [] : sorted.map(rowKey));
    // While every row is on its way the bar keeps the rows it last had, and its actions wait.
    const awaitsAllRows = isWaiting && (rows.length === 0 || showsMessage);
    const lastPresentKeys = useRef(null);
    const countedKeys = awaitsAllRows ? lastPresentKeys.current ?? presentKeys : presentKeys;
    const isCounted = (key) => !countedKeys || countedKeys.has(key);
    const selected = askedSelection.filter(isCounted);
    const selectedSet = new Set(selected);
    const isSelected = (key) => selectedSet.has(key);
    const visibleKeys = showsMessage ? [] : visible.map((row, index) => rowKey(row, start + index));
    const selectedOnPage = visibleKeys.filter(isSelected).length;
    const allOnPage = visibleKeys.length > 0 && selectedOnPage === visibleKeys.length;
    // Every row of a table that pages itself, so a choice can reach past the page shown.
    const listKeys = canSelectAllRows && isSelectable && !serverPaged && pages > 1 && !showsMessage ? sorted.map(rowKey) : [];
    const allInList = listKeys.length > 0 && listKeys.every(isSelected);

    const widthsControlled = widthsProp !== undefined;
    const [ownWidths, setOwnWidths] = useState(defaultColumnWidths);
    const columnWidths = widthsControlled ? widthsProp : ownWidths;

    // The behavior works in string keys; the page gets its own keys back.
    const keyMap = new Map([...visibleKeys, ...listKeys, ...askedSelection].map((key) => [String(key), key]));
    const originalKey = (key) => keyMap.get(key) ?? key;
    const columns = head.cells.map((cell, index) => ({
        key: columnKey(cell, index),
        label: typeof cell.content === 'string' ? cell.content : String(cell.key ?? ''),
        resizable: Boolean(cell.isResizable),
    }));
    const lastColumn = columns.length - 1;
    const headCellKey = (key) => head.cells.find((cell, index) => columnKey(cell, index) === key)?.key;

    // The page hears each change first; the table keeps its own state unless the page cancels it.
    const reported = useRef(selected);
    const onSelectedChange = (keys, details) => {
        const next = keys.map(originalKey);
        const counted = next.filter(isCounted);
        if (onSelectionChange) onSelectionChange(selectionControlled ? next : counted, details);
        if (selectionControlled || details.canceled) return;
        reported.current = counted;
        setOwnSelection(next);
    };
    const onSortChange = ({ key, order }, details) => {
        const next = { key: headCellKey(key), sortOrder: order };
        if (onSort) onSort(next, details);
        if ((!keyControlled || !orderControlled) && !details.canceled) setOwnSort({ key: next.key, order });
    };
    const onPageChange = (next, details) => {
        if (onSetPage) onSetPage(next, details);
        if (!pageControlled && !details.canceled) setOwnPage(next);
    };
    const onWidthsChange = (next, details) => {
        if (onColumnWidthsChange) onColumnWidthsChange(next, details);
        if (!widthsControlled && !details.canceled) setOwnWidths(next);
    };

    // Said once the count has changed, so it is the count the page kept: a page can trim what was asked for, or select rows itself.
    const selectedCount = isSelectable ? selected.length : 0;
    const lastCount = useRef(selectedCount);
    useEffect(() => {
        if (lastCount.current === selectedCount) return;
        lastCount.current = selectedCount;
        if (selectedCount > 0) announce(`${selectedCount} selected`);
    }, [selectedCount]);

    const [disabled, groupRef] = useDisabled();
    const handle = usePrimitive(dynamicTable, {
        disabled,
        selectable: isSelectable,
        rowKeys: visibleKeys.map(String),
        selected: askedSelection.map(String),
        onSelectedChange,
        sort: { key: sortKey === undefined || sortKey === null ? null : String(sortKey), order: sortOrder },
        onSortChange,
        page: currentPage,
        pages,
        onPageChange,
        sortableKeys: columns.filter((column, index) => head.cells[index].isSortable).map((column) => column.key),
        columns,
        columnWidths,
        onColumnWidthsChange: onWidthsChange,
        bodyState,
    });
    const { api } = handle;
    // Rows a search or filter hides keep their choice either way.
    const selectList = (event) => api.addRows(listKeys.map(String), { event });
    const clearList = (event) => api.removeRows(listKeys.map(String), { event });
    let allRowsAction = null;
    if (allInList) allRowsAction = { label: 'Clear selection', onClick: (event) => clearList(event.nativeEvent) };
    else if (listKeys.length > 0 && allOnPage) allRowsAction = { label: `Select all ${total}`, onClick: (event) => selectList(event.nativeEvent) };

    // The page hears which choices count when the rows, not a press, change that.
    useEffect(() => {
        if (!awaitsAllRows) lastPresentKeys.current = presentKeys;
        if (!isSelectable || selectionControlled) return;
        const before = reported.current;
        if (before.length === selected.length && before.every((key, index) => key === selected[index])) return;
        reported.current = selected;
        onSelectionChange?.(selected, changeDetails('rows-change'));
    });

    // A resizable column shows its width from the start, so measure once it is drawn.
    const anyResizable = columns.slice(0, -1).some((column) => column.resizable);
    useLayoutEffect(() => {
        if (anyResizable) api.measure();
    }, [anyResizable, api]);

    // While rows are selected the head row is the bulk bar. Once it has been,
    // the column heads fade back in when it goes, as the bar faded in.
    const showsBulkBar = isSelectable && selected.length > 0;
    // A page of a server's rows that failed to load still counts choices on other pages, so Select all clears them.
    const clearsOtherPages = serverPaged && !isWaiting && visibleKeys.length === 0 && selected.length > 0;
    // Once it has, it takes no more presses but keeps focus until the person moves on.
    const [holdsFocus, setHoldsFocus] = useState(false);
    const [hasShownBulkBar, setHasShownBulkBar] = useState(false);
    if (showsBulkBar && !hasShownBulkBar) setHasShownBulkBar(true);

    // The sort buttons and the bar replace each other. Whoever stood on one, or in the bar's
    // menu, goes on to Select all, which is there either way. A row that takes focus wins.
    const headRef = useRef(null);
    const drawnBar = useRef(showsBulkBar);
    const headHadFocus = useRef(false);
    if (drawnBar.current !== showsBulkBar && typeof document !== 'undefined') {
        // Read while drawing: once drawn, what held focus is gone.
        const active = document.activeElement;
        headHadFocus.current = Boolean(headRef.current?.contains(active) || active?.closest('[role="menu"]'));
    }
    useLayoutEffect(() => {
        drawnBar.current = showsBulkBar;
        if (!headHadFocus.current) return;
        headHadFocus.current = false;
        // If a row went, the rows' own recovery goes first. It runs on a timer,
        // which a busy machine can fire after two frames, so wait for it too.
        const takeOver = () => {
            if (isRecoveryPending()) requestAnimationFrame(takeOver);
            else if (isFocusNowhere()) headRef.current?.querySelector('[aria-label="Select all rows"]')?.focus({ preventScroll: true });
        };
        requestAnimationFrame(() => requestAnimationFrame(takeOver));
    }, [showsBulkBar]);

    const highlighted = [].concat(highlightedRowIndex ?? []);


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

    const narrow = useWindowNarrow();
    const pinsEnd = isEndFrozen && narrow;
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
                    page={currentPage}
                    pageCount={pages}
                    onPageChange={(next) => api.setPage(next, 'item-press')}
                    // Two tables on a page need two pager landmarks with different names.
                    label={label ? `${label} pages` : undefined}
                />
            )}
        </TableFooter>
    ) : null;

    const anyWidth = head.cells.some((cell) => cell.width);
    // With no width set, every column after the first sizes to its content,
    // and the first fills the rest from its minimum.
    const baseSizesToContent = !isFixedSize && !anyWidth;
    const columnCount = head.cells.length + (isSelectable ? 1 : 0);

    const captionPart = usePart(
        handle,
        'label',
        {},
        { render: <caption className="plus-dynamic-table-caption">{caption}</caption> }
    );

    // The table itself is the behavior's root part; it gets the state it draws, so a drag shows as it goes.
    const renderTable = (rootProps, rootState) => {
        const { id: ignoredId, className: rootClass, style: rootStyle, ...tableAttrs } = rootProps;
        const widths = columns.map((column, index) => (index < lastColumn ? api.widthOf(rootState, column.key) : undefined));
        const resized = rootState.draft !== null || Object.keys(rootState.columnWidths ?? {}).length > 0;
        // Resized columns hold their widths: the cells clip to them, so none sizes to its content.
        const sizesToContent = baseSizesToContent && !resized;
        const fits = (index) => sizesToContent && index > 0;
        const columnClass = (index) => sizesToContent && (index > 0 ? 'plus-dynamic-table-col--fit' : 'plus-dynamic-table-col--fill');

        const tableMinWidth = (() => {
            if (resized) {
                const parts = [
                    ...(isSelectable ? ['var(--plus-table-row-height)'] : []),
                    ...widths.slice(0, -1).map((width) => (width === undefined ? 'var(--table-fill-cell-min-width)' : `${width}px`)),
                    head.cells[lastColumn]?.minWidth || 'var(--table-fill-cell-min-width)',
                ];
                return `calc(${parts.join(' + ')})`;
            }
            if (!anyWidth) return undefined;
            const parts = [
                ...(isSelectable ? ['var(--plus-table-row-height)'] : []),
                ...head.cells.map((cell) => cell.width || cell.minWidth || 'var(--table-fill-cell-min-width)'),
            ];
            return `max(var(--content-min-width), calc(${parts.join(' + ')}))`;
        })();

        // The sizer row under the bulk bar sizes the columns but is not drawn, so it gets no handles.
        const renderHeadCells = (withHandles) => head.cells.map((cell, index) => (
            <HeadCell
                key={cell.key ?? index}
                data-column-key={columns[index].key}
                label={columns[index].label}
                shortLabel={cell.shortLabel}
                icon={cell.icon}
                isSortable={Boolean(cell.isSortable)}
                sort={cell.isSortable && cell.key === sortKey ? sortOrder : 'none'}
                onSort={cell.isSortable ? (order) => api.setSort(columns[index].key, order, 'item-press') : undefined}
                align={cell.align}
                width={resized && index < lastColumn ? undefined : cell.width}
                // The column's own floor, so it holds beside other columns with no width.
                style={!cell.width && cell.minWidth && !(resized && index < lastColumn) ? { minWidth: cell.minWidth } : undefined}
                // Fixed layout ignores a label's width, so there the label clips with its tooltip.
                shouldTruncate={Boolean(cell.shouldTruncate) || isFixedSize || resized}
                // A hidden label is read, not drawn; a type icon or a sort arrow still shows.
                isIconOnlyHeader={Boolean(cell.isLabelHidden)}
                disabled={disabled}
                className={classes(columnClass(index))}
                resizeHandle={withHandles && cell.isResizable && index < lastColumn
                    ? <ResizeHandle handle={handle} id={columns[index].key} label={columns[index].label} />
                    : undefined}
            />
        ));
        const headCells = renderHeadCells(true);
        const sizerCells = renderHeadCells(false);

        return (
            <TableShell
                footer={footer}
                empty={isEmptyState}
                hasRowKeys={visible.every((row) => row.key !== undefined)}
                rowStart={start}
                stickyHeader={stickyHeader}
                // Two pinned columns leave a small screen no room between them, so there the last one stays and the first scrolls.
                stickyColumn={isFrozen && !pinsEnd}
                stickyEnd={pinsEnd}
                maxHeight={maxHeight}
                emptyState={emptyStateNode}
                tableProps={{
                    ...tableAttrs,
                    'aria-label': isEmptyState
                        ? (label || (typeof caption === 'string' ? caption : undefined))
                        : (caption ? undefined : label),
                    className: classes(
                        rootClass,
                        'plus-table',
                        `plus-table-${size}`,
                        'plus-dynamic-table-table',
                        isFixedSize && 'plus-dynamic-table-table--fixed',
                        resized && 'plus-dynamic-table-table--resized',
                        verticalLines && 'plus-table-vertical-lines'
                    ),
                    style: { ...rootStyle, ...(tableMinWidth ? { '--plus-dynamic-table-min-width': tableMinWidth } : {}) },
                }}
            >
                {caption && captionPart}
                {/* A set width holds its column here; a column sized by its head is held by the sizer row under the bulk bar. */}
                <colgroup>
                    {isSelectable && <col className="plus-dynamic-table-col--select" />}
                    {head.cells.map((cell, index) => (
                        <col
                            key={cell.key ?? index}
                            className={fits(index) ? 'plus-dynamic-table-col--fit' : undefined}
                            style={resized
                                ? (widths[index] === undefined ? undefined : { width: widths[index] })
                                : (cell.width ? { width: cell.width } : undefined)}
                        />
                    ))}
                </colgroup>
                <thead ref={headRef}>
                    <tr className={classes(showsBulkBar && 'plus-dynamic-table-head--bulk', !showsBulkBar && hasShownBulkBar && 'plus-dynamic-table-head--returned')}>
                        {isSelectable && (
                            <th scope="col" className="plus-table-head-cell plus-table-cell--align-icon plus-dynamic-table-select">
                                <Checkbox
                                    aria-label="Select all rows"
                                    checked={allOnPage}
                                    isIndeterminate={clearsOtherPages || (selectedOnPage > 0 && !allOnPage)}
                                    disabled={visibleKeys.length === 0 && !clearsOtherPages && !holdsFocus}
                                    readOnly={visibleKeys.length === 0 && !clearsOtherPages && holdsFocus}
                                    onBlur={() => setHoldsFocus(false)}
                                    onCheckedChange={(next, details) => {
                                        if (clearsOtherPages) setHoldsFocus(true);
                                        if (allInList) clearList(details?.event);
                                        else (clearsOtherPages || (serverPaged && allOnPage) ? api.clearAll : api.toggleAll)({ event: details?.event });
                                    }}
                                />
                            </th>
                        )}
                        {showsBulkBar ? (
                            <th
                                colSpan={head.cells.length}
                                className={classes(
                                    'plus-table-head-cell plus-dynamic-table-bulk',
                                    // A sort button is as tall as the row inside the cell's rule; the bar matches it.
                                    head.cells.some((cell) => cell.isSortable) && 'plus-dynamic-table-bulk--sortable'
                                )}
                            >
                                <TableBulkActions count={selected.length} allRowsAction={allRowsAction} actions={bulkActions} disabled={awaitsAllRows} />
                            </th>
                        ) : headCells}
                    </tr>
                    {showsBulkBar && (
                        // The column heads stay under the bar at no height, so a column sized
                        // by its head keeps its width. The row's styles hide it (visibility),
                        // which also takes its sort buttons out of the tab order.
                        <tr className="plus-dynamic-table-sizer" aria-hidden="true">
                            {isSelectable && <th className="plus-dynamic-table-select" />}
                            {sizerCells}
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
                                opens={Boolean(row.href)}
                                onClick={row.onClick && ((event) => { if (isRowPress(event)) row.onClick(event); })}
                                data-drill-row={row['data-drill-row']}
                            >
                                {isSelectable && (
                                    <td
                                        className="plus-table-cell plus-table-cell--align-icon plus-dynamic-table-select"
                                        // A press on the box selects; it does not open the row.
                                        onClick={(event) => event.stopPropagation()}
                                    >
                                        <RowCheckbox
                                            handle={handle}
                                            rowKey={String(key)}
                                            aria-label={`Select row ${start + rowIndex + 1}`}
                                            checked={rowSelected}
                                            onCheckedChange={(next, details) => api.toggleRow(String(key), { event: details?.event })}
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
                                            {row.href && cellIndex === 0
                                                ? <RowLink href={row.href} onOpen={row.onOpen} aria-label={row.linkLabel}>{content}</RowLink>
                                                : content}
                                        </TableCell>
                                    );
                                })}
                            </TableRow>
                        );
                    })}
                </tbody>
            </TableShell>
        );
    };

    const table = usePart(handle, 'root', {}, { render: renderTable, ref: groupRef });

    return (
        <div
            className={classes(
                'plus-dynamic-table',
                wrap && 'plus-dynamic-table--wrap',
                isFrozen && isSelectable && 'plus-dynamic-table--frozen-pair',
                isSelectable && visible.length > MAX_FADING_CHECKBOXES && 'plus-dynamic-table--long',
                className
            )}
            data-state={bodyState}
            aria-busy={isLoading ? 'true' : undefined}
            data-testid={testId}
            {...props}
        >
            {table}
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
            /** A shorter label drawn in place of `content`. `content` stays the full name: the accessible name, the resize handle's name and the tooltip. */
            shortLabel: PropTypes.string,
            isSortable: PropTypes.bool,
            /** The column's width, as a CSS length. */
            width: PropTypes.string,
            /** For a column with no `width`, in a table where other columns set one: the least room its content needs, as a CSS length. It raises the table's minimum width, so the table scrolls sideways before the column gets narrower. */
            minWidth: PropTypes.string,
            align: cellAlign,
            icon: PropTypes.string,
            shouldTruncate: PropTypes.bool,
            isLabelHidden: PropTypes.bool,
            /** Draws a handle on the column's end edge that resizes it by pointer or keys. The last column never has one: it takes the room that is left. */
            isResizable: PropTypes.bool,
        })).isRequired,
    }).isRequired,
    /** One `{ key, cells, href, onOpen }` per row; `href` makes the row open, by its first cell's name, and `linkLabel` names the link where two rows' first cells read alike. Each cell `{ key, content }` plus any `TableCell` prop. A column sorts by its cells' `key`. */
    rows: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        cells: PropTypes.arrayOf(PropTypes.object).isRequired,
        /** Where the row goes. The first cell's `content` becomes its link, and the whole row its press area. */
        href: PropTypes.string,
        /** Opens the row in place, in place of following `href`. */
        onOpen: PropTypes.func,
        /** A press on a row with no `href`, and never one on a control in it. It has no keyboard route of its own, so prefer `href` with `onOpen`. */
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
    onPageChange: PropTypes.func,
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
    /** Lets the bulk bar pick the rows on every page, not only the page shown. For a table that pages its own `rows`. */
    canSelectAllRows: PropTypes.bool,
    /** A checkbox column with select-all in the head. */
    isSelectable: PropTypes.bool,
    /** The selected rows' keys, owned by the page. A key whose row is not in `rows` is kept and not counted; drop it when the record is gone. */
    selectedRowKeys: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
    /** The rows selected at first when the table holds its own selection. */
    defaultSelectedRowKeys: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
    /** Called with the selected keys when the selection changes: every key for a page that passes `selectedRowKeys`, only those in `rows` for a table that holds its own. */
    onSelectionChange: PropTypes.func,
    /** The bulk bar's actions, one `{ label, onClick }` each: the first three show as buttons, the rest in an overflow menu. `data-agent-confirm` says what an action does when only a person may run it. */
    bulkActions: PropTypes.arrayOf(PropTypes.shape({
        label: PropTypes.string.isRequired,
        onClick: PropTypes.func,
        'data-agent-confirm': PropTypes.string,
        /** The bar's own button, for code that moves focus back to it. An action folded into "More actions" has none. */
        ref: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
    })),
    /** Pin the head row inside the table's own scroll region; needs `maxHeight`. */
    stickyHeader: PropTypes.bool,
    /** Bound the scroll region's height (px or any CSS length). */
    maxHeight: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    /** Pin the first column (the title column too, beside the checkboxes). */
    isFrozen: PropTypes.bool,
    /** On a screen under 768, pin the last column, so each row's action stays in view while the rest scrolls sideways. There the first column scrolls, `isFrozen` or not. */
    isEndFrozen: PropTypes.bool,
    /** The widths of the resizable columns in px by column key, owned by the page. */
    columnWidths: PropTypes.objectOf(PropTypes.number),
    /** The widths at first when the table holds its own. */
    defaultColumnWidths: PropTypes.objectOf(PropTypes.number),
    /** Called with a px width for every column but the last, and the change's `details` (`cancel()`, `reason`), when a column is resized. */
    onColumnWidthsChange: PropTypes.func,
    /** Extra class names added to the table's wrapper beside the component's own. */
    className: PropTypes.string,
    /** Maps to `data-testid`, for test queries. */
    testId: PropTypes.string,
};

export default DynamicTable;
