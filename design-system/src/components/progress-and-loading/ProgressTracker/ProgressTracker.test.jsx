import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it, vi } from 'vitest';
import ProgressTracker, { PROGRESS_TRACKER_SPACINGS } from '.';

const ITEMS = [
    { id: 'one', label: 'Session information', status: 'visited' },
    { id: 'two', label: 'Student reflection', status: 'current' },
    { id: 'three', label: 'Form feedback', status: 'unvisited' },
];

describe('ProgressTracker spacing', () => {
    it('uses PLUS spacing vocabulary (default, compact, spacious) with default as default', () => {
        expect(PROGRESS_TRACKER_SPACINGS).toEqual(['default', 'compact', 'spacious']);
        const { container, rerender } = render(<ProgressTracker items={ITEMS} />);
        expect(container.querySelector('.plus-progress-tracker')).toHaveClass('plus-progress-tracker--default');
        rerender(<ProgressTracker items={ITEMS} spacing="spacious" />);
        expect(container.querySelector('.plus-progress-tracker')).toHaveClass('plus-progress-tracker--spacious');
        rerender(<ProgressTracker items={ITEMS} spacing="compact" />);
        expect(container.querySelector('.plus-progress-tracker')).toHaveClass('plus-progress-tracker--compact');
    });
});

describe('ProgressTracker done and current', () => {
    it('announces a visited-current step as completed and as the current step', () => {
        render(
            <ProgressTracker
                items={[
                    { id: 'one', label: 'Session information', status: 'visited' },
                    { id: 'two', label: 'Students', status: 'visited-current' },
                    { id: 'three', label: 'Wrap-up', status: 'visited' },
                ]}
            />,
        );
        const step = screen.getByText('Students').closest('[aria-current]');
        expect(step).toHaveAttribute('aria-current', 'step');
        expect(within(step).getByRole('img', { name: 'Completed' })).toBeInTheDocument();
        expect(screen.getAllByRole('img', { name: 'Completed' }), 'every done step says so').toHaveLength(3);
    });

    it('names a visited step that can be opened again "Completed" then its label, once', () => {
        render(<ProgressTracker items={[{ id: 'one', label: 'Session information', status: 'visited', onClick: () => {} }]} />);
        expect(screen.getByRole('button')).toHaveAccessibleName('Completed Session information');
    });

    it('sets no aria-current when no item is current', () => {
        const { container } = render(
            <ProgressTracker
                items={[
                    { id: 'one', label: 'Session information', status: 'visited', onClick: () => {} },
                    { id: 'two', label: 'Form feedback', status: 'unvisited', onClick: () => {} },
                ]}
            />,
        );
        expect(container.querySelectorAll('[aria-current]')).toHaveLength(0);
    });
});

