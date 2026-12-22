import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { PlanAndNotes } from './SplitView.jsx';

/** The working example of the Building on ui-sdk page, and what a person can do with it. */
export default {
    title: 'Get started/Develop/Building on ui-sdk',
    component: PlanAndNotes,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'padded' },
};

const handleIn = (canvasElement) => within(canvasElement).getByRole('separator', { name: 'Resize session plan' });
const sizeOf = (handle) => Number(handle.getAttribute('aria-valuenow'));
const planWidth = (canvasElement) => canvasElement.querySelector('.split-view__pane').getBoundingClientRect().width;

/** The session plan beside the notes, with the handle between them. */
export const Example = {};

/** Tab reaches the handle, the arrow keys move it, and Home and End stop at each pane's smallest size. */
export const Keyboard = {
    play: async ({ canvasElement }) => {
        const handle = handleIn(canvasElement);
        await userEvent.tab();
        await expect(handle).toHaveFocus();
        await expect(getComputedStyle(handle).outlineStyle).toBe('solid');

        const before = planWidth(canvasElement);
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(sizeOf(handle)).toBe(51));
        await expect(planWidth(canvasElement)).toBeGreaterThan(before);
        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
        await waitFor(() => expect(sizeOf(handle)).toBe(49));
        await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
        await waitFor(() => expect(sizeOf(handle)).toBe(59));
        await userEvent.keyboard('{Home}');
        await waitFor(() => expect(sizeOf(handle)).toBe(30));
        await userEvent.keyboard('{End}');
        await waitFor(() => expect(sizeOf(handle)).toBe(70));

        await userEvent.tab();
        await expect(within(canvasElement).getByRole('textbox', { name: 'Session notes' })).toHaveFocus();
    },
};

/** Right to left, the plan sits on the right, so the left arrow makes it bigger. */
export const RightToLeft = {
    render: (args) => <div dir="rtl"><PlanAndNotes {...args} /></div>,
    play: async ({ canvasElement }) => {
        const handle = handleIn(canvasElement);
        const [plan, notes] = canvasElement.querySelectorAll('.split-view__pane');
        await expect(plan.getBoundingClientRect().left).toBeGreaterThan(notes.getBoundingClientRect().left);
        handle.focus();
        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => expect(sizeOf(handle)).toBe(51));
    },
};

/** Dragging the handle resizes both panes, and Escape during a drag puts them back. */
export const Drag = {
    play: async ({ canvasElement }) => {
        const handle = handleIn(canvasElement);
        const box = handle.getBoundingClientRect();
        const at = (dx) => ({ clientX: box.x + box.width / 2 + dx, clientY: box.y + box.height / 2, button: 0, buttons: 1, pointerId: 1, isPrimary: true, pointerType: 'mouse' });
        await fireEvent.pointerDown(handle, at(0));
        await fireEvent.pointerMove(handle, at(20));
        await fireEvent.pointerMove(handle, at(60));
        await waitFor(() => expect(sizeOf(handle)).toBeGreaterThan(50));
        await expect(handle).toHaveAttribute('data-dragging');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(sizeOf(handle)).toBe(50));
        await fireEvent.pointerUp(handle, { ...at(60), buttons: 0 });
    },
};

/** An agent finds the split by the handle's name, reads both sizes and sets them. */
export const Agent = {
    play: async ({ canvasElement }) => {
        const split = () => window.agent.snapshot().find((entry) => entry.label === 'Resize session plan');
        await waitFor(() => expect(split()?.layout).toEqual([50, 50]));
        await window.agent.act({ steps: [{ ref: 'Resize session plan', action: 'setLayout', args: [[35, 65]] }] });
        await expect(split().layout).toEqual([35, 65]);
        await waitFor(() => expect(sizeOf(handleIn(canvasElement))).toBe(35));
    },
};
