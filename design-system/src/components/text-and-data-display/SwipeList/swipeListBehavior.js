import { createRovingFocus, createSwipeActions, definePrimitive, live } from '@ui-sdk/core';

/**
 * The behavior of the Swipe list: one tab stop among the rows, and actions
 * behind each row, shown by swiping it or with the arrows across.
 *
 * `labels` names each row and `choices` lists the actions it has.
 */
export const swipeList = definePrimitive({
    name: 'SwipeList',
    controlled: ['labels', 'choices', 'disabled'],
    state: (options) => ({
        labels: options.labels ?? {}, choices: options.choices ?? [], disabled: Boolean(options.disabled),
        open: null, swiping: null, focused: null,
    }),
    sync: (options) => ({ labels: options.labels ?? {}, choices: options.choices ?? [], disabled: Boolean(options.disabled) }),
    live: ['swiping'],
    api: (context) => {
        const get = () => context.store.get();
        const swipe = createSwipeActions(context, { key: 'open', draft: 'swiping', disabled: () => get().disabled });
        const roving = createRovingFocus(context, { slot: 'row', key: 'focused' });
        return {
            swipe,
            roving,
            /** Runs an action on a row, as pressing its button does. */
            run(row, action) {
                const known = get().labels[row] !== undefined && get().choices.includes(action);
                if (get().disabled || !known) return false;
                swipe.close();
                context.options().onAction?.(row, action);
                return true;
            },
        };
    },
    slots: (slot) => ({
        root: slot({}),
        row: slot({
            props: { value: 'string' },
            attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
            on: {
                pointerdown: (event, { el, api, key }) => api.swipe.pointerdown(event, key, el),
                keydown: (event, { el, api, key }) => api.swipe.keydown(event, key)
                    || (event.target === el && api.roving.keydown(event, el)),
            },
            bind: (el, part) => {
                const cleanups = [part.api.roving.bind(el, part), part.api.swipe.bindRow(el, part.key)];
                return () => cleanups.forEach((cleanup) => cleanup());
            },
        }),
        content: slot({
            props: { value: 'string' },
            live: live((state, { api, key }) => api.swipe.contentAttrs(state, key)),
        }),
        actions: slot({
            // Each set of actions needs a value of its own, or only one gets bound.
            props: { value: 'string', row: 'string', side: 'string' },
            attrs: (state, { props, api }) => api.swipe.actionsAttrs(state, props.row, props.side),
            bind: (el, { props, api }) => api.swipe.bindActions(el, props.row, props.side),
        }),
    }),
    agent: { actions: ['run'] },
});
