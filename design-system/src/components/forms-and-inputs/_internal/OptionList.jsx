import React, { Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
    ComboboxContent, ComboboxCreate, ComboboxGroup, ComboboxGroupLabel, ComboboxItem, ComboboxList, ComboboxSelectAll,
} from '@ui-sdk/react/combobox';
import {
    SelectContent, SelectGroup, SelectGroupLabel, SelectItem, SelectList, SelectSelectAll,
} from '@ui-sdk/react/select';
import { ListboxGroup, ListboxGroupLabel, ListboxItem } from '@ui-sdk/react/listbox';
import { useMotionReduced } from '@/lib/motionPreference';
import { useKeyboardOpen } from '@/lib/overlayMotion';
import { STAGGER } from '@/lib/listMotion';
import Icon from '../../images-and-icons/Icon';
import OptionRow from '@/lib/menu/OptionRow';
import ListboxMessage from './ListboxMessage';
import { normalizeOption } from './optionShape';
import useVirtualRows from './useVirtualRows';
import './Listbox.scss';

/** Past this many options, only the rows on screen are drawn. */
export const VIRTUALIZE_ABOVE = 100;

/** A Listbox root is itself the list, so its List part only holds the rows. */
const ListboxList = ({ children, ...props }) => <div {...props}>{children}</div>;
ListboxList.propTypes = { children: PropTypes.node };

/** The ui-sdk parts for a Combobox root. */
export const comboboxParts = {
    Content: ComboboxContent,
    List: ComboboxList,
    Item: ComboboxItem,
    Group: ComboboxGroup,
    GroupLabel: ComboboxGroupLabel,
    Create: ComboboxCreate,
    SelectAll: ComboboxSelectAll,
};

/** The ui-sdk parts for a Select root. */
export const selectParts = {
    Content: SelectContent,
    List: SelectList,
    Item: SelectItem,
    Group: SelectGroup,
    GroupLabel: SelectGroupLabel,
    SelectAll: SelectSelectAll,
};

/** The ui-sdk parts for a Listbox root: no content, create or select all. */
export const listboxParts = {
    List: ListboxList,
    Item: ListboxItem,
    Group: ListboxGroup,
    GroupLabel: ListboxGroupLabel,
};

/**
 * Turns options into ui-sdk `items` data. Consecutive options with the same
 * `group` become one group; the rest stay flat.
 *
 * @param {Array} options strings, numbers or option objects
 * @returns {Array} items, each with `value`, `label` and `disabled`, or a group with its own `items`
 */
export function toListItems(options) {
    const items = [];
    let run = null;
    options.map((option) => normalizeOption(option)).forEach((option) => {
        const item = { value: option.value, label: option.text, disabled: option.isDisabled };
        if (!option.group) {
            run = null;
            items.push(item);
        } else if (run && run.label === option.group) {
            run.items.push(item);
        } else {
            run = { type: 'group', label: option.group, items: [item] };
            items.push(run);
        }
    });
    return items;
}

/**
 * The floating panel under a field: draws the `Content` part it is given on
 * the layer `useLayer` made, with the shared list surface classes.
 *
 * @param {object} props
 * @param {React.ElementType} props.Content a ui-sdk content part
 * @param {object} props.layer what `useLayer` returned
 * @param {boolean} props.open
 */
export const OptionListSurface = ({ Content, layer, open, className = '', children, ...props }) => {
    const reduced = useMotionReduced();
    const keyboard = useKeyboardOpen(open);
    return (
        <Content
            {...layer.contentProps}
            {...props}
            className={['plus-listbox', 'plus-listbox--floating', className].filter(Boolean).join(' ')}
            data-reduced={reduced ? 'true' : undefined}
            data-instant={keyboard ? 'keyboard' : undefined}
            // A closing list is out of reach while it fades.
            aria-hidden={!open ? true : undefined}
            inert={!open ? true : undefined}
        >
            {children}
        </Content>
    );
};

