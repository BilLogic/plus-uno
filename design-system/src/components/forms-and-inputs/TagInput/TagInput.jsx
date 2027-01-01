import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import PropTypes from 'prop-types';
import { announce, isComposing } from '@ui-sdk/core';
import { Combobox, ComboboxChip, ComboboxInput, createComboboxController } from '@ui-sdk/react/combobox';
import { Listbox as SdkListbox } from '@ui-sdk/react/listbox';
import Tag, { TAG_COLORS } from '@/components/tags/Tag';
import TagGroup from '@/components/tags/TagGroup';
import Button from '@/components/buttons/Button';
import IconButton from '@/components/buttons/IconButton';
import TextField from '../TextField/TextField';
import useFieldId from '../useFieldId';
import { FieldBox, FieldCaption, FieldLabel, FieldFrame, fieldDescription, toneProps } from '@/lib/field';
import { useLayer } from '@/lib/overlay';
import { useAgentLayer } from '@/lib/agentLayer';
import { useDisabled } from '@/lib/disabled';
import { FOCUSABLE, canFocus } from '@/lib/focusable';
import { dropLine, useSortable } from '@/lib/sortable';
import AnchoredListboxSurface from '../_internal/AnchoredListboxSurface';
import ListboxMessage from '../_internal/ListboxMessage';
import listWords from '../_internal/listWords';
import { useAnswer } from '../_internal/useHeldValue';
import useAfterPress from '../_internal/useAfterPress';
import { stopHeldRemoval } from '../_internal/stopHeldRemoval';
import OptionList, { OptionListSurface, comboboxParts, listboxParts, toListItems } from '../_internal/OptionList';
import Icon from '../../images-and-icons/Icon';
import './TagInput.scss';

/** Every name a tag's `color` accepts. */
const ACCEPTED_COLORS = TAG_COLORS;

/** Tag's ten colors as the option menu names them. */
const COLOR_NAMES = {
    gray: 'Gray',
    blue: 'Blue',
    green: 'Green',
    purple: 'Purple',
    magenta: 'Magenta',
    yellow: 'Yellow',
    teal: 'Teal',
    orange: 'Orange',
    lime: 'Lime',
    brown: 'Brown',
};

/** The options when none are given: one list for every render, since a new one reads as changed options. */
const NO_OPTIONS = [];
const NO_TAGS = [];

/** The option menu's Delete row; no Tag color has this name. */
const DELETE = '__delete';

/** The list's hint while a row moves, as Figma's reordering state words it. */
const REORDER_HINT = '↑ ↓ move · Space drops · Esc cancels';
/** The same keys, for a screen reader. */
const REORDER_KEYS_SPOKEN = 'Space or Enter picks the row up. Up and down arrows move it, Space or Enter drops it and Escape cancels.';

/** Pasted text splits into tags on commas and line breaks. */
const PASTE_SEPARATOR = /[,\n\r]+/;

const warn = (message) => {
    if (process.env.NODE_ENV === 'production') return;
    // eslint-disable-next-line no-console
    console.warn(`[TagInput] ${message}`);
};

/**
 * The color to hand Tag. A Tag name goes through as given, and anything else
 * falls back to gray with a development warning.
 */
const tagColorOf = (color) => {
    if (color === undefined || color === null || color === '') return 'gray';
    if (TAG_COLORS.includes(color)) return color;
    warn(`color "${color}" is not a Tag color; it falls back to gray.`);
    return 'gray';
};

/** A new tag's color: one of Tag's ten, gray included, picked at random. */
const randomColor = () => TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];

/** The text a tag or an option shows. */
const textOf = (item) => {
    if (typeof item === 'string' || typeof item === 'number') return String(item);
    const label = item.label ?? item.text;
    return typeof label === 'string' ? label : String(item.value ?? '');
};

/** What identifies a tag or an option. */
const valueOf = (item) => (typeof item === 'object' && item !== null ? item.value ?? textOf(item) : item);

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

const idOf = (item) => String(valueOf(item));

/** Whether two are the same tag. A renamed option can keep the value a new one is then created with. */
const isSameTag = (a, b) => idOf(a) === idOf(b) && same(textOf(a), textOf(b));

/** `key`, or with a number after it when that one is taken. */
const uniqueKey = (key, isTaken) => {
    let unique = key;
    for (let n = 1; isTaken(unique); n += 1) unique = `${key}-${n}`;
    return unique;
};

/**
 * The list's rows and the row each tag is. A tag is the option with its value
 * and text, else its value, else its text, that no other tag is, so options
 * that share one of them stay apart. A tag among no options gets a row of its own.
 */
function matchRows(tags, optionEntries) {
    const rows = optionEntries.map((entry) => ({
        key: entry.key, source: entry.option, text: entry.text, color: entry.option.color, entry,
    }));
    const keys = [];
    const takenBy = new Map();
    const match = (isMatch) => tags.forEach((tag, index) => {
        if (keys[index] !== undefined) return;
        const row = rows.find((other) => isMatch(other.source, tag) && !takenBy.has(other.key));
        if (!row) return;
        keys[index] = row.key;
        takenBy.set(row.key, tag);
    });
    match(isSameTag);
    // A plain-text option is only its text, so a renamed tag that kept it as its value is not it.
    match((option, tag) => typeof option === 'object' && idOf(option) === idOf(tag));
    match((option, tag) => same(textOf(option), textOf(tag)));
    tags.forEach((tag, index) => {
        if (keys[index] !== undefined) return;
        // The same tag given twice is one row.
        let row = rows.find((other) => takenBy.has(other.key) && isSameTag(takenBy.get(other.key), tag));
        if (!row) {
            row = { key: uniqueKey(idOf(tag), (key) => rows.some((other) => other.key === key)), source: tag, text: textOf(tag), color: tag.color };
            rows.push(row);
            takenBy.set(row.key, tag);
        }
        keys[index] = row.key;
    });
    return { rows, keys };
}

function moveIndices(prevOrder, nextOrder) {
    let first = -1;
    let last = -1;
    for (let i = 0; i < prevOrder.length; i += 1) {
        if (prevOrder[i] !== nextOrder[i]) {
            if (first === -1) first = i;
            last = i;
        }
    }
    if (first === -1 || first === last) return null;
    if (
        prevOrder[first] === nextOrder[last]
        && prevOrder.slice(first + 1, last + 1).every((k, i) => k === nextOrder[first + i])
    ) {
        return { from: first, to: last };
    }
    if (
        prevOrder[last] === nextOrder[first]
        && prevOrder.slice(first, last).every((k, i) => k === nextOrder[first + 1 + i])
    ) {
        return { from: last, to: first };
    }
    return null;
}

