import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import BeforeYouStartPage from './BeforeYouStartPage.jsx';
import { LOGIN_USER } from './fixtures.js';

/**
 * Flows › Login › Before you start: the agreement step a tutor sees at first login.
 * Covers the required agreement checkbox, optional consents, validation, and saving states.
 */
export default {
    title: 'Flows/Login/Before you start',
    component: BeforeYouStartPage,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        firstName: LOGIN_USER.firstName,
        status: 'idle',
        onSubmit: fn(),
        onDismissFailed: fn(),
    },
};

/* ---------- Board stories: one per drawn board ---------- */

/** 2 — Before you start: agreements at first login. */
export const BeforeYouStart = {
    name: 'Before you start',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
        });
        await expect(canvas.getByText('Welcome, Jordan. Accept the agreements to use PLUS.')).toBeInTheDocument();
        await expect(canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i })).not.toBeChecked();
        await expect(canvas.getByRole('checkbox', { name: /I agree to the Tutor Consent/i })).not.toBeChecked();
        await expect(canvas.getByRole('checkbox', { name: /I agree to the Photo Release/i })).not.toBeChecked();
        await expect(canvas.getByRole('button', { name: 'Continue to PLUS' })).toBeInTheDocument();
        await expect(canvas.getByText(/Need help\?/)).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
    },
};

/** 2.1 — Continue pressed without the required box. */
export const RequiredBoxMissing = {
    name: 'Required box missing',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const submitBtn = await canvas.findByRole('button', { name: 'Continue to PLUS' });
        await userEvent.click(submitBtn);
        await waitFor(() => {
            expect(canvas.getByText('Accept the Terms of use and tutor agreements to continue.')).toBeInTheDocument();
        });
        const checkbox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await expect(checkbox).toHaveFocus();
        await expect(checkbox).toHaveAttribute('aria-invalid', 'true');
    },
};

/** 2.2 — Saving after Continue to PLUS. */
export const Saving = {
    name: 'Saving',
    args: {
        status: 'saving',
        defaultAccepted: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const button = await canvas.findByRole('button', { name: 'Continue to PLUS' });
        await expect(button).toHaveAttribute('aria-busy', 'true');
        await expect(button).toBeDisabled();
    },
};

/** 2.3 — Agreements did not save. */
export const DidNotSave = {
    name: 'Did not save',
    args: {
        status: 'failed',
        defaultAccepted: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText("Couldn't save your agreements. Try again.")).toBeInTheDocument();
        const acceptBox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await expect(acceptBox).toBeChecked();
        const button = canvas.getByRole('button', { name: 'Continue to PLUS' });
        await expect(button).not.toBeDisabled();
    },
};

/* ---------- Walks beyond a drawn board: run as tests, hidden from the sidebar ---------- */
const TEST = ['!dev'];

/** Submitting without the required box blocks submit, shows error, and focuses the checkbox. */
export const TestSubmitWithoutRequiredBox = {
    name: 'Test: submit without required box',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const submitBtn = await canvas.findByRole('button', { name: 'Continue to PLUS' });
        await userEvent.click(submitBtn);

        await waitFor(() => {
            expect(canvas.getByText('Accept the Terms of use and tutor agreements to continue.')).toBeInTheDocument();
        });

        const acceptBox = canvas.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        await expect(acceptBox).toHaveFocus();
        await expect(args.onSubmit).not.toHaveBeenCalled();
    },
};

/** A valid submit reports answers once with the expected payload. */
export const TestValidSubmit = {
    name: 'Test: valid submit reports answers',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const acceptBox = await canvas.findByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        const consentBox = canvas.getByRole('checkbox', { name: /I agree to the Tutor Consent/i });
        const submitBtn = canvas.getByRole('button', { name: 'Continue to PLUS' });

        await userEvent.click(acceptBox);
        await userEvent.click(consentBox);
        await userEvent.click(submitBtn);

        await waitFor(() => {
            expect(args.onSubmit).toHaveBeenCalledTimes(1);
        });
        await expect(args.onSubmit).toHaveBeenCalledWith({
            accepted: true,
            tutorConsent: true,
            photoRelease: false,
        });
    },
};

/** Dismissing a failed message removes it and returns focus to the submit button. */
export const TestDismissFailedNoticeKeepsFocus = {
    name: 'Test: dismiss failed notice keeps focus',
    tags: TEST,
    args: {
        status: 'failed',
        defaultAccepted: true,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });

        const dismissBtn = canvas.getByRole('button', { name: 'Dismiss message' });
        await userEvent.click(dismissBtn);

        await waitFor(() => {
            expect(canvas.queryByRole('alert')).toBeNull();
        });
        await waitFor(() => {
            expect(args.onDismissFailed).toHaveBeenCalled();
        });
        const submitBtn = canvas.getByRole('button', { name: 'Continue to PLUS' });
        await waitFor(() => {
            expect(submitBtn).toHaveFocus();
        });
    },
};

/** Tab reaches all interactive elements in reading order. */
export const TestKeyboardNavigation = {
    name: 'Test: keyboard navigation in reading order',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const acceptBox = await canvas.findByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
        const termsLink = canvas.getByRole('link', { name: 'Terms of use' });
        const tutorAgreementsLink = canvas.getByRole('link', { name: 'tutor agreements' });
        const consentBox = canvas.getByRole('checkbox', { name: /I agree to the Tutor Consent/i });
        const tutorConsentLink = canvas.getByRole('link', { name: 'Tutor Consent' });
        const photoBox = canvas.getByRole('checkbox', { name: /I agree to the Photo Release/i });
        const photoReleaseLink = canvas.getByRole('link', { name: 'Photo Release' });
        const submitBtn = canvas.getByRole('button', { name: 'Continue to PLUS' });
        const contactLink = canvas.getByRole('link', { name: 'Contact us' });

        acceptBox.focus();
        await expect(acceptBox).toHaveFocus();

        await userEvent.tab();
        await expect(termsLink).toHaveFocus();

        await userEvent.tab();
        await expect(tutorAgreementsLink).toHaveFocus();

        await userEvent.tab();
        await expect(consentBox).toHaveFocus();

        await userEvent.tab();
        await expect(tutorConsentLink).toHaveFocus();

        await userEvent.tab();
        await expect(photoBox).toHaveFocus();

        await userEvent.tab();
        await expect(photoReleaseLink).toHaveFocus();

        await userEvent.tab();
        await expect(submitBtn).toHaveFocus();

        await userEvent.tab();
        await expect(contactLink).toHaveFocus();
    },
};
