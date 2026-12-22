import React, { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TutorRecordPage from './TutorRecordPage.jsx';
import { BEN_CARTER_RECORD, BEN_CARTER_SAVED_RECORD } from './fixtures.js';
import * as stories from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';

const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Admin › Tutor record', () => {
    describe('TutorRecordPage unit tests', () => {
        it('renders exactly one h1 heading titled "Ben Carter"', () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);
            const headings = screen.getAllByRole('heading', { level: 1 });
            expect(headings).toHaveLength(1);
            expect(headings[0]).toHaveTextContent('Ben Carter');
        });

        it('renders breadcrumb "Tutors" and calls onBack when clicked', () => {
            const onBack = vi.fn();
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} onBack={onBack} />);

            const breadcrumbLink = screen.getByRole('link', { name: 'Tutors' });
            expect(breadcrumbLink).toBeInTheDocument();
            fireEvent.click(breadcrumbLink);
            expect(onBack).toHaveBeenCalledTimes(1);
        });

        it('renders Sidebar with nested session-scoped item for Ben Carter and calls onClose', () => {
            const onClose = vi.fn();
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} onClose={onClose} />);

            const sidebar = screen.getByRole('navigation', { name: 'Main' });
            expect(within(sidebar).getByText('Ben Carter')).toBeInTheDocument();

            const closeBtn = within(sidebar).getByRole('button', { name: /Close Ben Carter/i });
            expect(closeBtn).toBeInTheDocument();
            fireEvent.click(closeBtn);
            expect(onClose).toHaveBeenCalledTimes(1);
        });

        it('renders header metadata and StatusTag', () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            expect(screen.getByText('Active')).toBeInTheDocument();
            expect(screen.getByText(/Carnegie Mellon · Tutor · he\/him · with PLUS since Sep 14/)).toBeInTheDocument();
        });

        it('renders More menu with Remove from PLUS, and disabled items that do nothing', async () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            fireEvent.click(moreBtn);

            const removeOption = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            expect(removeOption).toBeInTheDocument();

            const leadOption = screen.getByRole('menuitem', { name: 'Make lead tutor' });
            expect(leadOption).toHaveAttribute('aria-disabled', 'true');

            const moveOption = screen.getByRole('menuitem', { name: 'Move to another supervisor' });
            expect(moveOption).toHaveAttribute('aria-disabled', 'true');
        });

        it('renders summary cards with attendance strip, reflections owed, unexcused, next session, and AI coach review', () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            // Attended this term card
            expect(screen.getByText('Attended this term')).toBeInTheDocument();
            expect(screen.getByText('13 of 16')).toBeInTheDocument();
            expect(screen.getByRole('group', { name: 'Attendance, last 10 weeks: 2 missed, 1 excused' })).toBeInTheDocument();

            // Reflections owed
            expect(screen.getByText('Reflections owed')).toBeInTheDocument();
            const reflectionLink = screen.getByRole('link', { name: 'From Tue · 12 of 13 submitted' });
            expect(reflectionLink).toBeInTheDocument();

            // Unexcused this term
            expect(screen.getByText('Unexcused this term')).toBeInTheDocument();
            expect(screen.getByText('2 unexcused, 1 excused')).toBeInTheDocument();

            // Next session
            expect(screen.getByText('Next session')).toBeInTheDocument();
            expect(screen.getAllByText('Fri 9:10 AM').length).toBeGreaterThanOrEqual(1);
            expect(screen.getAllByText('Roosevelt Middle · Ms. Park').length).toBeGreaterThanOrEqual(1);

            // AI coach review card
            expect(screen.getByText('AI coach review')).toBeInTheDocument();
            expect(screen.getByText('every two weeks')).toBeInTheDocument();
            expect(screen.getByText('November review arrived Nov 16 · next Nov 30.')).toBeInTheDocument();
        });

        it('switches tabs by clicking Status and Schedule', async () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            // Initially on Profile
            expect(screen.getByText('ben.carter@example.edu')).toBeInTheDocument();

            // Switch to Status
            const statusTab = screen.getByRole('tab', { name: 'Status' });
            fireEvent.click(statusTab);

            expect(await screen.findByText('Clearances')).toBeInTheDocument();
            expect(screen.getByText('All on file')).toBeInTheDocument();
            expect(screen.getByText('15 of 15 (10 modules, 5 lessons)')).toBeInTheDocument();
            expect(screen.getByText('Sam Rivera (CMU, last names A to K)')).toBeInTheDocument();
            expect(screen.getByText('Sep 14')).toBeInTheDocument();

            // Absent by design checks: No strikes, PIP, TIP, or check-in language
            expect(screen.queryByText(/PIP/i)).toBeNull();
            expect(screen.queryByText(/TIP/i)).toBeNull();
            expect(screen.queryByText(/strikes/i)).toBeNull();

            // Switch to Schedule
            const scheduleTab = screen.getByRole('tab', { name: 'Schedule' });
            fireEvent.click(scheduleTab);

            expect(await screen.findByText('Tue 1:40 PM')).toBeInTheDocument();
            expect(screen.getByText('Lincoln Middle · Ms. Whitaker')).toBeInTheDocument();
            expect(screen.getByText('5 of 5 tutors')).toBeInTheDocument();
            expect(screen.getAllByText('Fri 9:10 AM').length).toBeGreaterThanOrEqual(2);
            expect(screen.getAllByText('Roosevelt Middle · Ms. Park').length).toBeGreaterThanOrEqual(2);
            expect(screen.getByText('4 of 5 tutors')).toBeInTheDocument();
        });

        it('navigates tabs using arrow keys', async () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            const profileTab = screen.getByRole('tab', { name: 'Profile' });
            profileTab.focus();

            fireEvent.keyDown(profileTab, { key: 'ArrowRight' });
            await waitFor(() => {
                const statusTab = screen.getByRole('tab', { name: 'Status' });
                expect(statusTab).toHaveFocus();
            });

            const statusTab = screen.getByRole('tab', { name: 'Status' });
            fireEvent.keyDown(statusTab, { key: 'ArrowRight' });
            await waitFor(() => {
                const scheduleTab = screen.getByRole('tab', { name: 'Schedule' });
                expect(scheduleTab).toHaveFocus();
            });
        });

        it('edits profile, saves, and invokes onSaveProfile with updated values', async () => {
            const onSaveProfile = vi.fn();
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} onSaveProfile={onSaveProfile} />);

            const editBtn = screen.getByRole('button', { name: 'Edit' });
            fireEvent.click(editBtn);

            // Check that fields turned into TextFields
            const preferredNameInput = screen.getByLabelText('Preferred name');
            expect(preferredNameInput).toHaveValue('Ben');

            fireEvent.change(preferredNameInput, { target: { value: 'Ben C.' } });
            expect(preferredNameInput).toHaveValue('Ben C.');

            const saveBtn = screen.getByRole('button', { name: 'Save and update' });
            fireEvent.click(saveBtn);

            expect(onSaveProfile).toHaveBeenCalledTimes(1);
            expect(onSaveProfile).toHaveBeenCalledWith(
                expect.objectContaining({
                    preferredName: 'Ben C.',
                })
            );
        });

        it('cancels profile edit and restores read-only view', async () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            const editBtn = screen.getByRole('button', { name: 'Edit' });
            fireEvent.click(editBtn);

            const preferredNameInput = screen.getByLabelText('Preferred name');
            fireEvent.change(preferredNameInput, { target: { value: 'Benny' } });

            const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
            fireEvent.click(cancelBtn);

            // Read-only view restored
            expect(screen.queryByLabelText('Preferred name')).toBeNull();
            expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
        });

        it('says the profile is saved in a Flag, with exact quotes', () => {
            render(<TutorRecordPage tutor={BEN_CARTER_SAVED_RECORD} profileStatus="saved" />);

            const flag = screen.getByRole('listitem', { name: 'Profile saved' });
            expect(within(flag).getByText('Profile saved')).toBeInTheDocument();
            expect(within(flag).getByText('Preferred name is now “Ben C.”')).toBeInTheDocument();
        });

        it('retains typed value when save fails and primary button reads Try again', async () => {
            const onSaveProfile = vi.fn();

            const TestHost = () => {
                const [profileStatus, setProfileStatus] = useState('editing');
                return (
                    <TutorRecordPage
                        tutor={BEN_CARTER_RECORD}
                        profileStatus={profileStatus}
                        onSaveProfile={(vals) => {
                            onSaveProfile(vals);
                            setProfileStatus('failed');
                        }}
                    />
                );
            };

            render(<TestHost />);

            const preferredNameInput = screen.getByLabelText('Preferred name');
            fireEvent.change(preferredNameInput, { target: { value: 'Benny' } });

            const saveBtn = screen.getByRole('button', { name: 'Save and update' });
            fireEvent.click(saveBtn);

            const alert = await screen.findByRole('alert');
            expect(within(alert).getByText('Profile didn’t save')).toBeInTheDocument();

            // Typed value is still there
            expect(screen.getByLabelText('Preferred name')).toHaveValue('Benny');

            // Button reads "Try again"
            const tryAgainBtn = screen.getByRole('button', { name: 'Try again' });
            expect(tryAgainBtn).toBeInTheDocument();

            fireEvent.click(tryAgainBtn);
            expect(onSaveProfile).toHaveBeenCalledTimes(2);
            expect(onSaveProfile).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    preferredName: 'Benny',
                })
            );
        });

        it('opens Remove tutor modal, confirms, and calls onConfirmRemove', async () => {
            const onConfirmRemove = vi.fn();
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} onConfirmRemove={onConfirmRemove} />);

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            fireEvent.click(moreBtn);

            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            fireEvent.click(removeMenuItem);

            const dialog = await screen.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
            expect(dialog).toBeInTheDocument();
            expect(within(dialog).getByText(/He leaves Tue 1:40 PM Lincoln and Fri 9:10 AM Roosevelt/)).toBeInTheDocument();

            const confirmBtn = within(dialog).getByRole('button', { name: 'Remove tutor' });
            fireEvent.click(confirmBtn);

            expect(onConfirmRemove).toHaveBeenCalledTimes(1);
        });

        it('closes Remove modal on Keep tutor and returns focus to More button', async () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            fireEvent.click(moreBtn);

            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            fireEvent.click(removeMenuItem);

            const dialog = await screen.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
            const keepBtn = within(dialog).getByRole('button', { name: 'Keep tutor' });
            fireEvent.click(keepBtn);

            await waitFor(() => {
                expect(screen.queryByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' })).toBeNull();
            });
            await waitFor(() => {
                expect(moreBtn).toHaveFocus();
            });
        });

        it('closes Remove modal on Escape and returns focus to More button', async () => {
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            fireEvent.click(moreBtn);

            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            fireEvent.click(removeMenuItem);

            await screen.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
            fireEvent.keyDown(document.activeElement, { key: 'Escape' });

            await waitFor(() => {
                expect(screen.queryByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' })).toBeNull();
            });
            await waitFor(() => {
                expect(moreBtn).toHaveFocus();
            });
        });

        it.each([
            ['the Blanket', (dialog) => dialog.closest('.plus-modal-blanket')],
            ['plain text in the Modal', (dialog) => within(dialog).getByRole('heading', { name: 'Remove Ben Carter from PLUS?' })],
        ])('a press on %s leaves the Remove modal open, and Escape still closes it', async (_, pressed) => {
            const user = userEvent.setup();
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} />);
            await user.click(screen.getByRole('button', { name: /More actions/i }));
            await user.click(await screen.findByRole('menuitem', { name: 'Remove from PLUS' }));
            await user.click(pressed(await screen.findByRole('alertdialog')));
            expect(screen.getByRole('alertdialog')).toBeInTheDocument();
            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        });

        it('displays danger error in Remove modal on remove failure with Try again button keeping danger appearance', () => {
            const onConfirmRemove = vi.fn();
            render(
                <TutorRecordPage
                    tutor={BEN_CARTER_RECORD}
                    removeStatus="failed"
                    onConfirmRemove={onConfirmRemove}
                />
            );

            const dialog = screen.getByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
            const alert = within(dialog).getByRole('alert');
            expect(within(alert).getByText('Ben Carter wasn’t removed')).toBeInTheDocument();
            expect(within(alert).getByText('Nothing changed. Check your connection, then Try again.')).toBeInTheDocument();

            const tryAgainBtn = within(dialog).getByRole('button', { name: 'Try again' });
            expect(tryAgainBtn).toBeInTheDocument();
            fireEvent.click(tryAgainBtn);
            expect(onConfirmRemove).toHaveBeenCalledTimes(1);
        });

        it('renders Loading state with aria-busy and accessible status announcement', () => {
            const { container } = render(<TutorRecordPage tutor={BEN_CARTER_RECORD} loadStatus="loading" />);

            expect(screen.getByText('Loading tutor…')).toBeInTheDocument();
            expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
        });

        it('renders Error state with retry action', () => {
            const onRetry = vi.fn();
            render(<TutorRecordPage tutor={BEN_CARTER_RECORD} loadStatus="failed" onRetry={onRetry} />);

            expect(screen.getByText('Tutor record didn’t load')).toBeInTheDocument();
            expect(screen.getByText('The record timed out. Nothing was changed.')).toBeInTheDocument();

            const retryBtn = screen.getByRole('button', { name: 'Try again' });
            fireEvent.click(retryBtn);
            expect(onRetry).toHaveBeenCalledTimes(1);
        });
    });

    describe('Story play tests', () => {
        Object.entries(composed).forEach(([storyName, Story]) => {
            it(`plays story: ${storyName}`, async () => {
                const { container } = render(<Story />);
                if (Story.play) {
                    await Story.play({ canvasElement: container });
                }
            });
        });
    });
});
