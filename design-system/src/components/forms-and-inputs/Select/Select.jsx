import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce, isComposing } from '@ui-sdk/core';
import { Combobox, ComboboxClear, ComboboxInput, createComboboxController } from '@ui-sdk/react/combobox';
import { Select as SdkSelect, SelectClear, SelectTrigger } from '@ui-sdk/react/select';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps } from '@/lib/field';
import { useDisabled } from '@/lib/disabled';
import { useLayer, changeDetails } from '@/lib/overlay';
import clearLabel from '../_internal/clearLabel';
import ListboxMessage from '../_internal/ListboxMessage';
import { stopHeldRemoval } from '../_internal/stopHeldRemoval';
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

const LOAD_FAILED = "Options didn't load";

/** What ui-sdk says while the last load is a failure: it knows only that no rows came, and would say "No results". */
const announceAfterFailure = (change) => (change.type === 'removed' ? `${change.label} removed` : null);

/** The closes and query changes that end a typed text; leaving the field reads it instead (`readTyped`). */
const ENDS_TYPING = new Set(['item-press', 'escape-key', 'clear-press', 'reset']);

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
 * - **`readTyped`** makes the typed text an answer, not only a search: Enter
 *   and leaving the field pick what it means, and a text it cannot read stays in
 *   the field with the reason under it.
 * - **Values are ids; options are objects.** `value` is an option's `value` (an
 *   array with `multiple`), controlled or not.
 * - **`multiple`** shows Tags in a TagGroup (`displayMode="tags"`). They wrap
 *   by default, so the field is as tall as its tag rows; `lineWrap={false}`
 *   keeps one row that scrolls sideways, and `truncate` collapses them into
 *   "+n" without focus. `displayMode="text"` shows them as one line of text;
 *   in a field you type in, typing hides it until a pick, Escape, leaving the
 *   field or clearing the typed word.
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
    multiple = false,
    options = [],
    value,
    defaultValue,
    placeholder = 'Select...',
    isSearchable = true,
    isCreatable = false,
    onCreate,
    readTyped: readTypedProp,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    defaultQuery: defaultSearchTerm = '',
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
    onFocus,
    onBlur,
    className = '',
    style,
    ...props
}) => {
    const multi = multiple;
    // One text means one value; with several, typing stays a search.
    const readTyped = multi ? undefined : readTypedProp;
    // A required single pick cannot be emptied; multi and optional fields can.
    const canClear = clearable ?? (multi || !required);
    const fieldId = useFieldId(id);
    const listId = `${fieldId}-listbox`;
    const labelId = label ? `${fieldId}-label` : undefined;

    /* ---------- dependent field ---------- */
    const waiting = Boolean(dependsOn) && isEmpty(dependsOn.value);
    const [disabled, groupRef] = useDisabled(disabledProp || waiting);
    const live = !disabled && !readOnly;

    /* ---------- value, staged for `commitOnClose` ---------- */
    // The details of the change being made now: ui-sdk's own, or ones for a change it did not report.
    const detailsRef = useRef(null);
    const emit = (next) => {
        const details = detailsRef.current ?? changeDetails('close');
        onValueChange?.(next, details);
        return !details.canceled;
    };
    const picked = useStagedValue({ multi, value, defaultValue, onChange: emit, staged: multi && commitOnClose });
    const { empty, committed, committedList, current, commit } = picked;
    const [initialValue] = useState(() => (isEmpty(defaultValue) ? (multi ? [] : null) : defaultValue));

    /* ---------- open, filter ---------- */
    // The text typed since the list opened; null when the field shows the value.
    const [typed, setTyped] = useState(defaultSearchTerm || null);
    // Why `readTyped` could not take the typed text. The text stays in the field until the person types again or picks.
    const [refusal, setRefusal] = useState(null);
    // A refused text is no search: the list opens whole, to pick from.
    const filter = refusal ? '' : (typed ?? '');
    // The row the arrow keys moved to since the last typed letter. A pointer only passes over rows, so it never counts.
    const movedTo = useRef(null);
    // ui-sdk closes the list after Create as it does after a pick; a refused text outlives that close.
    const refusing = useRef(false);
    const endTyping = () => {
        setTyped(null);
        setRefusal(null);
    };
    // ui-sdk is done with the typed text when the list closes. With `readTyped`, leaving the field still has to read it.
    const keepsTyped = (reason) => Boolean(readTyped) && (refusing.current || !ENDS_TYPING.has(reason));
    // An input method is still writing the word: a loader waits for the finished one.
    const [composing, setComposing] = useState(false);
    const [focused, setFocused] = useState(false);
    // Set when the form blocked a submit because this required field was empty.
    const [missing, setMissing] = useState(false);

    useEffect(() => { setTyped(defaultSearchTerm || null); }, [defaultSearchTerm]);

    // Closing, whoever closed it: the typed text goes, and staged picks land.
    const { open: isOpen, openList, closeList, setOpen } = useOpenState({
        open: openProp,
        defaultOpen,
        onOpenChange,
        withDetails: true,
        enabled: live,
        onOpen: picked.beginStaging,
        onClose: (details) => {
            if (!keepsTyped(details?.reason)) endTyping();
            // Closed by being disabled: nothing picked in the open list is saved.
            if (disabled) picked.dropStaging();
            else picked.endStaging();
        },
    });
    const shown = isOpen && live;

    // Turning read-only, or back, draws another control. A person in the field stays in it.
    const hadFocus = useRef(false);
    hadFocus.current = typeof document !== 'undefined' && document.activeElement?.id === fieldId;
    useLayoutEffect(() => {
        if (hadFocus.current && document.activeElement === document.body) controlRef.current?.focus({ preventScroll: true });
    }, [readOnly]);

    /* ---------- options: given, created, loaded ---------- */
    const source = useOptionSource({ options, loadOptions, filter, composing, shown });
    const { all, optionFor, textFor, paging } = source;

    // A failed load is heard as it is seen, on every try, whether or not anything was typed.
    const failure = shown && paging.failed ? `${LOAD_FAILED}.${paging.firstFailed ? ' Press Enter to try again.' : ''}` : null;
    useEffect(() => { if (failure) announce(failure); }, [failure]);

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
    // Several picks as text sit in the typed input as a single value does, and typing takes their place.
    const picksAsText = multi && displayMode === 'text' && !isEmpty(current);
    const showsPicks = typeable && picksAsText && typed === null;

    // We filter, not ui-sdk, so search-first, loaders and Select all stay in charge.
    const visible = listFilter
        ? listOptions.filter((option) => matchesText(normalizeOption(option).text, listFilter.trim()))
        : listOptions;

    // The option the typed text means, which Enter takes: the first row only contains the text ("12:30" for "2:30").
    const reading = readTyped && filter.trim() ? readTyped(filter.trim()) : null;
    const meantRow = reading && visible.some((option) => option.value === reading.value) ? reading.value : null;
    const readsPastRows = Boolean(reading) && meantRow === null && visible.length > 0;

    const controlRef = useRef(null);
    const optionListRef = useRef(null);
    // Moves the highlight for Home and End, which ui-sdk leaves to the text caret.
    const [controller] = useState(() => createComboboxController());
    // The anchor must be the element, so it is held in state.
    const [fieldEl, setFieldEl] = useState(null);

    // ui-sdk highlights the first match as the text changes; the row the text means takes its place, or none does.
    // It does so again when an input method finishes a word, which leaves the text as it was.
    useLayoutEffect(() => {
        if (shown && (meantRow !== null || readsPastRows)) controller.highlight(meantRow);
    }, [controller, shown, typed, composing, meantRow, readsPastRows]);

    const insideWidget = (node) => Boolean(node) && (
        fieldEl?.closest('.plus-select-wrapper')?.contains(node) || layer.surfaceNode?.contains(node)
    );

    // `useLayer` guards the closes ui-sdk asks for (a Modal behind, a list opened from this one).
    const layer = useLayer({
        placement: 'bottom-start',
        anchor: fieldEl,
        disabled: !live,
        open: isOpen,
        onOpenChange: setOpen,
    });
    const handleOpenChange = (next, details) => {
        // The box around the control answers its own press (`handleFieldClick`), so ui-sdk
        // must not close the list first: the click would open it again.
        const target = details.event?.target;
        if (details.reason === 'outside-press' && fieldEl?.contains(target) && !target.closest('button')) {
            details.cancel();
            return;
        }
        layer.onOpenChange(next, details);
    };

    /* ---------- choosing ---------- */
    // ui-sdk closes a single list after a pick, so nothing here asks to close.
    const choose = (next) => {
        if (multi && commitOnClose && isOpen) picked.stage(next);
        else commit(next);
        // A pick starts the next search. Select all changes several at once, and keeps the rows it changed in view.
        if (multi && filter && Math.abs(next.length - current.length) === 1) setTyped(null);
    };

    /** Runs `fn` with `reason` for `onValueChange`. */
    const because = (reason, fn, event) => {
        detailsRef.current = changeDetails(reason, event);
        try { fn(); } finally { detailsRef.current = null; }
    };

    // Every change ui-sdk makes comes through here: a pick, Backspace, Select all, a clear, an agent.
    const handleValueChange = (next, details) => {
        if (details.reason === 'input-change' && !canClear) {
            details.cancel();
            return;
        }
        detailsRef.current = details;
        if (details.reason === 'reset') {
            endTyping();
            picked.dropStaging();
            setMissing(false);
        }
        try {
            choose(multi ? (next ?? []) : (next ?? ''));
        } finally {
            detailsRef.current = null;
        }
    };

    const handleQueryChange = (text, details) => {
        // Only typing is the user's text; every other reason is ui-sdk putting the value's text back.
        if (details.reason === 'input-change') {
            movedTo.current = null;
            setRefusal(null);
            // Picks shown as text come back once the typed word is gone.
            setTyped(text || !picksAsText ? text : null);
        } else if (!keepsTyped(details.reason)) {
            endTyping();
        } else if (typed !== null) {
            details.cancel();
        }
        setComposing(Boolean(details.composing));
    };

    /** Picks what `text` means and returns true, or keeps it in the field and says why not. */
    const takeTyped = (text, event) => {
        const answer = readTyped(text);
        if (answer.error) {
            setRefusal(answer.error);
            return false;
        }
        endTyping();
        if (answer.value !== current) because('input-change', () => choose(answer.value), event);
        return true;
    };

    /** Enter on a closed list, or leaving the field: the row the arrow keys moved to, else the typed text. */
    const settleTyped = (event) => {
        const row = movedTo.current;
        if (row === null && typed.trim()) {
            takeTyped(typed.trim(), event);
            return;
        }
        endTyping();
        if (row !== null && row !== current) because('item-press', () => choose(row), event);
    };
    const unsettled = Boolean(readTyped) && live && typed !== null && !refusal;

    // Refused on Enter, the text is selected, so the next letter starts over.
    useLayoutEffect(() => {
        if (refusal && document.activeElement === controlRef.current) controlRef.current.select();
    }, [refusal]);

    // The close that followed the refusal is over: the next one ends the text as any other does.
    useEffect(() => { refusing.current = false; }, [refusal]);

    // A field turned off while someone types goes back to its value: nothing can save the text now.
    useEffect(() => {
        if (readTyped && !live) endTyping();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [live]);

    // A pick, or a value set from outside, answers a refused text.
    useEffect(() => {
        if (refusal) endTyping();
        // Only a new value does; the refusal itself must stay.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current]);

    const create = (text) => {
        if (readTyped) {
            refusing.current = !takeTyped(text);
            return;
        }
        if (onCreate) onCreate(text);
        if (!source.optionFor(text)) source.addCreated({ value: text, label: text });
        because('item-press', () => choose(multi ? [...current, text] : text));
    };

    // A Tag's × leaves the page with its Tag, so focus goes to the field, and the removal is
    // announced in the words ui-sdk uses for a Tag removed by key.
    const removeValue = (optionValue, event) => {
        because('remove-press', () => picked.change(current.filter((v) => v !== optionValue)), event);
        announce(`${textFor(optionValue)} removed`);
        controlRef.current?.focus();
    };

    const clear = () => {
        endTyping();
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
        if (event.defaultPrevented || disabled) return;
        // Wherever the caret is in the picks, what is typed next replaces them: an input method's first key too.
        const types = isComposing(event) || event.key === 'Dead' || (event.key.length === 1 && !event.ctrlKey && !event.metaKey);
        if (showsPicks && types) event.currentTarget.select();
        if (isComposing(event)) return;
        const typing = typeable && typed;
        if (!live) return;
        if (event.key === 'Delete' && canClear && hasValue && !typing) {
            event.preventDefault();
            clear();
            return;
        }
        // The picks' text is not the person's to edit: with no word typed, Backspace takes off the last pick.
        if (event.key === 'Backspace' && showsPicks) {
            event.preventDefault();
            removeValue(current[current.length - 1], event);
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
        // No row is highlighted when the text means none of them, and a closed list has none.
        if (event.key === 'Enter' && unsettled && (!isOpen || controller.getHighlighted() === null)) {
            event.preventDefault();
            settleTyped(event);
            closeList();
            return;
        }
        // ui-sdk opens a closed list on the arrow keys, and a form must not submit on Enter.
        if (!isOpen && event.key === 'Enter' && typeable) {
            event.preventDefault();
            openList();
        }
    };

    const handleFieldClick = (event) => {
        // A Tag's ×, the clear button and "+n" are their own buttons, and ui-sdk answers a press on the control.
        if (!live || event.target.closest('button') || controlRef.current?.contains(event.target)) return;
        if (isOpen) closeList(); else openList();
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
        // The window losing focus is not leaving the field: its text may be half typed.
        if (unsettled && document.activeElement !== controlRef.current) settleTyped(event);
        if (onBlur) onBlur(event);
    };

    /* ---------- the caption ---------- */
    const isMissing = missing && isEmpty(committedList);
    const tone = invalid || isMissing || refusal ? 'invalid' : (isValid ? 'success' : 'help');
    const tones = toneProps(tone);
    let message = refusal || ((invalid || isMissing) && errorMessage) || (isValid && successMessage) || caption;
    if (waiting) message = `Choose ${dependsOn.label || 'the field above'} first`;
    else if (atLimit && !caption) message = `You can pick up to ${maxSelections}`;
    const { messageId, describedBy } = fieldDescription({
        fieldId,
        message,
        describedBy: props['aria-describedby'],
    });

    /* ---------- the field's content ---------- */
    const singleText = !multi && hasValue ? textFor(current) : '';
    const valueText = picksAsText ? current.map(textFor).join(', ') : singleText;
    // While typing covers the picks, they describe the field, so a screen reader still has them.
    const picksId = typeable && picksAsText && !showsPicks ? `${fieldId}-picks` : undefined;
    const comboName = label || props['aria-label'] || props['aria-labelledby'] ? undefined : placeholder;
    // The clear button is no tab stop (Delete clears from the field), so the field says so.
    const clearHintId = canClear && hasValue && live ? `${fieldId}-clear-hint` : undefined;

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
        'aria-describedby': [picksId, describedBy, clearHintId].filter(Boolean).join(' ') || undefined,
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
                {hasValue ? valueText : placeholder}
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
                    placeholder={multi && !picksAsText && hasValue ? '' : (valueText || placeholder)}
                    onClick={(event) => { if ((typed === null || refusal) && (!multi || picksAsText)) event.currentTarget.select(); }}
                    onPaste={(event) => {
                        props.onPaste?.(event);
                        if (showsPicks) event.currentTarget.select();
                    }}
                />
            );
        }
        return (
            <SelectTrigger
                {...comboProps}
                render={(triggerProps) => <button {...triggerProps} type="button" />}
                // The field's control: the box draws the focus ring, which a button of its own would take.
                className="plus-field__control plus-select-combobox"
                tabIndex={disabled ? -1 : undefined}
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
            navigable={typeable && live}
            live={live}
            disabled={disabled}
            label={typeof label === 'string' ? label : props['aria-label']}
            collapsed={truncate && !(focused || shown || readOnly)}
            onOverflowClick={() => { openList(); controlRef.current?.focus(); }}
        />
    ) : null;

    // One row of tags scrolls. Disabled, it holds nothing to Tab to, so the row itself is the tab stop and needs the field's name.
    const isRow = multi && !lineWrap && !readOnly;
    const rowName = disabled
        ? { role: 'group', 'aria-labelledby': props['aria-labelledby'] || labelId, 'aria-label': props['aria-label'] || comboName }
        : {};
    const scrollingProps = isRow ? rowName : undefined;

    const Clear = typeable ? ComboboxClear : SelectClear;
    const trailing = (
        <>
            {canClear && hasValue && live && (
                <Clear
                    render={(
                        <IconButton
                            icon="xmark"
                            label={clearName}
                            appearance="subtle"
                            spacing={spacing}
                            tabIndex={-1}
                            className="plus-field-clear"
                        />
                    )}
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
    const Root = typeable ? Combobox : SdkSelect;
    const parts = typeable ? comboboxParts : selectParts;
    const rootProps = {
        value: multi ? current : (hasValue ? current : null),
        // What a form reset goes back to; a parent that controls the value answers a reset itself.
        defaultValue: value === undefined ? initialValue : defaultValue,
        multiple: multi,
        // A form gets the committed value, never the draft `commitOnClose` holds while the list is open, and nothing when empty.
        name: picked.staging || isEmpty(current) ? undefined : name,
        required: required && live,
        readOnly,
        itemToValue: (v) => String(v),
        itemToLabel: textFor,
        // Given rows and no list part, ui-sdk draws a list of its own, and a read-only field has no list.
        items: readOnly ? undefined : toListItems(visible),
        open: layer.open,
        onOpenChange: handleOpenChange,
        onValueChange: handleValueChange,
        onLoadMore: paging.loadMore,
        // ui-sdk marks the list busy and waits for the rows before it says how many there are.
        status: listLoading || paging.busy ? 'loading' : (paging.failed ? 'error' : 'idle'),
        announcement: paging.failed ? announceAfterFailure : undefined,
        onHighlight: (highlighted, details) => {
            if (details.event?.type === 'keydown') movedTo.current = highlighted;
            optionListRef.current?.reveal(details.index);
        },
        modal: false,
        loop: false,
        disabled,
        container: layer.container,
        ...(typeable
            ? {
                filter: false,
                // Nothing is highlighted while Enter would take no row, or right after a refusal.
                autoHighlight: readsPastRows ? false : (refusal ? 'selected' : 'always'),
                controller,
                query: typed ?? valueText,
                onQueryChange: handleQueryChange,
            }
            : { virtualFocus: true }),
    };

    const surface = readOnly ? null : (
        <OptionListSurface Content={parts.Content} layer={layer} open={layer.open}>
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
                onCreate={isCreatable && !showsPicks ? create : undefined}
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

    // A label press only focuses a Select that is picked from, as for a native select. Its trigger is
    // a native button, which a <label for> would click open, so the label names the box around it:
    // ui-sdk's Label then finds the trigger there and focuses it.
    const labelTarget = typeable ? undefined : `${fieldId}-field`;
    const field = (
        // ui-sdk's own input reports a submit blocked because this required field was empty.
        <div id={labelTarget} className="plus-select-field" onFocus={handleFocus} onBlur={handleBlur} onInvalidCapture={() => setMissing(true)}>
            <Root {...rootProps}>
                <FieldBox
                    ref={setFieldEl}
                    spacing={spacing}
                    grow={(multi && lineWrap) || readOnly}
                    scrollingProps={scrollingProps}
                    disabled={disabled}
                    readOnly={readOnly}
                    {...tones.field}
                    invalidIcon
                    elemAfter={trailing}
                    // A press on the box's own padding must not pull focus off the control.
                    onMouseDown={(event) => { if (!event.target.closest('input, button, [role="combobox"]')) event.preventDefault(); }}
                    onClick={handleFieldClick}
                    onKeyDownCapture={(event) => stopHeldRemoval(event, filter)}
                >
                    {tags}
                    {control}
                </FieldBox>
                {surface}
            </Root>
            {picksId && <span id={picksId} hidden>{valueText}</span>}
            {clearHintId && <span id={clearHintId} hidden>Press Delete to clear.</span>}
        </div>
    );

    // A field waiting on its parent fades only its box: the caption saying why stays readable.
    return (
        <FieldFrame ref={groupRef} disabled={disabledProp} invalid={tone === 'invalid'} className={wrapperClasses} style={style}>
            {label && (
                <FieldLabel id={labelId} htmlFor={labelTarget ?? fieldId} labelMarker={labelMarker} required={required} info={info} name={typeof label === 'string' ? label : undefined}>
                    {label}
                </FieldLabel>
            )}
            {field}
            {name && picked.staging && committedList.map((v) => (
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
    multiple: PropTypes.bool,
    /** Objects: `value` is the id, `label` (or `text`) what is shown. `group` puts consecutive options under a heading. */
    options: PropTypes.arrayOf(PropTypes.shape({
        value: valueType.isRequired,
        label: PropTypes.node,
        text: PropTypes.string,
        description: PropTypes.node,
        group: PropTypes.string,
    })),
    /** The picked id, or ids with `multiple`. Pass it to control the field. */
    value: PropTypes.oneOfType([valueType, PropTypes.arrayOf(valueType)]),
    /** The picked id, or ids with `multiple`, to start with when the field is uncontrolled. */
    defaultValue: PropTypes.oneOfType([valueType, PropTypes.arrayOf(valueType)]),
    /** The text shown when nothing is picked. It names the field when there is no label. */
    placeholder: PropTypes.string,
    /** Typing in the field filters the list. On by default; pass `false` for a short list, such as a filter menu's. */
    isSearchable: PropTypes.bool,
    /** Offers "Create *text*" when nothing matches exactly, ignoring case. Implies typing. */
    isCreatable: PropTypes.bool,
    /** Called with the text of a created option, which is then picked. Not called with `readTyped`, which decides what a typed text becomes. */
    onCreate: PropTypes.func,
    /**
     * `(text)` → what a typed text means: the option to pick, `{ value }`, or `{ error }`, the message
     * that says how to fix it. For a single value people type as an answer, such as a time. Enter and
     * leaving the field then pick what the text means instead of the first row containing it. A row
     * picked, or reached with the arrow keys, still wins. A value that is not in `options` is the
     * parent's to add, and `onCreate` is not called. Ignored with `multiple`.
     */
    readTyped: PropTypes.func,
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
    defaultQuery: PropTypes.string,
    /** With `multiple`: `tags` (Tag tags) or `text` (comma-separated; typing hides it until the search ends). */
    displayMode: PropTypes.oneOf(['tags', 'text']),
    /** With `multiple`: wrap the picks onto more rows (the default). `false` keeps one row that scrolls sideways. */
    lineWrap: PropTypes.bool,
    /** With `multiple`: the tags collapse into a "+n" count until the field is focused. With `displayMode="text"` the row clips with a fade. */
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
    /** With `multiple`: `onValueChange` fires once when the list closes, as a filter bar wants, not on each pick. */
    commitOnClose: PropTypes.bool,
    /**
     * Shows the clear × (Figma `_Field Clear`), and lets Delete empty the field.
     * Defaults to true with `multiple` and to `!required` otherwise; a sort
     * passes `false`.
     */
    clearable: PropTypes.bool,
    /** With `multiple`: a "Select all" row at the top of the list, hidden past 50 matches. */
    selectAll: PropTypes.bool,
    /** With `multiple`: the most values; past it the other rows are disabled and the list says why. */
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
    /** How a single pick is marked: `check` (default) or `radio`. `multiple` always draws checkboxes. */
    marker: PropTypes.oneOf(['check', 'radio']),
    /** `(next, details)`: an id, or an array of ids with `multiple`. `details.reason` is `item-press`, `input-change`, `remove-press`, `clear-press`, `imperative` or, for a `commitOnClose` change, `close`. */
    onValueChange: PropTypes.func,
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
