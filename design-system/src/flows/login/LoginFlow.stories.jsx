import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { LOGIN_USER } from './fixtures.js';
import LoginFlow from './LoginFlow.jsx';

/**
 * Login journey tests: Log in, Before you start, and Try a demo wired with
 * in-memory state. Tagged !dev so the Storybook tests run them and the
 * sidebar leaves the page out. Walks each key flow from initial login or
 * demo selection to landing on Home or Home as a supervisor.
 */
export default {
    title: 'Flows/Onboarding/Employment & Access/Journey',
    component: LoginFlow,
    tags: ['!autodocs', '!dev'],
    parameters: { layout: 'fullscreen', fullPage: true },
    argTypes: {
        role: {
            control: 'select',
            options: ['tutor', 'supervisor', 'school-admin'],
            description: "The user's role",
        },
        hasAccepted: {
            control: 'boolean',
            description: 'Whether agreements were previously accepted',
        },
        googleOutcome: {
            control: 'select',
            options: ['success', 'failed', 'no-invite'],
            description: 'Outcome when Continue with Google is clicked',
        },
        saveOutcome: {
            control: 'select',
            options: ['success', 'rejected'],
            description: 'Outcome when Continue to PLUS is clicked',
        },
        initialNotice: {
            control: 'select',
            options: ['none', 'logged-out', 'session-ended'],
            description: 'Notice banner on Log in on load',
        },
    },
    args: {
        role: 'tutor',
        hasAccepted: false,
        googleOutcome: 'success',
        saveOutcome: 'success',
        initialNotice: 'none',
        email: LOGIN_USER.email,
        firstName: LOGIN_USER.firstName,
        onDone: fn(),
    },
};

const TEST = ['!dev'];

/**
 * The whole flow, clickable by hand with controls for role, hasAccepted,
 * googleOutcome, saveOutcome, and initialNotice. Changing a control
 * restarts the journey at Log in.
 */
export const WholeFlow = {
    name: 'Whole flow',
    tags: TEST,
    render: (args) => {
        const key = [
            args.role,
            args.hasAccepted,
            args.googleOutcome,
            args.saveOutcome,
            args.initialNotice,
            args.email,
            args.firstName,
        ].join(':');
        return <LoginFlow key={key} {...args} />;
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
    },
};

/** Key flow 1: First login for an invited tutor who has not accepted yet. */
export const TestFirstLogin = {
    name: 'Test: first login',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: false,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));

        const beforeH1 = await canvas.findByRole('heading', { level: 1, name: 'Before you start' });
        await waitFor(() => expect(beforeH1).toHaveFocus());

        const acceptBox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await userEvent.click(acceptBox);
        await userEvent.click(canvas.getByRole('button', { name: 'Continue to PLUS' }));

        const doneH1 = await canvas.findByRole('heading', { level: 1, name: 'Home' });
        await waitFor(() => expect(doneH1).toHaveFocus());
        await waitFor(() => {
            expect(args.onDone).toHaveBeenCalledWith('Home');
        });
    },
};

/** Key flow 2: Logging back in with logged-out notice when already accepted. */
export const TestLoggingBackInWhenAlreadyAccepted = {
    name: 'Test: logging back in when already accepted',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: true,
        initialNotice: 'logged-out',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText('You have been logged out.')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));

        const doneH1 = await canvas.findByRole('heading', { level: 1, name: 'Home' });
        await waitFor(() => expect(doneH1).toHaveFocus());
        await waitFor(() => {
            expect(args.onDone).toHaveBeenCalledWith('Home');
        });
        await expect(canvas.queryByRole('heading', { level: 1, name: 'Before you start' })).toBeNull();
    },
};

/** Key flow 3: Logging back in with session-ended notice when not accepted yet. */
export const TestLoggingBackInWhenNotAccepted = {
    name: 'Test: logging back in when not accepted',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: false,
        initialNotice: 'session-ended',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText('Your session ended. Log in again.')).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));

        const beforeH1 = await canvas.findByRole('heading', { level: 1, name: 'Before you start' });
        await waitFor(() => expect(beforeH1).toHaveFocus());

        const acceptBox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await userEvent.click(acceptBox);
        await userEvent.click(canvas.getByRole('button', { name: 'Continue to PLUS' }));

        const doneH1 = await canvas.findByRole('heading', { level: 1, name: 'Home' });
        await waitFor(() => expect(doneH1).toHaveFocus());
        await waitFor(() => {
            expect(args.onDone).toHaveBeenCalledWith('Home');
        });
    },
};

/** Key flow 4: School admin logs in with Clever, skipping Before you start. */
export const TestCleverForSchoolAdmin = {
    name: 'Test: Clever for a school admin',
    tags: TEST,
    args: {
        role: 'school-admin',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await userEvent.click(canvas.getByRole('button', { name: 'Log in with Clever' }));

        const doneH1 = await canvas.findByRole('heading', { level: 1, name: 'Home as a supervisor' });
        await waitFor(() => expect(doneH1).toHaveFocus());
        await waitFor(() => {
            expect(args.onDone).toHaveBeenCalledWith('Home as a supervisor');
        });
        await expect(canvas.queryByRole('heading', { level: 1, name: 'Before you start' })).toBeNull();
    },
};

