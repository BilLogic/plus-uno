import React, { useCallback, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Tree as SdkTree } from '@ui-sdk/react/tree';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled } from '@/lib/disabled';
import TreeRows, { useTreeChecks } from '@/lib/menu/TreeRows';
import './Tree.scss';

const toSdkNodes = (items) => items.map((item) => {
    const node = {
        value: item.value,
        label: item.label,
        disabled: Boolean(item.disabled),
    };
    if (item.children !== undefined) {
        node.children = toSdkNodes(item.children);
    }
    return node;
});

const buildByValue = (items, map = new Map()) => {
    items.forEach((item) => {
        map.set(item.value, item);
        if (item.children?.length) buildByValue(item.children, map);
    });
    return map;
};

const flattenAgentItems = (items, parent = null, result = []) => {
    items.forEach((item) => {
        const hasItems = Array.isArray(item.children);
        result.push({
            value: item.value,
            label: item.label,
            parent,
            hasItems,
            disabled: Boolean(item.disabled),
        });
        if (item.children?.length) {
            flattenAgentItems(item.children, item.value, result);
        }
    });
    return result;
};

/**
 * Tree: a list where items open to show the items inside them.
 *
 * Supports single selection or branch-cascading checkboxes, full keyboard
 * navigation on one roving Tab stop, and async child loading.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const Tree = ({
    items,
    label,
    value,
    defaultValue,
    onValueChange,
    expanded,
    defaultExpanded = [],
    onExpandedChange,
    checkable = false,
    checked,
    defaultChecked = [],
    onCheckedChange,
    loadChildren,
    loadingLabel = 'Loading items',
    disabled: disabledProp = false,
    className = '',
    ref,
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const nodes = useMemo(() => toSdkNodes(items), [items]);
    const byValue = useMemo(() => buildByValue(items), [items]);
    const agentItems = useMemo(() => flattenAgentItems(items), [items]);

    // TreeRows reads the expanded array directly, so keep uncontrolled state here.
    const [uncontrolledExpanded, setUncontrolledExpanded] = useState(defaultExpanded);
    const isExpandedControlled = expanded !== undefined;
    const currentExpanded = isExpandedControlled ? expanded : uncontrolledExpanded;

    const [loadState, setLoadState] = useState({ loading: [], failed: [] });

    const { controller, checkProps } = useTreeChecks({ nodes, checkable });

    const draw = useCallback((itemValue) => {
        const item = byValue.get(itemValue);
        return item ? { label: item.label, elemAfter: item.elemAfter } : { label: itemValue };
    }, [byValue]);

    const wrappedLoadChildren = useMemo(() => {
        if (!loadChildren) return undefined;
        return async (itemValue, { signal }) => {
            setLoadState((prev) => ({
                loading: prev.loading.includes(itemValue) ? prev.loading : [...prev.loading, itemValue],
                failed: prev.failed.filter((v) => v !== itemValue),
            }));
            const onAbort = () => {
                setLoadState((prev) => ({
                    ...prev,
                    loading: prev.loading.filter((v) => v !== itemValue),
                }));
            };
            signal?.addEventListener('abort', onAbort, { once: true });
            try {
                const result = await loadChildren(itemValue, { signal });
                setLoadState((prev) => ({
                    loading: prev.loading.filter((v) => v !== itemValue),
                    failed: prev.failed.filter((v) => v !== itemValue),
                }));
                return result;
            } catch (error) {
                if (signal?.aborted) {
                    setLoadState((prev) => ({
                        ...prev,
                        loading: prev.loading.filter((v) => v !== itemValue),
                    }));
                } else {
                    setLoadState((prev) => ({
                        loading: prev.loading.filter((v) => v !== itemValue),
                        failed: prev.failed.includes(itemValue) ? prev.failed : [...prev.failed, itemValue],
                    }));
                }
                throw error;
            } finally {
                signal?.removeEventListener('abort', onAbort);
            }
        };
    }, [loadChildren]);

    const announcement = useCallback(({ type, label: itemLabel }) => {
        switch (type) {
            case 'expanded':
                return 'Expanded';
            case 'collapsed':
                return 'Collapsed';
            case 'loading':
                return loadingLabel;
            case 'load-failed':
                return `Couldn't load ${itemLabel}. Press Right Arrow to try again.`;
            default:
                return '';
        }
    }, [loadingLabel]);

    return useAgentLayer(
        {
            name: 'tree-items',
            state: {
                items: agentItems,
                checkable,
                disabled,
                loading: loadState.loading,
                failed: loadState.failed,
            },
        },
        <SdkTree
            ref={ref}
            className={['plus-tree', className].filter(Boolean).join(' ')}
            aria-label={label}
            items={nodes}
            value={value}
            defaultValue={defaultValue}
            onValueChange={onValueChange}
            expanded={currentExpanded}
            onExpandedChange={(next, details) => {
                onExpandedChange?.(next, details);
                if (!isExpandedControlled && !details.canceled) {
                    setUncontrolledExpanded(next);
                }
            }}
            checked={checked}
            defaultChecked={defaultChecked}
            onCheckedChange={onCheckedChange}
            {...(wrappedLoadChildren ? { loadChildren: wrappedLoadChildren } : {})}
            disabled={disabled}
            announcement={announcement}
            controller={controller}
            {...checkProps}
            {...props}
        >
            <TreeRows
                nodes={nodes}
                expanded={currentExpanded}
                draw={draw}
                checkable={checkable}
                check={false}
                loadingLabel={loadingLabel}
                onRetry={(key) => {
                    controller.focus(key);
                    controller.expand(key);
                }}
            />
        </SdkTree>,
        { ref: groupRef },
    );
};

const itemShape = PropTypes.shape({
    /** Unique string value for the item. */
    value: PropTypes.string.isRequired,
    /** Text label shown in the row and read by assistive technology. */
    label: PropTypes.string.isRequired,
    /** Nested child items, or `[]` for a branch loaded on expand. */
    children: PropTypes.array,
    /** Prevents selecting, checking, or activating the item. */
    disabled: PropTypes.bool,
    /** One short item at the row's end, such as a count. */
    elemAfter: PropTypes.node,
});

