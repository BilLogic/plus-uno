import React, { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandGroupLabel,
    CommandInput,
    CommandItem,
    CommandItemText,
    CommandList,
    CommandShortcut,
} from '@ui-sdk/react/command';
import { useShortcut } from '@ui-sdk/react/shortcuts';
import Modal from '@/templates/Modal';
import OptionRow from '@/lib/menu/OptionRow';
import SearchBox from '../../forms-and-inputs/_internal/SearchBox';
import useFieldId from '../../forms-and-inputs/useFieldId';
import Icon from '../../images-and-icons/Icon';
import Spinner from '../../loading/Spinner/Spinner';
import '@/components/layout-and-structure/ScrollBar/ScrollBar.scss';
import './CommandMenu.scss';

const toSdkItem = (action) => ({
    value: action.value,
    label: action.label,
    keywords: action.keywords,
    disabled: action.disabled,
    shortcut: action.shortcut,
});

const toGroupedItems = (list) => {
    const result = [];
    let currentGroup = null;
    for (const action of list) {
        const item = toSdkItem(action);
        if (action.group) {
            if (currentGroup && currentGroup.label === action.group) {
                currentGroup.items.push(item);
            } else {
                currentGroup = { type: 'group', label: action.group, items: [item] };
                result.push(currentGroup);
            }
        } else {
            currentGroup = null;
            result.push(item);
        }
    }
    return result;
};

const CommandPanel = ({
    panelRef,
    actions,
    suggestedActions,
    onAction,
    loading,
    filter,
    defaultQuery,
    onQueryChange,
    placeholder,
}) => {
    const fieldId = useFieldId();
    const inputRef = useRef(null);
    const [query, setQuery] = useState(defaultQuery);
    const typing = query.trim() !== '';

    const flat = useMemo(() => actions.map(toSdkItem), [actions]);
    const grouped = useMemo(
        () => toGroupedItems(suggestedActions ?? actions),
        [suggestedActions, actions],
    );
    const iconByValue = useMemo(() => {
        const map = new Map();
        for (const action of actions) {
            if (action.icon) map.set(action.value, action.icon);
        }
        if (suggestedActions) {
            for (const action of suggestedActions) {
                if (action.icon) map.set(action.value, action.icon);
            }
        }
        return map;
    }, [actions, suggestedActions]);

    const renderItem = (entry) => {
        const icon = iconByValue.get(entry.value);
        return (
            <CommandItem
                key={entry.value}
                value={entry.value}
                label={entry.label}
                keywords={entry.keywords}
                disabled={entry.disabled}
                shortcut={entry.shortcut}
                render={(sdkProps, state) => (
                    <OptionRow
                        {...sdkProps}
                        label={<CommandItemText>{entry.label}</CommandItemText>}
                        highlighted={state.highlighted}
                        disabled={entry.disabled}
                        elemBefore={icon ? <Icon name={icon} size={16} /> : undefined}
                        elemAfter={state.pending
                            ? <span aria-hidden="true"><Spinner size={16} label="" /></span>
                            : entry.shortcut ? <CommandShortcut /> : undefined}
                    />
                )}
            />
        );
    };

    const renderRows = (items) => items.map((entry, index) => {
        if (entry.type === 'group') {
            return (
                <CommandGroup key={`group-${index}`}>
                    <CommandGroupLabel render={<OptionRow kind="group" label={entry.label} />} />
                    {entry.items.map(renderItem)}
                </CommandGroup>
            );
        }
        return renderItem(entry);
    });

    return (
        <Command
            ref={panelRef}
            className="plus-command-menu__panel"
            items={flat}
            emptyItems={grouped}
            filter={filter ? 'contains' : false}
            status={loading ? 'loading' : 'idle'}
            query={query}
            onQueryChange={(next, details) => {
                setQuery(next);
                onQueryChange?.(next, details);
            }}
            onAction={onAction}
        >
            <div className="plus-command-menu__search">
                <SearchBox
                    fieldId={fieldId}
                    label={placeholder}
                    loading={loading}
                    hasText={query !== ''}
                    onClear={(event) => {
                        setQuery('');
                        onQueryChange?.('', { reason: 'clear', event });
                        inputRef.current?.focus();
                    }}
                >
                    <CommandInput
                        ref={inputRef}
                        id={fieldId}
                        placeholder={placeholder}
                        className="plus-field__control plus-text-field__control"
                    />
                </SearchBox>
            </div>
            <CommandEmpty className="plus-command-menu__message">
                {({ loading: isLoading, empty }) => {
                    if (!empty) return null;
                    if (isLoading) return 'Searching';
                    if (typing) return `No matches for \u201C${query.trim()}\u201D`;
                    return 'No actions';
                }}
            </CommandEmpty>
            <CommandList className="plus-command-menu__list plus-scrollbar">
                {({ items }) => renderRows(items)}
            </CommandList>
            {!typing && (
                <div className="plus-command-menu__hints" aria-hidden="true">
                    <span>
                        <Icon name="arrow-up" size={12} />
                        <Icon name="arrow-down" size={12} />
                        {' '}to move
                    </span>
                    <span>Enter to run</span>
                    <span>Esc to close</span>
                </div>
            )}
        </Command>
    );
};

