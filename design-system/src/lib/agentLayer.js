import { createContext, createElement, useContext, useRef, useState } from 'react';
import { definePrimitive } from '@ui-sdk/core';
import { mergeProps, usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useDisabled } from './disabled';

/** The layer around an AgentControl. */
const LayerContext = createContext(null);

/**
 * Gives a custom PLUS component an agent layer through ui-sdk's own primitive:
 * an agent reads its accessible name and current `state`, and runs its
 * `actions`. A component built on an `@ui-sdk/react/*` part already has one,
 * and a display-only component needs none.
 *
 * - `name`, the state keys and the action names stay the same for the
 *   component's life. Values, and what an action does, may change on any
 *   render: pass `null` for a state with no value, never leave its key out.
 * - `state.disabled` or `state.readOnly` takes the actions away, and so does a
 *   disabled group around the component (`useDisabled`): the snapshot then says
 *   `disabled: true`, and a step is refused with that reason. A component passes
 *   its own `disabled` and never asks about the group for this.
 * - An agent finds the component by its accessible name. An element with no name
 *   of its own, such as a span, or whose name also holds a count, puts the words
 *   an agent asks for in an `AgentLabel`.
 * - An action calls the component's own handler, so the handler does not see
 *   the source `"agent"` that a ui-sdk part reports.
 * - An action that presses a control named by its first argument needs that
 *   control in an `AgentControl`: its `data-agent-confirm` then stops the action
 *   as it stops a press.
 * - `element` passes the props and ref it gets to its DOM element, or the agent
 *   never finds it.
 *
 * @param {{
 *   name: string,
 *   state?: Record<string, unknown>,
 *   actions?: Record<string, (...args: any[]) => unknown>,
 * }} config
 * @param {import('react').ReactElement} element
 * @param {Record<string, unknown>} [props] what a Tooltip, Popup or menu adds to the element, its ref included
 * @returns {import('react').ReactElement}
 */
export const useAgentLayer = ({ name, state = {}, actions = {} }, element, props = {}) => {
    const [disabled, groupRef] = useDisabled(state.disabled);
    const latest = useRef(actions);
    latest.current = actions;

    const [primitive] = useState(() => {
        const names = Object.keys(actions);
        return definePrimitive({
            name,
            state: (options) => ({ ...options.state }),
            sync: (options) => options.state,
            // `disabled` stays out: ui-sdk reads it either way, and a layer with no state of its own
            // then leaves nothing in the agent's list of what left the page.
            controlled: Object.keys(state),
            api: () => Object.fromEntries(names.map((key) => [key, (...args) => latest.current[key]?.(...args)])),
            slots: (slot) => ({
                root: slot({}),
                label: slot({}),
                control: slot({ props: { value: { kind: 'key', required: true } } }),
            }),
            agent: { actions: names },
        });
    });

    const handle = usePrimitive(primitive, { state: { ...state, disabled } });
    const root = usePart(handle, 'root', {}, { ...mergeProps(props, { ref: groupRef }), render: element });
    return createElement(LayerContext.Provider, { value: handle }, root);
};

/**
 * One control inside a component's agent layer, keyed by the `value` an agent
 * names it by in an action's first argument. ui-sdk then reads the control's
 * marks before it runs that action.
 *
 * @param {{ value: string, render: import('react').ReactElement }} props
 * @returns {import('react').ReactElement}
 */
export const AgentControl = ({ value, render }) => usePart(useContext(LayerContext), 'control', { value }, { render });

/**
 * The words an agent finds a component's agent layer by. What a screen reader
 * hears does not change.
 *
 * @param {{ render: import('react').ReactElement } & Record<string, unknown>} props `render`, and what a Tooltip adds to it
 * @returns {import('react').ReactElement}
 */
export const AgentLabel = ({ render, ...props }) => usePart(useContext(LayerContext), 'label', {}, { ...props, render });
