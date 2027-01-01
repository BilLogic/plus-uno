import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Card } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { expectOnFirstLine } from '../../_internal/linePlays';
import SortableList from './SortableList';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
  title: 'Components/Text and data display/Sortable list',
  component: SortableList,
  tags: ['!dev', '!autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'A list people put in order by dragging or from the keyboard.',
      },
    },
  },
  argTypes: groupArgTypes(SortableList, {
    items: { control: false },
    value: { control: false },
    defaultValue: { control: false },
    onValueChange: { control: false },
    onRemove: { control: false },
    label: { control: 'text' },
    numbered: { control: 'boolean' },
    disabled: { control: 'boolean' },
    className: { control: false },
  }),
};

const px = (value) => Number.parseFloat(value);

const lessonItems = [
  { id: 'know-students', label: 'Getting to Know Students' },
  { id: 'norms', label: 'Establishing Norms' },
  { id: 'trust', label: 'Generating Trust' },
  { id: 'motivation', label: 'Using Motivational Strategies' },
  { id: 'culture', label: 'Building Cultural Competence' },
];

function pointerEvent(type, { clientX, clientY, buttons = 1 }) {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
    button: 0,
    buttons,
    clientX,
    clientY,
  });
}

/* ------------------------------------------------------------------- in use */

export const InUse = () => {
  const [items, setItems] = useState(lessonItems);
  const [order, setOrder] = useState(() => lessonItems.map((item) => item.id));

  return (
    <Card surface="default">
      <SortableList
        label="The order of a tutor's lessons"
        items={items}
        value={order}
        onValueChange={(nextOrder) => setOrder(nextOrder)}
        onRemove={(id) => {
          setItems((prev) => prev.filter((item) => item.id !== id));
          setOrder((prev) => prev.filter((itemId) => itemId !== id));
        }}
        numbered
      />
    </Card>
  );
};

InUse.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const list = canvas.getByRole('list', { name: "The order of a tutor's lessons" });
  const rows = within(list).getAllByRole('listitem');
  await expect(rows).toHaveLength(5);
  await expect(rows[0]).toHaveTextContent('Getting to Know Students');
};

/* ------------------------------------------------------------------- states */

export const Rest = () => (
  <SortableList label="Lessons" items={lessonItems.slice(0, 3)} numbered />
);

Rest.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const rows = canvas.getAllByRole('listitem');
  const firstRow = rows[0];
  const handle = within(firstRow).getByRole('button', { name: 'Move Getting to Know Students' });

  await expect(firstRow.getBoundingClientRect().height).toBeCloseTo(40, 1);
  await expect(handle.getBoundingClientRect().width).toBeCloseTo(24, 1);
  await expect(handle.getBoundingClientRect().height).toBeCloseTo(24, 1);

  await inEveryColorModeOf(canvasElement, async (mode, token) => {
    const labelEl = firstRow.querySelector('.plus-sortable-list__label');
    await expect(getComputedStyle(labelEl).color, `label color, ${mode}`).toBe(token('--ds-text'));
    await expect(getComputedStyle(handle).color, `handle color, ${mode}`).toBe(
      token('--ds-icon-subtle'),
    );
  });
};

export const Hovered = () => (
  <SortableList label="Lessons" items={lessonItems.slice(0, 3)} />
);

Hovered.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const row = canvas.getAllByRole('listitem')[1];
  await inEveryColorModeOf(canvasElement, async (mode, token) => {
    const fill = withForcedPseudo(row, ':hover', () => getComputedStyle(row).backgroundColor);
    await expect(fill, `hovered fill, ${mode}`).toBe(
      token('--ds-background-neutral-subtle-hovered'),
    );
  });
};

export const Focused = () => (
  <SortableList label="Lessons" items={lessonItems.slice(0, 3)} />
);

Focused.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const row = canvas.getAllByRole('listitem')[0];
  const handle = within(row).getByRole('button', { name: 'Move Getting to Know Students' });

  await userEvent.tab();
  await expect(handle).toHaveFocus();
  await expect(getComputedStyle(row).outlineStyle).toBe('none');

  await inEveryColorModeOf(canvasElement, async (mode, token) => {
    const style = getComputedStyle(handle);
    await expect(px(style.outlineWidth), `ring width, ${mode}`).toBeCloseTo(2, 0.5);
    await expect(px(style.outlineOffset), `ring offset, ${mode}`).toBeCloseTo(-2, 0.5);
    await expect(style.outlineColor, `ring color, ${mode}`).toBe(token('--ds-border-focused'));
  });
};

