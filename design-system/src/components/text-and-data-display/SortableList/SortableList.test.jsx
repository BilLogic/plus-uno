import React, { useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import SortableList from '.';

const sampleItems = [
  { id: 'a', label: 'Getting to Know Students' },
  { id: 'b', label: 'Establishing Norms' },
  { id: 'c', label: 'Generating Trust' },
];

describe('SortableList', () => {
  it('orders items from defaultValue, value, and appends missing items', () => {
    const { rerender } = render(
      <SortableList items={sampleItems} defaultValue={['c', 'a']} label="Lessons" />,
    );
    const list = screen.getByRole('list', { name: 'Lessons' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual([
      'Generating Trust',
      'Getting to Know Students',
      'Establishing Norms',
    ]);

    rerender(
      <SortableList items={sampleItems} value={['b', 'unknown', 'c']} label="Lessons" />,
    );
    expect(within(list).getAllByRole('listitem').map((r) => r.textContent)).toEqual([
      'Establishing Norms',
      'Generating Trust',
      'Getting to Know Students',
    ]);
  });

  it('picks up, moves, and drops with the keyboard, calling onValueChange once with move-key', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <SortableList items={sampleItems} label="Lessons" onValueChange={onValueChange} />,
    );

    const firstHandle = screen.getByRole('button', { name: 'Move Getting to Know Students' });
    firstHandle.focus();

    await user.keyboard(' ');
    expect(firstHandle.closest('li')).toHaveAttribute('data-held', 'keyboard');

    await user.keyboard('{ArrowDown}');
    expect(onValueChange).not.toHaveBeenCalled();

    await user.keyboard(' ');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(
      ['b', 'a', 'c'],
      expect.objectContaining({ reason: 'move-key' }),
    );
    expect(screen.getByRole('button', { name: 'Move Getting to Know Students' })).toHaveFocus();
    expect(firstHandle.closest('li')).not.toHaveAttribute('data-held');
  });

  it('puts the item back on Escape without calling onValueChange or reaching a parent', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const parentKeyDown = vi.fn();

    render(
      <div onKeyDown={parentKeyDown}>
        <SortableList items={sampleItems} label="Lessons" onValueChange={onValueChange} />
      </div>,
    );

    const handle = screen.getByRole('button', { name: 'Move Getting to Know Students' });
    handle.focus();

    await user.keyboard(' ');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Escape}');

    expect(onValueChange).not.toHaveBeenCalled();
    expect(parentKeyDown.mock.calls.map(([event]) => event.key)).not.toContain('Escape');
    expect(screen.getAllByRole('listitem').map((r) => r.textContent)).toEqual([
      'Getting to Know Students',
      'Establishing Norms',
      'Generating Trust',
    ]);
  });

  it('warns, then puts the row back, when a controlled list neither takes nor refuses the move', async () => {
    // On purpose: the app leaves `value` as it was without calling `details.cancel()`, which ui-sdk warns about.
    const strict = globalThis.__UI_SDK_STRICT__;
    globalThis.__UI_SDK_STRICT__ = false;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const user = userEvent.setup();
      render(
        <SortableList items={sampleItems} value={['a', 'b', 'c']} onValueChange={vi.fn()} label="Lessons" />,
      );
      screen.getByRole('button', { name: 'Move Getting to Know Students' }).focus();
      await user.keyboard(' ');
      await user.keyboard('{ArrowDown}');
      await user.keyboard(' ');

      // ui-sdk gives a late value one second before it warns and puts the row back.
      await waitFor(
        () => expect(warn).toHaveBeenCalledWith(expect.stringMatching(/stayed \["a","b","c"\]/)),
        { timeout: 2500 },
      );
      expect(screen.getAllByRole('listitem').map((r) => r.textContent)).toEqual([
        'Getting to Know Students',
        'Establishing Norms',
        'Generating Trust',
      ]);
    } finally {
      warn.mockRestore();
      globalThis.__UI_SDK_STRICT__ = strict;
    }
  });

  it('puts the row back when a controlled list refuses the move', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn((next, details) => details.cancel());
    render(
      <SortableList
        items={sampleItems}
        value={['a', 'b', 'c']}
        onValueChange={onValueChange}
        label="Lessons"
      />,
    );

    const handle = screen.getByRole('button', { name: 'Move Getting to Know Students' });
    handle.focus();

    await user.keyboard(' ');
    await user.keyboard('{ArrowDown}');
    await user.keyboard(' ');

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('listitem').map((r) => r.textContent)).toEqual([
      'Getting to Know Students',
      'Establishing Norms',
      'Generating Trust',
    ]);
  });

  it('disables an individual item and the whole list', () => {
    const { rerender } = render(
      <SortableList
        items={[
          { id: 'a', label: 'One' },
          { id: 'b', label: 'Two', disabled: true },
        ]}
        onRemove={vi.fn()}
        label="Lessons"
      />,
    );

    expect(screen.getByRole('button', { name: 'Move One' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Move Two' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove Two' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Two' }).closest('li')).toHaveAttribute(
      'data-disabled',
    );

    rerender(
      <SortableList items={sampleItems} disabled onRemove={vi.fn()} label="Lessons" />,
    );
    for (const btn of screen.getAllByRole('button')) {
      expect(btn).toBeDisabled();
    }
  });

  it('shows numbers only when numbered and remove buttons only when onRemove is passed', () => {
    const { rerender } = render(<SortableList items={sampleItems} label="Lessons" />);
    expect(screen.queryByText('1')).toBeNull();
    expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull();

    const onRemove = vi.fn();
    rerender(
      <SortableList items={sampleItems} numbered onRemove={onRemove} label="Lessons" />,
    );
    const num = screen.getByText('1');
    expect(num).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByRole('button', { name: /Remove/ })).toHaveLength(3);
  });

  it('moves focus when removing a middle, last, or only row, skipping disabled rows', async () => {
    const user = userEvent.setup();

    function Controlled() {
      const [items, setItems] = useState([
        { id: 'a', label: 'One' },
        { id: 'b', label: 'Two' },
        { id: 'c', label: 'Three', disabled: true },
        { id: 'd', label: 'Four' },
      ]);
      return (
        <SortableList
          items={items}
          label="Lessons"
          onRemove={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
        />
      );
    }

    render(<Controlled />);

    screen.getByRole('button', { name: 'Remove Two' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Four')).toHaveFocus();
    // A second press lands on the name, so it removes nothing.
    await user.keyboard('{Enter}');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);

    // The last row hands focus to the name before it.
    await user.click(screen.getByRole('button', { name: 'Remove Four' }));
    expect(screen.getByText('One')).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Remove One' }));
    const list = screen.getByRole('list', { name: 'Lessons' });
    expect(list).toHaveAttribute('tabindex', '-1');
    expect(list).toHaveFocus();

    act(() => list.blur());
    expect(list).not.toHaveAttribute('tabindex');
  });

  it('says each step, moves with Home and End, and puts the row back on Tab', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const spoken = (text) =>
      waitFor(() => {
        const said = Array.from(document.querySelectorAll('[aria-live]'), (el) => el.textContent).join(' ');
        expect(said).toContain(text);
      });
    const list = (items) => (
      <SortableList items={items} label="Lessons" onValueChange={onValueChange} onRemove={vi.fn()} />
    );
    const { rerender } = render(list(sampleItems));
    const texts = () => screen.getAllByRole('listitem').map((row) => row.textContent);
    act(() => screen.getByRole('button', { name: 'Move Getting to Know Students' }).focus());

    await user.keyboard(' ');
    await spoken('Picked up Getting to Know Students, position 1 of 3.');
    await user.keyboard('{End}');
    expect(texts()[2]).toBe('Getting to Know Students');
    await spoken('Getting to Know Students, position 3 of 3.');
    await user.keyboard('{Home}');
    expect(texts()[0]).toBe('Getting to Know Students');
    await user.keyboard('{End}');
    await user.tab();
    expect(texts()[0]).toBe('Getting to Know Students');
    await spoken('Moved Getting to Know Students back to position 1 of 3.');
    expect(onValueChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Remove Generating Trust' }));
    rerender(list(sampleItems.slice(0, 2)));
    await spoken('Generating Trust removed');
  });

  it('puts a held row back when the list is turned off', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const props = { items: sampleItems, label: 'Lessons', onValueChange };
    const { rerender } = render(<SortableList {...props} />);
    act(() => screen.getByRole('button', { name: 'Move Getting to Know Students' }).focus());
    await user.keyboard(' {End}');
    rerender(<SortableList {...props} disabled />);
    const rows = screen.getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Getting to Know Students');
    expect(rows[0]).not.toHaveAttribute('data-held');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('keeps focus when onRemove does not take the item out', async () => {
    const user = userEvent.setup();
    render(<SortableList items={sampleItems} label="Lessons" onRemove={vi.fn()} />);

    const removeOne = screen.getByRole('button', { name: 'Remove Getting to Know Students' });
    removeOne.focus();
    await user.click(removeOne);
    expect(removeOne).toHaveFocus();
  });

  it('forwards ref and rest props to the ul and className along with plus-sortable-list', () => {
    const ref = React.createRef();
    render(
      <SortableList
        ref={ref}
        items={sampleItems}
        label="Lessons"
        className="custom"
        data-testid="my-list"
      />,
    );
    const list = screen.getByRole('list', { name: 'Lessons' });
    expect(ref.current).toBe(list);
    expect(list).toHaveClass('plus-sortable-list', 'custom');
    expect(list).toHaveAttribute('data-testid', 'my-list');
  });
});

describe('SortableList - agent layer', () => {
  it('exposes sortable-list entry and supports move and remove actions', async () => {
    const agent = createAgent();
    const onValueChange = vi.fn();
    const onRemove = vi.fn();

    render(
      <SortableList
        items={sampleItems}
        label="Lessons"
        onValueChange={onValueChange}
        onRemove={onRemove}
      />,
    );

    const entry = agent.snapshot().find((e) => e.component === 'sortable-list');
    expect(entry).toBeDefined();
    expect(entry.label).toBe('Lessons');
    expect(entry.value).toEqual(['a', 'b', 'c']);
    expect(entry.items).toEqual([
      { value: 'a', label: 'Getting to Know Students' },
      { value: 'b', label: 'Establishing Norms' },
      { value: 'c', label: 'Generating Trust' },
    ]);
    expect(entry.actions).toEqual(expect.arrayContaining(['move', 'remove']));

    await act(() =>
      agent.act({
        steps: [{ ref: entry.ref, action: 'move', args: ['c', 1] }],
      }),
    );
    expect(onValueChange).toHaveBeenCalledWith(
      ['c', 'a', 'b'],
      expect.objectContaining({ reason: 'imperative' }),
    );

    await act(() =>
      agent.act({
        steps: [{ ref: entry.ref, action: 'remove', args: ['b'] }],
      }),
    );
    expect(onRemove).toHaveBeenCalledWith('b');
  });
});