let temporaryIds = 0;

/**
 * TagInput - a field of Tags with a text entry after them, built on ui-sdk
 * Combobox, OptionList, and useSortable.
 */
const TagInput = ({
    id,
    name,
    label,
    labelMarker,
    required = false,
    info,
    caption,
    placeholder = 'Select or create a tag',
    options: givenOptions,
    value: tags,
    defaultValue: defaultTags = [],
    spacing = 'default',
    disabled: disabledProp = false,
    readOnly = false,
    invalid = false,
    errorMessage,
    maxLength,
    maxTags,
    onAdd,
    onCreate,
    onRemove,
    onValueChange,
    onRename,
    onDelete,
    onColorChange,
    onReorder,
    className = '',
    style,
    'data-agent-confirm': agentConfirmProp,
    ...props
}) => {
    const [disabled, groupRef] = useDisabled(disabledProp);
    const options = givenOptions ?? NO_OPTIONS;
    const agentConfirm = agentConfirmProp === false ? undefined : agentConfirmProp;

    const [startingTags] = useState(defaultTags ?? NO_TAGS);
    const [internalTags, setInternalTags] = useState(startingTags);
    // `null` is an empty value that the page holds, as it is in every field.
    const isControlled = tags === null || Array.isArray(tags);
    const currentTags = isControlled ? tags ?? NO_TAGS : internalTags;
    /** The latest list, for a create that settles after a re-render. */
    const latestTags = useRef(currentTags);
    latestTags.current = currentTags;
    const listenFor = useAnswer(currentTags);
    /** Created tags that did not save. The field keeps them here, apart from the picked tags the caller has. */
    const [unsavedTags, setUnsavedTags] = useState([]);
    const latestUnsaved = useRef(unsavedTags);
    const keepUnsaved = (next) => {
        latestUnsaved.current = next;
        setUnsavedTags(next);
    };
    /** Every tag in the field by its place: the picked ones, then the unsaved ones. */
    const latestShown = () => [...latestTags.current, ...latestUnsaved.current];
    const shownTags = useMemo(() => [...currentTags, ...unsavedTags], [currentTags, unsavedTags]);

    const fieldId = useFieldId(id);
    const listId = `${fieldId}-listbox`;
    const labelText = typeof label === 'string' ? label : (props['aria-label'] || 'Tags');

    const inputRef = useRef(null);
    const optionListRef = useRef(null);
    const anchorRef = useRef(null);
    const [anchorEl, setAnchorEl] = useState(null);
    const menuSurfaceRef = useRef(null);
    const [controller] = useState(() => createComboboxController());
    const [open, setOpen] = useState(false);
    const [focused, setFocused] = useState(false);
    const [filter, setFilter] = useState('');
    const [highlightedValue, setHighlightedValue] = useState(undefined);
    /** The color the next created tag gets, picked ahead so the Create row can show it. */
    const [nextColor, setNextColor] = useState(randomColor);

    const editable = !disabled && !readOnly;
    const canRemove = editable && (!isControlled || Boolean(onRemove || onValueChange));
    const atLimit = maxTags !== undefined && shownTags.length >= maxTags;
    const limitMessage = `You can pick up to ${maxTags}`;
    const listOpen = open && editable;

    /** Tags whose save is on: their text by temporary id, and whether the caller's list has shown that id. */
    const saves = useRef(new Map());

    const commit = (next, details = { reason: 'imperative' }) => {
        // A tag that goes from here was removed by the person, so its save no longer matters.
        saves.current.forEach(({ text }, id) => {
            const isIn = (list) => list.some((tag) => idOf(tag) === id || same(textOf(tag), text));
            if (isIn(latestTags.current) && !isIn(next)) saves.current.delete(id);
        });
        latestTags.current = next;
        if (!isControlled) setInternalTags(next);
        if (onValueChange) onValueChange(next, details);
    };

    const hasTag = (text) => latestTags.current.some((tag) => same(textOf(tag), text));

    /* ---------- tidying the options: the "…" menu and reordering ---------- */
    const hasMenu = editable && Boolean(onRename || onDelete || onColorChange);
    const canReorder = editable && Boolean(onReorder) && !filter.trim();
    const [menu, setMenu] = useState(null);
    const moreRef = useRef(null);
    const gripRef = useRef(null);
    const returnFocusTo = useRef(null);

    const optionEntries = useMemo(() => {
        const ids = options.map(idOf);
        const taken = new Set();
        const repeated = new Set(ids.filter((id) => taken.size === taken.add(id).size));
        return options.map((option, index) => {
            const text = textOf(option);
            // Options that share a value are told apart by their text too.
            const key = repeated.has(ids[index]) ? uniqueKey(`${ids[index]}-${text}`, (other) => taken.has(other)) : ids[index];
            taken.add(key);
            return { key, index, option, text };
        });
    }, [options]);

    // A renamed option keeps its highlight, and so the handle and "…" that may hold focus.
    const [knownEntries, setKnownEntries] = useState(optionEntries);
    const renamedTo = useRef(undefined);
    if (knownEntries !== optionEntries) {
        setKnownEntries(optionEntries);
        const was = knownEntries.find((entry) => entry.key === highlightedValue);
        if (was && !optionEntries.some((entry) => entry.key === was.key)) {
            // An option whose value is its text gets a new value with its new name.
            const now = optionEntries.length === knownEntries.length ? optionEntries[was.index] : undefined;
            if (now && !knownEntries.some((entry) => entry.key === now.key)) {
                renamedTo.current = now.key;
                setHighlightedValue(now.key);
            }
        }
    }
    useLayoutEffect(() => {
        if (renamedTo.current === undefined) return;
        controller.highlight(renamedTo.current);
        renamedTo.current = undefined;
    }, [knownEntries, controller]);

    const optionKeys = useMemo(() => optionEntries.map((entry) => entry.key), [optionEntries]);
    const sortableItems = useMemo(
        () => optionEntries.map((entry) => ({ value: entry.key, label: entry.text, disabled: false })),
        [optionEntries],
    );

    const sortable = useSortable({
        name: 'tag-input-order',
        exposed: false,
        value: optionKeys,
        items: sortableItems,
        disabled: !canReorder,
        onValueChange: (nextKeys, details) => {
            const moved = moveIndices(optionKeys, nextKeys);
            if (moved && onReorder) {
                const movedKey = optionEntries[moved.from]?.key;
                onReorder(moved.from, moved.to);
                if (details?.reason === 'drag') {
                    requestAnimationFrame(() => inputRef.current?.focus());
                } else if (details?.reason === 'move-key' && movedKey) {
                    setHighlightedValue(movedKey);
                    requestAnimationFrame(() => {
                        controller.highlight(movedKey);
                        gripRef.current?.focus();
                    });
                }
            }
        },
    });

    // Return focus to the entry when a pointer drag ends even if the row stayed in place.
    const wasByPointerRef = useRef(false);
    useEffect(() => {
        if (wasByPointerRef.current && !sortable.byPointer && listOpen && !menu) {
            inputRef.current?.focus();
        }
        wasByPointerRef.current = sortable.byPointer;
    }, [sortable.byPointer, listOpen, menu]);

    const drop = dropLine(optionKeys, sortable.draft);

    const pinnedOption = useMemo(() => {
        if (menu) return optionEntries.find((entry) => entry.key === menu.key);
        if (sortable.heldKey) return optionEntries.find((entry) => entry.key === sortable.heldKey);
        return undefined;
    }, [menu, sortable.heldKey, optionEntries]);

    const actionsValue = hasMenu || canReorder
        ? (pinnedOption ? pinnedOption.key : highlightedValue)
        : undefined;

    const actionsEntry = useMemo(
        () => (actionsValue !== undefined ? optionEntries.find((entry) => entry.key === actionsValue) : undefined),
        [actionsValue, optionEntries],
    );

    /* ---------- the list: the caller's options, and any tag not among them ---------- */
    const { rows: knownOptions, keys: comboboxValue } = useMemo(
        () => matchRows(shownTags, optionEntries),
        [shownTags, optionEntries],
    );

    const listOptions = useMemo(() => {
        const query = filter.trim();
        const filtered = query
            ? knownOptions.filter((option) => option.text.toLowerCase().includes(query.toLowerCase()))
            : [...knownOptions];
        // An exact match, ignoring case, comes first so it is the one Enter picks.
        const exact = query ? filtered.findIndex((option) => same(option.text, query)) : -1;
        if (exact > 0) filtered.unshift(...filtered.splice(exact, 1));

        return filtered.map((option) => ({
            value: option.key,
            text: option.text,
            label: (
                <Tag color={tagColorOf(typeof option.source === 'object' ? option.color : undefined)}>
                    {option.text}
                </Tag>
            ),
            source: option.source,
            elemBefore: canReorder && option.entry
                ? (
                    <Icon
                        name="grip-vertical"
                        size={12}
                        className={`plus-tag-input__grip-mark${actionsValue === option.key ? ' is-covered' : ''}`}
                    />
                )
                : undefined,
            dragging: Boolean(option.entry && sortable.heldKey === option.entry.key),
            dropIndicator: option.entry && drop && drop.key === option.entry.key ? drop.edge : undefined,
            optionIndex: option.entry?.index,
            optionKey: option.entry?.key,
        }));
    }, [knownOptions, filter, canReorder, actionsValue, sortable.heldKey, drop]);

    /** The temporary id of each saved tag, by the id and text it got. */
    const temporaryIdOf = useRef(new Map());
    const savedKeyOf = (tag) => `${idOf(tag)}\n${textOf(tag)}`;
    /** Keys that stay with a tag when one before it goes, or when it saves, so the tag keeps focus. */
    const tagIds = shownTags.map((tag) => temporaryIdOf.current.get(savedKeyOf(tag)) ?? idOf(tag));
    // The text is part of every key, so a tag never takes the key of one that shares its id and goes.
    const tagKeys = tagIds.reduce((keys, id, index) => [
        ...keys,
        uniqueKey(`${id}-${textOf(shownTags[index])}`, (key) => keys.includes(key)),
    ], []);

    /* ---------- adding ---------- */
    /** Whether there is no room for this text. An unsaved tag keeps its place, for when it is tried again. */
    const isFull = (text) => maxTags !== undefined
        && latestTags.current.length + latestUnsaved.current.filter((tag) => !same(tag.text, text)).length >= maxTags;

    const add = (tag, details = { reason: 'item-press' }) => {
        const text = textOf(tag);
        if (latestTags.current.some((other) => isSameTag(other, tag)) || isFull(text)) return false;
        keepUnsaved(latestUnsaved.current.filter((other) => !same(other.text, text)));
        commit([...latestTags.current, tag], details);
        if (onAdd) onAdd(tag);
        listenFor({ isKept: (now) => now.some((held) => same(textOf(held), text)), kept: `${text} added`, refused: `${text} is not added` });
        return true;
    };

    const pickOption = (option, details) => {
        const tag = typeof option === 'object'
            ? { value: valueOf(option), text: textOf(option), ...(option.color ? { color: option.color } : {}) }
            : option;
        return add(tag, details);
    };

    /** Says which tags failed. The announcer keeps only the last words it gets within a moment, so tags that fail together are said together. */
    const failedNow = useRef({ names: [], timer: 0 });
    const announceFailure = (text) => {
        const failed = failedNow.current;
        failed.names.push(text);
        announce(`Couldn't add ${failed.names.join(', ')}`, { priority: 'assertive' });
        clearTimeout(failed.timer);
        failed.timer = setTimeout(() => { failed.names = []; }, 100);
    };

    const create = (raw, color = randomColor()) => {
        const text = maxLength !== undefined ? raw.trim().slice(0, maxLength) : raw.trim();
        if (!text || hasTag(text)) return false;
        const existing = options.find((option) => same(textOf(option), text));
        if (existing) return pickOption(existing, { reason: 'item-press' });
        if (isFull(text)) return false;

        temporaryIds += 1;
        const temporaryId = `new-${temporaryIds}`;
        const result = onCreate ? onCreate({ value: text, color }) : undefined;

        if (result && typeof result.then === 'function') {
            if (!add({ value: temporaryId, text, color, pending: true }, { reason: 'create' })) return false;
            saves.current.set(temporaryId, { text, isShown: false });
            result.then(
                (confirmed) => {
                    saves.current.delete(temporaryId);
                    temporaryIdOf.current.set(savedKeyOf({ value: confirmed ?? text, text }), temporaryId);
                    commit(
                        latestTags.current.map((tag) => (
                            tag.value === temporaryId ? { value: confirmed ?? text, text, color } : tag
                        )),
                        { reason: 'create' },
                    );
                },
                () => {
                    const save = saves.current.get(temporaryId);
                    // Removed while it saved: there is nothing left to keep.
                    if (!save) return;
                    saves.current.delete(temporaryId);
                    announceFailure(text);
                    let rest = latestTags.current.filter((tag) => tag.value !== temporaryId);
                    // A caller that keeps tags its own way, as text alone, never showed the temporary id.
                    if (rest.length === latestTags.current.length && !save.isShown) rest = rest.filter((tag) => !same(textOf(tag), text));
                    if (!rest.some((tag) => same(textOf(tag), text))) keepUnsaved([...latestUnsaved.current, { value: temporaryId, text, color }]);
                    if (rest.length < latestTags.current.length) commit(rest, { reason: 'create' });
                },
            );
            return true;
        }
        return add({ value: result ?? text, text, color }, { reason: 'create' });
    };

    /** Tries an unsaved tag again. */
    const retry = (tag) => {
        if (isFull(tag.text)) announce(limitMessage);
        else create(tag.text, tag.color);
    };

    useLayoutEffect(() => {
        currentTags.forEach((tag) => {
            const save = saves.current.get(idOf(tag));
            if (save) save.isShown = true;
        });
        // The caller has the tag after all, so there is nothing left to try.
        if (unsavedTags.some((tag) => hasTag(tag.text))) keepUnsaved(unsavedTags.filter((tag) => !hasTag(tag.text)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentTags, unsavedTags]);

    /** Removes the tag at this place in the field, where the unsaved ones come last. */
    const removeAt = (index, details = { reason: 'remove-press' }) => {
        if (!canRemove) return false;
        const removed = latestShown()[index];
        if (removed === undefined) return false;
        if (latestUnsaved.current.includes(removed)) {
            // The caller never had it.
            keepUnsaved(latestUnsaved.current.filter((tag) => tag !== removed));
            announce(`${textOf(removed)} removed`);
        } else {
            const isLikeIt = (tag) => same(textOf(tag), textOf(removed));
            const others = latestTags.current.filter(isLikeIt).length - 1;
            commit(latestTags.current.filter((_, i) => i !== index), details);
            if (onRemove) onRemove(index, removed);
            listenFor({ isKept: (now) => now.filter(isLikeIt).length <= others, kept: `${textOf(removed)} removed`, refused: `${textOf(removed)} is not removed` });
        }
        return true;
    };

    /**
     * A tag's × leaves the page with its tag. After a key, focus goes to the tag beside it, not to
     * that tag's ×, so a second press removes nothing. After a pointer it goes to the entry.
     */
    const removeByButton = (index, event) => {
        if (event) {
            const chips = anchorRef.current.querySelectorAll('.plus-tag-input__tag');
            const neighbor = event.detail === 0 ? chips[index - 1] ?? chips[index + 1] : undefined;
            (neighbor ?? inputRef.current)?.focus();
        }
        removeAt(index);
    };

    /* ---------- the "…" menu: rename, delete, color ---------- */
    const menuEntry = menu ? optionEntries.find((entry) => entry.key === menu.key) : undefined;
    const menuOption = menuEntry?.option;
    const menuListId = `${fieldId}-option-menu`;
    const renameRef = useRef(null);
    const [renameDraft, setRenameDraft] = useState('');

    const openMenu = (entry) => {
        setMenu({ key: entry.key });
        setRenameDraft(entry.text);
    };

    /** Closes the menu. `focus` is where focus goes after: the "…", the entry, or nowhere. */
    const closeMenu = (focus = 'more') => {
        returnFocusTo.current = focus;
        setMenu(null);
    };

    useEffect(() => {
        let target = null;
        if (menu) {
            target = () => renameRef.current
                ?? menuSurfaceRef.current?.querySelector('[role="option"]')
                ?? menuSurfaceRef.current;
        } else if (returnFocusTo.current === 'more') {
            target = () => moreRef.current;
        } else if (returnFocusTo.current === 'entry') {
            target = () => inputRef.current;
        }
        returnFocusTo.current = null;
        if (!target) return undefined;
        const frame = requestAnimationFrame(() => target()?.focus());
        return () => cancelAnimationFrame(frame);
    }, [menu]);

    /** The picked tags made from this option, as a test of a tag's place. */
    const isMadeFrom = (option) => {
        const { key } = optionEntries.find((entry) => entry.option === option);
        const { keys } = matchRows(latestTags.current, optionEntries);
        return (index) => keys[index] === key;
    };

    /** Applies a change to every picked tag made from this option. */
    const updatePicked = (option, change) => {
        const matches = isMadeFrom(option);
        if (!latestTags.current.some((_, index) => matches(index))) return;
        commit(
            latestTags.current.map((tag, index) => (matches(index) ? change(tag) : tag)),
            { reason: 'option-update' },
        );
    };

    const renameOptionValue = (option, next) => {
        const old = textOf(option);
        if (!next || next === old) return false;
        onRename(valueOf(option), next);
        updatePicked(option, (tag) => {
            if (typeof tag !== 'object') return next;
            return tag.label !== undefined ? { ...tag, label: next } : { ...tag, text: next };
        });
        announce(`${old} renamed to ${next}`);
        return true;
    };

    const deleteOptionValue = (option) => {
        const value = valueOf(option);
        const text = textOf(option);
        const matches = isMadeFrom(option);
        onDelete(value);
        const removed = latestTags.current
            .map((tag, index) => ({ tag, index }))
            .filter(({ index }) => matches(index));
        if (removed.length) {
            commit(
                latestTags.current.filter((_, index) => !removed.some((r) => r.index === index)),
                { reason: 'remove-press' },
            );
            if (onRemove) removed.reverse().forEach(({ tag, index }) => onRemove(index, tag));
        }
        announce(`${text} deleted`);
        return true;
    };

    const recolorOptionValue = (option, color) => {
        onColorChange(valueOf(option), color);
        updatePicked(option, (tag) => (typeof tag === 'object' ? { ...tag, color } : { value: tag, text: tag, color }));
        announce(`${textOf(option)} is now ${COLOR_NAMES[color]}`);
        return true;
    };

    const rename = () => {
        const next = (maxLength !== undefined ? renameDraft.slice(0, maxLength) : renameDraft).trim();
        if (menuOption && onRename) {
            renameOptionValue(menuOption, next);
        }
        closeMenu('more');
    };

    const remove = () => {
        if (menuOption && onDelete) {
            deleteOptionValue(menuOption);
        }
        closeMenu('entry');
    };

    const recolor = (color) => {
        if (menuOption && onColorChange) {
            recolorOptionValue(menuOption, color);
        }
        closeMenu('more');
    };

    /** The color already picked is no change, so ui-sdk stays quiet; the menu still closes. */
    const keepColor = (event) => {
        if (event.target.closest('[role="option"][aria-selected="true"]')) closeMenu('more');
    };

    const menuOptions = useMemo(() => {
        const rows = [];
        if (onDelete) {
            rows.push({
                value: DELETE,
                label: 'Delete',
                elemBefore: <Icon name="trash" />,
                // The option goes for everyone who picks from the list, with no undo.
                agentConfirm: agentConfirm || `Permanently deletes the option ${menuEntry?.text}\nRemoves it for everyone who picks from the list`,
            });
        }
        if (onColorChange) {
            TAG_COLORS.forEach((color) => rows.push({
                value: color,
                label: <Tag color={color} swatchBefore>{COLOR_NAMES[color]}</Tag>,
                group: 'Color',
            }));
        }
        return rows;
    }, [onDelete, onColorChange, agentConfirm, menuOption]);

    const handleRenameKeyDown = (event) => {
        if (isComposing(event)) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const opts = Array.from(
                menuSurfaceRef.current?.querySelectorAll('[role="option"]:not([aria-disabled="true"])') ?? [],
            );
            if (opts.length) {
                const target = event.key === 'ArrowDown' ? opts[0] : opts[opts.length - 1];
                target.focus();
            }
            return;
        }
        if (event.key === 'Enter') {
            event.preventDefault();
            if (onRename) rename();
            return;
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            closeMenu('more');
        }
    };

    /* ---------- focus: the field expands while it has it ---------- */
    const insideMenu = (node) => Boolean(node && menuSurfaceRef.current?.contains(node));
    const inside = (node) => Boolean(
        node && (
            anchorRef.current?.contains(node)
            || layer.surfaceNode?.contains(node)
            || insideMenu(node)
        ),
    );

    /** Focus is coming back to the entry from a button on a row, on the way out, so the list stays as it is. */
    const isFocusReturning = useRef(false);

    // At rest the tags take one line, so a field that is left can move what is below it.
    const collapse = useAfterPress(() => setFocused(false));

    const handleFocus = () => {
        collapse.cancel();
        setFocused(true);
        if (editable && !isFocusReturning.current) setOpen(true);
        isFocusReturning.current = false;
    };

    const handleBlur = (event) => {
        if (inside(event.relatedTarget)) return;
        if (event.relatedTarget) isFocusReturning.current = false;
        collapse.run();
        // ui-sdk takes focus back when only `open` changes, and the entry would open the list again.
        controller.close();
        // Focus that came and went at once asked to open, and there is no open list to close yet.
        setOpen(false);
    };

    const layer = useLayer({
        placement: 'bottom-start',
        anchor: anchorEl,
        disabled: !editable,
        open,
        onOpenChange: (next, details) => {
            if (next && !editable) return;
            // Focus shared by the field, the list and an option's menu is `handleBlur`'s to judge.
            if (!next && (details?.reason === 'focus-out'
                || (details?.reason === 'outside-press' && inside(details.event?.target)))) {
                details.cancel?.();
                return;
            }
            if (!next && details?.reason === 'escape-key') setFilter('');
            if (!next && details?.reason === 'outside-press') {
                isFocusReturning.current = Boolean(layer.surfaceNode?.contains(document.activeElement));
            }
            setOpen(next);
        },
    });


    useEffect(() => {
        if (open && editable) return;
        setMenu(null);
        if (sortable.heldKey) sortable.cancel();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editable]);

    /* ---------- Combobox value & query handlers ---------- */
    const handleComboboxValueChange = (next, details) => {
        if (details.reason === 'reset') {
            keepUnsaved([]);
            saves.current.clear();
            if (!isControlled) commit(startingTags, { reason: 'reset' });
            return;
        }
        const nextList = next ?? [];
        const added = nextList.filter((v) => !comboboxValue.includes(v));
        const removed = comboboxValue.filter((v) => !nextList.includes(v));
        // A press on a picked option leaves its tag; a key on a tag, or an agent, takes one off here.
        const byKey = details?.reason === 'remove-press';
        const mayRemove = canRemove && (byKey || details?.source === 'agent');
        if (removed.length > 0 && added.length === 0 && !mayRemove) {
            details.cancel?.();
            // Picking a tag that did not save tries it again.
            const unsaved = unsavedTags.find((tag) => removed.includes(comboboxValue[shownTags.indexOf(tag)]));
            if (unsaved && editable) {
                retry(unsaved);
                setFilter('');
            }
            return;
        }
        if (mayRemove) {
            removed.forEach((key) => {
                removeAt(
                    latestShown().indexOf(shownTags[comboboxValue.indexOf(key)]),
                    byKey ? { reason: 'remove-press', event: details.event } : { reason: 'imperative' },
                );
            });
        }
        if (added.length > 0) {
            if (atLimit) {
                details.cancel?.();
                return;
            }
            for (const key of added) {
                const option = listOptions.find((opt) => opt.value === key);
                if (option) pickOption(option.source, { reason: details?.reason ?? 'item-press', event: details?.event });
            }
            setFilter('');
        }
    };

    const handleQueryChange = (text, details) => {
        if (details?.reason === 'input-change' || details?.reason === 'reset') {
            setFilter(text);
        } else if (details?.reason === 'imperative') {
            // Closing the list asks for an empty entry. What the person typed stays, and ui-sdk warns unless it is told so.
            details.cancel?.();
        }
    };

    /* ---------- row actions band ---------- */
    /** Escape on a row's button closes the list, or the row's menu first, and the entry gets focus. */
    const closeFromRow = (event) => {
        event.preventDefault();
        if (menu) {
            closeMenu('more');
            return;
        }
        inputRef.current?.focus();
        setFilter('');
        setOpen(false);
    };

    /**
     * Tab from the row's last button goes on to what follows the field. Focus goes back to the
     * entry first, and the browser moves on from there. The list closes before it does: in a Modal
     * or a docs example it sits right after the field, and Tab would walk back into it. What was
     * typed stays.
     */
    const tabOut = (event) => {
        isFocusReturning.current = true;
        const entry = inputRef.current;
        entry?.focus();
        flushSync(() => setOpen(false));
        // A Modal holds Tab but never heard this key, which came from the list: from its last control, go round here.
        const modal = entry?.closest('.plus-modal');
        if (!modal) return;
        const stops = [...modal.querySelectorAll(FOCUSABLE)].filter((node) => (
            node.tabIndex >= 0 && canFocus(node) && !node.hasAttribute('data-ui-sdk-focus-guard')
        ));
        if (stops.some((node) => entry.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
        event.preventDefault();
        stops[0]?.focus();
    };

    const rowActions = (hasMenu || canReorder) ? (val) => {
        const entry = optionEntries.find((item) => item.key === val);
        if (!entry) return null;
        const grip = canReorder ? sortable.gripProps(entry.key) : undefined;
        return (
            <>
                {canReorder && (
                    <IconButton
                        ref={gripRef}
                        tabIndex={0}
                        appearance="subtle"
                        spacing="compact"
                        icon="grip-vertical"
                        label={`Reorder ${entry.text}`}
                        aria-describedby={`${fieldId}-reorder-keys`}
                        className="plus-tag-input__row-action plus-tag-input__grip"
                        onPointerDown={(event) => {
                            event.stopPropagation();
                            grip.onPointerDown(event);
                        }}
                        onMouseDown={(event) => {
                            event.stopPropagation();
                        }}
                        onClick={(event) => {
                            if (event.detail > 0) inputRef.current?.focus();
                        }}
                        onKeyDown={(event) => {
                            const wasHeld = Boolean(sortable.heldKey);
                            grip.onKeyDown(event);
                            if (wasHeld) return;
                            if (event.key === 'Escape') closeFromRow(event);
                            if (event.key === 'Tab' && event.shiftKey) {
                                event.preventDefault();
                                inputRef.current?.focus();
                            }
                            if (event.key === 'Tab' && !event.shiftKey && !hasMenu) tabOut(event);
                        }}
                        onBlur={handleBlur}
                    />
                )}
                {hasMenu && (
                    <IconButton
                        ref={moreRef}
                        appearance="subtle"
                        spacing="compact"
                        icon="ellipsis"
                        label={`Options for ${entry.text}`}
                        aria-haspopup="listbox"
                        aria-expanded={Boolean(menu)}
                        aria-controls={menu ? menuListId : undefined}
                        className="plus-tag-input__row-action plus-tag-input__more"
                        onClick={() => (menu ? closeMenu('more') : openMenu(entry))}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') closeFromRow(event);
                            if (event.key === 'Tab' && !event.shiftKey) tabOut(event);
                            if (event.key === 'Tab' && event.shiftKey && !canReorder) {
                                event.preventDefault();
                                inputRef.current?.focus();
                            }
                        }}
                        onBlur={handleBlur}
                    />
                )}
            </>
        );
    } : undefined;

    const rowRef = canReorder
        ? (val) => {
                const entry = optionEntries.find((item) => item.key === val);
                if (!entry || (actionsEntry && entry.key === actionsEntry.key)) return undefined;
                return sortable.itemRef(entry.key);
            }
        : undefined;

    /* ---------- the entry ---------- */
    const handleKeyDown = (event) => {
        if (props.onKeyDown) props.onKeyDown(event);
        if (event.defaultPrevented || !editable || isComposing(event)) return;
        // Tab from the entry reaches the highlighted row's handle or "…".
        if (event.key === 'Tab' && !event.shiftKey && listOpen && (gripRef.current || moreRef.current)) {
            event.preventDefault();
            (gripRef.current ?? moreRef.current).focus();
            return;
        }
        if (!listOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setOpen(true);
        }
    };

    const handlePaste = (event) => {
        if (!editable) return;
        const text = event.clipboardData.getData('text');
        if (!PASTE_SEPARATOR.test(text)) return;
        event.preventDefault();
        text.split(PASTE_SEPARATOR).map((part) => part.trim()).filter(Boolean).forEach((part) => create(part));
        setFilter('');
    };

    /* ---------- validation and description ---------- */
    const isUnsaved = unsavedTags.length > 0;
    const unsavedNames = unsavedTags.map((tag) => tag.text).join(', ');
    const tone = invalid ? 'invalid' : 'help';
    const boxTone = invalid || isUnsaved ? 'invalid' : 'help';
    const message = (invalid && errorMessage) || caption;
    const unsavedId = `${fieldId}-unsaved`;
    const { messageId, describedBy } = fieldDescription({
        fieldId,
        message,
        describedBy: [props['aria-describedby'], isUnsaved && unsavedId].filter(Boolean).join(' ') || undefined,
    });

    const expanded = focused;
    const contentClasses = [
        'plus-tag-input__content',
        expanded ? 'plus-tag-input__content--expanded' : 'plus-tag-input__content--collapsed',
        shownTags.length > 0 ? 'plus-tag-input__content--has-tags' : '',
    ].filter(Boolean).join(' ');

    const canShowCreate = !atLimit
        && filter.trim().length > 0
        && !listOptions.some((option) => same(option.text, filter.trim()));

    const setAnchorRef = useCallback((node) => {
        anchorRef.current = node;
        setAnchorEl(node);
    }, []);

    /* ---------- agent layer ---------- */
    const agentState = useMemo(() => ({
        value: currentTags.map((tag) => ({
            value: String(valueOf(tag)),
            text: textOf(tag),
            color: tagColorOf(typeof tag === 'object' ? tag.color : undefined),
        })),
        options: options.map((option) => ({
            value: String(valueOf(option)),
            text: textOf(option),
            color: tagColorOf(typeof option === 'object' ? option.color : undefined),
        })),
        open: listOpen,
        disabled: Boolean(disabled),
        readOnly: Boolean(readOnly),
        invalid: Boolean(invalid),
        unsaved: unsavedTags.map((tag) => tag.text),
        required: Boolean(required),
        maxTags: maxTags ?? null,
    }), [currentTags, options, listOpen, disabled, readOnly, invalid, unsavedTags, required, maxTags]);

    const agentAnchor = useAgentLayer(
        {
            name: 'tag-input',
            state: agentState,
            actions: {
                addTag(text) {
                    if (!editable || typeof text !== 'string') return false;
                    const trimmed = (maxLength !== undefined ? text.trim().slice(0, maxLength) : text.trim());
                    if (!trimmed || hasTag(trimmed) || isFull(trimmed)) return false;
                    const existing = options.find((option) => same(textOf(option), trimmed));
                    if (existing) return pickOption(existing, { reason: 'imperative' });
                    const created = create(trimmed, nextColor);
                    if (created) setNextColor(randomColor());
                    return created;
                },
                removeTag(text) {
                    if (!canRemove || typeof text !== 'string') return false;
                    const index = latestShown().findIndex(
                        (tag) => same(textOf(tag), text) || String(valueOf(tag)) === text,
                    );
                    if (index === -1) return false;
                    return removeAt(index, { reason: 'imperative' });
                },
                renameOption(value, nextName) {
                    if (!editable || !onRename || typeof nextName !== 'string') return false;
                    const option = options.find((opt) => String(valueOf(opt)) === String(value));
                    if (!option) return false;
                    const next = (maxLength !== undefined ? nextName.slice(0, maxLength) : nextName).trim();
                    return renameOptionValue(option, next);
                },
                changeOptionColor(value, color) {
                    if (!editable || !onColorChange || !TAG_COLORS.includes(color)) return false;
                    const option = options.find((opt) => String(valueOf(opt)) === String(value));
                    if (!option) return false;
                    return recolorOptionValue(option, color);
                },
                moveOption(value, position) {
                    if (!editable || !onReorder) return false;
                    const from = options.findIndex((opt) => String(valueOf(opt)) === String(value));
                    if (from === -1) return false;
                    if (!Number.isInteger(position) || position < 1 || position > options.length) return false;
                    const to = position - 1;
                    if (from !== to) onReorder(from, to);
                    return true;
                },
            },
        },
        <div
            ref={setAnchorRef}
            id={`${fieldId}-container`}
            role="group"
            aria-label={labelText}
            data-agent-confirm={agentConfirm}
            className="plus-tag-input__anchor"
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDownCapture={(event) => stopHeldRemoval(event, filter)}
        >
            <FieldBox
                spacing={spacing}
                grow
                disabled={disabled}
                readOnly={readOnly}
                {...toneProps(boxTone).field}
                invalidIcon
                className="plus-tag-input__field"
            >
                <div
                    className={contentClasses}
                    onMouseDown={(event) => {
                        const onOverflow = Boolean(event.target.closest('.plus-tag-group__overflow'));
                        if (event.target.closest('button') && !onOverflow) return;
                        if (event.target === inputRef.current || !inputRef.current) return;
                        event.preventDefault();
                        inputRef.current.focus();
                        if (editable) setOpen(true);
                    }}
                >
                    {shownTags.length > 0 && (
                        <TagGroup
                            label={`Selected: ${labelText}`}
                            disabled={disabled}
                            overflow={expanded ? 'wrap' : 'collapse'}
                            onOverflowClick={() => inputRef.current?.focus()}
                            className="plus-tag-input__tags"
                        >
                            {shownTags.map((tag, index) => {
                                const chip = (chipProps) => (
                                    <Tag
                                        {...chipProps}
                                        className="plus-tag-input__tag"
                                        color={tagColorOf(typeof tag === 'object' ? tag.color : undefined)}
                                        isRemovable={canRemove}
                                        elemBefore={index >= currentTags.length
                                            ? <Icon name="circle-exclamation" color="danger" label="Couldn't add" />
                                            : undefined}
                                        isLoading={typeof tag === 'object' && Boolean(tag.pending)}
                                        onAfterRemoveAction={canRemove ? (_, event) => removeByButton(index, event) : undefined}
                                    >
                                        {textOf(tag)}
                                    </Tag>
                                );
                                return canRemove
                                    ? <ComboboxChip key={tagKeys[index]} value={comboboxValue[index]} render={chip} />
                                    : React.cloneElement(chip(), { key: tagKeys[index] });
                            })}
                        </TagGroup>
                    )}
                    <ComboboxInput
                        {...props}
                        ref={inputRef}
                        id={fieldId}
                        type="text"
                        className="plus-field__control plus-tag-input__entry"
                        aria-required={required || undefined}
                        {...toneProps(boxTone).control}
                        aria-describedby={describedBy}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder={shownTags.length === 0 ? placeholder : undefined}
                        maxLength={maxLength}
                        disabled={disabled}
                        readOnly={readOnly}
                        aria-readonly={readOnly || undefined}
                        onClick={() => { if (editable) setOpen(true); }}
                        onKeyDown={handleKeyDown}
                        onPaste={handlePaste}
                    />
                </div>
            </FieldBox>
        </div>,
    );

    return (
        <FieldFrame ref={groupRef} disabled={disabled} invalid={boxTone === 'invalid'} className={`plus-tag-input ${className}`.trim()} style={style}>
            <FieldLabel htmlFor={fieldId} labelMarker={labelMarker} required={required} info={info}>
                {label}
            </FieldLabel>
            <Combobox
                multiple
                modal={false}
                loop={false}
                filter={false}
                autoHighlight="always"
                controller={controller}
                query={filter}
                onQueryChange={handleQueryChange}
                value={comboboxValue}
                // What a form reset goes back to; a parent that controls the tags answers a reset itself.
                defaultValue={isControlled ? undefined : matchRows(startingTags, optionEntries).keys}
                items={toListItems(listOptions)}
                open={layer.open}
                onOpenChange={layer.onOpenChange}
                announcement={listWords}
                onValueChange={handleComboboxValueChange}
                onHighlight={(val, details) => {
                    setHighlightedValue(val ?? undefined);
                    optionListRef.current?.reveal(details.index);
                }}
                disabled={disabled}
                container={layer.container}
            >
                {agentAnchor}
                <OptionListSurface Content={comboboxParts.Content} layer={layer} open={layer.open} data-agent-confirm={agentConfirm}>
                    <OptionList
                        ref={optionListRef}
                        parts={comboboxParts}
                        id={listId}
                        aria-label={`${labelText} options`}
                        // ui-sdk names the list after the entry; naming it by itself keeps its own label.
                        aria-labelledby={listId}
                        options={listOptions}
                        marker="none"
                        virtualize={!canReorder}
                        header={(
                            <div className="plus-tag-input__hint">
                                {sortable.heldKey ? REORDER_HINT : 'Select an option or create one'}
                            </div>
                        )}
                        footer={atLimit ? <ListboxMessage kind="limit">{limitMessage}</ListboxMessage> : undefined}
                        onCreate={canShowCreate ? (text) => {
                            create(text, nextColor);
                            setNextColor(randomColor());
                            setFilter('');
                        } : undefined}
                        createLabel={(text) => <Tag color={nextColor}>{text}</Tag>}
                        rowActions={rowActions}
                        actionsValue={actionsValue}
                        actionsRef={canReorder && actionsEntry ? sortable.itemRef(actionsEntry.key) : undefined}
                        rowRef={rowRef}
                    />
                </OptionListSurface>
            </Combobox>
            {name && currentTags.map((tag, index) => (
                <input key={tagKeys[index]} type="hidden" name={name} value={valueOf(tag)} disabled={disabled} />
            ))}
            <FieldCaption messageId={messageId} message={message} tone={tone} />
            <FieldCaption
                messageId={unsavedId}
                tone="invalid"
                // Each failure is announced as it comes, a retry's too, with the same words.
                announced={false}
                message={isUnsaved && (
                    <>
                        {`Couldn't add ${unsavedNames} `}
                        {editable && (
                            <Button
                                appearance="link"
                                spacing="compact"
                                aria-label={`Retry adding ${unsavedNames}`}
                                onClick={() => {
                                    // The button goes with the message.
                                    inputRef.current?.focus();
                                    unsavedTags.forEach(retry);
                                }}
                            >
                                Retry
                            </Button>
                        )}
                    </>
                )}
            />
            {menuOption && listOpen && (
                <AnchoredListboxSurface
                    agentName={`Options for ${textOf(menuOption)}`}
                    open
                    anchorRef={moreRef}
                    align="right"
                    surfaceRef={menuSurfaceRef}
                    preserveFieldFocus
                    className="plus-tag-input__menu"
                    data-agent-confirm={agentConfirm}
                    onClose={(reason) => {
                        if (reason !== 'select') closeMenu(reason === 'outside' ? null : 'more');
                    }}
                >
                    {onRename && (
                        <div className="plus-listbox-header">
                            <div className="plus-tag-input__rename">
                                <TextField
                                    label="Name"
                                    isLabelHidden
                                    spacing="compact"
                                    value={renameDraft}
                                    inputRef={renameRef}
                                    onChange={(event) => setRenameDraft(event.target.value)}
                                    onKeyDown={handleRenameKeyDown}
                                    onBlur={handleBlur}
                                />
                            </div>
                        </div>
                    )}
                    <SdkListbox
                        id={menuListId}
                        // The arrows only move: a row here acts, so it waits for Enter, Space or a press.
                        activation="manual"
                        aria-label={`Options for ${textOf(menuOption)}`}
                        items={toListItems(menuOptions)}
                        value={onColorChange ? tagColorOf(typeof menuOption === 'object' ? menuOption.color : undefined) : null}
                        onValueChange={(next) => {
                            if (next === DELETE) remove();
                            else if (next) recolor(next);
                        }}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                                event.preventDefault();
                                event.stopPropagation();
                                closeMenu('more');
                            }
                            if (event.key === 'Enter' || event.key === ' ') keepColor(event);
                        }}
                        onClick={keepColor}
                        onBlur={handleBlur}
                    >
                        <OptionList
                            parts={listboxParts}
                            options={menuOptions}
                            value={onColorChange ? tagColorOf(typeof menuOption === 'object' ? menuOption.color : undefined) : undefined}
                            embedded
                        />
                    </SdkListbox>
                </AnchoredListboxSurface>
            )}
            {canReorder && (
                <div id={`${fieldId}-reorder-keys`} className="visually-hidden">{REORDER_KEYS_SPOKEN}</div>
            )}
        </FieldFrame>
    );
};

