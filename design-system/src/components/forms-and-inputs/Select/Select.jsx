import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { isComposing } from '@ui-sdk/core';
import { Combobox, ComboboxInput, createComboboxController } from '@ui-sdk/react/combobox';
import { Select as SdkSelect, SelectTrigger } from '@ui-sdk/react/select';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps } from '@/lib/field';
import { useLayer } from '@/lib/overlay';
import { pressKeepsFocus } from '@/lib/pressKeepsFocus';
import clearLabel from '../_internal/clearLabel';
import ListboxMessage from '../_internal/ListboxMessage';
import OptionList, { OptionListSurface, comboboxParts, selectParts, toListItems } from '../_internal/OptionList';
import { normalizeOption } from '../_internal/optionShape';
import SelectTags from '../_internal/SelectTags';
import { SEARCH_FIRST_ABOVE, matchesText, selectList } from '../_internal/selectList';
import useOpenState from '../_internal/useOpenState';
import useOptionSource from '../_internal/useOptionSource';
import useStagedValue from '../_internal/useStagedValue';
import useFieldId from '../useFieldId';
import { Button } from '../../buttons/Button/Button';
import { IconButton } from '../../buttons/IconButton/IconButton';
import Icon from '../../images-and-icons/Icon';
import ClippedTooltip from '@/lib/ClippedTooltip';
import './Select.scss';

export { SEARCH_FIRST_ABOVE };

export const SELECT_SPACINGS = ['default', 'compact'];

const LOAD_FAILED = "Couldn't load options";

const isEmpty = (value) => value === undefined || value === null || value === ''
    || (Array.isArray(value) && value.length === 0);

/**
 * Select — pick one value, or several, from a list, on `_Field` with a ui-sdk
 * Combobox (typed in) or Select (only picked from) under it, drawn with the
 * shared `OptionList`.
 *
 * - **The field is the combobox.** Focus stays in it, and ui-sdk points its
 *   `aria-activedescendant` at the highlighted row. The field is a text input:
 *   typing in it filters the list. With `isSearchable={false}` it is a
 *   select-only combobox. Tab closes the list and moves on.
 * - **Agents.** An agent can read the field and its value, open it, and set
 *   its value; ui-sdk provides these on the field itself.
 * - **Values are ids; options are objects.** `value` is an option's `value` (an
 *   array with `isMulti`), controlled or not.
 * - **`isMulti`** shows Tags in a TagGroup (`displayMode="tags"`). They wrap
 *   by default, so the field is as tall as its tag rows; `lineWrap={false}`
 *   keeps one row that scrolls sideways, and `truncate` collapses them into
 *   "+n" without focus.
 * - **Trailing** holds the plain ✕ clear button (not a tab stop; Delete does
 *   the same) and the caret; the list's footer also carries a subtle "Clear"
 *   action for the pointer while a value is set (Tab closes the list, so the
 *   keyboard clears with Delete).
 */
