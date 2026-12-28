import React, { useId, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useDisabled } from '@/lib/disabled';
import Icon from '../../images-and-icons/Icon';
import VisuallyHidden from '../../utilities/VisuallyHidden';
import { sortableTree } from './sortableTreeBehavior';
import './SortableTree.scss';

const flatten = (items, depth = 0) => items.flatMap((item) => [
    { item, depth },
    ...flatten(item.children ?? [], depth + 1),
]);

// Rows in reading order back into nested items.
const nest = (rows, byValue) => {
    const root = [];
    const open = [root];
    rows.forEach(({ key, depth }) => {
        const { children: ignored, ...item } = byValue.get(key);
        open[depth].push(item);
        item.children = [];
        open[depth + 1] = item.children;
        open.length = depth + 2;
    });
    const trim = (items) => items.map(({ children, ...item }) => (
        children.length ? { ...item, children: trim(children) } : item
    ));
    return trim(root);
};

// Each row's place among the rows that share its parent. The list is flat, so a screen reader is told.
const places = (order) => {
    const groups = [];
    const found = order.map(({ depth }) => {
        groups.length = depth + 1;
        groups[depth] ??= { size: 0 };
        groups[depth].size += 1;
        return { group: groups[depth], position: groups[depth].size };
    });
    return found.map(({ group, position }) => ({ 'aria-posinset': position, 'aria-setsize': group.size }));
};

const Row = ({ value, children, ...props }) => usePart(sortableTree, 'row', { value }, { ...props, children, render: <li /> });

Row.propTypes = {
    value: PropTypes.string.isRequired,
    children: PropTypes.node,
};

/**
 * SortableTree: nested items people put in order and re-nest.
 */
const SortableTree = ({
    items,
    defaultItems,
    onItemsChange,
    label,
    disabled: disabledProp = false,
    className = '',
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const [ownItems, setOwnItems] = useState(() => defaultItems ?? []);
    const controlled = items !== undefined;
    const current = controlled ? items : ownItems;
    const keysId = useId();

    const flat = useMemo(() => flatten(current), [current]);
    const byValue = useMemo(() => new Map(flat.map(({ item }) => [item.value, item])), [flat]);
    const rows = useMemo(() => flat.map(({ item, depth }) => ({ key: item.value, depth })), [flat]);
    const labels = useMemo(() => Object.fromEntries(flat.map(({ item }) => [item.value, item.label])), [flat]);
    const fixed = useMemo(() => flat.filter(({ item }) => item.disabled).map(({ item }) => item.value), [flat]);

    const handle = usePrimitive(sortableTree, {
        rows,
        labels,
        fixed,
        disabled,
        onRowsChange: (next, details) => {
            const nested = nest(next, byValue);
            onItemsChange?.(nested, details);
            if (!details.canceled && !controlled) setOwnItems(nested);
        },
    });

    const tree = usePart(handle, 'root', {}, {
        ref: groupRef,
        role: 'tree',
        'aria-label': label,
        'aria-describedby': keysId,
        className: 'plus-sortable-tree__list',
        render: (rootProps, state) => (
            <ul {...rootProps}>
                {places(state.order).map((place, at) => {
                    const { key, depth } = state.order[at];
                    const item = byValue.get(key);
                    if (!item) return null;
                    const still = disabled || item.disabled;
                    return (
                        <Row
                            key={key}
                            value={key}
                            role="treeitem"
                            aria-level={depth + 1}
                            {...place}
                            aria-disabled={still ? 'true' : undefined}
                            className="plus-sortable-tree__row"
                            style={{ '--plus-sortable-tree-level': depth }}
                        >
                            <span className="plus-sortable-tree__handle" aria-hidden="true">
                                <Icon name="grip-vertical" size={12} />
                            </span>
                            <span className="plus-sortable-tree__label">{item.label}</span>
                        </Row>
                    );
                })}
            </ul>
        ),
    });

    return (
        <div className={['plus-sortable-tree', className].filter(Boolean).join(' ')} {...props}>
            {tree}
            <VisuallyHidden id={keysId}>
                Space picks an item up. Up and down move it, left and right change its level, Space drops it and Escape puts it back.
            </VisuallyHidden>
        </div>
    );
};

const itemShape = {
    /** Unique string value of the item. */
    value: PropTypes.string.isRequired,
    /** Text shown in the row and read by screen readers. */
    label: PropTypes.string.isRequired,
    /** The item can't be picked up. Others still move past it. */
    disabled: PropTypes.bool,
};
itemShape.children = PropTypes.arrayOf(PropTypes.shape(itemShape));

SortableTree.propTypes = {
    /** Controlled nested items, in order. */
    items: PropTypes.arrayOf(PropTypes.shape(itemShape)),
    /** First items when uncontrolled. */
    defaultItems: PropTypes.arrayOf(PropTypes.shape(itemShape)),
    /** Called with `(items, details)` after a move, with the items nested in their new order. */
    onItemsChange: PropTypes.func,
    /** Accessible name of the tree. */
    label: PropTypes.string.isRequired,
    /** Nothing can be moved. */
    disabled: PropTypes.bool,
    /** Additional class name on the wrapper. */
    className: PropTypes.string,
};

export default SortableTree;