const tagShape = PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.shape({
        value: PropTypes.string,
        text: PropTypes.string,
        color: PropTypes.oneOf(ACCEPTED_COLORS),
    }),
]);

TagInput.propTypes = {
    id: PropTypes.string,
    /** Submits each picked tag's `value` under this name. */
    name: PropTypes.string,
    /** Names the field. Give every TagInput one. */
    label: PropTypes.node,
    /** Marks the form's minority case in plain text after the label: `required` or `optional`. */
    labelMarker: PropTypes.oneOf(['required', 'optional']),
    /** Sets `aria-required` on the combobox. Pair with `labelMarker="required"` only when required fields are the minority in the form. */
    required: PropTypes.bool,
    /** Text for an info tooltip beside the label. */
    info: PropTypes.node,
    /** Standing help under the field. A validation message takes its place. */
    caption: PropTypes.node,
    /** Shown in the entry while there are no tags. */
    placeholder: PropTypes.string,
    /**
     * The options the list offers: strings, or objects with `value`, `label`
     * (or `text`) and a Tag `color`. With none, a person can still type new tags. The caller owns the list and
     * adds what `onCreate` reports to it.
     */
    options: PropTypes.arrayOf(PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.shape({
            value: PropTypes.string,
            label: PropTypes.string,
            text: PropTypes.string,
            color: PropTypes.oneOf(ACCEPTED_COLORS),
        }),
    ])),
    /** The picked tags, controlled. Pass `onValueChange` with it. */
    value: PropTypes.arrayOf(tagShape),
    /** The picked tags at first, uncontrolled. */
    defaultValue: PropTypes.arrayOf(tagShape),
    /** `default` draws a 40 field and `compact` a 32 one. */
    spacing: PropTypes.oneOf(['default', 'compact']),
    /** Disables every tag and the entry. */
    disabled: PropTypes.bool,
    /** Shows the tags with no × and no entry, on the read-only fill. */
    readOnly: PropTypes.bool,
    /** Draws the error state and shows `errorMessage` under the field. */
    invalid: PropTypes.bool,
    /** Shown under the field, and announced, while `invalid` is set. */
    errorMessage: PropTypes.node,
    /** The longest a new value can be. */
    maxLength: PropTypes.number,
    /** The most tags the field holds. A tag that did not save counts too. At the limit, Create hides and the list says so. */
    maxTags: PropTypes.number,
    /** `(tag)`: a tag was added, picked or created. */
    onAdd: PropTypes.func,
    /**
     * `({ value, color })`: a new value was created, with the color it was
     * given. Store both on the option. Return a promise of the stored id to
     * hold the tag on a temporary id, saving, until it resolves. After a rejection the
     * tag is no longer in the value: the field shows it as not added, with a way to try again.
     */
    onCreate: PropTypes.func,
    /** `(index, tag)`: a tag was removed. */
    onRemove: PropTypes.func,
    /** `(tags, details)`: the new list, after any add, remove or option change. */
    onValueChange: PropTypes.func,
    /**
     * `(value, name)`: an option was renamed from its "…" menu. Store the new
     * name on the option. A picked tag made from it takes the name too.
     */
    onRename: PropTypes.func,
    /**
     * `(value)`: an option was deleted from its "…" menu. Remove it from
     * `options`; a picked tag made from it is removed with it.
     */
    onDelete: PropTypes.func,
    /**
     * `(value, color)`: an option was given another of Tag's ten colors
     * from its "…" menu. Store it on the option.
     */
    onColorChange: PropTypes.func,
    /**
     * `(fromIndex, toIndex)`: an option was moved by its handle, by drag or
     * by the keyboard. Both are places in `options`; move the option there.
     */
    onReorder: PropTypes.func,
    className: PropTypes.string,
    style: PropTypes.object,
    /** What changing the tags does, when only a person may: an agent is refused on the field, its list and its option menu. Unset, an agent is still refused the menu's Delete, which removes the option for good. */
    'data-agent-confirm': PropTypes.string,
};

export default TagInput;