/** A list that drops the row whose remove button is pressed. */
const Removing = ({ items: initial, onRemove, ...props }) => {
  const [items, setItems] = useState(initial);
  return (
    <SortableList
      {...props}
      items={items}
      onRemove={(id) => {
        setItems((prev) => prev.filter((item) => item.id !== id));
        onRemove?.(id);
      }}
    />
  );
};

export const Disabled = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
    <Removing
      label="One disabled lesson"
      items={[
        lessonItems[0],
        { ...lessonItems[1], disabled: true },
        lessonItems[2],
      ]}
      numbered
    />
    <SortableList
      label="Disabled lesson list"
      items={lessonItems.slice(0, 2)}
      numbered
      disabled
      onRemove={() => {}}
    />
  </div>
);

Disabled.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const lists = canvas.getAllByRole('list');
  const disabledRow = within(lists[0]).getAllByRole('listitem')[1];
  const disabledHandle = within(disabledRow).getByRole('button', {
    name: 'Move Establishing Norms',
  });
  const disabledLabel = disabledRow.querySelector('.plus-sortable-list__label');
  const disabledNumber = disabledRow.querySelector('.plus-sortable-list__number');

  await expect(disabledHandle).toBeDisabled();
  await expect(getComputedStyle(disabledRow).cursor).toBe('not-allowed');
  await expect(getComputedStyle(disabledRow).opacity).toBe('1');

  await inEveryColorModeOf(canvasElement, async (mode, token) => {
    await expect(getComputedStyle(disabledLabel).color, `disabled text, ${mode}`).toBe(
      token('--ds-text-disabled'),
    );
    await expect(getComputedStyle(disabledNumber).color, `disabled number, ${mode}`).toBe(
      token('--ds-text-disabled'),
    );
    await expect(getComputedStyle(disabledHandle).color, `disabled icon, ${mode}`).toBe(
      token('--ds-icon-disabled'),
    );
  });
};

export const Dragging = () => (
  <SortableList label="Lessons" items={lessonItems.slice(0, 4)} numbered />
);

Dragging.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const rows = canvas.getAllByRole('listitem');
  const thirdRow = rows[2];
  const thirdHandle = within(thirdRow).getByRole('button', { name: 'Move Generating Trust' });

  const box = thirdHandle.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;

  thirdHandle.dispatchEvent(pointerEvent('pointerdown', { clientX: x, clientY: y }));
  document.dispatchEvent(pointerEvent('pointermove', { clientX: x, clientY: y - 6 }));
  document.dispatchEvent(pointerEvent('pointermove', { clientX: x, clientY: y - 48 }));

  await waitFor(() => {
    expect(thirdRow).toHaveAttribute('data-held', 'pointer');
    expect(rows[1]).toHaveAttribute('data-drop', 'before');
  });

  await inEveryColorModeOf(canvasElement, async (mode, token) => {
    await expect(getComputedStyle(thirdRow).backgroundColor, `lifted surface, ${mode}`).toBe(
      token('--ds-surface-overlay'),
    );
  });
};

export const KeyboardMoving = () => (
  <SortableList label="Lessons" items={lessonItems.slice(0, 4)} numbered />
);

KeyboardMoving.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const secondHandle = canvas.getByRole('button', { name: 'Move Establishing Norms' });
  secondHandle.focus();

  await userEvent.keyboard(' ');
  await userEvent.keyboard('{ArrowUp}');

  await waitFor(() => {
    const rows = canvas.getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Establishing Norms');
    expect(rows[0]).toHaveAttribute('data-held', 'keyboard');
  });

  const movedRow = canvas.getAllByRole('listitem')[0];
  await expect(movedRow.querySelector('.plus-sortable-list__number')).toHaveTextContent('1');
  await expect(secondHandle).toHaveFocus();
  await expect(movedRow).not.toHaveAttribute('data-drop');

  await inEveryColorModeOf(canvasElement, async (mode, token) => {
    await expect(getComputedStyle(movedRow).backgroundColor, `keyboard held fill, ${mode}`).toBe(
      token('--ds-background-neutral-subtle-hovered'),
    );
  });
};

export const DragDrops = () => (
  <SortableList label="Lessons" items={lessonItems.slice(0, 4)} numbered />
);

