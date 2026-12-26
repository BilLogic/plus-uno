import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';
import { usePart } from '@ui-sdk/react/primitive';
import { useDisabled } from '@/lib/disabled';
import { useFocusRecovery } from '@/lib/useFocusRecovery';
import { SortableRow, dropLine, useSortable } from '@/lib/sortable';
import Icon from '../../images-and-icons/Icon';
import IconButton from '@/components/buttons/IconButton';
import VisuallyHidden from '../../utilities/VisuallyHidden';
import './SortableList.scss';

function normalizeOrder(ids, items) {
  const itemIds = new Set(items.map((item) => item.id));
  const seen = new Set();
  const result = [];
  if (Array.isArray(ids)) {
    for (const id of ids) {
      if (itemIds.has(id) && !seen.has(id)) {
        seen.add(id);
        result.push(id);
      }
    }
  }
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item.id);
    }
  }
  return result;
}

/**
 * `SortableList` -- a list people put in order by dragging or from the keyboard.
 */
function SortableList({
  items,
  value,
  defaultValue,
  onValueChange,
  label,
  numbered = false,
  onRemove,
  disabled: disabledProp = false,
  className,
  ref,
  ...rest
}) {
  const [disabled, groupRef] = useDisabled(disabledProp);
  const keysId = useId();
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(() =>
    normalizeOrder(defaultValue ?? items.map((item) => item.id), items),
  );

  const currentOrder = useMemo(
    () => normalizeOrder(isControlled ? value : internalValue, items),
    [isControlled, value, internalValue, items],
  );

  const itemById = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const sortableItems = useMemo(
    () =>
      items.map((item) => ({
        value: item.id,
        label: item.label,
        disabled: Boolean(item.disabled),
      })),
    [items],
  );

  const handleValueChange = (nextOrder, details) => {
    if (!isControlled) {
      setInternalValue(nextOrder);
    }
    onValueChange?.(nextOrder, details);
  };

  // Said once the item is gone: a page that refuses the removal changed nothing.
  const removing = useRef(new Map());
  useEffect(() => {
    removing.current.forEach((label, id) => {
      if (items.some((item) => item.id === id)) return;
      removing.current.delete(id);
      announce(`${label} removed`);
    });
  }, [items]);

  const handleRemove = onRemove
    ? (id) => {
        const item = itemById.get(id);
        if (item) removing.current.set(id, item.label);
        onRemove(id);
      }
    : undefined;

  const sortable = useSortable({
    name: 'sortable-list',
    value: currentOrder,
    items: sortableItems,
    onValueChange: handleValueChange,
    disabled,
    onRemove: handleRemove,
  });

  const renderedOrder = sortable.byPointer ? currentOrder : sortable.order;
  const drop = sortable.byPointer ? dropLine(currentOrder, sortable.draft) : null;

  const listRef = useRef(null);
  // A removed row hands focus to the next row's name, else the one before, else the list. Never to a
  // button: a second press there would remove another row.
  useFocusRecovery(listRef, {
    items: '.plus-sortable-list__row:not([data-disabled])',
    onto: (row) => row.querySelector('.plus-sortable-list__label'),
  });

  const setListRef = useCallback(
    (node) => {
      listRef.current = node;
      groupRef(node);
      if (typeof ref === 'function') {
        const cleanup = ref(node);
        return () => {
          listRef.current = null;
          groupRef(null);
          if (typeof cleanup === 'function') cleanup();
        };
      }
      if (ref) ref.current = node;
      return () => {
        listRef.current = null;
        groupRef(null);
        if (ref) ref.current = null;
      };
    },
    [ref, groupRef],
  );

  const rootClassName = className ? `plus-sortable-list ${className}` : 'plus-sortable-list';

  const list = usePart(
    sortable.handle,
    'root',
    {},
    {
      ...rest,
      ref: setListRef,
      className: rootClassName,
      'aria-label': label,
      children: renderedOrder.map((id, index) => {
        const item = itemById.get(id);
        if (!item) return null;
        const rowDisabled = Boolean(disabled || item.disabled);
        const isHeld = sortable.heldKey === item.id;
        const heldMode = isHeld ? (sortable.byPointer ? 'pointer' : 'keyboard') : undefined;
        const dropEdge = drop && drop.key === item.id ? drop.edge : undefined;

        return (
          <SortableRow
            key={item.id}
            handle={sortable.handle}
            value={item.id}
            ref={sortable.itemRef(item.id)}
            className="plus-sortable-list__row"
            data-held={heldMode}
            data-drop={dropEdge}
            data-disabled={rowDisabled ? '' : undefined}
            data-agent-confirm={item['data-agent-confirm']}
            aria-disabled={rowDisabled || undefined}
          >
            <button
              type="button"
              className="plus-sortable-list__handle"
              aria-label={`Move ${item.label}`}
              aria-describedby={keysId}
              disabled={rowDisabled}
              {...(rowDisabled ? {} : sortable.gripProps(item.id))}
            >
              <Icon name="grip-vertical" aria-hidden="true" />
            </button>
            {numbered && (
              <span className="plus-sortable-list__number" aria-hidden="true">
                {index + 1}
              </span>
            )}
            <span className="plus-sortable-list__label">{item.label}</span>
            {handleRemove && (
              <IconButton
                className="plus-sortable-list__remove"
                icon="xmark"
                label={`Remove ${item.label}`}
                appearance="subtle"
                spacing="compact"
                disabled={rowDisabled}
                onClick={() => handleRemove(item.id)}
              />
            )}
          </SortableRow>
        );
      }),
    },
    'ul',
  );

  return (
    <>
      {list}
      <VisuallyHidden id={keysId}>
        Press Space or Enter to pick up, the arrow keys, Home or End to move, Space or Enter to drop, and
        Escape or Tab to put back.
      </VisuallyHidden>
    </>
  );
}

SortableList.propTypes = {
  /** Items shown in the list. `data-agent-confirm` on an item says what moving or removing it does when only a person may; on the list it covers every item. Marking one item doesn't hold its place, since moving another can shift it: mark the whole list when the order matters. */
  items: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      disabled: PropTypes.bool,
      'data-agent-confirm': PropTypes.string,
    }),
  ).isRequired,
  /** Controlled order of item ids. */
  value: PropTypes.arrayOf(PropTypes.string),
  /** Initial order of item ids when uncontrolled. */
  defaultValue: PropTypes.arrayOf(PropTypes.string),
  /** Called when the order changes. */
  onValueChange: PropTypes.func,
  /** Accessible name for the list. */
  label: PropTypes.string.isRequired,
  /** Shows position numbers beside each row. */
  numbered: PropTypes.bool,
  /** Shows a remove button on each row and calls back with the item id. */
  onRemove: PropTypes.func,
  /** Disables reordering and removal for the whole list. */
  disabled: PropTypes.bool,
  /** Additional CSS class for the list element. */
  className: PropTypes.string,
};

export default SortableList;