/**
 * Search for an action and run it from the keyboard. Opens inside `Modal`
 * with a search field, grouped actions, shortcuts, and keyboard hints.
 */
function CommandMenu({
    open = false,
    onOpenChange,
    actions,
    suggestedActions,
    onAction,
    shortcut,
    loading = false,
    filter = true,
    defaultQuery = '',
    onQueryChange,
    label = 'Command menu',
    placeholder = 'Search actions and pages',
    className = '',
    ...props
}) {
    const panelRef = useRef(null);
    const openingIdRef = useRef(0);

    useEffect(() => {
        openingIdRef.current += 1;
    }, [open]);

    useShortcut(
        shortcut,
        (event) => onOpenChange?.(!open, { reason: 'shortcut', event }),
        { layer: open ? panelRef : undefined },
    );

    const handleAction = (value, details) => {
        const openingId = openingIdRef.current;
        const result = onAction?.(value, details);
        const close = () => onOpenChange?.(false, { reason: 'item-press', event: details.event });
        if (result && typeof result.then === 'function') {
            // ui-sdk handles a rejection: the spinner goes and the menu stays open.
            return result.then(() => {
                if (openingIdRef.current === openingId) close();
            });
        }
        close();
        return undefined;
    };

    return (
        <Modal
            {...props}
            open={open}
            onOpenChange={onOpenChange}
            ariaLabel={label}
            showCloseButton={false}
            width="6-col"
            className={`plus-command-menu ${className}`.trim()}
        >
            <CommandPanel
                panelRef={panelRef}
                actions={actions}
                suggestedActions={suggestedActions}
                onAction={handleAction}
                loading={loading}
                filter={filter}
                defaultQuery={defaultQuery}
                onQueryChange={onQueryChange}
                placeholder={placeholder}
            />
        </Modal>
    );
}

const actionShape = PropTypes.shape({
    value: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    icon: PropTypes.string,
    group: PropTypes.string,
    keywords: PropTypes.arrayOf(PropTypes.string),
    shortcut: PropTypes.string,
    disabled: PropTypes.bool,
});

CommandMenu.propTypes = {
    /** Whether the command menu is open. Controlled by the page. */
    open: PropTypes.bool,
    /** Called with `(open, details)` when the menu opens or closes from a shortcut, action press, Escape, or outside click. */
    onOpenChange: PropTypes.func,
    /** All actions that can be found by typing. */
    actions: PropTypes.arrayOf(actionShape).isRequired,
    /** Actions shown before typing, in place of `actions`. */
    suggestedActions: PropTypes.arrayOf(actionShape),
    /** Called with `(value, details)` when an action runs. Returning a Promise keeps the menu open with a row spinner until it settles. */
    onAction: PropTypes.func,
    /** Key combination such as `'mod+k'` that opens and closes the menu from anywhere. Without it, no global shortcut is registered. */
    shortcut: PropTypes.string,
    /** Shows a spinner in the search field and `'Searching'` when results are on their way. */
    loading: PropTypes.bool,
    /** Filters `actions` as the person types. Set to `false` when the page supplies already-filtered results. */
    filter: PropTypes.bool,
    /** Initial search text when the menu opens. */
    defaultQuery: PropTypes.string,
    /** Called with `(query, details)` whenever the search text changes. */
    onQueryChange: PropTypes.func,
    /** Accessible name for the command menu dialog. */
    label: PropTypes.string,
    /** Placeholder text and accessible name for the search field. */
    placeholder: PropTypes.string,
    /** Extra class name added to the modal surface. */
    className: PropTypes.string,
};

export default CommandMenu;