DragDrops.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const initialRows = canvas.getAllByRole('listitem');
  const thirdRow = initialRows[2];
  const thirdHandle = within(thirdRow).getByRole('button', { name: 'Move Generating Trust' });

  const box = thirdHandle.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;

  thirdHandle.dispatchEvent(pointerEvent('pointerdown', { clientX: x, clientY: y }));
  document.dispatchEvent(pointerEvent('pointermove', { clientX: x, clientY: y - 6 }));
  document.dispatchEvent(pointerEvent('pointermove', { clientX: x, clientY: y - 84 }));

  await waitFor(() => {
    expect(thirdRow).toHaveAttribute('data-held', 'pointer');
    expect(initialRows[0]).toHaveAttribute('data-drop', 'before');
  });

  const duringDragRows = canvas.getAllByRole('listitem');
  await expect(duringDragRows.map((r) => r.querySelector('.plus-sortable-list__label').textContent)).toEqual([
    'Getting to Know Students',
    'Establishing Norms',
    'Generating Trust',
    'Using Motivational Strategies',
  ]);
  await expect(duringDragRows.map((r) => r.querySelector('.plus-sortable-list__number').textContent)).toEqual([
    '1',
    '2',
    '3',
    '4',
  ]);

  document.dispatchEvent(pointerEvent('pointerup', { clientX: x, clientY: y - 84, buttons: 0 }));

  await waitFor(() => {
    const finalRows = canvas.getAllByRole('listitem');
    expect(finalRows[0]).toHaveTextContent('Generating Trust');
    expect(finalRows[0]).not.toHaveAttribute('data-held');
    expect(finalRows[0]).not.toHaveAttribute('data-drop');
  });

  const finalRows = canvas.getAllByRole('listitem');
  await expect(finalRows.map((r) => r.querySelector('.plus-sortable-list__number').textContent)).toEqual([
    '1',
    '2',
    '3',
    '4',
  ]);
};

export const RemoveMovesFocus = () => {
  const [items, setItems] = useState(lessonItems.slice(0, 3));
  return (
    <SortableList
      label="Lessons"
      items={items}
      numbered
      onRemove={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
    />
  );
};

RemoveMovesFocus.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const removeMiddle = canvas.getByRole('button', { name: 'Remove Establishing Norms' });
  removeMiddle.focus();
  await userEvent.click(removeMiddle);
  await expect(canvas.getByText('Generating Trust')).toHaveFocus();
};

export const LongText = () => (
  <div style={{ maxInlineSize: 280 }}>
    <SortableList
      label="Long lesson titles"
      numbered
      items={[
        {
          id: 'long',
          label: 'Reviewing multi-step fraction equivalence and word problems across tutoring sessions',
        },
        { id: 'short', label: 'Establishing Norms' },
      ]}
    />
  </div>
);

LongText.play = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const list = canvas.getByRole('list', { name: 'Long lesson titles' });
  const firstRow = within(list).getAllByRole('listitem')[0];
  await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
  await expect(firstRow.getBoundingClientRect().height).toBeGreaterThan(40);
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => (
  <Removing {...args} items={lessonItems} />
);
Interactive.args = {
  label: "The order of a tutor's lessons",
  numbered: true,
  disabled: false,
};

/** The handle, number and remove button sit on the first line of the name. A one-line row stays 40. */
export const TestFirstLine = () => (
  <div style={{ maxInlineSize: 280 }}>
    <SortableList
      label="Lesson titles"
      numbered
      onRemove={() => {}}
      items={[
        {
          id: 'long',
          label: 'Reviewing multi-step fraction equivalence and word problems across tutoring sessions',
        },
        { id: 'short', label: 'Establishing Norms' },
      ]}
    />
  </div>
);
TestFirstLine.storyName = 'Test: the controls sit on the first line of the name';

TestFirstLine.play = async ({ canvasElement }) => {
  const [long, short] = within(canvasElement).getAllByRole('listitem');
  for (const row of [short, long]) {
    const label = row.querySelector('.plus-sortable-list__label');
    const kind = row === long ? 'wrapped' : 'one line';
    for (const part of ['handle', 'number', 'remove']) {
      await expectOnFirstLine(row.querySelector(`.plus-sortable-list__${part}`), label, `${kind}, ${part}`);
    }
  }
  await expect(short.getBoundingClientRect().height, 'a one-line row is 40').toBe(40);
  await expect(short.querySelector('.plus-sortable-list__label').getBoundingClientRect().top - short.getBoundingClientRect().top, 'its name is 10 down').toBe(10);
};
