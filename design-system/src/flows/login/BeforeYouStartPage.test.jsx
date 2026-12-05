import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import BeforeYouStartPage from './BeforeYouStartPage.jsx';
import { LOGIN_USER } from './fixtures.js';
import * as stories from './BeforeYouStart.stories.jsx';

const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Login › Before you start', () => {
    describe('BeforeYouStartPage direct tests', () => {
        it('renders the default screen with single h1, greeting, all checkboxes unchecked, and links', async () => {
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} />);

            const headings = screen.getAllByRole('heading', { level: 1 });
            expect(headings).toHaveLength(1);
            expect(headings[0]).toHaveTextContent('Before you start');
            expect(screen.getByText('Welcome, Jordan. Accept the agreements to use PLUS.')).toBeInTheDocument();

            const acceptBox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            expect(acceptBox).not.toBeChecked();
            expect(acceptBox).toHaveAttribute('aria-required', 'true');
            expect(screen.getByText('Attendance Policy, General Policies, Job Duties and Reflection agreement.')).toBeInTheDocument();

            const consentBox = screen.getByRole('checkbox', { name: /I agree to the Tutor Consent/i });
            expect(consentBox).not.toBeChecked();
            expect(consentBox).not.toHaveAttribute('aria-required');
            expect(screen.getByText('Session recording and research participation.')).toBeInTheDocument();

            const photoBox = screen.getByRole('checkbox', { name: /I agree to the Photo Release/i });
            expect(photoBox).not.toBeChecked();
            expect(photoBox).not.toHaveAttribute('aria-required');
            expect(screen.getByText('Use of your likeness in PLUS and CMU materials.')).toBeInTheDocument();

            expect(screen.getByRole('link', { name: 'Terms of use' })).toHaveAttribute('href', '#terms');
            expect(screen.getByRole('link', { name: 'tutor agreements' })).toHaveAttribute('href', '#tutor-agreements');
            expect(screen.getByRole('link', { name: 'Tutor Consent' })).toHaveAttribute('href', '#tutor-consent');
            expect(screen.getByRole('link', { name: 'Photo Release' })).toHaveAttribute('href', '#photo-release');
            expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '#contact');

            expect(screen.getByRole('button', { name: 'Continue to PLUS' })).toBeInTheDocument();
        });

        it('supports custom firstName and custom document/contact hrefs', () => {
            render(
                <BeforeYouStartPage
                    firstName="Taylor"
                    documentHrefs={{
                        terms: '/custom-terms',
                        tutorAgreements: '/custom-agreements',
                        tutorConsent: '/custom-consent',
                        photoRelease: '/custom-photo',
                    }}
                    contactHref="/custom-contact"
                />,
            );

            expect(screen.getByText('Welcome, Taylor. Accept the agreements to use PLUS.')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Terms of use' })).toHaveAttribute('href', '/custom-terms');
            expect(screen.getByRole('link', { name: 'tutor agreements' })).toHaveAttribute('href', '/custom-agreements');
            expect(screen.getByRole('link', { name: 'Tutor Consent' })).toHaveAttribute('href', '/custom-consent');
            expect(screen.getByRole('link', { name: 'Photo Release' })).toHaveAttribute('href', '/custom-photo');
            expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/custom-contact');
        });

        it('submitting without the required box shows the error under that box, ties it to the box, moves focus, and reports nothing', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} onSubmit={onSubmit} />);

            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });
            await user.click(submitBtn);

            expect(onSubmit).not.toHaveBeenCalled();

            const errorMsg = screen.getByText('Accept the Terms of use and tutor agreements to continue.');
            expect(errorMsg).toBeInTheDocument();

            const acceptBox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            expect(acceptBox).toHaveFocus();
            expect(acceptBox).toHaveAttribute('aria-invalid', 'true');
            expect(acceptBox.getAttribute('aria-describedby')).toMatch(/fs-agree.*-error/);

            // Checking the box clears the error
            await user.click(acceptBox);
            expect(acceptBox).toBeChecked();
            expect(screen.queryByText('Accept the Terms of use and tutor agreements to continue.')).not.toBeInTheDocument();
            expect(acceptBox).not.toHaveAttribute('aria-invalid');
        });

        it('submitting with the required box reports answers once', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} onSubmit={onSubmit} />);

            const acceptBox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            const photoBox = screen.getByRole('checkbox', { name: /I agree to the Photo Release/i });
            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });

            await user.click(acceptBox);
            await user.click(photoBox);
            await user.click(submitBtn);

            expect(onSubmit).toHaveBeenCalledTimes(1);
            expect(onSubmit).toHaveBeenCalledWith({
                accepted: true,
                tutorConsent: false,
                photoRelease: true,
            });
        });

        it('disables button and shows spinner when saving, preventing duplicate submissions', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            render(
                <BeforeYouStartPage
                    firstName={LOGIN_USER.firstName}
                    status="saving"
                    defaultAccepted={true}
                    onSubmit={onSubmit}
                />,
            );

            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });
            expect(submitBtn).toBeDisabled();
            expect(submitBtn).toHaveAttribute('aria-busy', 'true');

            await user.click(submitBtn);
            expect(onSubmit).not.toHaveBeenCalled();
        });

        it('shows error banner when status="failed", keeps checkbox values, and allows re-submission', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            const onDismissFailed = vi.fn();
            const { rerender } = render(
                <BeforeYouStartPage
                    firstName={LOGIN_USER.firstName}
                    status="idle"
                    onSubmit={onSubmit}
                    onDismissFailed={onDismissFailed}
                />,
            );

            const acceptBox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            const consentBox = screen.getByRole('checkbox', { name: /I agree to the Tutor Consent/i });
            await user.click(acceptBox);
            await user.click(consentBox);

            rerender(
                <BeforeYouStartPage
                    firstName={LOGIN_USER.firstName}
                    status="failed"
                    onSubmit={onSubmit}
                    onDismissFailed={onDismissFailed}
                />,
            );

            expect(screen.getByText("Couldn't save your agreements. Try again.")).toBeInTheDocument();
            expect(acceptBox).toBeChecked();
            expect(consentBox).toBeChecked();

            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });
            expect(submitBtn).not.toBeDisabled();
            await user.click(submitBtn);

            expect(onSubmit).toHaveBeenCalledTimes(1);
            expect(onSubmit).toHaveBeenCalledWith({
                accepted: true,
                tutorConsent: true,
                photoRelease: false,
            });

            // Dismiss message
            const dismissBtn = screen.getByRole('button', { name: 'Dismiss message' });
            await user.click(dismissBtn);
            await waitFor(() => {
                expect(screen.queryByText("Couldn't save your agreements. Try again.")).not.toBeInTheDocument();
            });
            expect(onDismissFailed).toHaveBeenCalledTimes(1);
        });
    });

    describe('Storybook plays', () => {
        for (const [storyName, Story] of Object.entries(composed)) {
            if (typeof Story.play === 'function') {
                it(`passes play for story: ${storyName}`, async () => {
                    const { container } = render(<Story />);
                    await Story.play({ canvasElement: container });
                });
            }
        }
    });
});
