import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Tree as SdkTree, toggleTreeChecked, visibleTreeRows } from '@ui-sdk/react/tree';
import ClippedTooltip from '@/lib/ClippedTooltip';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps } from '@/lib/field';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled } from '@/lib/disabled';
import useFieldId from '../useFieldId';
import AnchoredListboxSurface from '../_internal/AnchoredListboxSurface';
import TreeRows, { useTreeChecks } from '@/lib/menu/TreeRows';
import {
    getOptionChildren,
    getOptionText,
    getOptionValue,
    isOptionDisabled,
} from '../_internal/optionShape';
import Icon from '../../images-and-icons/Icon';
import '../_internal/Listbox.scss';
import './TreeSelect.scss';

const buildTreeData = (options) => {
    const byKey = new Map();
    const walk = (list) => list.map((option) => {
        const key = String(getOptionValue(option));
        byKey.set(key, option);
        const children = getOptionChildren(option);
        const node = {
            value: key,
            label: getOptionText(option),
            disabled: isOptionDisabled(option),
        };
        if (children.length > 0) {
            node.children = walk(children);
        }
        return node;
    });
    const nodes = walk(options);
    return { nodes, byKey };
};

const flattenAgentOptions = (options, parent = null, result = []) => {
    options.forEach((option) => {
        const value = getOptionValue(option);
        result.push({
            value,
            label: getOptionText(option),
            parent,
            disabled: isOptionDisabled(option),
        });
        const children = getOptionChildren(option);
        if (children.length > 0) {
            flattenAgentOptions(children, value, result);
        }
    });
    return result;
};

/** The field's input. It takes the Tooltip's props itself, so the agent layer sits inside it. */
const FieldInput = ({ agentState, agentActions, ...props }) => useAgentLayer(
    { name: 'tree-select', state: agentState, actions: agentActions },
    <input {...props} />,
);

FieldInput.propTypes = {
    agentState: PropTypes.object.isRequired,
    agentActions: PropTypes.object.isRequired,
};

export const TREE_SELECT_SPACINGS = ['default', 'compact'];

