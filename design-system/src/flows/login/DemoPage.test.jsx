import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import DemoPage, { DEMO_OPTIONS } from './DemoPage.jsx';
import * as stories from '@/screens/login/try-a-demo/TryADemo.stories.jsx';

const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Demo.load();
    document.body.innerHTML = '';
});

describe('Flows › Login › Try a demo', () => {
    describe('The screen', () => {
        it('renders a single h1, description, radio group with accessible name "Demo view", continue, back, and contact link', () => {
            render(<DemoPage />);

            const headings = screen.getAllByRole('heading', { level: 1 });
            expect(headings).toHaveLength(1);
            expect(headings[0]).toHaveTextContent('Try a demo');
            expect(screen.getByText('Pick the view you want to explore.')).toBeInTheDocument();

            const group = screen.getByRole('radiogroup', { name: 'Demo view' });
            expect(group).toBeInTheDocument();

            const supervisor = screen.getByRole('radio', { name: 'Supervisor' });
            const tutor = screen.getByRole('radio', { name: 'Tutor' });
            expect(supervisor).not.toBeChecked();
            expect(tutor).not.toBeChecked();

            expect(screen.getByText('Supervise tutors and sessions')).toBeInTheDocument();
            expect(screen.getByText('Run sessions with students')).toBeInTheDocument();

            expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
        });

        it('links Contact us with default href and caller-provided href', () => {
            const { rerender } = render(<DemoPage />);
            expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '#contact');

            rerender(<DemoPage contactHref="https://example.edu/help" />);
            expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', 'https://example.edu/help');
        });
    });

    it('gives each role its own drawing, kept out of the radio names', () => {
        render(<DemoPage />);

        for (const [name, scene] of [['Supervisor', 'demo-supervisor'], ['Tutor', 'demo-tutor']]) {
            const tile = screen.getByRole('radio', { name }).closest('.plus-form-radio-wrapper');
            expect(tile.querySelector(`[data-scene="${scene}"]`)).not.toBeNull();
        }
        expect(screen.queryAllByRole('img', { name: /supervisor|tutor/i })).toHaveLength(0);
    });

    describe('Selection and validation', () => {
        it('pressing Continue with nothing picked shows the error and does not call onContinue', async () => {
            const user = userEvent.setup();
            const onContinue = vi.fn();
            render(<DemoPage onContinue={onContinue} />);

            await user.click(screen.getByRole('button', { name: 'Continue' }));

            expect(await screen.findByText('Pick a demo view to continue.')).toBeInTheDocument();
            expect(screen.getByRole('radiogroup', { name: 'Demo view' })).toHaveAttribute('aria-invalid', 'true');
            expect(onContinue).not.toHaveBeenCalled();
        });

        it('selecting a role clears the error and allows valid submission', async () => {
            const user = userEvent.setup();
            const onContinue = vi.fn();
            render(<DemoPage onContinue={onContinue} />);

            await user.click(screen.getByRole('button', { name: 'Continue' }));
            expect(await screen.findByText('Pick a demo view to continue.')).toBeInTheDocument();

            await user.click(screen.getByRole('radio', { name: 'Supervisor' }));
            expect(screen.queryByText('Pick a demo view to continue.')).toBeNull();

            await user.click(screen.getByRole('button', { name: 'Continue' }));
            expect(onContinue).toHaveBeenCalledTimes(1);
            expect(onContinue).toHaveBeenCalledWith('supervisor');
        });

        it('calls onContinue again if the demo does not open and Continue is pressed again', async () => {
            const user = userEvent.setup();
            const onContinue = vi.fn();
            render(<DemoPage onContinue={onContinue} />);

            await user.click(screen.getByRole('radio', { name: 'Tutor' }));
            const continueBtn = screen.getByRole('button', { name: 'Continue' });
            await user.click(continueBtn);
            await user.click(continueBtn);

            expect(onContinue).toHaveBeenCalledTimes(2);
            expect(onContinue).toHaveBeenLastCalledWith('tutor');
        });

        it('calls onBack when Back button is pressed', async () => {
            const user = userEvent.setup();
            const onBack = vi.fn();
            render(<DemoPage onBack={onBack} />);

            await user.click(screen.getByRole('button', { name: 'Back' }));
            expect(onBack).toHaveBeenCalledTimes(1);
        });

        it('supports keyboard navigation and selection via arrow keys', async () => {
            const user = userEvent.setup();
            const onContinue = vi.fn();
            render(<DemoPage onContinue={onContinue} />);

            const supervisor = screen.getByRole('radio', { name: 'Supervisor' });
            const tutor = screen.getByRole('radio', { name: 'Tutor' });
            const continueBtn = screen.getByRole('button', { name: 'Continue' });

            supervisor.focus();
            expect(supervisor).toHaveFocus();

            await user.keyboard('{ArrowRight}');
            expect(tutor).toHaveFocus();
            expect(tutor).toBeChecked();

            await user.keyboard('{ArrowLeft}');
            expect(supervisor).toHaveFocus();
            expect(supervisor).toBeChecked();

            await user.tab();
            expect(continueBtn).toHaveFocus();

            await user.keyboard('{Enter}');
            expect(onContinue).toHaveBeenCalledTimes(1);
            expect(onContinue).toHaveBeenCalledWith('supervisor');
        });
    });

    describe('Storybook plays', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) {
                it(Story.storyName ?? key, async () => {
                    await Story.run();
                }, 20000);
            }
        }
    });
});
