import React, { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Input as SdkInput } from '@ui-sdk/react/input';
import {
    Autocomplete as SdkAutocomplete,
    AutocompleteContent,
    AutocompleteGroup,
    AutocompleteGroupLabel,
    AutocompleteInput,
    AutocompleteItem,
    AutocompleteList,
} from '@ui-sdk/react/autocomplete';
import { useAsyncOptions } from '@ui-sdk/react/async-options';
import { isComposing } from '@ui-sdk/core';
import { matchRanges } from '@ui-sdk/core/text-match';
import Select from '../Select/Select';
import { IconButton } from '../../buttons/IconButton/IconButton';
import Icon from '../../images-and-icons/Icon';
import OptionRow from '@/lib/menu/OptionRow';
import useFieldId from '../useFieldId';
import SearchBox from './SearchBox';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled, useOpenUnlessDisabled } from '@/lib/disabled';
import { POPUP_OFFSET, changeDetails } from '@/lib/overlay';
import './SearchField.scss';

export const SEARCH_FIELD_SPACINGS = ['default', 'compact'];
export const SEARCH_FIELD_MODES = ['active', 'basic', 'focused'];
/** How long typing pauses before `loadResults` is asked, in ms. A typing pause, not a motion value. */
export const SEARCH_DEBOUNCE_MS = 250;
/** `loadResults` asks for this many results at a time. */
const PAGE_SIZE = 50;

const ALL = 'all';

/**
 * The focused panel's last row, an action such as "Create student". Pass it as
 * a child of `SearchField`: it carries `onSelect` and its children are the row's
 * text; the field draws the row and puts it in the keyboard order.
 */
export const SearchFieldAction = () => null;
SearchFieldAction.propTypes = {
    /** Called when the row is chosen. */
    onSelect: PropTypes.func,
    /** The row's text, such as `Create student "Ada"`. */
    children: PropTypes.node,
};

const PanelAgent = ({ rows, onChoose, children }) => useAgentLayer({
    name: 'search-panel',
    state: {
        open: true,
        rows: rows.map((row) => row.text),
    },
    actions: {
        choose: (text) => {
            const match = rows.find((row) => row.text === text);
            if (match) onChoose(match);
        },
    },
}, children);

/**
 * Search field: find a record by typing. Built on `lib/field` and ui-sdk's
 * `Input` (or `Autocomplete` for `mode="focused"` and `suggestions`), with a
 * search icon before the text and a clear button after it. Its label is hidden:
 * the placeholder names the scope ("Search students").
 */