/** TreeSelect: a field that picks from options that nest, at any level of the tree. */
const TreeSelect = ({
    id,
    name,
    label,
    caption,
    info,
    value,
    options = [],
    onValueChange,
    multiple = false,
    placeholder = 'Please select',
    spacing = 'default',
    disabled: disabledProp = false,
    labelMarker,
    required = false,
    invalid = false,
    errorMessage,
    className = '',
    style,
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const [isOpen, setIsOpen] = useState(false);
    const [expanded, setExpanded] = useState([]);
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);

    const fieldId = useFieldId(id);
    const treeId = `${fieldId}-tree`;
    const labelId = label ? `${fieldId}-label` : undefined;

    const { nodes, byKey } = useMemo(() => buildTreeData(options), [options]);
    const agentOptions = useMemo(() => flattenAgentOptions(options), [options]);

    const { controller, checkProps, collection, enabled } = useTreeChecks({
        nodes,
        checkable: multiple,
    });

    const selectedValues = useMemo(() => {
        if (multiple) return Array.isArray(value) ? value : [];
        return value === undefined || value === null || value === '' ? [] : [value];
    }, [value, multiple]);

    const selectedKeys = useMemo(() => selectedValues.map(String), [selectedValues]);
    const selectedKeySet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

    const toOriginal = useCallback((key) => {
        const option = byKey.get(key);
        return option !== undefined ? getOptionValue(option) : key;
    }, [byKey]);

    const draw = useCallback((key) => {
        const option = byKey.get(key);
        return { label: option !== undefined ? getOptionText(option) : key };
    }, [byKey]);

    const emitChange = useCallback((nextValue, details) => {
        onValueChange?.(nextValue, details);
    }, [onValueChange]);

    // Trigger text: single shows the node label; multiple shows the top-most
    // checked nodes (a fully-checked parent stands in for its children).
    const displayText = useMemo(() => {
        if (selectedValues.length === 0) return '';

        if (!multiple) {
            const option = byKey.get(selectedKeys[0]);
            return option !== undefined ? getOptionText(option) : String(selectedValues[0]);
        }

        const labels = [];
        const walk = (list) => {
            list.forEach((option) => {
                const key = String(getOptionValue(option));
                if (selectedKeySet.has(key)) {
                    labels.push(getOptionText(option));
                } else {
                    walk(getOptionChildren(option));
                }
            });
        };
        walk(options);
        return labels.join(', ');
    }, [options, byKey, selectedValues, selectedKeys, selectedKeySet, multiple]);

    const openTree = useCallback(() => {
        if (disabled) return;
        setExpanded((previous) => {
            const next = new Set(previous);
            selectedKeys.forEach((selectedKey) => {
                if (collection.has(selectedKey)) collection.ancestors(selectedKey).forEach((ancestor) => next.add(ancestor));
            });
            return next.size === previous.length ? previous : Array.from(next);
        });
        setIsOpen(true);
    }, [disabled, collection, selectedKeys]);

    const close = useCallback(() => setIsOpen(false), []);

    const handleInputClick = () => {
        if (disabled) return;
        if (isOpen) setIsOpen(false);
        else openTree();
    };

    const handleTriggerKeyDown = (event) => {
        if (disabled) return;
        if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openTree();
        } else if (event.key === 'Escape' && isOpen) {
            event.preventDefault();
            setIsOpen(false);
        }
    };

    const modeProps = multiple
        ? {
            ...checkProps,
            checked: selectedKeys,
            onCheckedChange: (next, details) => emitChange(next.map(toOriginal), details),
        }
        : {
            value: selectedKeys[0] ?? null,
            onValueChange: (next, details) => {
                if (next !== null) emitChange(toOriginal(next), details);
                close();
            },
            onAction: close,
        };

    /** Where focus goes on open: the first picked row, or the first row. */
    const pickedRow = (surface) => {
        const target = selectedKeys.find((key) => byKey.has(key));
        const index = visibleTreeRows(nodes, expanded).findIndex(({ item }) => item.value === target);
        // A row on its way out stays, inert, while it closes.
        const rows = [...surface.querySelectorAll('[role="treeitem"]')].filter((row) => !row.closest('[inert]'));
        return rows[Math.max(index, 0)];
    };

    // New options can take away the row with focus. The list then holds focus itself, where no key
    // reaches the tree, so focus goes on to the row that opening would put it on. ui-sdk draws the
    // rows in commits of its own, so the list is watched rather than this component's renders.
    const [list, setList] = useState(null);
    const reopenRow = useRef(null);
    reopenRow.current = pickedRow;
    useEffect(() => {
        if (!list) return undefined;
        let row = null;
        const follow = ({ target }) => { if (target.matches('[role="treeitem"]')) row = target; };
        const observer = new MutationObserver(() => {
            if (!row || (row.isConnected && !row.closest('[inert]'))) return;
            const focused = list.ownerDocument.activeElement;
            // An inert row keeps focus for a moment before the browser takes it away, and the new rows may
            // come a commit after the old ones go.
            if (focused === row || focused === list.ownerDocument.body || focused?.contains(list)) reopenRow.current(list)?.focus({ preventScroll: true });
        });
        if (list.contains(list.ownerDocument.activeElement)) follow({ target: list.ownerDocument.activeElement });
        list.addEventListener('focusin', follow);
        observer.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['inert'] });
        return () => {
            list.removeEventListener('focusin', follow);
            observer.disconnect();
        };
    }, [list]);

    const agentState = useMemo(() => ({
        value: selectedValues.length === 0 ? null : (multiple ? selectedValues : selectedValues[0]),
        options: agentOptions,
        open: isOpen,
        multiple,
        disabled,
        invalid,
        required,
    }), [selectedValues, multiple, agentOptions, isOpen, disabled, invalid, required]);

    const agentActions = useMemo(() => ({
        // Not `open` and `close`: with a list as the value, ui-sdk reads those as "open which item?".
        setOpen: (next) => (next ? openTree() : setIsOpen(false)),
        setValue: (next) => {
            if (disabled) return;
            if (!multiple) {
                if (next === null || next === undefined || next === '') return;
                const option = byKey.get(String(next));
                if (!option || isOptionDisabled(option)) return;
                emitChange(getOptionValue(option), { reason: 'agent', event: null });
                return;
            }
            if (!Array.isArray(next)) return;
            const wantedKeys = next
                .map(String)
                .filter((key) => {
                    const option = byKey.get(key);
                    return option !== undefined && !isOptionDisabled(option);
                });
            if (next.length > 0 && wantedKeys.length === 0) return;
            // A parent brings its own children, so a child named beside it is not toggled again.
            const wanted = new Set(wantedKeys);
            const checkedKeys = [...wanted]
                .filter((key) => !collection.ancestors(key).some((ancestor) => wanted.has(ancestor)))
                .reduce((checked, key) => toggleTreeChecked(collection, checked, key, {
                    strategy: 'branch',
                    checkable: enabled,
                }), []);
            emitChange(checkedKeys.map(toOriginal), { reason: 'agent', event: null });
        },
    }), [disabled, multiple, openTree, byKey, emitChange, collection, enabled, toOriginal]);

    const tone = invalid ? 'invalid' : 'help';
    const tones = toneProps(tone);
    const message = (invalid && errorMessage) || caption;
    const { messageId, describedBy } = fieldDescription({
        fieldId,
        message,
        describedBy: props['aria-describedby'],
    });

    /*
     * `id` names the input, which is the element that takes focus, so a
     * `label` pointing at it names the combobox.
     */
    return (
        <FieldFrame ref={groupRef} disabled={disabled} invalid={tone === 'invalid'} className={className} style={style}>
            {label && (
                <FieldLabel id={labelId} htmlFor={fieldId} labelMarker={labelMarker} required={required} info={info} name={typeof label === 'string' ? label : undefined}>
                    {label}
                </FieldLabel>
            )}
            <div ref={wrapperRef} className="plus-tree-select-wrapper">
                <FieldBox
                    spacing={spacing}
                    disabled={disabled}
                    state={isOpen ? 'focus' : undefined}
                    className="plus-tree-select-field"
                    {...tones.field}
                    invalidIcon
                    onClick={handleInputClick}
                    elemAfter={(
                        <Icon name="angle-down" size={12} className={`plus-tree-select-arrow ${isOpen ? 'plus-tree-select-arrow-open' : ''}`} />
                    )}
                >
                    <ClippedTooltip text={isOpen ? '' : displayText} placement="top" deps={[displayText, isOpen]}>
                        {({ measureRef }) => (
                            <FieldInput
                                agentState={agentState}
                                agentActions={agentActions}
                                ref={(node) => {
                                    inputRef.current = node;
                                    measureRef.current = node;
                                }}
                                id={fieldId}
                                type="text"
                                readOnly
                                value={displayText}
                                placeholder={placeholder}
                                disabled={disabled}
                                className="plus-field__control plus-tree-select-input"
                                onKeyDown={handleTriggerKeyDown}
                                role="combobox"
                                aria-haspopup="tree"
                                aria-expanded={isOpen}
                                aria-controls={isOpen ? treeId : undefined}
                                aria-labelledby={props['aria-labelledby'] || labelId}
                                aria-required={required || undefined}
                                aria-describedby={describedBy}
                                {...tones.control}
                                {...props}
                            />
                        )}
                    </ClippedTooltip>
                </FieldBox>

                <AnchoredListboxSurface
                    agentName="Options"
                    open={isOpen}
                    anchorRef={wrapperRef}
                    onClose={close}
                    controlRef={inputRef}
                    disabled={disabled}
                    initialFocus={pickedRow}
                    className="plus-tree-select-menu"
                >
                    <div ref={setList} className="plus-listbox-body">
                        <SdkTree
                            className="plus-listbox-options"
                            id={treeId}
                            aria-label={label ? undefined : props['aria-label']}
                            aria-labelledby={props['aria-labelledby'] || labelId}
                            items={nodes}
                            expanded={expanded}
                            onExpandedChange={(next, details) => {
                                if (!details.canceled) setExpanded(next);
                            }}
                            expandOnPress={false}
                            disabled={disabled}
                            controller={controller}
                            {...modeProps}
                        >
                            <TreeRows
                                nodes={nodes}
                                expanded={expanded}
                                draw={draw}
                                check={!multiple}
                                fillChecked
                                checkable={multiple}
                                spacing={spacing}
                            />
                        </SdkTree>
                    </div>
                </AnchoredListboxSurface>
            </div>
            {name && selectedValues.map((v) => (
                <input key={v} type="hidden" name={name} value={v} disabled={disabled} />
            ))}
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>
    );
};

