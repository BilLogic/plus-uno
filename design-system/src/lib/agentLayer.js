import { useRef, useState } from 'react';
import { definePrimitive } from '@ui-sdk/core';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';

/**
 * Gives a custom PLUS component an agent layer through ui-sdk's own primitive:
 * an agent reads its accessible name and current `state`, and runs its
 * `actions`. A component built on an `@ui-sdk/react/*` part already has one,
 * and a display-only component needs none.
 *
 * - `name`, the state keys and the action names stay the same for the
 *   component's life. Values, and what an action does, may change on any
 *   render: pass `null` for a state with no value, never leave its key out.
 * - `state.disabled` or `state.readOnly` takes the actions away.
 * - An action calls the component's own handler, so the handler does not see
 *   the source `"agent"` that a ui-sdk part reports.
 * - An action that presses a control named by its first argument needs
 *   `elementOf`, which returns that control: its `data-agent-confirm` then stops
 *   the action as it stops a press.
 * - `element` passes the props and ref it gets to its DOM element, or the agent
 *   never finds it.
 *
 * @param {{
 *   name: string,
 *   state?: Record<string, unknown>,
 *   actions?: Record<string, (...args: any[]) => unknown>,
 *   elementOf?: (value: string) => Element | null | undefined,
 * }} config
 * @param {import('react').ReactElement} element
 * @param {Record<string, unknown>} [props] what a Tooltip, Popup or menu adds to the element, its ref included
 * @returns {import('react').ReactElement}
 */
export const useAgentLayer = ({ name, state = {}, actions = {}, elementOf }, element, props = {}) => {
    const latest = useRef(actions);
    latest.current = actions;
    const latestElementOf = useRef(elementOf);
    latestElementOf.current = elementOf;

    const [primitive] = useState(() => {
        const names = Object.keys(actions);
        return definePrimitive({
            name,
            state: (options) => ({ ...options.state }),
            sync: (options) => options.state,
            controlled: Object.keys(state),
            api: () => ({
                ...Object.fromEntries(names.map((key) => [key, (...args) => latest.current[key]?.(...args)])),
                // Where ui-sdk looks up an item's element to read its marks.
                internal: { elementOf: (value) => latestElementOf.current?.(value) },
            }),
            slots: (slot) => ({ root: slot({}) }),
            agent: { actions: names },
        });
    });

    return usePart(usePrimitive(primitive, { state }), 'root', {}, { ...props, render: element });
};