/** Key flow 5: Demo visitor picks supervisor and continues to Home as a supervisor. */
export const TestDemoAsSupervisor = {
    name: 'Test: demo as supervisor',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await userEvent.click(canvas.getByRole('button', { name: 'Try a demo' }));

        const demoH1 = await canvas.findByRole('heading', { level: 1, name: 'Try a demo' });
        await waitFor(() => expect(demoH1).toHaveFocus());

        const supervisorRadio = await canvas.findByRole('radio', { name: 'Supervisor' });
        supervisorRadio.focus();
        await userEvent.keyboard(' ');
        await waitFor(() => expect(supervisorRadio).toBeChecked());

        await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));

        const doneH1 = await canvas.findByRole('heading', { level: 1, name: 'Home as a supervisor' });
        await waitFor(() => expect(doneH1).toHaveFocus());
        await waitFor(() => {
            expect(args.onDone).toHaveBeenCalledWith('Home as a supervisor');
        });
    },
};

/** Key flow 6: Demo visitor opens demo and clicks Back, returning focus to Try a demo button. */
export const TestDemoThenBack = {
    name: 'Test: demo then Back',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await userEvent.click(canvas.getByRole('button', { name: 'Try a demo' }));

        const demoH1 = await canvas.findByRole('heading', { level: 1, name: 'Try a demo' });
        await waitFor(() => expect(demoH1).toHaveFocus());

        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));

        await waitFor(() => {
            expect(canvas.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
        });
        const demoBtn = canvas.getByRole('button', { name: 'Try a demo' });
        await waitFor(() => expect(demoBtn).toHaveFocus());
    },
};

/** Key flow 7: Login fails with warning message. */
export const TestLoginFailed = {
    name: 'Test: login failed',
    tags: TEST,
    args: {
        googleOutcome: 'failed',
    },
    play: async ({ canvasElement, args }) => {
        args.onDone?.mockClear?.();
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        const googleBtn = canvas.getByRole('button', { name: 'Continue with Google' });
        await userEvent.click(googleBtn);

        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText("Login didn't complete. Try again.")).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
        await waitFor(() => expect(googleBtn).toHaveFocus());
        expect(args.onDone).not.toHaveBeenCalled();
    },
};

/** The same log-in fails twice: each failure is a new message, so a screen reader says it again. */
export const TestLoginFailsTwice = {
    name: 'Test: a second failed login is told again',
    tags: TEST,
    args: {
        googleOutcome: 'failed',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        const googleBtn = canvas.getByRole('button', { name: 'Continue with Google' });
        await userEvent.click(googleBtn);
        const first = await canvas.findByRole('alert');
        await userEvent.click(googleBtn);
        await waitFor(() => expect(canvas.getByRole('alert')).not.toBe(first));
        await expect(canvas.getByRole('alert')).toHaveTextContent("Login didn't complete. Try again.");
        await expect(googleBtn).toHaveFocus();
    },
};

/** Key flow 8: Google account has no invitation. */
export const TestNoInvitation = {
    name: 'Test: no invitation',
    tags: TEST,
    args: {
        googleOutcome: 'no-invite',
    },
    parameters: {
        redline: {
            accept: [
                {
                    rule: 'repeated-facts',
                    label: 'contact us',
                    reason:
                        "The notice's inline link and the footer's Contact us link both lead to the same contact page; the notice offers it where the person is stuck and the footer is the standing route, as signed off for Login.",
                },
            ],
        },
    },
    play: async ({ canvasElement, args }) => {
        args.onDone?.mockClear?.();
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        const googleBtn = canvas.getByRole('button', { name: 'Continue with Google' });
        await userEvent.click(googleBtn);

        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText(new RegExp(`No invitation for ${LOGIN_USER.email}`))).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
        await waitFor(() => expect(googleBtn).toHaveFocus());
        expect(args.onDone).not.toHaveBeenCalled();
    },
};

/** Key flow 9: the agreement save is rejected, and every retry is answered. */
export const TestAgreementSaveRejected = {
    name: 'Test: agreement save rejected',
    tags: TEST,
    args: {
        role: 'tutor',
        hasAccepted: false,
        saveOutcome: 'rejected',
    },
    play: async ({ canvasElement, args }) => {
        args.onDone?.mockClear?.();
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));

        const beforeH1 = await canvas.findByRole('heading', { level: 1, name: 'Before you start' });
        await waitFor(() => expect(beforeH1).toHaveFocus());

        const acceptBox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await userEvent.click(acceptBox);
        const submitBtn = canvas.getByRole('button', { name: 'Continue to PLUS' });

        // Press 1: fails
        await userEvent.click(submitBtn);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText("Couldn't save your agreements. Try again.")).toBeInTheDocument();
        await waitFor(() => expect(submitBtn).toHaveFocus());

        // Press 2: fails again
        await userEvent.click(submitBtn);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText("Couldn't save your agreements. Try again.")).toBeInTheDocument();
        await waitFor(() => expect(submitBtn).toHaveFocus());

        // Press 3: fails a third time
        await userEvent.click(submitBtn);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText("Couldn't save your agreements. Try again.")).toBeInTheDocument();
        await waitFor(() => expect(submitBtn).toHaveFocus());

        await expect(canvas.getByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
        expect(args.onDone).not.toHaveBeenCalled();

    },
};
