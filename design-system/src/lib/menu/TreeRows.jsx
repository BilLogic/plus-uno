import React, { useCallback, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
    TreeItem,
    TreeItemIndicator,
    createTreeController,
    toggleTreeChecked,
    visibleTreeRows,
} from '@ui-sdk/react/tree';
import { createTreeCollection, treeDataNodes } from '@ui-sdk/core/tree';
import { AnimatePresence, HeightSurface } from '@/lib/heightMotion';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import Spinner from '@/components/progress-and-loading/Spinner/Spinner';
import { Button } from '@/components/buttons/Button/Button';
import OptionRow from './OptionRow';
import './TreeRows.scss';

/**
 * Shared controller and check-toggling props for a checkable ui-sdk tree.
 * Skipping disabled items here keeps checking a parent from altering a
 * disabled descendant.
 *
 * @param {{ nodes: Array, checkable?: boolean }} params
 * @returns {{ controller: object, checkProps: object, collection: object, enabled: (key: string) => boolean }}
 */
export const useTreeChecks = ({ nodes, checkable = false }) => {
    const [controller] = useState(createTreeController);
    const collection = useMemo(() => createTreeCollection(treeDataNodes(nodes)), [nodes]);

    const disabledSet = useMemo(() => {
        const set = new Set();
        const walk = (list) => {
            list.forEach((node) => {
                if (node.disabled) set.add(node.value);
                if (node.children?.length) walk(node.children);
            });
        };
        walk(nodes);
        return set;
    }, [nodes]);

    const enabled = useCallback((key) => !disabledSet.has(key), [disabledSet]);

    const checkProps = useMemo(() => {
        if (!checkable) return {};
        return {
            mode: 'none',
            checkable: true,
            checkStrategy: 'branch',
            expandOnPress: false,
            'aria-multiselectable': 'true',
            onAction: (key, { event }) => {
                controller.setChecked(
                    toggleTreeChecked(collection, controller.getChecked(), key, {
                        strategy: 'branch',
                        checkable: enabled,
                    }),
                    { reason: 'item-press', event },
                );
            },
        };
    }, [checkable, controller, collection, enabled]);

    return { controller, checkProps, collection, enabled };
};

const buildParentMap = (nodes) => {
    const map = new Map();
    const walk = (list, parentVal = null) => {
        list.forEach((node) => {
            if (parentVal != null) map.set(node.value, parentVal);
            if (node.children?.length) walk(node.children, node.value);
        });
    };
    walk(nodes);
    return map;
};

/**
 * The visible rows of a ui-sdk tree, drawn flat with OptionRow.
 * Rendered inside `@ui-sdk/react/tree`'s `Tree`.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const TreeRows = ({
    nodes,
    expanded,
    draw,
    checkable = false,
    check = true,
    fillChecked = false,
    spacing = 'default',
    loadingLabel = 'Loading items',
    onRetry,
}) => {
    const parentMap = useMemo(() => buildParentMap(nodes), [nodes]);

    const findParentRow = (parentVal, el) => {
        const container = el?.closest('.plus-tree, .plus-tree-select, [role="tree"]') ?? document;
        let current = parentVal;
        while (current) {
            const row = container.querySelector(`[role="treeitem"][data-value="${CSS.escape(current)}"]:not([inert])`);
            if (row) return row;
            current = parentMap.get(current);
        }
        return null;
    };

    return (
        <AnimatePresence initial={false}>
            {visibleTreeRows(nodes, expanded).map(({ item, level, parent }) => (
                <HeightSurface
                    key={item.value}
                    role="presentation"
                    onExitFocus={(el) => findParentRow(parent, el)}
                >
                    <TreeItem
                        value={item.value}
                        render={(p, state) => {
                            const { label, elemAfter } = draw(item.value) ?? { label: item.label };
                            const open = state.expanded || state.loading || state.failed;
                            const showMessage = state.loading || state.failed;
                            const hasAfter = elemAfter !== undefined
                                && elemAfter !== null
                                && elemAfter !== false
                                && elemAfter !== '';
                            const afterId = hasAfter ? `${p.id}-after` : undefined;
                            const messageId = showMessage ? `${p.id}-message` : undefined;
                            // The end item is text on the row, so it is in the row's name too.
                            const labelledBy = [p['aria-labelledby'], afterId].filter(Boolean).join(' ');

                            const elemBefore = [
                                <OptionRow.Indent key="indent" level={level - 1} />,
                                state.branch ? (
                                    <TreeItemIndicator
                                        key="toggle"
                                        render={(t) => (
                                            <OptionRow.Toggle
                                                {...t}
                                                state={open ? 'expanded' : 'collapsed'}
                                            />
                                        )}
                                    />
                                ) : (
                                <OptionRow.Toggle key="toggle" state="leaf" />
                            ),
                            checkable && (
                                <OptionRow.Checkbox
                                    key="check"
                                    checked={state.checked === true}
                                    indeterminate={state.checked === 'indeterminate'}
                                />
                            ),
                        ].filter(Boolean);

                        return (
                            <>
                                <OptionRow
                                    {...p}
                                    data-value={item.value}
                                    labelId={p['aria-labelledby']}
                                    label={label}
                                    value={item.value}
                                    selected={state.selected || (fillChecked && state.checked === true)}
                                    disabled={state.disabled}
                                    check={check}
                                    spacing={spacing}
                                    aria-selected={p['aria-selected']}
                                    aria-disabled={p['aria-disabled']}
                                    aria-labelledby={labelledBy}
                                    aria-describedby={messageId}
                                    elemBefore={elemBefore}
                                    // The space keeps the label and the count two words when the row is read or copied.
                                    elemAfter={hasAfter ? <span id={afterId}>{' '}{elemAfter}</span> : undefined}
                                />
                                <AnimatePresence initial={false}>
                                    {showMessage && (
                                        <HeightSurface key="message" role="presentation">
                                            {/* Hidden from assistive technology because ui-sdk announces loading and failure, and the row's own Right arrow or Enter retries. */}
                                            <div id={messageId} className="plus-tree-message" aria-hidden="true">
                                                <OptionRow.Indent level={level} />
                                                {state.loading ? (
                                                    <>
                                                        <Spinner size={16} label="" />
                                                        <span>{loadingLabel}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span>Couldn’t load.</span>
                                                        <Button
                                                            appearance="subtle"
                                                            spacing="compact"
                                                            tabIndex={-1}
                                                            onMouseDown={pressKeepsFocus}
                                                            onClick={() => onRetry?.(item.value)}
                                                        >
                                                            Try again
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </HeightSurface>
                                    )}
                                </AnimatePresence>
                            </>
                        );
                    }}
                />
            </HeightSurface>
        ))}
    </AnimatePresence>
    );
};

TreeRows.propTypes = {
    /** Tree items in ui-sdk node shape. */
    nodes: PropTypes.array.isRequired,
    /** Currently expanded item values. */
    expanded: PropTypes.arrayOf(PropTypes.string).isRequired,
    /** Returns `{ label, elemAfter }` for an item value. */
    draw: PropTypes.func.isRequired,
    /** Draws a checkbox on every row. */
    checkable: PropTypes.bool,
    /** Draws the trailing checkmark on a selected row. */
    check: PropTypes.bool,
    /** Uses the selected fill on checked rows. */
    fillChecked: PropTypes.bool,
    /** Row density, matching `OptionRow`. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Text shown while a branch loads its children. */
    loadingLabel: PropTypes.string,
    /** Called with the item value when "Try again" is pressed. */
    onRetry: PropTypes.func,
};

export default TreeRows;
