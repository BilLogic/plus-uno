import { createArea, createChange, definePrimitive } from '@ui-sdk/core';

/**
 * The behavior of the XY pad: one thumb on two axes, dragged or moved with the
 * arrows. `value` is `{ x, y }`, with `y` growing upward.
 */
export const xyPad = definePrimitive({
    name: 'XYPad',
    controlled: ['value', 'x', 'y', 'disabled'],
    state: (options) => ({ value: options.value, x: options.x, y: options.y, disabled: Boolean(options.disabled) }),
    sync: (options) => ({ value: options.value, x: options.x, y: options.y, disabled: Boolean(options.disabled) }),
    api: (context) => {
        const change = createChange(context);
        const get = () => context.store.get();
        const area = createArea(context, {
            value: (state) => state.value,
            set: (value, details) => change('value', value, details),
            x: () => get().x,
            y: () => get().y,
            valueText: ({ x, y }) => `${get().x.label} ${x}, ${get().y.label} ${y}`,
            onCommit: (value, details) => context.options().onValueCommit?.(value, details),
            disabled: () => get().disabled,
        });
        return {
            area,
            /** Moves the thumb, held to each axis's ends and step. */
            setValue: (value) => !get().disabled && area.set(value),
        };
    },
    slots: (slot) => ({
        root: slot({
            on: { pointerdown: (event, { el, api }) => api.area.pointerdown(event, el) },
        }),
        thumb: slot({
            attrs: (state, { api }) => ({ ...api.area.thumbAttrs(state), style: api.area.thumbStyle(state) }),
            on: { keydown: (event, { api }) => api.area.keydown(event) },
        }),
    }),
    agent: { actions: ['setValue'] },
});
