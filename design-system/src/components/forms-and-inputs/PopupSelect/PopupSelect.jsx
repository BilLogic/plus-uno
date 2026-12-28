import React, { useId, useRef, useState, useEffect, useLayoutEffect } from 'react';
import PropTypes from 'prop-types';
import { Combobox, ComboboxContent, ComboboxInput, ComboboxTrigger } from '@ui-sdk/react/combobox';
import { Listbox } from '@ui-sdk/react/listbox';
import Popup from '@/components/containers/Popup/Popup';
import { useAgentLayer } from '@/lib/agentLayer';
import { useTriggerDisabled } from '@/lib/disabled';
import { FieldBox, FieldFrame, FieldLabel } from '@/lib/field';
import { useMotionReduced } from '@/lib/motionPreference';
import { renderTrigger, useLayer } from '@/lib/overlay';
import { useKeyboardOpen } from '@/lib/overlayMotion';
import Icon from '../../images-and-icons/Icon';
import { FilterButton } from '../../buttons/FilterButton/FilterButton';
import OptionList, { comboboxParts, listboxParts, toListItems } from '../_internal/OptionList';
import { normalizeOption } from '../_internal/optionShape';
import { matchesText } from '../_internal/selectList';
import useOpenState from '../_internal/useOpenState';
import './PopupSelect.scss';

/** Where the menu opens: under its trigger, lined up with the edge on the trigger's side of the bar. */
export const POPUP_SELECT_PLACEMENTS = ['bottom-start', 'bottom-end'];

export const POPUP_SELECT_SPACINGS = ['default', 'compact'];

/**
 * The trigger of a list without search, as one select to an agent. ui-sdk opens no
 * popover for a step, so without this an agent has to open the menu, look for the
 * list and set it: here `setValue` works with the menu closed.
 */
const AgentSelect = ({ value, items, pickItem, disabled, children, ...props }) => useAgentLayer(
    { name: 'popup-select', state: { value, items, disabled }, actions: { setValue: pickItem } },
    children,
    props,
);

/**
 * Popup select: one list in a Popup, applied the moment a row is picked.
 *
 * - **One list, applied on pick.** Picking a row sets the value, the menu
 *   fades out, and focus goes back to the trigger. There is no Apply.
 * - **Two triggers.** With `label` and no `trigger`, the labeled trigger
 *   reads "Status: Upcoming" with an angle, as the view switch under page
 *   tabs. Pass `trigger` for anything else, such as a filter button in a
 *   Section header; a function gets `{ open, option }`.
 * - **Placement follows the trigger's side.** A trigger at the start of a bar
 *   opens `bottom-start` (the default); one at the end opens `bottom-end`.
 * - **Width** is Popup's `auto`: at least the trigger, 160 to 320.
 * - **Marker** is a radio before the label: one choice among several. `marker="check"` puts a check at the row's end.
 * - **Search** sits above the list and filters it. Short lists turn it off
 *   with `isSearchable={false}`.
 * - **Agents.** An agent sets the value with the menu closed. ui-sdk provides
 *   this on the search's Combobox, and without search the trigger carries it.
 *
 * The list is Select's own: the same rows and messages, drawn by `OptionList`.
 * With search it is a ui-sdk Combobox whose input sits in the popup; without it
 * a ui-sdk Listbox inside a Popup.
 */
