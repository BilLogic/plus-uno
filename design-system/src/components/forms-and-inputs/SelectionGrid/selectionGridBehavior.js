import {
    createChange, createLasso, createRovingFocus, createSelection, definePrimitive, live,
} from '@ui-sdk/core';

/** How many tiles share the first one's line. */
const perLine = (items) => Math.max(1, items.filter((item) => item.el.offsetTop === items[0]?.el.offsetTop).length);

/**
 * The behavior of the Selection grid: a multi-select list laid out in columns,
 * picked one at a time, by Shift range, or with a box drawn from empty space.
 */
export const selectionGrid = definePrimitive({
    name: 'SelectionGrid',
    controlled: ['value', 'disabled', 'fixed', 'labels'],
    state: (options) => ({
        value: options.value ?? [], fixed: options.fixed ?? [], labels: options.labels ?? {}, disabled: Boolean(options.disabled), focused: null, box: null,
    }),
    sync: (options) => ({
        value: options.value ?? [], fixed: options.fixed ?? [], labels: options.labels ?? {}, disabled: Boolean(options.disabled),
    }),
    live: ['box'],
    api: (context) => {
        const change = createChange(context);
        const get = () => context.store.get();
        const selectable = (key) => !get().disabled && !get().fixed.includes(key);
        const set = (value, details) => !get().disabled && change('value', value, details);
        const move = (event, { from }) => {
            const items = roving.items();
            const at = items.findIndex((item) => item.key === from.key);
            const step = {
                ArrowLeft: -1, ArrowRight: 1, ArrowUp: -perLine(items), ArrowDown: perLine(items),
            }[event.key];
            if (step) return (items[at + step] ?? items[at]).key;
            if (event.key === 'Home') return items[0]?.key;
            if (event.key === 'End') return items[items.length - 1]?.key;
            return undefined;
        };
        const roving = createRovingFocus(context, { slot: 'item', key: 'focused', move });
        const selection = createSelection(context, {
            key: 'value',
            set,
            multiple: () => true,
            selectable,
            order: () => roving.items().map((item) => item.key),
        });
        const lasso = createLasso(context, {
            slot: 'item', draft: 'box', selected: () => get().value, set, selectable,
        });

        return {
            roving,
            selection,
            lasso,
            /** Selects exactly these values, keeping what a person can't change. */
            select: (values) => {
                const kept = get().value.filter((key) => !selectable(key));
                return set([...kept, ...values.filter(selectable)], { reason: 'imperative' });
            },
            press(event, key) {
                if (!selectable(key)) return;
                const details = { reason: 'item-press', event };
                if (event.shiftKey) selection.extend(key, { ...details, from: get().focused });
                else selection.toggle(key, details);
            },
            itemKeydown(event, el, key) {
                const details = { reason: 'list-navigation', event };
                if (event.key === ' ' || event.key === 'Enter') {
                    event.preventDefault();
                    if (selectable(key)) selection.toggle(key, details);
                } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'a') {
                    event.preventDefault();
                    selection.toggleAll(details);
                } else {
                    const moved = roving.keydown(event, el);
                    if (moved?.shift) selection.extend(moved.key, { ...details, from: moved.from });
                    else if (moved) selection.setAnchor(moved.key);
                }
            },
        };
    },
    slots: (slot) => ({
        root: slot({
            on: {
                pointerdown: (event, { el, api }) => event.target === el && api.lasso.pointerdown(event, el),
            },
        }),
        item: slot({
            props: { value: 'string' },
            attrs: (state, part) => ({
                tabindex: part.api.roving.tabIndex(state, part),
                'aria-selected': String(state.value.includes(part.key)),
            }),
            live: live((state, { api, key }) => ({ 'data-touched': api.lasso.touches(state, key) ? '' : undefined })),
            on: {
                click: (event, { api, key }) => api.press(event, key),
                keydown: (event, { el, api, key }) => api.itemKeydown(event, el, key),
            },
            bind: (el, part) => part.api.roving.bind(el, part),
        }),
        box: slot({
            live: live((state, { api }) => ({ style: api.lasso.style(state) })),
        }),
    }),
    agent: { actions: ['select'] },
});
