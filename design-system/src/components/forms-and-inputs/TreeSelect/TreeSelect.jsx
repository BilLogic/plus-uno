import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Tree as SdkTree, toggleTreeChecked, visibleTreeRows } from '@ui-sdk/react/tree';
import ClippedTooltip from '@/lib/ClippedTooltip';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps } from '@/lib/field';
import { resolveLegacyProps } from '@/lib/legacyProps';
import { useAgentLayer } from '@/lib/agentLayer';
import useFieldId from '../useFieldId';
import AnchoredListboxSurface from '../_internal/AnchoredListboxSurface';
import TreeRows, { useTreeChecks } from '../_internal/TreeRows';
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

/** Values of every ancestor of `key` in `nodes` (outermost first). */
const findAncestorValues = (nodes, key, trail = []) => {
    for (const node of nodes) {
        if (node.value === key) return trail;
        if (node.children?.length) {
            const found = findAncestorValues(node.children, key, [...trail, node.value]);
            if (found) return found;
        }
    }
    return null;
};

const FocusOnOpen = ({ treeRef, nodes, expanded, target }) => {
    useEffect(() => {
        const tree = treeRef.current;
        if (!tree) return;
        const rows = visibleTreeRows(nodes, expanded);
        const foundIndex = target !== undefined
            ? rows.findIndex(({ item }) => item.value === target)
            : -1;
        const index = foundIndex >= 0 ? foundIndex : 0;
        const row = tree.querySelectorAll('[role="treeitem"]')[index];
        if (!row) return;
        // preventScroll: the popup is not placed yet and the page would jump.
        row.focus({ preventScroll: true });
        const body = row.closest('.plus-listbox-body');
        if (body) {
            const rowRect = row.getBoundingClientRect();
            const bodyRect = body.getBoundingClientRect();
            if (rowRect.top < bodyRect.top) {
                body.scrollTop -= bodyRect.top - rowRect.top;
            } else if (rowRect.bottom > bodyRect.bottom) {
                body.scrollTop += rowRect.bottom - bodyRect.bottom;
            }
        }
        // Only run on mount when the popup opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return null;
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
const TreeSelect = (rawProps) => {
    const {
        id,
        name,
        label,
        caption,
        info,
        value,
        options = [],
        onChange,
        onValueChange,
        isMulti = false,
        placeholder = 'Please select',
        spacing = 'default',
        disabled = false,
        labelMarker,
        required = false,
        invalid = false,
        errorMessage,
        className = '',
        style,
        ...props
    } = resolveLegacyProps('TreeSelect', rawProps);

    const [isOpen, setIsOpen] = useState(false);
    const [expanded, setExpanded] = useState([]);
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);
    const treeRef = useRef(null);

    const fieldId = useFieldId(id);
    const treeId = `${fieldId}-tree`;
    const labelId = label ? `${fieldId}-label` : undefined;

    const { nodes, byKey } = useMemo(() => buildTreeData(options), [options]);
    const agentOptions = useMemo(() => flattenAgentOptions(options), [options]);

    const { controller, checkProps, collection, enabled } = useTreeChecks({
        nodes,
        checkable: isMulti,
    });

    const selectedValues = useMemo(() => {
        if (isMulti) return Array.isArray(value) ? value : [];
        return value === undefined || value === null || value === '' ? [] : [value];
    }, [value, isMulti]);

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
        onChange?.(nextValue);
    }, [onValueChange, onChange]);

    // Trigger text: single shows the node label; isMulti shows the top-most
    // checked nodes (a fully-checked parent stands in for its children).
    const displayText = useMemo(() => {
        if (selectedValues.length === 0) return '';

        if (!isMulti) {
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
    }, [options, byKey, selectedValues, selectedKeys, selectedKeySet, isMulti]);

    const openTree = useCallback(() => {
        if (disabled) return;
        setExpanded((previous) => {
            const next = new Set(previous);
            selectedKeys.forEach((selectedKey) => {
                const ancestors = findAncestorValues(nodes, selectedKey);
                if (ancestors) ancestors.forEach((ancestor) => next.add(ancestor));
            });
            return next.size === previous.length ? previous : Array.from(next);
        });
        setIsOpen(true);
    }, [disabled, nodes, selectedKeys]);

    const closeAndReturnFocus = useCallback(() => {
        setIsOpen(false);
        if (inputRef.current) inputRef.current.focus();
    }, []);

    const handleClose = useCallback((reason) => {
        if (reason === 'escape') {
            closeAndReturnFocus();
        } else {
            setIsOpen(false);
        }
    }, [closeAndReturnFocus]);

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

    const modeProps = isMulti
        ? {
            ...checkProps,
            checked: selectedKeys,
            onCheckedChange: (next, details) => emitChange(next.map(toOriginal), details),
        }
        : {
            value: selectedKeys[0] ?? null,
            onValueChange: (next, details) => {
                if (next !== null) emitChange(toOriginal(next), details);
                closeAndReturnFocus();
            },
            onAction: () => closeAndReturnFocus(),
        };

    const focusTarget = selectedKeys.find((key) => byKey.has(key));

    const agentState = useMemo(() => ({
        value: selectedValues.length === 0 ? null : (isMulti ? selectedValues : selectedValues[0]),
        options: agentOptions,
        open: isOpen,
        multiple: isMulti,
        disabled,
        invalid,
        required,
    }), [selectedValues, isMulti, agentOptions, isOpen, disabled, invalid, required]);

    const agentActions = useMemo(() => ({
        open: openTree,
        close: () => setIsOpen(false),
        setValue: (next) => {
            if (disabled) return;
            if (!isMulti) {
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
            let checkedKeys = [];
            wantedKeys.forEach((key) => {
                if (!checkedKeys.includes(key)) {
                    checkedKeys = toggleTreeChecked(collection, checkedKeys, key, {
                        strategy: 'branch',
                        checkable: enabled,
                    });
                }
            });
            emitChange(checkedKeys.map(toOriginal), { reason: 'agent', event: null });
        },
    }), [disabled, isMulti, openTree, byKey, emitChange, collection, enabled, toOriginal]);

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
        <FieldFrame disabled={disabled} invalid={tone === 'invalid'} className={className} style={style}>
            {label && (
                <FieldLabel id={labelId} htmlFor={fieldId} labelMarker={labelMarker} isRequired={required} info={info} name={typeof label === 'string' ? label : undefined}>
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
                    open={isOpen}
                    anchorRef={wrapperRef}
                    onClose={handleClose}
                    className="plus-tree-select-menu"
                >
                    <div className="plus-listbox-body">
                        <SdkTree
                            ref={treeRef}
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
                                check={!isMulti}
                                fillChecked
                                checkable={isMulti}
                                spacing={spacing}
                            />
                        </SdkTree>
                        {isOpen && (
                            <FocusOnOpen
                                treeRef={treeRef}
                                nodes={nodes}
                                expanded={expanded}
                                target={focusTarget}
                            />
                        )}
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
        isDisabled: PropTypes.bool,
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
    /** Use `onValueChange`. Still called with the new value. */
    onChange: PropTypes.func,
    /** Called with the new value and ui-sdk's details when a person or an agent picks. */
    onValueChange: PropTypes.func,
    /** Several values, shown as checkboxes beside the toggle. */
    isMulti: PropTypes.bool,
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