const PopupSelect = ({
    options = [],
    value,
    defaultValue,
    onValueChange,
    label,
    trigger,
    placement = 'bottom-start',
    isSearchable = true,
    searchPlaceholder = 'Search',
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    marker = 'radio',
    spacing = 'default',
    emptyMessage = 'No results',
    container,
    className = '',
    id,
    ...props
}) => {
    const autoId = useId().replace(/:/g, '');
    const baseId = id || `plus-popup-select-${autoId}`;
    const listId = `${baseId}-listbox`;

    const [internalValue, setInternalValue] = useState(defaultValue ?? null);
    const current = value !== undefined ? value : internalValue;

    const [query, setQuery] = useState('');
    const optionListRef = useRef(null);
    // The anchor must be the element, so it is held in state.
    const [triggerEl, setTriggerEl] = useState(null);
    const reduced = useMotionReduced();

    const { open: isOpen, setOpen } = useOpenState({
        open: openProp,
        defaultOpen,
        onOpenChange,
        withDetails: true,
        onClose: () => setQuery(''),
    });
    const keyboardOpen = useKeyboardOpen(isOpen);

    const normalized = options.map((option) => normalizeOption(option));
    const pickedIndex = normalized.findIndex((option) => option.value === current);
    const picked = pickedIndex >= 0 ? options[pickedIndex] : undefined;
    const pickedText = pickedIndex >= 0 ? normalized[pickedIndex].text : undefined;

    let triggerNode;
    if (typeof trigger === 'function') triggerNode = trigger({ open: isOpen, option: picked });
    else if (trigger) triggerNode = trigger;
    else {
        triggerNode = (
            <FilterButton
                text={pickedText !== undefined ? `${label}: ${pickedText}` : label}
                appearance="subtle"
                spacing={spacing}
                className="plus-popup-select__trigger"
            />
        );
    }

    // ui-sdk opens on pointer down, which Chrome sends even to a disabled button.
    const [cannotOpen, setTrigger] = useTriggerDisabled(triggerNode, setTriggerEl);
    const layer = useLayer({
        placement,
        container,
        anchor: triggerEl,
        // Without search, the Popup below reads its trigger itself.
        disabled: isSearchable && cannotOpen,
        open: isOpen,
        onOpenChange: (next, details) => setOpen(next, details),
    });

    // The search takes focus as the menu opens, but not when the page loads with it open. `autoFocus`
    // would scroll the page to it before the popup is placed. It waits for `useLayer` to know the menu
    // as a layer (its effect runs before this one), or a Popup around it would see focus leave, and close.
    const searchRef = useRef(null);
    const openFromLoad = useRef(isOpen);
    if (!isOpen) openFromLoad.current = false;
    useEffect(() => {
        if (layer.open && layer.surfaceNode && !openFromLoad.current) searchRef.current?.focus({ preventScroll: true });
    }, [layer.open, layer.surfaceNode]);

    /** A row was picked: sets the value and tells the caller. */
    const pick = (next, details) => {
        if (next === null || next === undefined) return;
        const option = normalized.find((candidate) => candidate.value === next);
        if (!option) return;
        details.option = option.source;
        onValueChange?.(next, details);
        if (!details.canceled && value === undefined) setInternalValue(next);
    };

    /** Gives the trigger focus after a close, unless the person has already moved to another control. */
    const returnFocus = () => {
        const focused = document.activeElement;
        if (!focused || focused === document.body || layer.surfaceNode?.contains(focused)) triggerEl?.focus({ preventScroll: true });
    };

    // The trigger takes focus back as the menu starts to close, not once it has faded: a key pressed
    // meanwhile lands on it, and the Tab that closed the menu goes on from it. A person who has already
    // moved to another control stays there. A press on plain text drops focus again, so it is given back
    // once more when the menu is gone.
    const wasOpen = useRef(layer.open);
    useLayoutEffect(() => {
        const closes = wasOpen.current && !layer.open;
        wasOpen.current = layer.open;
        // Without search, the Popup gives focus back itself.
        if (closes && isSearchable) returnFocus();
    });

    /** A pick from an agent's step: what the rows refuse a person, this refuses too. */
    const pickByAgent = (next) => {
        const option = normalized.find((candidate) => candidate.value === next || candidate.text === next);
        if (!option || option.isDisabled) throw new Error(`Not an option to pick: ${String(next)}`);
        if (option.source?.agentConfirm) throw new Error(`Needs a person: ${option.source.agentConfirm}`);
        const details = { reason: 'agent', event: null, canceled: false, cancel: () => { details.canceled = true; } };
        pick(option.value, details);
        if (details.canceled) throw new Error(`The pick was refused: ${String(next)}`);
    };

    /** A pick asks to close with its own details: the value's have already been used. */
    const closeAfterPick = (event) => {
        const details = { reason: 'item-press', event, canceled: false, cancel: () => { details.canceled = true; } };
        setOpen(false, details);
    };

    const rowProps = {
        id: listId,
        // The caller's own options: the list reads `disabled` and `agentConfirm` from them.
        options: normalized.filter((option) => !query || matchesText(option.text, query.trim())).map((option) => option.source),
        marker,
        spacing,
        emptyMessage,
        embedded: true,
        'aria-label': label,
        ...props,
    };

    if (isSearchable) {
        const searchLabel = label ? `Search ${label.toLowerCase()}` : 'Search';
        const search = (
            <FieldFrame className="plus-text-field">
                <FieldLabel htmlFor={`${baseId}-search`} hidden>{searchLabel}</FieldLabel>
                <FieldBox spacing="compact" elemBefore={<Icon name="magnifying-glass" />}>
                    <ComboboxInput
                        ref={searchRef}
                        id={`${baseId}-search`}
                        className="plus-field__control plus-text-field__control"
                        placeholder={searchPlaceholder}
                        autoComplete="off"
                    />
                </FieldBox>
            </FieldFrame>
        );
        // The trigger's own words are its name, as with every other trigger.
        const drawTrigger = renderTrigger(triggerNode, {
            ref: setTrigger,
            disabled: triggerNode.props.disabled,
            tabIndex: 0,
            'aria-label': undefined,
            'aria-labelledby': undefined,
        });
        return (
            <Combobox
                value={current ?? null}
                itemToValue={(next) => String(next)}
                itemToLabel={(next) => normalized.find((option) => option.value === next)?.text ?? String(next)}
                items={toListItems(rowProps.options)}
                filter={false}
                autoHighlight="always"
                query={query}
                onQueryChange={(text, details) => setQuery(details.reason === 'input-change' ? text : '')}
                open={layer.open}
                onOpenChange={layer.onOpenChange}
                onOpenChangeComplete={(next) => { if (!next) returnFocus(); }}
                onValueChange={pick}
                onHighlight={(_item, details) => optionListRef.current?.reveal(details.index)}
                modal={false}
                loop={false}
                disabled={cannotOpen}
                container={layer.container}
            >
                <ComboboxTrigger render={drawTrigger} />
                <ComboboxContent
                    {...layer.contentProps}
                    id={id}
                    data-reduced={reduced ? 'true' : undefined}
                    data-instant={keyboardOpen ? 'click' : undefined}
                    className={['plus-popup', 'plus-popup-select', className].filter(Boolean).join(' ')}
                >
                    <OptionList ref={optionListRef} parts={comboboxParts} header={search} value={current} {...rowProps} />
                </ComboboxContent>
            </Combobox>
        );
    }

    const { id: listboxId, 'aria-label': listboxLabel, options: shown, ...listProps } = rowProps;
    return (
        <Popup
            trigger={(
                <AgentSelect
                    value={current ?? null}
                    items={normalized.map((option) => ({ value: option.value, label: option.text, disabled: !!option.isDisabled }))}
                    pickItem={pickByAgent}
                    disabled={cannotOpen}
                >
                    {triggerNode}
                </AgentSelect>
            )}
            label={label}
            placement={placement}
            open={layer.open}
            onOpenChange={setOpen}
            width="auto"
            container={container}
            // The list is the one tab stop in the popup and takes focus as it opens.
            initialFocus={`#${listboxId}`}
            className={['plus-popup-select', className].filter(Boolean).join(' ')}
            id={id}
        >
            <Listbox
                id={listboxId}
                className="plus-popup-select__list"
                aria-label={listboxLabel}
                virtualFocus
                activation="manual"
                value={current ?? null}
                itemToValue={(next) => String(next)}
                items={toListItems(shown)}
                onHighlight={(_item, details) => optionListRef.current?.reveal(details.index)}
                onValueChange={(next, details) => {
                    pick(next, details);
                    if (!details.canceled) closeAfterPick(details.event);
                }}
            >
                <OptionList
                    ref={optionListRef}
                    parts={listboxParts}
                    options={shown}
                    value={current}
                    // Pressing the row already picked changes nothing, so ui-sdk stays quiet: close here.
                    onItemPress={(next, event) => { if (next === current) closeAfterPick(event); }}
                    {...listProps}
                />
            </Listbox>
        </Popup>
    );
};