const SearchField = ({
    placeholder,
    label,
    name: fieldName,
    mode = 'active',
    value: valueProp,
    defaultValue = '',
    onValueChange,
    loadResults,
    onResults,
    onSearch,
    results,
    recent,
    suggestions,
    onSelect,
    children,
    isLoading = false,
    isCollapsible = false,
    defaultOpen = false,
    scopes,
    scope: scopeProp,
    defaultScope = ALL,
    onScopeChange,
    spacing = 'default',
    disabled: disabledProp = false,
    clearLabel = 'Clear search',
    panelLabel = 'Suggestions',
    recentLabel = 'Recent searches',
    noMatchesLabel = 'No matches for',
    seeAllLabel = 'See all results for',
    defaultPanelOpen = false,
    panelContainer,
    scopeLabel = 'Search scope',
    inputRef: inputRefProp,
    className = '',
    testId,
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const fieldId = useFieldId();
    const controlled = valueProp !== undefined;
    const [ownValue, setOwnValue] = useState(defaultValue ?? '');
    // What a form reset goes back to. A page that holds the text keeps it.
    const [startingText] = useState(controlled ? undefined : defaultValue ?? '');
    // `null` is an empty value, as it is in every field. No scope is every scope.
    const value = controlled ? valueProp ?? '' : ownValue;
    const hasText = value !== '';

    const scopeControlled = scopeProp !== undefined;
    const [ownScope, setOwnScope] = useState(defaultScope ?? ALL);
    const scope = scopeControlled ? scopeProp ?? ALL : ownScope;

    /* ---------- collapsed or open ---------- */
    const [expanded, setExpanded] = useState(defaultOpen || hasText);
    const open = !isCollapsible || expanded || hasText;
    // Which way it last moved; neither on first render.
    const [motion, setMotion] = useState(null);

    const rootRef = useRef(null);
    // Held as state too: the panel is placed against the element, which ui-sdk needs itself, not a ref to it.
    const [rootElement, setRootElement] = useState(null);
    const setRoot = useCallback((node) => {
        rootRef.current = node;
        setRootElement(node);
        groupRef(node);
    }, [groupRef]);
    const inputRef = useRef(null);
    const iconRef = useRef(null);
    const focusNext = useRef(null);

    useEffect(() => {
        if (focusNext.current === 'field') inputRef.current?.focus();
        if (focusNext.current === 'icon') iconRef.current?.querySelector('button')?.focus();
        focusNext.current = null;
    });

    const setValue = (next, details) => {
        onValueChange?.(next, details);
        if (!controlled && !details.canceled) setOwnValue(next);
    };

    const collapse = () => {
        setExpanded(false);
        setMotion('shrink');
    };
    const openField = () => {
        focusNext.current = 'field';
        setMotion('grow');
        setExpanded(true);
    };
    const clear = (event, reason = 'clear-press') => {
        setExpanded(true);
        setValue('', changeDetails(reason, event));
        focusNext.current = 'field';
    };
    const close = () => {
        focusNext.current = 'icon';
        collapse();
    };

    // Text cleared from outside (Reset filters) while focus is elsewhere: back to the icon.
    const hadText = useRef(hasText);
    useEffect(() => {
        const cleared = hadText.current && !hasText;
        hadText.current = hasText;
        if (isCollapsible && cleared && !rootRef.current?.contains(document.activeElement)) collapse();
    }, [hasText]); // eslint-disable-line react-hooks/exhaustive-deps

    /* ---------- panel state (focused mode & suggestions) ---------- */
    const focusedMode = mode === 'focused';
    const trimmed = value.trim();
    const [panelOpen, setPanelOpen] = useState(defaultPanelOpen);
    const [suggestionsOpen, setSuggestionsOpen] = useState(false);

    const actions = React.Children.toArray(children).filter((child) => child?.type === SearchFieldAction);
    const groups = (results || []).filter((group) => group.items?.length > 0);

    const rowMap = new Map();
    const agentRows = [];
    if (focusedMode) {
        if (!trimmed) {
            (recent || []).forEach((text, i) => {
                const key = `recent:${i}:${text}`;
                const row = { kind: 'recent', key, text };
                rowMap.set(key, row);
                agentRows.push(row);
            });
        } else {
            groups.forEach((group) => {
                group.items.forEach((item) => {
                    const key = `result:${group.value}:${item.value}`;
                    const row = { kind: 'result', key, group, item, text: item.label };
                    rowMap.set(key, row);
                    agentRows.push(row);
                });
            });
            const seeAllText = `${seeAllLabel} \u201C${trimmed}\u201D`;
            const seeAllRow = { kind: 'seeAll', key: 'seeAll', text: seeAllText };
            rowMap.set('seeAll', seeAllRow);
            agentRows.push(seeAllRow);
            actions.forEach((action, i) => {
                const key = `action:${i}`;
                const text = typeof action.props.children === 'string'
                    ? action.props.children
                    : String(action.props.children ?? '');
                const row = { kind: 'action', key, action, text };
                rowMap.set(key, row);
                agentRows.push(row);
            });
        }
    }

    const hasSuggestions = !focusedMode && Array.isArray(suggestions) && suggestions.length > 0;
    const matchingSuggestions = hasSuggestions && trimmed
        ? suggestions.filter((item) => matchRanges(item, trimmed, 'contains').length > 0)
        : [];

    const panelStays = useOpenUnlessDisabled({
        disabled,
        open: focusedMode ? panelOpen : suggestionsOpen,
        onClose: () => {
            setPanelOpen(false);
            setSuggestionsOpen(false);
        },
        control: () => inputRef.current,
    });
    const focusedPanelShown = focusedMode && panelStays && (trimmed ? true : agentRows.length > 0);
    const suggestionsPanelShown = hasSuggestions && panelStays && matchingSuggestions.length > 0;
    const useAutocomplete = focusedMode || hasSuggestions;
    const activePanelShown = focusedMode ? focusedPanelShown : suggestionsPanelShown;

    const chooseFocusedRow = (row) => {
        if (row.kind === 'recent') {
            setValue(row.text, changeDetails('item-press'));
            setPanelOpen(true);
            inputRef.current?.focus();
            return;
        }
        if (row.kind === 'result') onSelect?.(row.item, row.group);
        else if (row.kind === 'seeAll') onSearch?.(value);
        else if (row.kind === 'action') row.action.props.onSelect?.(value);
        setPanelOpen(false);
    };

    const chooseSuggestion = (text) => {
        const details = changeDetails('item-press');
        setValue(text, details);
        setSuggestionsOpen(false);
        if (mode === 'basic' && !details.canceled) onSearch?.(text);
    };

    const handleKeyDown = (event) => {
        if (isComposing(event)) return;
        if (mode === 'basic' && event.key === 'Enter' && !suggestionsPanelShown) {
            event.preventDefault();
            onSearch?.(value);
            return;
        }
        if (event.key !== 'Escape') return;
        // First the panel: ui-sdk closes it, and keeps the key from a Modal behind it.
        if (activePanelShown) return;
        // Nothing to clear or close: the key stays with the page.
        if (!hasText && !isCollapsible) return;
        // The browser's own Esc on a search input would clear without telling us.
        event.preventDefault();
        if (hasText) {
            event.stopPropagation();
            clear(event.nativeEvent, 'escape-key');
        } else {
            event.stopPropagation();
            close();
        }
    };

    const handleBlur = (event) => {
        if (hasText) return;
        if (rootRef.current?.contains(event.relatedTarget)) return;
        // The scope list renders in a popup layer outside the root; focus inside it is not leaving.
        if (event.relatedTarget?.closest?.('.plus-listbox, .plus-search-field__panel')) return;
        collapse();
    };

    /* ---------- loadResults ---------- */
    // Basic mode does no work as you type, so a loader is never asked.
    const hasLoader = Boolean(loadResults) && mode !== 'basic';
    const [composing, setComposing] = useState(false);
    // ui-sdk's helper waits for the pause, and aborts a request that newer text replaces.
    // Its own `loading` starts with the pause; the spinner shows only while a request runs.
    const [asking, setAsking] = useState(false);
    const { setQuery, reload } = useAsyncOptions(async (text, { signal }) => {
        setAsking(true);
        try {
            const result = await loadResults(text, { offset: 0, limit: PAGE_SIZE, ...(scopes ? { scope } : {}), signal });
            if (!signal.aborted) onResults?.(result);
        } finally {
            if (!signal.aborted) setAsking(false);
        }
        return [];
    }, { debounce: SEARCH_DEBOUNCE_MS });
    const askedScope = useRef(null);
    useEffect(() => {
        if (!hasLoader || composing) return;
        const scopeKey = scopes ? scope : '';
        const atOnce = askedScope.current !== scopeKey;
        askedScope.current = scopeKey;
        setQuery(value);
        // The first request and a new scope don't wait: neither is typing.
        if (atOnce) reload();
    }, [value, scope, composing, hasLoader, Boolean(scopes), setQuery, reload]); // eslint-disable-line react-hooks/exhaustive-deps

    const loading = isLoading || (hasLoader && asking);
    const name = label ?? placeholder;

    /* ---------- parts ---------- */
    const scopeOptions = scopes
        ? [
            ...(scopes.some((item) => item.value === ALL) ? [] : [{ value: ALL, label: 'All' }]),
            ...scopes,
        ].map((item) => ({
            value: item.value,
            label: item.count === undefined ? item.label : `${item.label} (${item.count})`,
            text: item.count === undefined ? item.label : `${item.label} (${item.count})`,
        }))
        : null;
    // "All" leads, wherever the caller put it.
    if (scopeOptions) scopeOptions.sort((a, b) => (b.value === ALL) - (a.value === ALL));

    const setInputRef = (node) => {
        inputRef.current = node;
        if (typeof inputRefProp === 'function') inputRefProp(node);
        else if (inputRefProp) inputRefProp.current = node;
    };

    const renderPanelItem = (row, itemProps) => (
        <AutocompleteItem
            key={row.key}
            value={row.key}
            label={row.text}
            render={(sdkProps, sdkState) => (
                <OptionRow
                    {...sdkProps}
                    highlighted={sdkState.highlighted}
                    spacing="compact"
                    {...itemProps}
                />
            )}
        />
    );

    const renderFocusedRows = () => {
        if (!trimmed) {
            return (
                <AutocompleteGroup>
                    <AutocompleteGroupLabel render={<OptionRow kind="group" label={recentLabel} />} />
                    {agentRows.map((row) => renderPanelItem(row, {
                        label: row.text,
                        elemBefore: <Icon name="clock-rotate-left" />,
                    }))}
                </AutocompleteGroup>
            );
        }
        return (
            <>
                {groups.length === 0 && (
                    <div className="plus-search-field__none">{`${noMatchesLabel} \u201C${trimmed}\u201D`}</div>
                )}
                {groups.map((group) => (
                    <AutocompleteGroup key={group.value}>
                        <AutocompleteGroupLabel
                            render={(
                                <OptionRow
                                    kind="group"
                                    label={group.count === undefined ? group.label : `${group.label} (${group.count})`}
                                />
                            )}
                        />
                        {group.items.map((item) => {
                            const row = rowMap.get(`result:${group.value}:${item.value}`);
                            return renderPanelItem(row, {
                                label: item.label,
                                description: item.description,
                                elemBefore: item.icon ? <Icon name={item.icon} /> : undefined,
                            });
                        })}
                    </AutocompleteGroup>
                ))}
                {renderPanelItem(rowMap.get('seeAll'), {
                    label: `${seeAllLabel} \u201C${trimmed}\u201D`,
                    elemBefore: <Icon name="magnifying-glass" />,
                })}
                {actions.map((_, i) => {
                    const row = rowMap.get(`action:${i}`);
                    return renderPanelItem(row, { label: row.action.props.children });
                })}
            </>
        );
    };

    const renderSuggestionRows = () => matchingSuggestions.map((text) => (
        renderPanelItem({ key: text, text }, { label: text })
    ));

    const controlProps = {
        id: fieldId,
        name: fieldName,
        placeholder,
        type: 'search',
        disabled,
        ref: setInputRef,
        className: 'plus-field__control plus-text-field__control',
        onKeyDown: handleKeyDown,
        'data-testid': testId,
    };

    const fieldBox = (inputElement) => (
        <SearchBox
            fieldId={fieldId}
            label={name}
            spacing={spacing}
            disabled={disabled}
            loading={loading}
            hasText={hasText}
            clearLabel={clearLabel}
            onClear={clear}
        >
            {inputElement}
        </SearchBox>
    );

    const panelRowsForAgent = focusedMode
        ? agentRows
        : matchingSuggestions.map((text) => ({ text }));

    const field = useAutocomplete ? (
        <SdkAutocomplete
            value={value}
            defaultValue={startingText}
            open={activePanelShown}
            filter={false}
            openOnFocus={focusedMode}
            modal={false}
            disabled={disabled}
            onOpenChange={(next, details) => {
                if (focusedMode) {
                    if (next) setPanelOpen(true);
                    else if (details.reason !== 'input-change' && details.reason !== 'item-press') setPanelOpen(false);
                } else if (!next) {
                    setSuggestionsOpen(false);
                }
            }}
            onValueChange={(next, details) => {
                if (details.reason === 'item-press') {
                    details.cancel();
                    if (focusedMode) {
                        const key = details.item?.value ?? next;
                        const row = rowMap.get(key);
                        if (row) chooseFocusedRow(row);
                    } else {
                        chooseSuggestion(next);
                    }
                    return;
                }
                if (details.reason === 'clear-press' || details.reason === 'escape-key') {
                    details.cancel();
                    return;
                }
                setComposing(Boolean(details.composing));
                setValue(next, details);
                if (details.reason === 'reset' || details.canceled) return;
                if (focusedMode) setPanelOpen(true);
                else setSuggestionsOpen(next.trim() !== '');
            }}
            onSubmit={(submittedValue, details) => {
                details.event?.preventDefault();
                if (focusedMode) {
                    if (submittedValue.trim()) {
                        onSearch?.(submittedValue);
                        setPanelOpen(false);
                    }
                } else if (mode === 'basic') {
                    onSearch?.(submittedValue);
                    setSuggestionsOpen(false);
                }
            }}
        >
            {fieldBox(
                <AutocompleteInput
                    {...controlProps}
                    autoComplete="off"
                    onClick={focusedMode ? () => setPanelOpen(true) : undefined}
                />,
            )}
            <AutocompleteContent
                anchor={rootElement}
                container={panelContainer}
                side="bottom"
                align="start"
                sideOffset={POPUP_OFFSET}
                className="plus-popup plus-search-field__popup"
                onPointerDown={(event) => event.stopPropagation()}
            >
                <PanelAgent
                    rows={panelRowsForAgent}
                    onChoose={(row) => (focusedMode ? chooseFocusedRow(row) : chooseSuggestion(row.text))}
                >
                    <AutocompleteList
                        aria-label={panelLabel}
                        className="plus-search-field__panel"
                        render={({ 'aria-labelledby': _ignored, ...listProps }) => <div {...listProps} />}
                    >
                        {focusedMode ? renderFocusedRows() : renderSuggestionRows()}
                    </AutocompleteList>
                </PanelAgent>
            </AutocompleteContent>
        </SdkAutocomplete>
    ) : fieldBox(
        <SdkInput
            {...controlProps}
            value={value}
            defaultValue={startingText}
            onValueChange={setValue}
        />,
    );

    return (
        <div
            ref={setRoot}
            className={clsx(
                'plus-search-field',
                `plus-search-field--${spacing}`,
                open ? 'plus-search-field--open' : 'plus-search-field--closed',
                motion && `plus-search-field--${motion}`,
                className,
            )}
            onBlur={open && isCollapsible ? handleBlur : undefined}
            data-mode={mode}
            {...props}
        >
            {open ? (
                <>
                    {scopeOptions && (
                        <Select
                            aria-label={scopeLabel}
                            className="plus-search-field__scope"
                            spacing={spacing}
                            isSearchable={false}
                            disabled={disabled}
                            // "All" is already the cleared value, so it has nothing to clear.
                            clearable={scope !== ALL}
                            options={scopeOptions}
                            value={scope}
                            onValueChange={(next) => {
                                if (!scopeControlled) setOwnScope(next);
                                if (onScopeChange) onScopeChange(next);
                            }}
                        />
                    )}
                    {field}
                </>
            ) : (
                <span ref={iconRef} className="plus-search-field__icon">
                    <IconButton
                        icon="magnifying-glass"
                        label={name}
                        tooltip={name}
                        appearance="subtle"
                        disabled={disabled}
                        onClick={openField}
                    />
                </span>
            )}
        </div>
    );
};

SearchField.propTypes = {
    /** Names the scope ("Search students"). Required: the label is hidden, so this is what a sighted person reads, and it names the collapsed icon and its tooltip. */
    placeholder: PropTypes.string.isRequired,
    /** The accessible name, when it should differ from the placeholder. */
    label: PropTypes.string,
    /** Form key of the input: a plain form submits the search text under it. */
    name: PropTypes.string,
    /** `active` filters on each keystroke through `onValueChange`. `basic` runs `onSearch` on Enter and nothing per keystroke. `focused` adds the results panel. */
    mode: PropTypes.oneOf(SEARCH_FIELD_MODES),
    /** The search text, when the caller holds it. Pair with `onValueChange`. */
    value: PropTypes.string,
    /** Starting text when the field holds its own. */
    defaultValue: PropTypes.string,
    /** `(text)`: called on every edit, on Esc and on the clear button. */
    onValueChange: PropTypes.func,
    /** `(text, { offset, limit, scope, signal })` → `Promise<{ results, total }>`. Asked on first render (so `onResults` fires without typing), at once for a new scope, and after a short pause in typing. `signal` aborts when a newer request replaces this one: pass it to `fetch`. `scope` is sent when `scopes` is set. */
    loadResults: PropTypes.func,
    /** `({ results, total })`: called with each answer of `loadResults`. */
    onResults: PropTypes.func,
    /** `(text)`: the search to run. Called on Enter in `basic`, and on Enter or the "See all" row in `focused`. */
    onSearch: PropTypes.func,
    /** `focused` panel: groups of matches, `{ value, label, count?, items: [{ value, label, description?, icon? }] }`. Feed it from `onResults`, or filter your own rows. */
    results: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string,
        label: PropTypes.string,
        count: PropTypes.number,
        items: PropTypes.arrayOf(PropTypes.object),
    })),
    /** `focused` panel: recent searches shown when the field is focused and empty. */
    recent: PropTypes.arrayOf(PropTypes.string),
    /** `active` and `basic` modes: suggestions shown under the field as the user types. Ignored in `focused` mode. */
    suggestions: PropTypes.arrayOf(PropTypes.string),
    /** `focused` panel: `(item, group)` called when a match is chosen. */
    onSelect: PropTypes.func,
    /** `focused` panel: the optional last row, as `<SearchFieldAction onSelect>`. It is a slot, not a prop. */
    children: PropTypes.node,
    /** A search is running. A Spinner takes the search icon's place. `loadResults` sets this by itself. */
    isLoading: PropTypes.bool,
    /** Starts as an icon button that grows into the field and collapses when left empty. */
    isCollapsible: PropTypes.bool,
    /** With `isCollapsible`, starts open. */
    defaultOpen: PropTypes.bool,
    /** Scope filter before the field: `{ value, label, count? }`. "All" is added first and selected unless given. */
    scopes: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        count: PropTypes.number,
    })),
    /** The chosen scope value, when the caller holds it. Pair with `onScopeChange`. */
    scope: PropTypes.string,
    /** Starting scope when the field holds its own. `all` by default. */
    defaultScope: PropTypes.string,
    /** `(value)`: called when another scope is chosen. */
    onScopeChange: PropTypes.func,
    /** `default` draws 40; `compact` draws 32. Bars pass `compact`. */
    spacing: PropTypes.oneOf(SEARCH_FIELD_SPACINGS),
    /** Dims the field and blocks typing. */
    disabled: PropTypes.bool,
    /** The clear button's name. */
    clearLabel: PropTypes.string,
    /** The focused panel's accessible name. */
    panelLabel: PropTypes.string,
    /** The group heading over recent searches. */
    recentLabel: PropTypes.string,
    /** Starts the empty-results line; the typed text follows in quotes. */
    noMatchesLabel: PropTypes.string,
    /** Starts the last row's label; the typed text follows in quotes. */
    seeAllLabel: PropTypes.string,
    /** `focused` panel: starts open without focus, for a picture of the open panel. */
    defaultPanelOpen: PropTypes.bool,
    /** `focused` panel: the element the panel mounts in instead of the page, so a picture keeps it inside its frame. */
    panelContainer: PropTypes.object,
    /** The scope filter's accessible name. */
    scopeLabel: PropTypes.string,
    /** Ref to the underlying `<input>`. */
    inputRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
    /** Extra class on the outer wrapper. */
    className: PropTypes.string,
    /** Maps to `data-testid` on the input. */
    testId: PropTypes.string,
};

export default SearchField;