describe('ProgressTracker keyboard and interaction', () => {
    it('uses one Tab stop on the current step and moves arrow focus past a disabled step without opening it', async () => {
        const user = userEvent.setup();
        const onOneClick = vi.fn();
        const onFourClick = vi.fn();
        const onValueChange = vi.fn();

        render(
            <ProgressTracker
                onValueChange={onValueChange}
                items={[
                    { id: 'one', label: 'Session information', status: 'visited', onClick: onOneClick },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                    { id: 'three', label: 'Form feedback', status: 'disabled' },
                    { id: 'four', label: 'Summary', status: 'unvisited', onClick: onFourClick },
                ]}
            />,
        );

        const stepOne = screen.getByRole('button', { name: 'Completed Session information' });
        const stepTwo = screen.getByRole('button', { name: 'Student reflection' });
        const stepThree = screen.getByRole('button', { name: 'Form feedback' });
        const stepFour = screen.getByRole('button', { name: 'Summary' });

        expect(stepTwo).toHaveAttribute('tabindex', '0');
        expect(stepOne).toHaveAttribute('tabindex', '-1');
        expect(stepThree).toHaveAttribute('tabindex', '-1');
        expect(stepFour).toHaveAttribute('tabindex', '-1');

        await user.tab();
        expect(stepTwo).toHaveFocus();
        await user.tab();
        expect(stepTwo).not.toHaveFocus();
        expect(stepThree).not.toHaveFocus();
        expect(stepFour).not.toHaveFocus();

        stepTwo.focus();
        await user.keyboard('{ArrowRight}');
        expect(stepThree, 'people can hear the step ahead').toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(stepFour).toHaveFocus();
        expect(onOneClick).not.toHaveBeenCalled();
        expect(onFourClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('opens a step on Enter and calls onClick and onValueChange once with (id, details)', async () => {
        const user = userEvent.setup();
        const onOneClick = vi.fn();
        const onValueChange = vi.fn();

        render(
            <ProgressTracker
                onValueChange={onValueChange}
                items={[
                    { id: 'one', label: 'Session information', status: 'visited', onClick: onOneClick },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                ]}
            />,
        );

        const stepOne = screen.getByRole('button', { name: 'Completed Session information' });
        stepOne.focus();
        await user.keyboard('{Enter}');

        expect(onOneClick).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0][0]).toBe('one');
        expect(onValueChange.mock.calls[0][1]).toEqual(expect.any(Object));
    });

    it('marks a step that cannot open with aria-disabled and ignores press', async () => {
        const user = userEvent.setup();
        const onOneClick = vi.fn();
        const onDisabledClick = vi.fn();
        const onValueChange = vi.fn();

        render(
            <ProgressTracker
                items={[
                    { id: 'one', label: 'Session information', status: 'visited', onClick: onOneClick },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                    { id: 'three', label: 'Form feedback', status: 'disabled', onClick: onDisabledClick },
                    { id: 'four', label: 'Summary', status: 'unvisited' },
                ]}
            />,
        );

        const disabledStep = screen.getByRole('button', { name: 'Form feedback' });
        const unvisitedStep = screen.getByRole('button', { name: 'Summary' });
        expect(disabledStep).toHaveAttribute('aria-disabled', 'true');
        expect(unvisitedStep).toHaveAttribute('aria-disabled', 'true');

        disabledStep.focus();
        await user.keyboard('{Enter}');
        await user.click(disabledStep);
        unvisitedStep.focus();
        await user.keyboard('{Enter}');
        await user.click(unvisitedStep);

        expect(onDisabledClick).not.toHaveBeenCalled();
        expect(onOneClick).not.toHaveBeenCalled();
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('renders a read-only tracker without buttons, links, or Tab stops', async () => {
        const user = userEvent.setup();
        render(<ProgressTracker items={ITEMS} />);

        expect(screen.queryAllByRole('button')).toHaveLength(0);
        expect(screen.queryAllByRole('link')).toHaveLength(0);
        await user.tab();
        expect(document.body).toHaveFocus();
    });

    it('renders an href step as a real link without role or type', () => {
        render(
            <ProgressTracker
                items={[
                    { id: 'one', label: 'Session information', status: 'visited', href: '#session' },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                ]}
            />,
        );

        const link = screen.getByRole('link', { name: 'Completed Session information' });
        expect(link).toHaveAttribute('href', '#session');
        expect(link).not.toHaveAttribute('role');
        expect(link).not.toHaveAttribute('type');
    });

    it('opens a link step on Space once, leaves Enter unchanged, and arrow keys still move', async () => {
        const user = userEvent.setup();
        const onOneClick = vi.fn();
        const onValueChange = vi.fn();

        render(
            <ProgressTracker
                onValueChange={onValueChange}
                items={[
                    { id: 'one', label: 'Session information', status: 'visited', href: '#session', onClick: onOneClick },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                    { id: 'three', label: 'Summary', status: 'unvisited', href: '#summary' },
                ]}
            />,
        );

        const linkOne = screen.getByRole('link', { name: 'Completed Session information' });
        const stepTwo = screen.getByRole('button', { name: 'Student reflection' });
        const linkThree = screen.getByRole('link', { name: 'Summary' });

        linkOne.focus();
        await user.keyboard(' ');
        expect(onOneClick).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenCalledTimes(1);

        const spaceEvent = new KeyboardEvent('keydown', { key: ' ', cancelable: true, bubbles: true });
        linkOne.dispatchEvent(spaceEvent);
        expect(spaceEvent.defaultPrevented).toBe(true);

        const repeatEvent = new KeyboardEvent('keydown', { key: ' ', repeat: true, cancelable: true, bubbles: true });
        linkOne.dispatchEvent(repeatEvent);
        expect(onOneClick).toHaveBeenCalledTimes(2);

        await user.keyboard('{Enter}');
        expect(onOneClick).toHaveBeenCalledTimes(3);
        expect(onValueChange).toHaveBeenCalledTimes(3);

        await user.keyboard('{ArrowRight}');
        expect(stepTwo).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(linkThree).toHaveFocus();
    });

    it('makes every step except a disabled one open when onValueChange alone is provided', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <ProgressTracker
                onValueChange={onValueChange}
                items={[
                    { id: 'one', label: 'Session information', status: 'visited' },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                    { id: 'three', label: 'Summary', status: 'unvisited' },
                    { id: 'four', label: 'Form feedback', status: 'disabled' },
                ]}
            />,
        );

        const stepOne = screen.getByRole('button', { name: 'Completed Session information' });
        const stepThree = screen.getByRole('button', { name: 'Summary' });
        const stepFour = screen.getByRole('button', { name: 'Form feedback' });

        expect(stepOne).not.toHaveAttribute('aria-disabled');
        expect(stepThree).not.toHaveAttribute('aria-disabled');
        expect(stepFour).toHaveAttribute('aria-disabled', 'true');

        await user.click(stepOne);
        await user.click(stepThree);
        await user.click(stepFour);

        expect(onValueChange).toHaveBeenCalledTimes(2);
        expect(onValueChange.mock.calls[0][0]).toBe('one');
        expect(onValueChange.mock.calls[1][0]).toBe('three');
    });
});

describe('ProgressTracker agent', () => {
    // An app's own steps: the chosen one becomes current, as a page would show after moving on.
    const Steps = ({ initial, onValueChange, ...props }) => {
        const [current, setCurrent] = React.useState(initial.find((item) => item.status === 'current').id);
        const items = initial.map((item) => {
            if (item.status === 'disabled') return item;
            return { ...item, status: item.id === current ? 'current' : 'visited' };
        });
        return (
            <ProgressTracker
                {...props}
                items={items}
                onValueChange={(id, details) => { onValueChange(id, details); setCurrent(id); }}
            />
        );
    };

    it('exposes stepper snapshot and setValue respects disabled steps', async () => {
        const onOneClick = vi.fn();
        const onDisabledClick = vi.fn();
        const onValueChange = vi.fn();

        render(
            <Steps
                label="Reflection steps"
                onValueChange={onValueChange}
                initial={[
                    { id: 'one', label: 'Session information', status: 'visited', onClick: onOneClick },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                    { id: 'three', label: 'Form feedback', status: 'disabled', onClick: onDisabledClick },
                ]}
            />,
        );

        const agent = createAgent();
        const entry = agent.snapshot().find((c) => c.component === 'stepper');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Reflection steps');
        expect(entry.value).toBe('two');

        await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: ['one'] }] });
        expect(onOneClick).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange.mock.calls[0][0]).toBe('one');
        expect(agent.snapshot().find((c) => c.component === 'stepper').value).toBe('one');

        await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: ['three'] }] });
        expect(onDisabledClick).not.toHaveBeenCalled();
        expect(onValueChange).toHaveBeenCalledTimes(1);
    });

    it('follows a link step the way a press does', async () => {
        const onValueChange = vi.fn();
        render(
            <Steps
                label="Reflection steps"
                onValueChange={onValueChange}
                initial={[
                    { id: 'one', label: 'Session information', status: 'visited', href: '#session' },
                    { id: 'two', label: 'Student reflection', status: 'current' },
                ]}
            />,
        );
        const followed = vi.fn();
        screen.getByRole('link').addEventListener('click', followed);

        const agent = createAgent();
        const entry = agent.snapshot().find((c) => c.component === 'stepper');
        await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: ['one'] }] });
        expect(followed).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenCalledTimes(1);
    });
});
