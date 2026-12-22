import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DragReorder } from './motion-drag.jsx';
import { DragPastLimit, limitWidth } from './motion-playground.jsx';

const heard = () => [...document.querySelectorAll('[data-ui-sdk-announcer]')].map((el) => el.textContent).join(' ');
const orders = (container) => [...container.querySelectorAll('[data-reorder-list]')].map((el) => el.dataset.order);
const grip = (name) => screen.getByRole('button', { name: `Grab Item ${name}` });

describe('the reorder demo, by keyboard', () => {
  it('moves an item, says each step and keeps focus on its handle', async () => {
    const user = userEvent.setup();
    const { container } = render(<DragReorder reduced />);
    grip('A').focus();
    await user.keyboard(' ');
    await waitFor(() => expect(heard()).toMatch(/Item A grabbed at position 1 of 3/));
    await user.keyboard('{ArrowDown}');
    expect(orders(container)).toEqual(['b,a,c']);
    await waitFor(() => expect(heard()).toMatch(/Item A moved to position 2 of 3/));
    await user.keyboard('{End}');
    expect(orders(container)).toEqual(['b,c,a']);
    await user.keyboard(' ');
    await waitFor(() => expect(heard()).toMatch(/Item A dropped at position 3 of 3/));
    expect(orders(container)).toEqual(['b,c,a']);
    await waitFor(() => expect(grip('A')).toHaveFocus());
  });

  it('puts the item back on Escape', async () => {
    const user = userEvent.setup();
    const { container } = render(<DragReorder reduced />);
    grip('B').focus();
    await user.keyboard('{Enter}{ArrowUp}');
    expect(orders(container)).toEqual(['b,a,c']);
    await user.keyboard('{Escape}');
    expect(orders(container)).toEqual(['a,b,c']);
    await waitFor(() => expect(heard()).toMatch(/Item B returned to position 2 of 3/));
  });

  it('puts the item back when Tab leaves it', async () => {
    const user = userEvent.setup();
    const { container } = render(<DragReorder reduced />);
    grip('A').focus();
    await user.keyboard(' {ArrowDown}');
    await user.tab();
    expect(orders(container)).toEqual(['a,b,c']);
  });

  it('names the list an item moves to, and focus follows it there', async () => {
    const user = userEvent.setup();
    const { container } = render(<DragReorder between reduced />);
    grip('A').focus();
    await user.keyboard(' {ArrowRight}');
    expect(orders(container)).toEqual(['b,c', 'a,x,y,z']);
    await waitFor(() => expect(heard()).toMatch(/Item A moved to right list, position 1 of 4/));
    await waitFor(() => expect(grip('A')).toHaveFocus());
    await user.keyboard(' ');
    expect(orders(container)).toEqual(['b,c', 'a,x,y,z']);
  });
});

describe('the pull past a limit', () => {
  const setup = () => {
    const { container } = render(<DragPastLimit reduced={false} />);
    const root = container.querySelector('[data-drag-limit]');
    const slider = screen.getByRole('slider', { name: 'Panel width' });
    // jsdom lays nothing out: the drawing is 160 units, drawn here at one pixel a unit.
    root.querySelector('svg').getBoundingClientRect = () => ({ left: 0, top: 0, width: 160, height: 100, right: 160, bottom: 100 });
    return { root, slider };
  };
  const width = (root) => Number(root.dataset.width);

  it('goes to either end with End and Home', async () => {
    const { root, slider } = setup();
    slider.focus();
    fireEvent.keyDown(slider, { key: 'End' });
    expect(width(root)).toBe(limitWidth(25));
    fireEvent.keyUp(slider, { key: 'End' });
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(width(root)).toBe(limitWidth(0));
  });

  it('follows the pointer, and Escape puts the edge back', async () => {
    const { root, slider } = setup();
    fireEvent.pointerDown(slider, { pointerId: 1, button: 0, buttons: 1, isPrimary: true, clientX: 100, clientY: 50 });
    fireEvent.pointerMove(slider, { pointerId: 1, buttons: 1, isPrimary: true, clientX: 60, clientY: 50 });
    await waitFor(() => expect(width(root)).toBeCloseTo(limitWidth(40), 1));
    act(() => { fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' }); });
    await waitFor(() => expect(root.dataset.phase).toBe('rest'), { timeout: 4000 });
    expect(width(root)).toBe(limitWidth(0));
  });

  it('ignores a press of another button', () => {
    const { root, slider } = setup();
    fireEvent.pointerDown(slider, { pointerId: 1, button: 2, buttons: 2, isPrimary: true, clientX: 100, clientY: 50 });
    expect(root.dataset.phase).toBe('rest');
  });
});
