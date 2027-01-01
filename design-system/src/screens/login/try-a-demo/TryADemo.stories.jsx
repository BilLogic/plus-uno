import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import DemoPage from '@/flows/login/DemoPage.jsx';

/**
 * Login › Try a demo: visitors choose between Supervisor and Tutor demo views.
 * Covers the two choice tiles, validation, and continuing with a choice.
 */
export default {
    title: 'Screens/Login/Try a demo',
    component: DemoPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        onContinue: fn(),
        onBack: fn(),
        contactHref: '#contact',
    },
};

/* ---------- Board stories: one per drawn board ---------- */

/** 1.5 — Demo: Supervisor or Tutor. Untouched picker with nothing selected. */
export const Demo = {
    name: 'Demo',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
        });
        await expect(canvas.getByText('Pick the view you want to explore.')).toBeInTheDocument();
        const group = canvas.getByRole('radiogroup', { name: 'Demo view' });
        await expect(group).toBeInTheDocument();
        const supervisorRadio = canvas.getByRole('radio', { name: 'Supervisor' });
        const tutorRadio = canvas.getByRole('radio', { name: 'Tutor' });
        await expect(canvas.getAllByRole('radio')[0]).toBe(supervisorRadio);
        await expect(supervisorRadio).not.toBeChecked();
        await expect(tutorRadio).not.toBeChecked();
        await expect(canvas.getByText('Supervise tutors and sessions')).toBeInTheDocument();
        await expect(canvas.getByText('Run sessions with students')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Continue' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expect(canvas.getByText(/Need help\?/)).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
    },
};

/** Supervisor picked, before Continue. */
export const SupervisorPicked = {
    name: 'Supervisor picked',
    play: async ({ canvasElement }) => {
        const supervisor = await within(canvasElement).findByRole('radio', { name: 'Supervisor' });
        supervisor.focus();
        await userEvent.keyboard(' ');
        await expect(supervisor).toBeChecked();
    },
};

/** 1.5.1 — Continue pressed with nothing picked: validation error on the group. */
export const NothingPicked = {
    name: 'Nothing picked',
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const continueBtn = await canvas.findByRole('button', { name: 'Continue' });
        await userEvent.click(continueBtn);
        await waitFor(() => {
            expect(canvas.getByText('Pick a demo view to continue.')).toBeInTheDocument();
        });
        const group = canvas.getByRole('radiogroup', { name: 'Demo view' });
        await expect(group).toHaveAttribute('aria-invalid', 'true');
        const supervisorRadio = canvas.getByRole('radio', { name: 'Supervisor' });
        await expect(supervisorRadio).toHaveFocus();
        await expect(supervisorRadio, 'the focused choice reads the group error').toHaveAccessibleDescription(/Pick a demo view to continue\.$/);
        await expect(args.onContinue).not.toHaveBeenCalled();
    },
};

/* ---------- Walks beyond a drawn board: run as tests, hidden from the sidebar ---------- */
const TEST = ['!dev'];

/** If a demo does not open, Continue can be pressed again. */
export const TestContinueCanBePressedAgain = {
    name: 'Test: Continue can be pressed again if demo does not open',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const supervisorRadio = await canvas.findByRole('radio', { name: 'Supervisor' });
        const continueBtn = canvas.getByRole('button', { name: 'Continue' });

        supervisorRadio.focus();
        await userEvent.keyboard(' ');
        await waitFor(() => expect(supervisorRadio).toBeChecked());

        await userEvent.click(continueBtn);
        await userEvent.click(continueBtn);

        await waitFor(() => {
            expect(args.onContinue).toHaveBeenCalledTimes(2);
        });
        expect(args.onContinue).toHaveBeenCalledWith('supervisor');
    },
};

/** Tutor role can also be picked and submitted. */
export const TestTutorRoleSubmission = {
    name: 'Test: tutor role submission',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const tutorRadio = await canvas.findByRole('radio', { name: 'Tutor' });
        const continueBtn = canvas.getByRole('button', { name: 'Continue' });

        tutorRadio.focus();
        await userEvent.keyboard(' ');
        await expect(tutorRadio).toBeChecked();

        await userEvent.click(continueBtn);

        await waitFor(() => {
            expect(args.onContinue).toHaveBeenCalledWith('tutor');
        });
    },
};

/** Pressing Back calls onBack handler once. */
export const TestBackCallsHandler = {
    name: 'Test: back calls handler',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const backBtn = await canvas.findByRole('button', { name: 'Back' });
        await userEvent.click(backBtn);

        await waitFor(() => {
            expect(args.onBack).toHaveBeenCalledTimes(1);
        });
    },
};

/** Arrow keys move selection between tiles; tab reaches all interactive elements in reading order. */
export const TestKeyboardNavigation = {
    name: 'Test: keyboard navigation',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const supervisorRadio = await canvas.findByRole('radio', { name: 'Supervisor' });
        const tutorRadio = canvas.getByRole('radio', { name: 'Tutor' });
        const continueBtn = canvas.getByRole('button', { name: 'Continue' });
        const backBtn = canvas.getByRole('button', { name: 'Back' });
        const contactLink = canvas.getByRole('link', { name: 'Contact us' });

        supervisorRadio.focus();
        await expect(supervisorRadio).toHaveFocus();

        await userEvent.keyboard('{ArrowRight}');
        await expect(tutorRadio).toHaveFocus();
        await expect(tutorRadio).toBeChecked();

        await userEvent.keyboard('{ArrowLeft}');
        await expect(supervisorRadio).toHaveFocus();
        await expect(supervisorRadio).toBeChecked();

        await userEvent.tab();
        await expect(continueBtn).toHaveFocus();

        await userEvent.tab();
        await expect(backBtn).toHaveFocus();

        await userEvent.tab();
        await expect(contactLink).toHaveFocus();
    },
};