const Select = ({
    id,
    name,
    label,
    caption,
    isMulti = false,
    options = [],
    value,
    defaultValue,
    placeholder = 'Select...',
    isSearchable = true,
    isCreatable = false,
    onCreate,
    createOption,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    defaultSearchTerm = '',
    displayMode = 'tags',
    lineWrap = true,
    truncate = false,
    marker = 'check',
    spacing = 'default',
    disabled: disabledProp = false,
    readOnly = false,
    labelMarker,
    required = false,
    info,
    invalid = false,
    errorMessage,
    isValid = false,
    successMessage,
    commitOnClose = false,
    clearable,
    selectAll = false,
    maxSelections,
    dependsOn,
    isLoading = false,
    loadOptions,
    recent,
    suggested,
    onValueChange,
    onChange,
    onFocus,
    onBlur,
    className = '',
    style,
    ...props
}) => {
    const multi = isMulti;
    // A required single pick cannot be emptied; multi and optional fields can.
    const canClear = clearable ?? (multi || !required);
    const fieldId = useFieldId(id);
    const listId = `${fieldId}-listbox`;
    const labelId = label ? `${fieldId}-label` : undefined;

    /* ---------- dependent field ---------- */
    const waiting = Boolean(dependsOn) && isEmpty(dependsOn.value);
    const disabled = disabledProp || waiting;
    const live = !disabled && !readOnly;

    /* ---------- value, staged for `commitOnClose` ---------- */
    // ui-sdk's details for the change being made now, so `onValueChange` can say why.
    const reasonRef = useRef(null);
    const emit = (next) => {
        onValueChange?.(next, { reason: reasonRef.current?.reason ?? 'close', event: reasonRef.current?.event });
        onChange?.(next);
    };
    const picked = useStagedValue({ multi, value, defaultValue, onChange: emit, staged: multi && commitOnClose });
    const { empty, committed, committedList, current, commit } = picked;

    /* ---------- open, filter ---------- */
    // The text typed since the list opened; null when the field shows the value.
    const [typed, setTyped] = useState(defaultSearchTerm || null);
    const filter = typed ?? '';
    // An input method is still writing the word: a loader waits for the finished one.
    const [composing, setComposing] = useState(false);
    const [focused, setFocused] = useState(false);
    // Set when the form blocked a submit because this required field was empty.
    const [missing, setMissing] = useState(false);
    const standInRef = useRef(null);

    useEffect(() => { setTyped(defaultSearchTerm || null); }, [defaultSearchTerm]);

    // Closing, whoever closed it: the typed text goes, and staged picks land.
    const { open: isOpen, openList, closeList, setOpen } = useOpenState({
        open: openProp,
        defaultOpen,
        onOpenChange,
        withDetails: true,
        enabled: live,
        onOpen: picked.beginStaging,
        onClose: () => {
            setTyped(null);
            picked.endStaging();
        },
    });
    const shown = isOpen && live;

    /* ---------- options: given, created, loaded ---------- */
    const source = useOptionSource({ options, loadOptions, filter, composing, shown });
    const { all, optionFor, textFor, paging } = source;

    /* ---------- what the list shows ---------- */
    const {
        searchFirst, waitingForSearch, atLimit, listOptions, listFilter, offerSelectAll,
    } = selectList({
        all,
        filter,
        current,
        multi,
        maxSelections,
        hasLoader: Boolean(loadOptions),
        recent,
        suggested,
        optionFor,
        selectAll,
        live,
    });
    // A read-only value is text to read, not an input to type in: it wraps and is never clipped.
    const typeable = !readOnly && (isSearchable || isCreatable || searchFirst || Boolean(loadOptions));

    // We filter, not ui-sdk, so search-first, loaders and Select all stay in charge.
    const visible = listFilter
        ? listOptions.filter((option) => matchesText(normalizeOption(option).text, listFilter.trim()))
        : listOptions;

    const controlRef = useRef(null);
    const optionListRef = useRef(null);
    // Moves the highlight for Home and End, which ui-sdk leaves to the text caret.
    const [controller] = useState(() => createComboboxController());
    // The anchor must be the element, so it is held in state.
    const [fieldEl, setFieldEl] = useState(null);
    // Whether the list was open when the current press began, before ui-sdk answered it.
    const openAtPress = useRef(false);
    // Whether ui-sdk already asked to open or close during this press, so the click does not ask again.
    const askedAtPress = useRef(false);
    const isOpenRef = useRef(isOpen);
    isOpenRef.current = isOpen;
    useEffect(() => {
        const note = (event) => {
            if (!fieldEl?.contains(event.target)) return;
            openAtPress.current = isOpenRef.current;
            askedAtPress.current = false;
        };
        window.addEventListener('pointerdown', note, true);
        return () => window.removeEventListener('pointerdown', note, true);
    }, [fieldEl]);

    const insideWidget = (node) => Boolean(node) && (
        fieldEl?.closest('.plus-select-wrapper')?.contains(node) || layer.surfaceNode?.contains(node)
    );

    // `useLayer` guards the closes ui-sdk asks for (a Modal behind, a list opened from this one).
    const layer = useLayer({
        placement: 'bottom-start',
        anchor: fieldEl,
        layer: '--layer-popup',
        open: shown,
        onOpenChange: (next, details) => {
            askedAtPress.current = true;
            setOpen(next, details);
        },
    });

    /* ---------- choosing ---------- */
    // ui-sdk closes a single list after a pick, so nothing here asks to close.
    const choose = (next) => {
        if (multi && commitOnClose && isOpen) picked.stage(next);
        else commit(next);
        // A pick starts the next search. Select all changes several at once, and keeps the rows it changed in view.
        if (multi && filter && Math.abs(next.length - current.length) === 1) setTyped(null);
    };

    /** Runs `fn` with `reason` for `onValueChange`. */
    const because = (reason, fn) => {
        reasonRef.current = { reason };
        try { fn(); } finally { reasonRef.current = null; }
    };

    // Every change ui-sdk makes comes through here: a pick, Backspace, Select all, a clear, an agent.
    const handleValueChange = (next, details) => {
        if (details.reason === 'input-change' && !canClear) {
            details.cancel();
            return;
        }
        reasonRef.current = details;
        try {
            choose(multi ? (next ?? []) : (next ?? ''));
        } finally {
            reasonRef.current = null;
        }
    };

    const handleQueryChange = (text, details) => {
        // Only typing is the user's text; every other reason is ui-sdk putting the value's text back.
        setTyped(details.reason === 'input-change' ? text : null);
        setComposing(Boolean(details.composing));
    };

    const create = (text) => {
        if (onCreate) onCreate(text);
        // A host can turn the typed text into its own option (a time picker
        // reads "1430" as 2:30 PM), or refuse it with null.
        const option = createOption ? createOption(text) : { value: text, label: text };
        if (!option) return;
        if (!source.optionFor(option.value)) source.addCreated(option);
        because('item-press', () => choose(multi ? [...current, option.value] : option.value));
    };

    const removeValue = (optionValue) => {
        because('remove-press', () => picked.change(current.filter((v) => v !== optionValue)));
    };

    const clear = () => {
        setTyped(null);
        // Staging for `commitOnClose`: the clear lands with the rest, on close.
        because('clear-press', () => picked.change(empty));
    };

    /* ---------- the parent changed: the child's value no longer applies ---------- */
    const parentValue = dependsOn ? dependsOn.value : undefined;
    const lastParent = useRef(parentValue);
    useEffect(() => {
        const prev = lastParent.current;
        lastParent.current = parentValue;
        const same = Array.isArray(prev) && Array.isArray(parentValue)
            ? prev.join('\u0000') === parentValue.join('\u0000')
            : prev === parentValue;
        if (!dependsOn || same) return;
        picked.dropStaging();
        if (!isEmpty(committed)) commit(empty);
        // Only a change of parent clears; the child's own value is not a cause.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parentValue]);

    /* ---------- events ---------- */
    const hasValue = !isEmpty(current);
    const clearName = clearLabel(typeof label === 'string' ? label : props['aria-label'], 'selection');

    const handleKeyDown = (event) => {
        if (props.onKeyDown) props.onKeyDown(event);
        if (event.defaultPrevented || disabled || isComposing(event)) return;
        const typing = typeable && filter;
        if (!live) return;
        if (event.key === 'Delete' && canClear && hasValue && !typing) {
            event.preventDefault();
            clear();
            return;
        }
        // In an empty input Home and End walk the list; with text they move the caret.
        if (isOpen && typeable && (event.key === 'Home' || event.key === 'End') && !event.target.value) {
            const enabled = visible.map((option) => normalizeOption(option)).filter((option) => !option.isDisabled);
            const edge = event.key === 'Home' ? enabled[0] : enabled[enabled.length - 1];
            if (edge) {
                event.preventDefault();
                controller.highlight(edge.value);
            }
            return;
        }
        // The list has no rows to pick when its first page failed: Enter tries again.
        if (event.key === 'Enter' && isOpen && paging.firstFailed) {
            event.preventDefault();
            paging.retry();
            return;
        }
        // ui-sdk opens a closed list on the arrow keys, and a form must not submit on Enter.
        if (!isOpen && event.key === 'Enter' && typeable) {
            event.preventDefault();
            openList();
        }
    };

    const handleFieldClick = (event) => {
        if (!live) return;
        const target = event.target;
        // A Tag's ×, the clear button and "+n" are their own buttons.
        if (target.closest('button')) return;
        if (askedAtPress.current) {
            controlRef.current?.focus();
            return;
        }
        const inControl = controlRef.current?.contains(target);
        // ui-sdk's trigger answers its own press: one press must never open and close.
        if (inControl && !typeable) return;
        const caret = target.closest('.plus-select-caret');
        if (caret || !typeable) {
            if (openAtPress.current) closeList(); else openList();
        } else if (!openAtPress.current) {
            openList();
        }
        openAtPress.current = false;
        controlRef.current?.focus();
    };

    const handleFocus = (event) => {
        if (insideWidget(event.relatedTarget)) return;
        setFocused(true);
        if (onFocus) onFocus(event);
    };

    const handleBlur = (event) => {
        if (insideWidget(event.relatedTarget)) return;
        setFocused(false);
        if (onBlur) onBlur(event);
    };

    /* ---------- the caption ---------- */
    const isMissing = missing && isEmpty(committedList);
    const tone = invalid || isMissing ? 'invalid' : (isValid ? 'success' : 'help');
    const tones = toneProps(tone);
    let message = ((invalid || isMissing) && errorMessage) || (isValid && successMessage) || caption;
    if (waiting) message = `Choose ${dependsOn.label || 'the field above'} first`;
    else if (atLimit && !caption) message = `You can pick up to ${maxSelections}`;
    const { messageId, describedBy } = fieldDescription({
        fieldId,
        message,
        describedBy: props['aria-describedby'],
    });

    /* ---------- the field's content ---------- */
    const singleText = !multi && hasValue ? textFor(current) : '';
    const comboName = label || props['aria-label'] || props['aria-labelledby'] ? undefined : placeholder;

    // ui-sdk sets the combobox role, `aria-expanded`, `aria-controls`, `aria-activedescendant` and
    // `aria-autocomplete` on the typed input and the picked trigger; only a read-only div needs its own.
    const comboProps = {
        ...props,
        id: fieldId,
        ref: controlRef,
        'aria-labelledby': props['aria-labelledby'] || labelId,
        'aria-label': props['aria-label'] || comboName,
        'aria-required': required || undefined,
        ...tones.control,
        'aria-readonly': readOnly || undefined,
        'aria-describedby': describedBy,
        onKeyDown: handleKeyDown,
    };

    // A single value wider than the field ends in an ellipsis. A field that is
    // typed in has no Tooltip: focus reaches the value. One that is only picked
    // from (`isSearchable={false}`) opens the full text in a Tooltip on hover and
    // focus, only while it is clipped and only while the list is closed (the open
    // list shows the same value in its row).
    const triggerText = (measureRef) => (
        !multi || displayMode === 'text' ? (
            <span ref={measureRef} className={`plus-select-text${hasValue ? '' : ' plus-select-placeholder'}`}>
                {hasValue ? (multi ? current.map(textFor).join(', ') : singleText) : placeholder}
            </span>
        ) : (
            !hasValue && <span className="plus-select-text plus-select-placeholder">{placeholder}</span>
        )
    );

    const buildControl = (measureRef) => {
        if (typeable) {
            return (
                <ComboboxInput
                    {...comboProps}
                    ref={(node) => {
                        controlRef.current = node;
                        if (measureRef) measureRef.current = node;
                    }}
                    type="text"
                    className="plus-field__control plus-select-input"
                    autoComplete="off"
                    aria-disabled={disabled || undefined}
                    placeholder={multi ? (hasValue ? '' : placeholder) : (singleText || placeholder)}
                    onClick={(event) => { if (typed === null && !multi) event.currentTarget.select(); }}
                />
            );
        }
        if (readOnly) {
            // Nothing to open: the value is text to read, and the field stays focusable.
            return (
                <div
                    {...comboProps}
                    role="combobox"
                    aria-expanded="false"
                    className="plus-select-combobox"
                    tabIndex={0}
                >
                    {triggerText(measureRef)}
                </div>
            );
        }
        return (
            <SelectTrigger
                {...comboProps}
                render={<div />}
                className="plus-select-combobox"
                tabIndex={disabled ? undefined : 0}
                aria-disabled={disabled || undefined}
            >
                {triggerText(measureRef)}
            </SelectTrigger>
        );
    };

    // The wrapper stays for every single Select that is not typed in, so picking a value never remounts the control.
    const control = !multi && !typeable ? (
        <ClippedTooltip text={shown || readOnly || disabled ? '' : singleText} placement="top" deps={[singleText, shown]}>
            {({ measureRef }) => buildControl(measureRef)}
        </ClippedTooltip>
    ) : buildControl(null);

    const tags = multi && hasValue ? (
        <SelectTags
            displayMode={displayMode}
            values={current}
            textFor={textFor}
            onRemove={removeValue}
            live={live}
            disabled={disabled}
            label={typeof label === 'string' ? label : props['aria-label']}
            collapsed={truncate && !(focused || shown || readOnly)}
            onOverflowClick={() => { openList(); controlRef.current?.focus(); }}
        />
    ) : null;

    const trailing = (
        <>
            {canClear && hasValue && live && (
                <IconButton
                    icon="xmark"
                    label={clearName}
                    appearance="subtle"
                    spacing={spacing}
                    tabIndex={-1}
                    className="plus-field-clear"
                    onMouseDown={pressKeepsFocus}
                    onClick={() => { clear(); controlRef.current?.focus(); }}
                />
            )}
            {!readOnly && (
                <Icon name={shown ? 'angle-up' : 'angle-down'} className="plus-select-caret" />
            )}
        </>
    );

    /* ---------- the list's header and footer ---------- */
    // "Select all" is a row in the list, not part of the header.
    const header = waitingForSearch
        ? <span className="plus-select-hint">{`Type to search ${all.length} options`}</span>
        : null;

    let footerMessage = null;
    if (atLimit) {
        footerMessage = <ListboxMessage kind="limit">{`You can pick up to ${maxSelections}`}</ListboxMessage>;
    } else if (paging.failed && !paging.firstFailed) {
        footerMessage = <ListboxMessage kind="error" onRetry={paging.retry}>{LOAD_FAILED}</ListboxMessage>;
    } else if (paging.more) {
        footerMessage = (
            <ListboxMessage kind={paging.busy ? 'loading' : 'count'}>
                {paging.busy ? 'Loading more…' : `Showing ${paging.count} of ${paging.total}`}
            </ListboxMessage>
        );
    }
    const footerClear = canClear && hasValue && live ? (
        <div className="plus-listbox-footer-actions">
            <Button
                appearance="subtle"
                spacing="compact"
                onClick={() => {
                    clear();
                    if (!multi) closeList();
                    controlRef.current?.focus();
                }}
            >
                Clear
            </Button>
        </div>
    ) : null;
    const footer = footerMessage || footerClear ? (
        <>
            {footerMessage}
            {footerClear}
        </>
    ) : null;

    const listLoading = isLoading || paging.firstPage;
    // The first page failing leaves the list with nothing to show but the way to try again.
    const listError = paging.firstFailed ? LOAD_FAILED : undefined;

    const wrapperClasses = [
        'plus-select-wrapper',
        multi ? 'plus-select-multi' : 'plus-select-single',
        typeable ? 'plus-select-typeable' : '',
        disabled ? 'plus-select-disabled' : '',
        readOnly ? 'plus-select-readonly' : '',
        shown ? 'plus-select-open' : '',
        // A read-only value is shown whole: it wraps and is never clipped.
        lineWrap || readOnly ? '' : 'plus-select-nowrap',
        truncate && !readOnly ? 'plus-select-truncate' : '',
        className,
    ].filter(Boolean).join(' ');

    // The ui-sdk root: a Combobox when typed in, a Select (focus stays on its trigger) when only picked from.
    // `name` and `required` stay off it: it would submit the draft and show a second message.
    const Root = typeable ? Combobox : SdkSelect;
    const parts = typeable ? comboboxParts : selectParts;
    const rootProps = {
        value: multi ? current : (hasValue ? current : null),
        multiple: multi,
        itemToValue: (v) => String(v),
        itemToLabel: textFor,
        items: toListItems(visible),
        open: shown,
        onOpenChange: layer.onOpenChange,
        onValueChange: handleValueChange,
        onLoadMore: paging.loadMore,
        // ui-sdk marks the list busy and waits for the rows before it says how many there are.
        status: listLoading || paging.busy ? 'loading' : (paging.failed ? 'error' : 'idle'),
        onHighlight: (_value, details) => optionListRef.current?.reveal(details.index),
        modal: false,
        loop: false,
        disabled,
        container: layer.container,
        ...(typeable
            ? {
                filter: false,
                autoHighlight: 'always',
                controller,
                query: multi ? (typed ?? '') : (typed ?? singleText),
                onQueryChange: handleQueryChange,
            }
            : { virtualFocus: true }),
    };

    const surface = readOnly ? null : (
        <OptionListSurface Content={parts.Content} layer={layer} open={shown}>
            <OptionList
                ref={optionListRef}
                parts={parts}
                id={listId}
                aria-label={typeof label === 'string' ? label : (props['aria-label'] || placeholder)}
                options={visible}
                multi={multi}
                value={multi ? current : (hasValue ? current : undefined)}
                marker={marker}
                spacing={spacing}
                selectAll={multi && offerSelectAll}
                onCreate={isCreatable ? create : undefined}
                header={header}
                footer={footer}
                loading={listLoading}
                error={listError}
                onRetry={paging.retry}
                reveal={Boolean(loadOptions)}
                emptyMessage={waitingForSearch ? 'Type to search' : 'No results'}
            />
        </OptionListSurface>
    );

    const field = (
        <div className="plus-select-field" onFocus={handleFocus} onBlur={handleBlur}>
            <FieldBox
                ref={setFieldEl}
                spacing={spacing}
                grow={(multi && lineWrap) || readOnly}
                disabled={disabled}
                readOnly={readOnly}
                {...tones.field}
                invalidIcon
                elemAfter={trailing}
                // A press on the box's own padding must not pull focus off the control.
                onMouseDown={(event) => { if (!event.target.closest('input, button, [role="combobox"]')) event.preventDefault(); }}
                onClick={handleFieldClick}
            >
                {tags}
                {control}
            </FieldBox>
            {surface}
        </div>
    );

    // A field waiting on its parent fades only its box: the caption saying why stays readable.
    return (
        <FieldFrame disabled={disabledProp} invalid={tone === 'invalid'} className={wrapperClasses} style={style}>
            {label && (
                <FieldLabel id={labelId} htmlFor={typeable ? fieldId : undefined} labelMarker={labelMarker} required={required} info={info} name={typeof label === 'string' ? label : undefined}>
                    {label}
                </FieldLabel>
            )}
            {readOnly ? field : <Root {...rootProps}>{field}</Root>}
            {required && live && (
                // The combobox is not a form control, so a stand-in carries the check: the form
                // sees an empty required input until something is picked, and focus moves back here.
                <input
                    type="text"
                    className="visually-hidden"
                    tabIndex={-1}
                    aria-hidden="true"
                    required
                    ref={standInRef}
                    value={isEmpty(committedList) ? '' : 'picked'}
                    onChange={() => {}}
                    onInvalid={() => {
                        setMissing(true);
                        // The browser focuses the first invalid control after this event, which
                        // can be the stand-in: once it has, hand focus on to the combobox.
                        requestAnimationFrame(() => {
                            if (document.activeElement === standInRef.current) controlRef.current?.focus();
                        });
                    }}
                />
            )}
            {name && (multi ? committedList : (isEmpty(committedList) ? [] : [committedList])).map((v) => (
                <input key={v} type="hidden" name={name} value={v} disabled={disabled} />
            ))}
            <FieldCaption messageId={messageId} message={message} tone={tone} />
        </FieldFrame>
    );
};


const valueType = PropTypes.oneOfType([PropTypes.string, PropTypes.number]);

Select.propTypes = {
    /** The `id` of the combobox control; the label and the list ids are built from it. Generated when omitted. */
    id: PropTypes.string,
    /** Submitted with a form through hidden inputs, one per value. */
    name: PropTypes.string,
    /** The visible label above the field. Without one, pass `aria-label` or `aria-labelledby`. */
    label: PropTypes.node,
    /** Help under the field. With `isInvalid`, `errorMessage` takes its place and is announced. */
    caption: PropTypes.node,
    /** Several values, shown as Tags in the field and checkboxes in the list. */
    isMulti: PropTypes.bool,
    /** Objects: `value` is the id, `label` (or `text`) what is shown. `group` puts consecutive options under a heading. */
    options: PropTypes.arrayOf(PropTypes.shape({
        value: valueType.isRequired,
        label: PropTypes.node,
        text: PropTypes.string,
        description: PropTypes.node,
        group: PropTypes.string,
    })),
    /** The picked id, or ids with `isMulti`. Pass it to control the field. */
    value: PropTypes.oneOfType([valueType, PropTypes.arrayOf(valueType)]),
    /** The picked id, or ids with `isMulti`, to start with when the field is uncontrolled. */
    defaultValue: PropTypes.oneOfType([valueType, PropTypes.arrayOf(valueType)]),
    /** The text shown when nothing is picked. It names the field when there is no label. */
    placeholder: PropTypes.string,
    /** Typing in the field filters the list. On by default; pass `false` for a short list, such as a filter menu's. */
    isSearchable: PropTypes.bool,
    /** Offers "Create *text*" when nothing matches exactly, ignoring case. Implies typing. */
    isCreatable: PropTypes.bool,
    /** Called with the text of a created option, which is then picked. */
    onCreate: PropTypes.func,
    /** `(text)` → the option a typed text creates, `{ value, label }`, or null to create nothing. Defaults to the text itself. */
    createOption: PropTypes.func,
    /**
     * Holds the list open or shut. Controlled: Escape, a press outside and a
     * pick ask through `onOpenChange`, and the list stays as it is until the
     * parent changes `open`.
     */
    open: PropTypes.bool,
    /** Whether the list starts open, when `open` is not controlling it. */
    defaultOpen: PropTypes.bool,
    /** `(open, details)`: the list asks to open or close. `details.reason` says why and `details.cancel()` keeps it as it is. */
    onOpenChange: PropTypes.func,
    /** The text the search input starts with, so the list opens already filtered. Used by a searchable field. */
    defaultSearchTerm: PropTypes.string,
    /** With `isMulti`: `tags` (Tag tags) or `text` (comma-separated). */
    displayMode: PropTypes.oneOf(['tags', 'text']),
    /** With `isMulti`: wrap the picks onto more rows (the default). `false` keeps one row that scrolls sideways. */
    lineWrap: PropTypes.bool,
    /** With `isMulti`: the tags collapse into a "+n" count until the field is focused. With `displayMode="text"` the row clips with a fade. */
    truncate: PropTypes.bool,
    /** `default` draws 40 and `compact` draws 32. */
    spacing: PropTypes.oneOf(SELECT_SPACINGS),
    /** Dims the field and blocks opening and changing it. */
    disabled: PropTypes.bool,
    /** Shows the value, stays focusable, and cannot be changed. */
    readOnly: PropTypes.bool,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets `aria-required` on the combobox and makes an empty field fail the form's own check: submit is blocked and the field draws itself invalid. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Text for the info tooltip beside the label. */
    info: PropTypes.node,
    /** Draws the error border, sets `aria-invalid`, and `errorMessage` becomes the announced caption. */
    invalid: PropTypes.bool,
    /** The caption shown under the field while `invalid` is set. It is announced. */
    errorMessage: PropTypes.node,
    /** Draws the confirmation border; `successMessage` takes the caption's place. */
    isValid: PropTypes.bool,
    /** The caption shown under the field while `isValid` is set. */
    successMessage: PropTypes.node,
    /** With `isMulti`: `onValueChange` fires once when the list closes, as a filter bar wants, not on each pick. */
    commitOnClose: PropTypes.bool,
    /**
     * Shows the clear × (Figma `_Field Clear`), and lets Delete empty the field.
     * Defaults to true with `isMulti` and to `!required` otherwise; a sort
     * passes `false`.
     */
    clearable: PropTypes.bool,
    /** With `isMulti`: a "Select all" row at the top of the list, hidden past 50 matches. */
    selectAll: PropTypes.bool,
    /** With `isMulti`: the most values; past it the other rows are disabled and the list says why. */
    maxSelections: PropTypes.number,
    /**
     * The field this one depends on: `{ value, label }`. Until `value` is set
     * the field is disabled with "Choose {label} first"; when it changes, this
     * field clears.
     */
    dependsOn: PropTypes.shape({
        value: PropTypes.oneOfType([valueType, PropTypes.arrayOf(valueType)]),
        label: PropTypes.string,
    }),
    /** The options are on their way: the list shows a loading row. */
    isLoading: PropTypes.bool,
    /**
     * `(text, { offset, limit, signal })` → `Promise<{ options, total }>`. Options
     * load as the list opens, as you type and as you scroll, 50 at a time. `signal`
     * aborts when a newer request replaces this one.
     */
    loadOptions: PropTypes.func,
    /** Ids shown under "Recent" before typing, in a list of more than 50. */
    recent: PropTypes.arrayOf(valueType),
    /** Ids shown under "Suggested" before typing, in a list of more than 50. */
    suggested: PropTypes.arrayOf(valueType),
    /** How a single pick is marked: `check` (default) or `radio`. `isMulti` always draws checkboxes. */
    marker: PropTypes.oneOf(['check', 'radio']),
    /** `(next, details)`: an id, or an array of ids with `isMulti`. `details.reason` is `item-press`, `input-change`, `remove-press`, `clear-press`, `imperative` or, for a `commitOnClose` change, `close`. */
    onValueChange: PropTypes.func,
    /** Deprecated: use `onValueChange`. `(next)`: an id, or an array of ids with `isMulti`. */
    onChange: PropTypes.func,
    /** Focus entering the field from outside it. */
    onFocus: PropTypes.func,
    /** Focus leaving the field and its list. */
    onBlur: PropTypes.func,
    /** Extra class names added to the field wrapper beside the component's own. */
    className: PropTypes.string,
    /** Inline styles for the field wrapper. */
    style: PropTypes.object,
};

export default Select;