OptionListSurface.propTypes = {
    Content: PropTypes.elementType.isRequired,
    layer: PropTypes.shape({ contentProps: PropTypes.object.isRequired }).isRequired,
    open: PropTypes.bool,
    className: PropTypes.string,
    children: PropTypes.node,
};

/**
 * The rows of an option list, drawn as PLUS rows inside any ui-sdk list root
 * (Combobox, Select or Listbox). It owns no state: ui-sdk keeps ids, roles,
 * selection, the highlight and scrolling to it; the caller filters `options`.
 *
 * Past `VIRTUALIZE_ABOVE` options only the rows on screen are drawn, without
 * group headings. The root's `onHighlight` must then call
 * `ref.current.reveal(index)`, which scrolls to the row.
 *
 * @param {object} props
 * @returns {JSX.Element}
 */
const OptionList = ({
    parts,
    id,
    options = [],
    multi = false,
    value,
    marker = 'check',
    spacing = 'default',
    header,
    footer,
    rowActions,
    actionsValue,
    actionsRef,
    rowRef,
    virtualize = true,
    loading = false,
    error,
    onRetry,
    emptyMessage = 'No results',
    reveal = false,
    createLabel,
    onCreate,
    selectAll,
    onItemPress,
    embedded = false,
    className = '',
    ref,
    ...props
}) => {
    const { List, Item, Group, GroupLabel, Create, SelectAll } = parts;
    const all = useMemo(() => options.map((option, index) => normalizeOption(option, index)), [options]);
    const virtual = virtualize && !loading && !error && all.length > VIRTUALIZE_ABOVE;
    const bodyRef = useRef(null);
    const [actionsBox, setActionsBox] = useState(null);

    const pickedAt = value === undefined ? -1 : all.findIndex((option) => (
        Array.isArray(value) ? value.includes(option.value) : option.value === value
    ));
    const virtualRows = useVirtualRows({ enabled: virtual, options: all, listRef: bodyRef, pickedAt, ref });

    // Cache merged row refs by the refs they call so React 19 does not rebind on every render.
    const latestSdkRefs = useRef(new Map());
    const mergedRowRefs = useRef(new Map());
    const getRowRef = (option, sdkRef) => {
        const key = String(option.value);
        latestSdkRefs.current.set(key, sdkRef);
        const extraRef = rowRef ? rowRef(option.value) : undefined;
        const measureRef = virtual ? virtualRows.measure(option.index) : undefined;
        if (!extraRef && !measureRef) {
            mergedRowRefs.current.delete(key);
            return sdkRef;
        }
        const cached = mergedRowRefs.current.get(key);
        if (cached && cached.extraRef === extraRef && cached.measureRef === measureRef) return cached.callback;
        const callback = (node) => {
            const cleanups = [latestSdkRefs.current.get(key), extraRef, measureRef].map((target) => {
                if (typeof target === 'function') return target(node);
                if (target) target.current = node;
                return undefined;
            }).filter((cleanup) => typeof cleanup === 'function');
            return cleanups.length ? () => cleanups.forEach((cleanup) => cleanup()) : undefined;
        };
        mergedRowRefs.current.set(key, { extraRef, measureRef, callback });
        return callback;
    };

    const measureActions = useCallback(() => {
        const list = bodyRef.current;
        if (!list || !rowActions || actionsValue === undefined || actionsValue === null) {
            setActionsBox((prev) => (prev === null ? prev : null));
            return;
        }
        const target = String(actionsValue);
        const rowNode = Array.from(list.querySelectorAll('[data-value]')).find(
            (el) => el.getAttribute('data-value') === target,
        );
        const next = rowNode
            ? { top: rowNode.offsetTop - list.scrollTop, height: rowNode.offsetHeight }
            : null;
        setActionsBox((prev) => (
            prev && next && prev.top === next.top && prev.height === next.height ? prev : next
        ));
    }, [actionsValue, rowActions]);

    useLayoutEffect(() => {
        measureActions();
    });

    let revealIndex = 0;
    const row = (option, extra = {}) => {
        const revealStyle = reveal ? {
            '--plus-listbox-reveal-index': revealIndex++,
            '--plus-listbox-reveal-gap': `${STAGGER.gap}ms`,
            '--plus-listbox-reveal-cap': `${STAGGER.cap}ms`,
        } : undefined;
        return (
            <Item
                key={option.index}
                value={option.value}
                label={option.text}
                disabled={option.isDisabled}
                {...extra}
                render={(sdkProps, state) => {
                    if (state.highlighted) virtualRows.keepRow(option.index);
                    const before = [];
                    if (option.elemBefore) before.push(...React.Children.toArray(option.elemBefore));
                    if (multi) before.unshift(<OptionRow.Checkbox key="__check" checked={state.selected} />);
                    else if (marker === 'radio') before.unshift(<OptionRow.Radio key="__radio" checked={state.selected} />);
                    return (
                        <OptionRow
                            {...sdkProps}
                            ref={getRowRef(option, sdkProps.ref)}
                            data-value={option.value}
                            data-agent-confirm={option.source?.agentConfirm}
                            label={option.label}
                            description={option.description}
                            selected={marker === 'none' ? false : state.selected}
                            aria-selected={sdkProps['aria-selected']}
                            disabled={state.disabled}
                            highlighted={state.highlighted}
                            check={!multi && marker === 'check'}
                            dragging={option.dragging}
                            dropIndicator={option.dropIndicator}
                            elemBefore={before.length ? before : undefined}
                            elemAfter={option.elemAfter}
                            spacing={spacing}
                            style={{ ...sdkProps.style, ...revealStyle }}
                            className={[sdkProps.className, reveal ? 'plus-listbox-reveal' : ''].filter(Boolean).join(' ')}
                            onClick={(event) => {
                                sdkProps.onClick?.(event);
                                if (!state.disabled) onItemPress?.(option.value, event);
                            }}
                        />
                    );
                }}
            />
        );
    };

    let message = null;
    let rows = null;
    if (loading) {
        message = <ListboxMessage kind="loading">Loading options</ListboxMessage>;
    } else if (error) {
        message = <ListboxMessage kind="error" onRetry={onRetry}>{error}</ListboxMessage>;
    } else if (all.length === 0) {
        message = <ListboxMessage kind="empty">{emptyMessage}</ListboxMessage>;
    } else if (virtual) {
        // The rows stay in the list's flow, so the list is still as wide as the ones it draws.
        rows = (
            <>
                {virtualRows.rows.map(({ index, gap }) => (
                    <Fragment key={index}>
                        {gap > 0 && <div aria-hidden="true" style={{ height: gap }} />}
                        {row(all[index], { index })}
                    </Fragment>
                ))}
                <div aria-hidden="true" style={{ height: virtualRows.end }} />
            </>
        );
    } else {
        // Consecutive options with the same `group` sit under one heading.
        const runs = [];
        all.forEach((option) => {
            const last = runs[runs.length - 1];
            if (last && last.group === option.group) last.options.push(option);
            else runs.push({ group: option.group, options: [option] });
        });
        rows = runs.map((run, runIndex) => {
            if (!run.group) return run.options.map((option) => row(option));
            return (
                <Group key={`group-${runIndex}`}>
                    <GroupLabel render={<OptionRow kind="group" label={run.group} />} />
                    {run.options.map((option) => row(option))}
                </Group>
            );
        });
    }

    const actions = rowActions && actionsValue !== undefined && actionsValue !== null
        ? rowActions(actionsValue)
        : null;

    const content = (
        <>
            {header && <div className="plus-listbox-header">{header}</div>}
            <div className="plus-listbox-body plus-listbox-body--list">
                {/* A message is not an option, so it sits beside the list, above any Create row. */}
                {message}
                {/* The list scrolls itself: it is the combobox's popup, so the field's keys reach all of it. */}
                <List
                    ref={bodyRef}
                    id={id}
                    className="plus-listbox-options"
                    onScroll={rowActions ? measureActions : undefined}
                    {...props}
                >
                    {selectAll && SelectAll && (
                        <SelectAll
                            render={(sdkProps, state) => (
                                <div
                                    {...sdkProps}
                                    className={[sdkProps.className, 'plus-select-all', state.highlighted ? 'is-highlighted' : ''].filter(Boolean).join(' ')}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={['plus-select-all-mark', state.checked ? 'is-checked' : ''].filter(Boolean).join(' ')}
                                    >
                                        {state.checked && <Icon name="check" size={12} />}
                                    </span>
                                    {selectAll === true ? 'Select all' : selectAll}
                                </div>
                            )}
                        />
                    )}
                    {rows}
                    {onCreate && Create && (
                        <Create
                            onCreate={onCreate}
                            render={(sdkProps, state) => (
                                <OptionRow
                                    {...sdkProps}
                                    kind="create"
                                    label={createLabel ? createLabel(state.query) : state.query}
                                    highlighted={state.highlighted}
                                    spacing={spacing}
                                />
                            )}
                        />
                    )}
                </List>
                {actions && (
                    <div
                        ref={actionsRef}
                        className="plus-listbox-row-actions"
                        style={actionsBox ? { top: actionsBox.top, height: actionsBox.height } : { visibility: 'hidden' }}
                        onKeyDown={(event) => event.stopPropagation()}
                    >
                        {actions}
                    </div>
                )}
            </div>
            {footer && <div className="plus-listbox-footer">{footer}</div>}
        </>
    );
    return embedded
        ? <div className={['plus-listbox', 'plus-listbox--embedded', className].filter(Boolean).join(' ')}>{content}</div>
        : content;
};

