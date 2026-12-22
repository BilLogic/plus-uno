import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createChange, createReorder, definePrimitive } from '@ui-sdk/core';
import { usePrimitive } from '@ui-sdk/react/primitive';

const makePrimitive = (name) =>
  definePrimitive({
    name,
    options: {
      value: 'list',
      items: 'value',
      onValueChange: 'callback',
      disabled: 'boolean',
      exposed: 'boolean',
      onRemove: 'callback',
    },
    state: (o) => ({
      value: o.value,
      items: o.items,
      draft: null,
      disabled: Boolean(o.disabled),
      exposed: o.exposed !== false,
    }),
    sync: (o) => ({
      value: o.value,
      items: o.items,
      disabled: Boolean(o.disabled),
      exposed: o.exposed !== false,
    }),
    api: (context) => {
      const change = createChange(context);
      const itemOf = (key) => context.options().items.find((item) => item.value === key);
      const reorder = createReorder(context, {
        slot: 'root',
        key: 'value',
        draft: 'draft',
        set: (value, details) => change('value', value, details),
        disabled: ({ key }) => context.store.get().disabled || Boolean(itemOf(key)?.disabled),
        label: (key) => itemOf(key)?.label,
      });
      const elements = new Map();
      return {
        reorder,
        /** Joins a row's element to the list, and remembers it so an agent's action reads the row's marks. */
        bindItem(el, key) {
          elements.set(key, el);
          const unbind = reorder.bind(el, { key, props: {} });
          return () => {
            elements.delete(key);
            unbind?.();
          };
        },
        // Where ui-sdk looks up an item's element.
        internal: { elementOf: (key) => elements.get(key) },
        /** What an agent may name in `move` and `remove`, by id or label. */
        items: () => context.store.get().items,
        move(value, position) {
          const state = context.store.get();
          if (state.disabled) return false;
          const item = itemOf(value);
          if (!item || item.disabled || !state.value.includes(value)) return false;
          if (!Number.isInteger(position) || position < 1 || position > state.value.length) return false;
          return reorder.move(value, position - 1);
        },
        remove(value) {
          const onRemove = context.options().onRemove;
          if (typeof onRemove !== 'function') return false;
          const state = context.store.get();
          if (state.disabled) return false;
          const item = itemOf(value);
          if (!item || item.disabled || !state.value.includes(value)) return false;
          onRemove(value);
          return true;
        },
      };
    },
    slots: (slot) => ({ root: slot({}) }),
    agent: {
      actions: ['move', 'remove'],
      items: (api) => api.items(),
      shown: (state) => state.exposed,
    },
  });

export function dropLine(value, draft) {
  if (!draft || !draft.keys || draft.keys.length === 0 || !draft.key) return null;
  const { key, order } = draft;
  if (!Array.isArray(value) || !Array.isArray(order)) return null;
  if (value.length === order.length && value.every((item, index) => item === order[index])) {
    return null;
  }
  const others = value.filter((item) => item !== key);
  if (others.length === 0) return null;
  const heldIndex = order.indexOf(key);
  if (heldIndex === -1) return null;
  const nextKey = order[heldIndex + 1];
  if (nextKey !== undefined) {
    return { key: nextKey, edge: 'before' };
  }
  return { key: others[others.length - 1], edge: 'after' };
}

export function useSortable({ name, value, items, onValueChange, disabled, exposed, onRemove }) {
  const [primitive] = useState(() => makePrimitive(name));
  const handle = usePrimitive(primitive, {
    value,
    items,
    onValueChange,
    disabled,
    exposed,
    onRemove,
  });

  useSyncExternalStore(handle.instance.subscribe, handle.instance.get, handle.instance.get);

  const state = handle.state;
  const draft = state.draft;
  const isMoving = Boolean(draft && draft.keys.length > 0);
  const heldKey = isMoving ? draft.key : undefined;
  const byPointer = Boolean(isMoving && draft.pointer);
  const order = handle.api.reorder.order(state);

  const handleRef = useRef(handle);
  handleRef.current = handle;

  // A list or row turned off while it is being moved puts the row back.
  const heldOff = heldKey !== undefined
    && Boolean(disabled || items.find((item) => item.value === heldKey)?.disabled);
  useEffect(() => {
    if (heldOff) handleRef.current.api.reorder.cancel();
  }, [heldOff]);
  const refsMap = useRef(new Map());

  const itemRef = (key) => {
    let callback = refsMap.current.get(key);
    if (!callback) {
      callback = (node) => {
        if (!node) return undefined;
        return handleRef.current.api.bindItem(node, key);
      };
      refsMap.current.set(key, callback);
    }
    return callback;
  };

  const gripProps = (key) => ({
    onPointerDown: (event) => {
      handle.api.reorder.pointerdown(event.nativeEvent ?? event, key);
    },
    onKeyDown: (event) => {
      const handled = handle.api.reorder.keydown(event.nativeEvent ?? event, key);
      if (handled && event.key === 'Escape') {
        event.stopPropagation();
      }
    },
  });

  const cancel = () => handle.api.reorder.cancel();

  return {
    handle,
    draft,
    order,
    heldKey,
    byPointer,
    itemRef,
    gripProps,
    cancel,
  };
}