const optionShape = PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.number,
    PropTypes.shape({
        label: PropTypes.string,
        text: PropTypes.string,
        value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        children: PropTypes.array,
        disabled: PropTypes.bool,
    }),
]);

TreeSelect.propTypes = {
    id: PropTypes.string,
    /** Submitted with a form through hidden inputs, one per value. */
    name: PropTypes.string,
    /** The visible label above the field. Without one, pass `aria-label` or `aria-labelledby`. */
    label: PropTypes.node,
    /** Help under the field. With `invalid`, `errorMessage` takes its place and is announced. */
    caption: PropTypes.node,
    /** Text for the info tooltip beside the label. */
    info: PropTypes.node,
    value: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.number,
        PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),
    ]),
    options: PropTypes.arrayOf(optionShape),
    /** Called with the new value and ui-sdk's details when a person or an agent picks. */
    onValueChange: PropTypes.func,
    /** Several values, shown as checkboxes beside the toggle. */
    multiple: PropTypes.bool,
    /** Hint text shown in the field while nothing is selected. Defaults to `Please select`. */
    placeholder: PropTypes.string,
    /** `default` draws 40 and `compact` draws 32. */
    spacing: PropTypes.oneOf(TREE_SELECT_SPACINGS),
    /** The field cannot be opened, and its value is not submitted. */
    disabled: PropTypes.bool,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets `aria-required` on the combobox. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Draws the error border, sets `aria-invalid`, and `errorMessage` becomes the announced caption. */
    invalid: PropTypes.bool,
    errorMessage: PropTypes.node,
    className: PropTypes.string,
    style: PropTypes.object,
};

export default TreeSelect;