OptionList.propTypes = {
    /** `comboboxParts`, `selectParts` or `listboxParts`: the ui-sdk parts of the root this list sits in. */
    parts: PropTypes.shape({
        List: PropTypes.elementType.isRequired,
        Item: PropTypes.elementType.isRequired,
        Group: PropTypes.elementType.isRequired,
        GroupLabel: PropTypes.elementType.isRequired,
        Create: PropTypes.elementType,
        SelectAll: PropTypes.elementType,
    }).isRequired,
    /** The list element's id; a field points at it. */
    id: PropTypes.string,
    /** The options to draw, already filtered: strings, or objects with `value`, `label`, `description`, `disabled`, `group`, `elemBefore` and `elemAfter`. */
    options: PropTypes.array,
    /** A checkbox on each row. */
    multi: PropTypes.bool,
    /** The root's value, used only to open a long list at the picked row. */
    value: PropTypes.any,
    /** How a single pick is marked: `check`, `radio` or `none`. */
    marker: PropTypes.oneOf(['check', 'radio', 'none']),
    spacing: PropTypes.oneOf(['default', 'compact']),
    header: PropTypes.node,
    footer: PropTypes.node,
    /** `(value)`: controls laid over the row matching `actionsValue`. */
    rowActions: PropTypes.func,
    /** Option value the row-actions band sits over. */
    actionsValue: PropTypes.any,
    /** Ref attached to the row-actions band. */
    actionsRef: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    /** `(value)`: ref callback for an option's element. */
    rowRef: PropTypes.func,
    /** Virtualizes lists above `VIRTUALIZE_ABOVE` when true. */
    virtualize: PropTypes.bool,
    loading: PropTypes.bool,
    error: PropTypes.node,
    onRetry: PropTypes.func,
    emptyMessage: PropTypes.node,
    /** Rows fade in one after another, as options arrive from a server. */
    reveal: PropTypes.bool,
    /** `(text)`: what the Create row shows after "Create". */
    createLabel: PropTypes.func,
    /** `(text)`: draws a Create row when the root's parts have one. */
    onCreate: PropTypes.func,
    /** Draws a Select all row first; a string replaces its words. Needs a root with `multiple`. */
    selectAll: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
    /** `(value, event)`: a row was pressed, picked before or not. */
    onItemPress: PropTypes.func,
    /** Draws no surface of its own, for a list inside another menu. */
    embedded: PropTypes.bool,
    className: PropTypes.string,
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
};

export default OptionList;