Tree.propTypes = {
    /** Nested items shown in the tree. */
    items: PropTypes.arrayOf(itemShape).isRequired,
    /** Accessible name for the tree (`aria-label`). */
    label: PropTypes.string.isRequired,
    /** Controlled selected item value. */
    value: PropTypes.string,
    /** Initial selected item value when uncontrolled. */
    defaultValue: PropTypes.string,
    /** Called with `(value, details)` when the selected item changes. */
    onValueChange: PropTypes.func,
    /** Controlled array of expanded item values. */
    expanded: PropTypes.arrayOf(PropTypes.string),
    /** Initial array of expanded item values when uncontrolled. */
    defaultExpanded: PropTypes.arrayOf(PropTypes.string),
    /** Called with `(expanded, details)` when items expand or collapse. */
    onExpandedChange: PropTypes.func,
    /** Shows a checkbox on every row instead of selecting a single row. */
    checkable: PropTypes.bool,
    /** Controlled array of checked item values when `checkable` is true. */
    checked: PropTypes.arrayOf(PropTypes.string),
    /** Initial array of checked item values when `checkable` is true. */
    defaultChecked: PropTypes.arrayOf(PropTypes.string),
    /** Called with `(checked, details)` when checked items change. */
    onCheckedChange: PropTypes.func,
    /** Called with `(value, { signal })` when an item with `children: []` expands. */
    loadChildren: PropTypes.func,
    /** Text shown while a branch loads its children. */
    loadingLabel: PropTypes.string,
    /** Disables every item in the tree. */
    disabled: PropTypes.bool,
    /** Additional class name on the tree element. */
    className: PropTypes.string,
    /** Ref forwarded to the root tree element. */
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
};

export default Tree;
