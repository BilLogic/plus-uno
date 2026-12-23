import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import Section from '../../containers/Section';
import DynamicTable from '../DynamicTable';
import StaticTable from '../StaticTable';
import TreeTable from '../TreeTable';
import { useFocusRecovery } from '@/lib/useFocusRecovery';
import { TableEmptyBox, TableFooterRow } from './TableParts';
import './TableContainer.scss';

/** The three kinds of table the Table arranges, by the name `kind` takes. */
export const TABLE_KINDS = ['static', 'dynamic', 'tree'];

const KIND_COMPONENTS = {
    static: StaticTable,
    dynamic: DynamicTable,
    tree: TreeTable,
};

/**
 * Table container: how a table sits on a page. A Section holds it, and the
 * Section header carries the title and the toolbar. Under the header come the
 * table, then the `footer` slot (range, page size, Pagination), and the empty
 * state box in place of both when there are no rows. The Table draws no
 * default footer: the slot is the contract.
 *
 * Pass the table as `children` (a `StaticTable`, `DynamicTable` or
 * `TreeTable`), or name a `kind` and pass its props as `tableProps`. Choose
 * the kind by what people do with the rows: nesting is a Tree table; sort,
 * filter, select, page, expand or row actions is a Dynamic table; otherwise
 * it is a Static table.
 *
 * A Dynamic or Tree table already draws its own footer and empty state, so
 * the Table's `footer`, `emptyState` and `empty` serve a Static table and
 * are not drawn around the other two.
 *
 * Every other prop goes to the Section (`title`, `description`, `actions`,
 * `views`, `search`, `filters`, `filterMenu`).
 *
 * @passes-props-to Section
 */
const Table = ({
    kind,
    tableProps,
    children,
    footer,
    emptyState,
    empty = false,
    label,
    className = '',
    ...sectionProps
}) => {
    const Kind = KIND_COMPONENTS[kind];
    const element = children ?? (Kind ? <Kind {...tableProps} /> : null);
    const ownsStates = element?.type === DynamicTable || element?.type === TreeTable;
    const showEmptyState = !ownsStates && Boolean(empty && emptyState);

    // A Static table goes with its last row, so the empty state box takes the focus it held.
    const wrapperRef = useRef(null);
    useFocusRecovery(wrapperRef, {
        items: ':scope > .plus-table-wrapper',
        empty: (wrapper) => wrapper.querySelector(':scope > .plus-table-shell-empty'),
    });

    return (
        <Section {...sectionProps}>
            <div ref={wrapperRef} className={['plus-container-table', className].filter(Boolean).join(' ')} data-kind={kind}>
                {showEmptyState ? (
                    <TableEmptyBox label={label}>{emptyState}</TableEmptyBox>
                ) : (
                    <>
                        {element}
                        {footer && !ownsStates && <TableFooterRow>{footer}</TableFooterRow>}
                    </>
                )}
            </div>
        </Section>
    );
};

Table.propTypes = {
    /** The kind of table to draw when no table is passed as `children`
     * @ds-context Used in: Table.kind (ds guide table)
     */
    kind: PropTypes.oneOf(TABLE_KINDS),
    /** Props for the table a `kind` draws: its head, rows, label and state */
    tableProps: PropTypes.object,
    /** The table itself, a `StaticTable`, `DynamicTable` or `TreeTable`; wins over `kind`
     * @ds-context Used in: Table.children (ds guide table)
     */
    children: PropTypes.node,
    /** Footer slot under a Static table (range, page-size Select, Pagination); the Table draws no default. Not drawn around a Dynamic or Tree table, which has its own; hidden while the empty state shows
     * @ds-context Used in: Table.footer (ds guide table)
     * @ds-context Governed by: Empty (ds guide empty)
     */
    footer: PropTypes.node,
    /** Empty-state slot: replaces a Static table and its footer when `empty` is true; a Dynamic or Tree table draws its own
     * @ds-context Used in: Table.emptyState (ds guide table)
     * @ds-context Governed by: Empty (ds guide empty)
     */
    emptyState: PropTypes.node,
    /** Replace the table with the `emptyState` slot; with `empty` and no `emptyState`, the table renders normally */
    empty: PropTypes.bool,
    /** The table's accessible name, kept on the empty state box when the table is replaced */
    label: PropTypes.string,
    /** Extra class names added to the table wrapper beside the component's own. */
    className: PropTypes.string,
    /** The Section title above the table; passed to the Section
     * @ds-context Used in: Table.title (ds guide table)
     */
    title: PropTypes.node,
    /** Optional description under the title; passed to the Section
     * @ds-context Used in: Table.description (ds guide table)
     */
    description: PropTypes.node,
    /** Actions slot in the Section's title row; passed to the Section
     * @ds-context Used in: Table.actions (ds guide table)
     * @ds-context Governed by: Common actions (ds guide common-actions)
     */
    actions: PropTypes.node,
    /** Inline styles on the Section; passed to the Section */
    style: PropTypes.object,
    /** The views row of the Section header, usually Tabs in the pill appearance; passed to the Section
     * @ds-context Used in: Table.views (ds guide table)
     */
    views: PropTypes.node,
    /** The format switch at the end of the views row (Table / Cards), a `SegmentedControl`; passed to the Section
     * @ds-context Used in: Table.format (ds guide table)
     * @ds-context Governed by: Forms (ds guide forms)
     */
    format: PropTypes.node,
    /** The Search field in the Section header, at compact spacing; passed to the Section
     * @ds-context Used in: Table.search (ds guide table)
     * @ds-context Governed by: Search (ds guide search)
     */
    search: PropTypes.node,
    /** The filter triggers in the Section header, one `{ key, label, text, isSelected, onClick, menu }` each; passed to the Section, which reads them as Section does */
    filters: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string,
        label: PropTypes.string,
        text: PropTypes.string.isRequired,
        isSelected: PropTypes.bool,
        onClick: PropTypes.func,
        menu: PropTypes.func,
    })),
    /** One `FilterMenu` in the Section header, in place of `filters`, for four or more filter categories; pass `count` once a value is applied; passed to the Section
     * @ds-context Used in: Table.filterMenu (ds guide table)
     * @ds-context Governed by: Filtering (ds guide filtering)
     */
    filterMenu: PropTypes.node,
    /** How many rows match, such as "12 sessions" or "3 of 12": it ends the Search row whenever Search is present, and Reset filters joins it once a filter is applied; passed to the Section
     * @ds-context Used in: Table.count (ds guide table)
     * @ds-context Governed by: Filtering (ds guide filtering); Search (ds guide search)
     */
    count: PropTypes.node,
    /** Runs when "Reset filters" is pressed; the button shows once a filter is applied; passed to the Section */
    onClearAll: PropTypes.func,
    /** Hides the header's "Reset filters" while the empty state shows its own; passed to the Section */
    hasNoMatches: PropTypes.bool,
    /** Hides the title visually and keeps it as the Section's heading and accessible name; passed to the Section */
    isTitleHidden: PropTypes.bool,
    /** `page` makes the title the page's h1, on a page that is one form only (Forms pattern), which a Table's page is not, so leave it off; by default it nests one level down; passed to the Section */
    level: PropTypes.oneOf(['page']),
};

export default Table;
