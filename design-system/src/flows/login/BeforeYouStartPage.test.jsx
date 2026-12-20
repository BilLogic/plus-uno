import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import BeforeYouStartPage from './BeforeYouStartPage.jsx';
import { LOGIN_USER } from './fixtures.js';
import * as stories from '@/screens/login/before-you-start/BeforeYouStart.stories.jsx';

const composed = composeStories(stories);
const ACCEPT = /I accept the Terms of use and tutor agreements/i;
const ERROR = 'Accept the Terms of use and tutor agreements to continue.';
const FAILED = "Couldn't save your agreements. Try again.";

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.BeforeYouStart.load();
    document.body.innerHTML = '';
});

describe('Flows › Login › Before you start', () => {
    describe('The screen', () => {
        it('greets the tutor and shows exactly one box, required and unchecked', () => {
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} />);

            const headings = screen.getAllByRole('heading', { level: 1 });
            expect(headings).toHaveLength(1);
            expect(headings[0]).toHaveTextContent('Before you start');
            expect(screen.getByText('Welcome, Jordan. Accept the agreements to use PLUS.')).toBeInTheDocument();

            const boxes = screen.getAllByRole('checkbox');
            expect(boxes).toHaveLength(1);
            expect(boxes[0]).toHaveAccessibleName(ACCEPT);
            expect(boxes[0]).not.toBeChecked();
            expect(boxes[0]).toHaveAttribute('aria-required', 'true');
            expect(screen.getByText('Attendance Policy, General Policies, Job Duties and Reflection agreement.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Continue to PLUS' })).toBeInTheDocument();
        });

        it('links each named document and Contact us, with defaults and with the caller\'s hrefs', () => {
            const { rerender } = render(<BeforeYouStartPage firstName="Taylor" />);
            expect(screen.getByText('Welcome, Taylor. Accept the agreements to use PLUS.')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Terms of use' })).toHaveAttribute('href', '#terms');
            expect(screen.getByRole('link', { name: 'tutor agreements' })).toHaveAttribute('href', '#tutor-agreements');
            expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '#contact');

            rerender(
                <BeforeYouStartPage
                    firstName="Taylor"
                    documentHrefs={{ terms: '/custom-terms' }}
                    contactHref="/custom-contact"
                />,
            );
            expect(screen.getByRole('link', { name: 'Terms of use' })).toHaveAttribute('href', '/custom-terms');
            expect(screen.getByRole('link', { name: 'tutor agreements' })).toHaveAttribute('href', '#tutor-agreements');
            expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/custom-contact');
        });
    });

    describe('Continue to PLUS', () => {
        it('without the box: names the error on the box, moves focus to it, reports nothing', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} onSubmit={onSubmit} />);

            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));

            expect(onSubmit).not.toHaveBeenCalled();
            const acceptBox = screen.getByRole('checkbox', { name: ACCEPT });
            expect(acceptBox).toHaveFocus();
            expect(acceptBox).toHaveAttribute('aria-invalid', 'true');
            expect(acceptBox).toHaveAccessibleDescription(new RegExp(ERROR));

            await user.click(acceptBox);
            expect(acceptBox).toBeChecked();
            expect(screen.queryByText(ERROR)).not.toBeInTheDocument();
            expect(acceptBox).not.toHaveAttribute('aria-invalid');
        });

        it('with the box: reports once, even when pressed twice before the caller answers', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} onSubmit={onSubmit} />);

            await user.click(screen.getByRole('checkbox', { name: ACCEPT }));
            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });
            await user.click(submitBtn);
            await user.click(submitBtn);

            expect(onSubmit).toHaveBeenCalledTimes(1);
        });

        it('reports from the keyboard: Enter on the button submits the form', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} defaultAccepted onSubmit={onSubmit} />);

            screen.getByRole('button', { name: 'Continue to PLUS' }).focus();
            await user.keyboard('{Enter}');

            expect(onSubmit).toHaveBeenCalledTimes(1);
        });

        it('while saving: shows a spinner and cannot be pressed', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            render(<BeforeYouStartPage firstName={LOGIN_USER.firstName} status="saving" defaultAccepted onSubmit={onSubmit} />);

            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });
            expect(submitBtn).toHaveAttribute('aria-disabled', 'true');
            expect(submitBtn).toHaveAttribute('aria-busy', 'true');
            await user.click(submitBtn);
            expect(onSubmit).not.toHaveBeenCalled();
        });
    });

    describe('A rejected save', () => {
        it('shows the message, keeps the box checked, and can be sent again', async () => {
            const user = userEvent.setup();
            const onSubmit = vi.fn();
            const onDismissFailed = vi.fn();
            const props = { firstName: LOGIN_USER.firstName, onSubmit, onDismissFailed };
            const { rerender } = render(<BeforeYouStartPage {...props} />);

            const acceptBox = screen.getByRole('checkbox', { name: ACCEPT });
            await user.click(acceptBox);
            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));
            expect(onSubmit).toHaveBeenCalledTimes(1);

            rerender(<BeforeYouStartPage {...props} status="saving" />);
            rerender(<BeforeYouStartPage {...props} status="failed" />);

            expect(await screen.findByRole('alert')).toHaveTextContent(FAILED);
            expect(acceptBox).toBeChecked();

            const submitBtn = screen.getByRole('button', { name: 'Continue to PLUS' });
            expect(submitBtn).not.toBeDisabled();
            await user.click(submitBtn);
            expect(onSubmit).toHaveBeenCalledTimes(2);

            await user.click(screen.getByRole('button', { name: 'Dismiss message' }));
            await waitFor(() => expect(screen.queryByText(FAILED)).not.toBeInTheDocument());
            await waitFor(() => expect(onDismissFailed).toHaveBeenCalledTimes(1));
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
