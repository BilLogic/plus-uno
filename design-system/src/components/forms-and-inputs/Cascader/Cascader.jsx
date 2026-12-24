import React, { useCallback, useState, useEffect, useRef, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Listbox, ListboxItem, createListboxController } from '@ui-sdk/react/listbox';
import ClippedTooltip from '@/lib/ClippedTooltip';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps } from '@/lib/field';
import { useAgentLayer } from '@/lib/agentLayer';
import { given, listed, noSuch } from '@/lib/agentRefusal';
import useFieldId from '../useFieldId';
import OptionRow from '@/lib/menu/OptionRow';
import AnchoredListboxSurface from '../_internal/AnchoredListboxSurface';
import {
    getOptionChildren,
    getOptionLabel,
    getOptionText,
    getOptionValue,
    isOptionDisabled,
} from '../_internal/optionShape';
import Icon from '../../images-and-icons/Icon';
import '../_internal/Listbox.scss';
import './Cascader.scss';

/**
 * The default `value`, one array for every render. A fresh `[]` each render
 * would re-run the value sync on every render, which never settles.
 */
const NO_PATH = [];

/** Where focus goes on open: the first column's chosen row, or its first one. */
const FIRST_ROW = '[role="option"][tabindex="0"]';

export const CASCADER_SPACINGS = ['default', 'compact'];

/** The columns on show: the first level, then the children of each value in `trail`. */
const columnsOf = (options, trail) => {
    const columns = [{ options, parentLabel: undefined }];
    let levelOptions = options;
    for (let i = 0; i < trail.length; i++) {
        const found = levelOptions.find((opt) => getOptionValue(opt) === trail[i]);
        if (!found) break;
        const children = getOptionChildren(found);
        if (children.length === 0) break;
        columns.push({ options: children, parentLabel: getOptionText(found) });
        levelOptions = children;
    }
    return columns;
};

const samePrefix = (a, b, count) => {
    if (a.length < count || b.length < count) return false;
    for (let i = 0; i < count; i++) {
        if (a[i] !== b[i]) return false;
    }
    return true;
};

const flattenAgentOptions = (options, prefix = [], ancestorDisabled = false, result = []) => {
    options.forEach((option) => {
        const path = [...prefix, getOptionValue(option)];
        const disabled = ancestorDisabled || isOptionDisabled(option);
        const children = getOptionChildren(option);
        result.push({
            path,
            label: getOptionText(option),
            hasOptions: children.length > 0,
            disabled,
        });
        if (children.length > 0) {
            flattenAgentOptions(children, path, disabled, result);
        }
    });
    return result;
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

/** The field's input. It takes the Tooltip's props itself, so the agent layer sits inside it. */
const FieldInput = ({ agentState, agentActions, ...props }) => useAgentLayer(
    { name: 'cascader', state: agentState, actions: agentActions },
    <input {...props} />,
);

FieldInput.propTypes = {
    agentState: PropTypes.object.isRequired,
    agentActions: PropTypes.object.isRequired,
};

/** One column of options in the open Cascader popup. */
const CascaderColumn = ({
    index,
    id,
    options,
    label,
    labelledBy,
    value,
    spacing,
    disabled,
    focusRequest,
    onPress,
    onPreview,
    onStepOut,
}) => {
    const [controller] = useState(createListboxController);

    // Runs on every commit: the request is served by whichever commit first has the column.
    useEffect(() => {
        if (focusRequest.current?.column !== index) return;
        const { value: target } = focusRequest.current;
        focusRequest.current = null;
        if (target !== undefined) controller.highlight(target);
        controller.focus();
    });

    const handleKeyDown = (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowRight') {
            event.preventDefault();
            const highlighted = controller.getHighlighted();
            const option = options.find((opt) => getOptionValue(opt) === highlighted);
            if (option && getOptionChildren(option).length > 0) {
                onPress(option, { reason: 'keyboard', event });
            }
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            if (index > 0) {
                onStepOut(index);
            }
        }
    };

    return (
        <Listbox
            className="plus-listbox-options plus-cascader-column"
            id={id}
            aria-label={label}
            aria-labelledby={labelledBy}
            value={value}
            itemToValue={String}
            activation="manual"
            deselectable
            loop={false}
            disabled={disabled}
            controller={controller}
            onKeyDown={handleKeyDown}
            onValueChange={(nextValue, details) => {
                // With deselectable, null means the already-selected row was pressed again.
                const targetValue = nextValue === null ? value : nextValue;
                const option = options.find((opt) => getOptionValue(opt) === targetValue);
                if (option) onPress(option, details);
            }}
        >
            {options.map((option, optionIndex) => {
                const optionValue = getOptionValue(option);
                const optionDisabled = isOptionDisabled(option);
                const hasChildren = getOptionChildren(option).length > 0;
                return (
                    <ListboxItem
                        key={optionIndex}
                        value={optionValue}
                        label={getOptionText(option)}
                        disabled={optionDisabled}
                        onMouseEnter={() => {
                            if (!disabled && !optionDisabled) onPreview(option);
                        }}
                        render={(sdkProps, state) => (
                            <OptionRow
                                {...sdkProps}
                                label={getOptionLabel(option)}
                                selected={state.selected}
                                disabled={state.disabled}
                                check={false}
                                spacing={spacing}
                                elemAfter={hasChildren ? <OptionRow.Chevron /> : undefined}
                            />
                        )}
                    />
                );
            })}
        </Listbox>
    );
};