PopupSelect.propTypes = {
    /** Where the open menu mounts: an element. Leave it out for the page's overlay layer; name one to keep the menu inside a picture or a scrolling region. */
    container: PropTypes.object,
    /** Strings, or objects with `value`, `label`, `description`, `disabled` and `group`, as Select takes. */
    options: PropTypes.arrayOf(PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.number,
        PropTypes.shape({
            value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
            label: PropTypes.node,
            text: PropTypes.string,
            description: PropTypes.node,
            disabled: PropTypes.bool,
            group: PropTypes.string,
        }),
    ])),
    /** The picked option's `value`. Leave it out to let the menu keep its own. */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The value it starts with, when `value` is left out. */
    defaultValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** `(value, details)`, called the moment a row is picked. `details.option` is the picked option, and `details.cancel()` refuses the pick. */
    onValueChange: PropTypes.func,
    /** What is being picked, such as "Status". Names the menu, and with no `trigger` it heads the labeled trigger: "Status: Upcoming". */
    label: PropTypes.string,
    /** A trigger of your own, or `({ open, option }) => node`. Without it the labeled trigger is drawn. */
    trigger: PropTypes.oneOfType([PropTypes.node, PropTypes.func]),
    /** `bottom-start` (default) for a trigger at the start of a bar, `bottom-end` for one at its end. */
    placement: PropTypes.oneOf(POPUP_SELECT_PLACEMENTS),
    /** A search field above the list. Turn it off for a short list. */
    isSearchable: PropTypes.bool,
    /** The search field's placeholder. */
    searchPlaceholder: PropTypes.string,
    /** Whether the menu is open. Leave it out to let the trigger open and close it. */
    open: PropTypes.bool,
    /** Opens the menu on first render, when `open` is left out. */
    defaultOpen: PropTypes.bool,
    /** `(open, details)`. `details.cancel()` keeps the menu as it is. */
    onOpenChange: PropTypes.func,
    /** `radio` (default) marks the picked row with a radio before its label; `check` puts a check at the row's end. */
    marker: PropTypes.oneOf(['radio', 'check']),
    /** `default` draws 32 rows and a 32 trigger; `compact` draws 24 rows and a 24 trigger. */
    spacing: PropTypes.oneOf(POPUP_SELECT_SPACINGS),
    /** Shown when the search matches nothing. */
    emptyMessage: PropTypes.node,
    /** Extra classes on the popup. */
    className: PropTypes.string,
    /** The popup's id; the list's id is this plus `-listbox`. */
    id: PropTypes.string,
};

export default PopupSelect;
