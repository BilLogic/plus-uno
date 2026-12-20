import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LoginFlow, { FLOW_PATTERNS } from './LoginFlow.jsx';
import { LOGIN_USER } from './fixtures.js';
import * as stories from './LoginFlow.stories.jsx';

const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.WholeFlow.load();
    document.body.innerHTML = '';
});

describe('Flows › Login › Journey (LoginFlow)', () => {
    describe('Constants and exports', () => {
        it('exports FLOW_PATTERNS with valid pattern names', () => {
            expect(FLOW_PATTERNS).toEqual(['Forms', 'Errors', 'Notifications', 'Navigation']);
        });
    });

    describe('Role and routing rules', () => {
        it('first login (tutor, not accepted): Continue with Google goes to Before you start, then done on accept', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(
                <LoginFlow
                    role="tutor"
                    hasAccepted={false}
                    firstName={LOGIN_USER.firstName}
                    email={LOGIN_USER.email}
                    onDone={onDone}
                />
            );

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const beforeH1 = await screen.findByRole('heading', { level: 1, name: 'Before you start' });
            expect(beforeH1).toBeInTheDocument();
            expect(screen.getByText(`Welcome, ${LOGIN_USER.firstName}. Accept the agreements to use PLUS.`)).toBeInTheDocument();
            expect(onDone).not.toHaveBeenCalled();

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home' });
            expect(doneH1).toBeInTheDocument();
            expect(screen.getByText('You would land on Home.')).toBeInTheDocument();
            expect(onDone).toHaveBeenCalledTimes(1);
            expect(onDone).toHaveBeenCalledWith('Home');
        });

        it('tutor who has already accepted: Continue with Google goes straight to done (Home)', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(
                <LoginFlow
                    role="tutor"
                    hasAccepted
                    initialNotice="logged-out"
                    firstName={LOGIN_USER.firstName}
                    email={LOGIN_USER.email}
                    onDone={onDone}
                />
            );

            expect(screen.getByRole('alert')).toHaveTextContent('You have been logged out.');
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home' });
            expect(doneH1).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 1, name: 'Before you start' })).toBeNull();
            expect(onDone).toHaveBeenCalledTimes(1);
            expect(onDone).toHaveBeenCalledWith('Home');
        });

        it('returning tutor who has not accepted: Continue with Google goes to Before you start before Home', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(
                <LoginFlow
                    role="tutor"
                    hasAccepted={false}
                    initialNotice="session-ended"
                    firstName={LOGIN_USER.firstName}
                    email={LOGIN_USER.email}
                    onDone={onDone}
                />
            );

            expect(screen.getByRole('alert')).toHaveTextContent('Your session ended. Log in again.');
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
            expect(onDone).not.toHaveBeenCalled();
        });

        it('supervisor role: Continue with Google skips Before you start and lands on Home as a supervisor', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(
                <LoginFlow
                    role="supervisor"
                    firstName={LOGIN_USER.firstName}
                    email={LOGIN_USER.email}
                    onDone={onDone}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home as a supervisor' });
            expect(doneH1).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 1, name: 'Before you start' })).toBeNull();
            expect(onDone).toHaveBeenCalledWith('Home as a supervisor');
        });

        it('school-admin role: Continue with Google skips Before you start and lands on Home as a supervisor', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(
                <LoginFlow
                    role="school-admin"
                    firstName={LOGIN_USER.firstName}
                    email={LOGIN_USER.email}
                    onDone={onDone}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home as a supervisor' });
            expect(doneH1).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 1, name: 'Before you start' })).toBeNull();
            expect(onDone).toHaveBeenCalledWith('Home as a supervisor');
        });

        it('Log in with Clever: school admin path skips Before you start and lands on Home as a supervisor', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(
                <LoginFlow
                    role="tutor"
                    hasAccepted={false}
                    firstName={LOGIN_USER.firstName}
                    email={LOGIN_USER.email}
                    onDone={onDone}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Log in with Clever' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home as a supervisor' });
            expect(doneH1).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 1, name: 'Before you start' })).toBeNull();
            expect(onDone).toHaveBeenCalledWith('Home as a supervisor');
        });

        it('Try a demo: picking Tutor lands on Home', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<LoginFlow onDone={onDone} />);

            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();

            const tutorRadio = screen.getByRole('radio', { name: 'Tutor' });
            tutorRadio.focus();
            await user.keyboard(' ');
            expect(tutorRadio).toBeChecked();

            await user.click(screen.getByRole('button', { name: 'Continue' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home' });
            expect(doneH1).toBeInTheDocument();
            expect(onDone).toHaveBeenCalledWith('Home');
        });

        it('Try a demo: picking Supervisor lands on Home as a supervisor', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<LoginFlow onDone={onDone} />);

            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();

            const supervisorRadio = screen.getByRole('radio', { name: 'Supervisor' });
            supervisorRadio.focus();
            await user.keyboard(' ');
            expect(supervisorRadio).toBeChecked();

            await user.click(screen.getByRole('button', { name: 'Continue' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home as a supervisor' });
            expect(doneH1).toBeInTheDocument();
            expect(onDone).toHaveBeenCalledWith('Home as a supervisor');
        });

        it('Try a demo: Back button returns to Log in', async () => {
            const user = userEvent.setup();
            render(<LoginFlow />);

            await user.click(screen.getByRole('button', { name: 'Try a demo' }));
            expect(await screen.findByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Back' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
        });
    });

    describe('Outcomes and error handling', () => {
        it('googleOutcome="failed": stays on Log in and shows failed notice with focus kept on Google button', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<LoginFlow googleOutcome="failed" onDone={onDone} />);

            const googleBtn = screen.getByRole('button', { name: 'Continue with Google' });
            await user.click(googleBtn);

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            const alert = await screen.findByRole('alert');
            expect(alert).toHaveTextContent("Login didn't complete. Try again.");
            expect(googleBtn).toHaveFocus();
            expect(onDone).not.toHaveBeenCalled();
        });

        it('googleOutcome="no-invite": stays on Log in and shows no-invite notice with email and focus kept on Google button', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<LoginFlow googleOutcome="no-invite" onDone={onDone} email="custom@example.edu" />);

            const googleBtn = screen.getByRole('button', { name: 'Continue with Google' });
            await user.click(googleBtn);

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            const alert = await screen.findByRole('alert');
            expect(alert).toHaveTextContent('No invitation for custom@example.edu');
            expect(googleBtn).toHaveFocus();
            expect(onDone).not.toHaveBeenCalled();
        });

        it('saveOutcome="rejected": stays on Before you start and shows failed notice with focus on submit button', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(
                <LoginFlow
                    role="tutor"
                    hasAccepted={false}
                    saveOutcome="rejected"
                    firstName={LOGIN_USER.firstName}
                    onDone={onDone}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            expect(await screen.findByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });
            await user.click(submitBtn);

            const alert = await screen.findByRole('alert');
            expect(alert).toHaveTextContent("Couldn't save your agreements. Try again.");
            expect(screen.getByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
            expect(submitBtn).toHaveFocus();
            expect(onDone).not.toHaveBeenCalled();
        });

        it('pressing "Continue to PLUS" three times after a rejected save stays on Before you start and fails each time, then succeeds when saveOutcome changes to success', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            const { rerender } = render(
                <LoginFlow
                    role="tutor"
                    hasAccepted={false}
                    saveOutcome="rejected"
                    firstName={LOGIN_USER.firstName}
                    onDone={onDone}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
            const beforeH1 = await screen.findByRole('heading', { level: 1, name: 'Before you start' });
            await waitFor(() => expect(beforeH1).toHaveFocus());

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });

            // Press 1: fails
            await user.click(submitBtn);
            expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save your agreements. Try again.");
            expect(screen.getByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
            expect(submitBtn).toHaveFocus();

            // Press 2: fails again
            await user.click(submitBtn);
            expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save your agreements. Try again.");
            expect(screen.getByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
            expect(submitBtn).toHaveFocus();

            // Press 3: fails a third time
            await user.click(submitBtn);
            expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save your agreements. Try again.");
            expect(screen.getByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
            expect(submitBtn).toHaveFocus();
            expect(onDone).not.toHaveBeenCalled();

            // Outcome prop changes to success
            rerender(
                <LoginFlow
                    role="tutor"
                    hasAccepted={false}
                    saveOutcome="success"
                    firstName={LOGIN_USER.firstName}
                    onDone={onDone}
                />
            );

            // Next press reaches done
            await user.click(submitBtn);
            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home' });
            expect(doneH1).toBeInTheDocument();
            await waitFor(() => expect(doneH1).toHaveFocus());
            expect(onDone).toHaveBeenCalledTimes(1);
            expect(onDone).toHaveBeenCalledWith('Home');
        });
    });

    describe('Focus management', () => {
        it('moving between screens puts focus on the new screen h1', async () => {
            const user = userEvent.setup();
            render(
                <LoginFlow
                    role="tutor"
                    hasAccepted={false}
                    firstName={LOGIN_USER.firstName}
                />
            );

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const beforeH1 = await screen.findByRole('heading', { level: 1, name: 'Before you start' });
            await waitFor(() => expect(beforeH1).toHaveFocus());

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));

            const doneH1 = await screen.findByRole('heading', { level: 1, name: 'Home' });
            await waitFor(() => expect(doneH1).toHaveFocus());
        });

        it('Back from demo returns focus to the Try a demo button', async () => {
            const user = userEvent.setup();
            render(<LoginFlow />);

            await user.click(screen.getByRole('button', { name: 'Try a demo' }));

            const demoH1 = await screen.findByRole('heading', { level: 1, name: 'Try a demo' });
            await waitFor(() => expect(demoH1).toHaveFocus());

            await user.click(screen.getByRole('button', { name: 'Back' }));

            await waitFor(() => {
                expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
            });
            const demoBtn = screen.getByRole('button', { name: 'Try a demo' });
            await waitFor(() => expect(demoBtn).toHaveFocus());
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