CascaderColumn.propTypes = {
    index: PropTypes.number.isRequired,
    id: PropTypes.string,
    options: PropTypes.arrayOf(optionShape).isRequired,
    label: PropTypes.string,
    labelledBy: PropTypes.string,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    spacing: PropTypes.oneOf(CASCADER_SPACINGS).isRequired,
    disabled: PropTypes.bool.isRequired,
    focusRequest: PropTypes.shape({ current: PropTypes.object }).isRequired,
    onPress: PropTypes.func.isRequired,
    onPreview: PropTypes.func.isRequired,
    onStepOut: PropTypes.func.isRequired,
};

/** Cascader: a field that picks one path through nested options, one level at a time. */
const Cascader = ({
    id,
    name,
    label,
    caption,
    info,
    value = NO_PATH,
    options = [],
    onValueChange,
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
}) => {

    const [isOpen, setIsOpen] = useState(false);
    const [path, setPath] = useState(value || []);
    const [trail, setTrail] = useState(value || []);
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);
    const focusRequest = useRef(null);
    const isOpenRef = useRef(isOpen);
    isOpenRef.current = isOpen;
    // The last full choice. A half path set while choosing is not kept here.
    const settledRef = useRef(value || []);

    const fieldId = useFieldId(id);
    const menuId = `${fieldId}-menu`;
    const listId = `${fieldId}-list`;
    const labelId = label ? `${fieldId}-label` : undefined;
    // The field and its first column share a name.
    const labelledBy = props['aria-labelledby'] || labelId;

    // Sync with value prop; when open, the visible columns follow too.
    useEffect(() => {
        const next = value || [];
        settledRef.current = next;
        setPath(next);
        if (isOpenRef.current) setTrail(next);
    }, [value]);

    const columns = useMemo(() => columnsOf(options, trail), [options, trail]);
    const agentOptions = useMemo(() => flattenAgentOptions(options), [options]);

    // Get display text for input field
    const displayText = useMemo(() => {
        if (path.length === 0) return '';

        const items = [];
        let levelOptions = options;

        for (let i = 0; i < path.length; i++) {
            const pathValue = path[i];
            const foundOption = levelOptions.find((opt) => getOptionValue(opt) === pathValue);

            if (foundOption) {
                items.push(getOptionText(foundOption));

                const children = getOptionChildren(foundOption);
                if (children.length > 0) {
                    levelOptions = children;
                }
            }
        }

        return items.join(' / ');
    }, [options, path]);

    const openMenu = useCallback(() => {
        if (disabled) return;
        // Opening moves focus in by itself; asking again from the field goes back to the first column.
        if (isOpenRef.current) focusRequest.current = { column: 0 };
        // A new array, so an already open menu also commits and serves the request.
        setTrail([...path]);
        setIsOpen(true);
    }, [disabled, path]);

    // Every close without a commit: a half path goes back to the last full choice.
    const dismiss = useCallback(() => {
        setPath(settledRef.current);
        setIsOpen(false);
    }, []);

    // Disabled while open closes the menu the same way.
    useEffect(() => {
        if (disabled && isOpenRef.current) dismiss();
    }, [disabled, dismiss]);

    const handleInputClick = () => {
        if (disabled) return;
        if (isOpen) dismiss();
        else openMenu();
    };

    /**
     * @param {React.KeyboardEvent} event
     */
    const handleTriggerKeyDown = (event) => {
        if (disabled) return;
        if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openMenu();
        } else if (event.key === 'Escape' && isOpen) {
            event.preventDefault();
            dismiss();
        }
    };

    const commit = useCallback((next, details) => {
        onValueChange?.(next, details);
        if (details?.canceled) return;
        settledRef.current = next;
        setPath(next);
        setIsOpen(false);
    }, [onValueChange]);

    const pressOption = useCallback((columnIndex, option, details) => {
        if (disabled || isOptionDisabled(option)) return;
        // Build from trail so a hovered branch's child joins that branch, not the old path.
        const next = [...trail.slice(0, columnIndex), getOptionValue(option)];
        const children = getOptionChildren(option);

        if (children.length > 0) {
            if (details?.event?.type === 'keydown') {
                focusRequest.current = { column: columnIndex + 1 };
            }
            setPath(next);
            setTrail(next);
        } else {
            commit(next, details);
        }
    }, [disabled, trail, commit]);

    const handlePreview = useCallback((columnIndex, option) => {
        if (disabled || isOptionDisabled(option)) return;
        const children = getOptionChildren(option);
        setTrail((prev) => (children.length > 0
            ? [...prev.slice(0, columnIndex), getOptionValue(option)]
            : prev.slice(0, columnIndex)));
    }, [disabled]);

    const handleStepOut = useCallback((columnIndex) => {
        focusRequest.current = { column: columnIndex - 1, value: trail[columnIndex - 1] };
        setTrail((prev) => prev.slice(0, columnIndex));
    }, [trail]);

    const agentState = useMemo(() => ({
        value: path,
        options: agentOptions,
        open: isOpen,
        disabled,
        invalid,
        required,
    }), [path, agentOptions, isOpen, disabled, invalid, required]);

    const agentActions = useMemo(() => ({
        // Not `open` and `close`: with a list as the value, ui-sdk reads those as "open which item?".
        setOpen: (next) => (next ? openMenu() : dismiss()),
        setValue: (next) => {
            if (disabled) return;
            if (!Array.isArray(next) || next.length === 0) throw new Error(`setValue takes a list with the option of each level, first level first, not ${given(next)}. Nothing changed.`);
            let levelOptions = options;
            const resolved = [];
            for (let i = 0; i < next.length; i++) {
                const wanted = String(next[i]);
                const found = levelOptions.find((opt) => String(getOptionValue(opt)) === wanted);
                const open = levelOptions.filter((opt) => !isOptionDisabled(opt)).map((opt) => String(getOptionValue(opt)));
                if (!found || isOptionDisabled(found)) throw noSuch(i ? `option under ${given(resolved.join(' > '))}` : 'option', wanted, open);
                resolved.push(getOptionValue(found));
                const children = getOptionChildren(found);
                if (i < next.length - 1) {
                    if (children.length === 0) throw new Error(`${given(wanted)} is the last level, so nothing goes under it. Nothing changed.`);
                    levelOptions = children;
                } else if (children.length > 0) {
                    throw new Error(`${given(wanted)} has levels under it, so it can't be the last. Nothing changed. Add one of: ${listed(children.map((opt) => String(getOptionValue(opt))))}.`);
                }
            }
            commit(resolved, { reason: 'agent', event: null });
        },
    }), [disabled, options, openMenu, dismiss, commit]);

    const tone = invalid ? 'invalid' : 'help';
    const tones = toneProps(tone);
    const message = (invalid && errorMessage) || caption;
    const { messageId, describedBy } = fieldDescription({
        fieldId,
        message,
        describedBy: props['aria-describedby'],
    });

    /*
     * `id` names the input, which is the element focus lands on, so a `label`
     * pointing at it names the combobox.
     */
    return (
        <FieldFrame disabled={disabled} invalid={tone === 'invalid'} className={className} style={style}>
            {label && (
                <FieldLabel id={labelId} htmlFor={fieldId} labelMarker={labelMarker} required={required} info={info} name={typeof label === 'string' ? label : undefined}>
                    {label}
                </FieldLabel>
            )}
            <div ref={wrapperRef} className="plus-cascader-wrapper">
                <FieldBox
                    spacing={spacing}
                    disabled={disabled}
                    state={isOpen ? 'focus' : undefined}
                    className="plus-cascader-field"
                    {...tones.field}
                    invalidIcon
                    onClick={handleInputClick}
                    elemAfter={(
                        <Icon name="angle-down" size={12} className={`plus-cascader-arrow ${isOpen ? 'plus-cascader-arrow-open' : ''}`} />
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
                                className="plus-field__control plus-cascader-input"
                                onKeyDown={handleTriggerKeyDown}
                                role="combobox"
                                aria-haspopup="listbox"
                                aria-expanded={isOpen}
                                aria-controls={isOpen ? listId : undefined}
                                aria-labelledby={labelledBy}
                                aria-required={required || undefined}
                                aria-describedby={describedBy}
                                {...tones.control}
                                {...props}
                            />
                        )}
                    </ClippedTooltip>
                </FieldBox>

                {/* The listbox surface; its body holds one column per level. */}
                <AnchoredListboxSurface
                    open={isOpen}
                    anchorRef={wrapperRef}
                    onClose={dismiss}
                    controlRef={inputRef}
                    initialFocus={FIRST_ROW}
                    className="plus-cascader-menu"
                    id={menuId}
                    // An agent reads and sets the path on the field, where the field's own marks apply.
                    data-agent-hidden=""
                >
                    <div className="plus-listbox-body plus-cascader-columns">
                        {columns.map((column, index) => (
                            <CascaderColumn
                                key={JSON.stringify(trail.slice(0, index))}
                                index={index}
                                options={column.options}
                                id={index === 0 ? listId : undefined}
                                label={index === 0 ? (props['aria-label'] ?? 'Options') : `Options under ${column.parentLabel}`}
                                labelledBy={index === 0 ? labelledBy : undefined}
                                value={samePrefix(trail, path, index) ? (path[index] ?? null) : null}
                                spacing={spacing}
                                disabled={disabled}
                                focusRequest={focusRequest}
                                onPress={(option, details) => pressOption(index, option, details)}
                                onPreview={(option) => handlePreview(index, option)}
                                onStepOut={handleStepOut}
                            />
                        ))}
                    </div>
                </AnchoredListboxSurface>
            </div>
            {name && path.map((v, level) => (
                <input key={level} type="hidden" name={name} value={v} disabled={disabled} />
            ))}
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>
    );
};

Cascader.propTypes = {
    id: PropTypes.string,
    /** Submitted with a form through hidden inputs, one per path segment. */
    name: PropTypes.string,
    /** The visible label above the field. Without one, pass `aria-label` or `aria-labelledby`. */
    label: PropTypes.node,
    /** Help under the field. With `invalid`, `errorMessage` takes its place and is announced. */
    caption: PropTypes.node,
    /** Text for the info tooltip beside the label. */
    info: PropTypes.node,
    /** The chosen path, outermost value first. */
    value: PropTypes.arrayOf(
        PropTypes.oneOfType([PropTypes.string, PropTypes.number])
    ),
    /** The first level. An option with `children` opens the next column. */
    options: PropTypes.arrayOf(optionShape),
    /** Called with the whole path and ui-sdk's details when a person or an agent picks a last level. */
    onValueChange: PropTypes.func,
    /** Hint text shown in the field while no path is selected. Defaults to `Please select`. */
    placeholder: PropTypes.string,
    /** `default` draws 40 and `compact` draws 32. */
    spacing: PropTypes.oneOf(CASCADER_SPACINGS),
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

export default Cascader;
