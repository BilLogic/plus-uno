import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { expectFlagInWindow, WITHOUT_CHROME } from '@/storybook-docs/lib/flag-in-window.js';
import { expectModalInWindow } from '@/storybook-docs/lib/modal-in-window.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays.js';
import { applyColorModes } from '@/storybook-docs/lib/color-modes.js';
import { px } from '@/storybook-docs/lib/style-probes.js';
import { inTestRunner, pressKey, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import { BEN_CARTER_RECORD, BEN_CARTER_SAVED_RECORD } from '@/flows/admin/tutors/fixtures.js';

const TEST = ['!dev'];

/**
 * Admin › Tutors: a supervisor's view of an individual tutor record.
 * Details include contact facts, university affiliation, role,
 * term attendance overview, owed submissions, session schedule,
 * and biweekly coaching review intervals.
 *
 * One story per drawn board (Record, Edit profile, Saved, Save didn't work,
 * Status, Schedule, Remove tutor, Remove didn't work, Loading, Couldn't load).
 * Interactive walkthroughs are `Test: …` stories kept out of the sidebar via `TEST`.
 */
export default {
    title: 'Screens/Admin/Tutors/Detail',
    component: TutorRecordPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        tutor: BEN_CARTER_RECORD,
        onTabChange: fn(),
        onEditProfile: fn(),
        onSaveProfile: fn(),
        onCancelEdit: fn(),
        onRemove: fn(),
        onConfirmRemove: fn(),
        onKeepTutor: fn(),
        onRetry: fn(),
        onClose: fn(),
        onBack: fn(),
        onInbox: fn(),
    },
};

/** Board 1: Record (Default view of Ben Carter's record on Profile tab). */
export const Record = {
    name: 'Record',
    args: {
        tab: 'profile',
        profileStatus: 'view',
        removeStatus: 'idle',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const heading = await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
        await expect(heading).toBeInTheDocument();
        await expect(canvas.getByText('Active')).toBeInTheDocument();
        await expect(canvas.getByText('Attended this term')).toBeInTheDocument();
        await expect(canvas.getByText('13 of 16')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
        await expect(canvas.getByText('ben.carter@example.edu')).toBeInTheDocument();
    },
};

/** More actions open on the record. Make lead tutor and Move to another supervisor are out of the first build. */
export const RecordMenu = {
    name: 'Record: More actions',
    args: Record.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: /More actions/i }));
        const body = within(canvasElement.ownerDocument.body);
        await expect(await body.findByRole('menuitem', { name: 'Move to another supervisor' })).toHaveAttribute('aria-disabled', 'true');
    },
};

/** On a phone, the summary card and the profile stack, so no fact is cut. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    args: Record.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [canvas.getByRole('button', { name: 'Edit' })]);
        if (!window.__vitest_browser__) return;
        await withTestViewport(320, 812, async () => {
            const summary = canvas.getByText('Attended this term').closest('.plus-container-card');
            await waitFor(() => expect(summary.scrollWidth, 'the summary card shows its numbers whole').toBeLessThanOrEqual(summary.clientWidth + 1));
        });
    },
};

/**
 * The open tab fills the page under the tabs, with the AI coach card beside
 * the main column, and the summary card cuts none of its numbers.
 * @param {HTMLElement} canvasElement
 */
const expectTabFillsPage = async (canvasElement) => {
    const page = canvasElement.querySelector('.plus-container-page-content').getBoundingClientRect();
    const section = canvasElement.querySelector('.plus-tabs .plus-container-section').getBoundingClientRect();
    if (!page.width) return;
    await expect(Math.abs(section.width - page.width), 'the tab content is as wide as the page').toBeLessThan(1);
    const summary = canvasElement.querySelector('.plus-tabs .plus-container-card');
    await expect(summary.scrollWidth, 'the summary card shows its numbers whole').toBeLessThanOrEqual(summary.clientWidth + 1);
};

/** Board 2: Edit profile (Profile tab with editable TextFields). */
export const EditProfile = {
    name: 'Edit profile',
    args: {
        tab: 'profile',
        profileStatus: 'editing',
        removeStatus: 'idle',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const firstNameInput = await canvas.findByLabelText('First name');
        await expect(firstNameInput).toBeInTheDocument();
        await expectTabFillsPage(canvasElement);
        await expect(canvas.getByLabelText('Last name')).toBeInTheDocument();
        await expect(canvas.getByLabelText('Preferred name')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Save and update' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    },
};

/** Board 3: Saved (Confirmation flag shown after saving). */
export const Saved = {
    name: 'Saved',
    args: {
        tutor: BEN_CARTER_SAVED_RECORD,
        tab: 'profile',
        profileStatus: 'saved',
        removeStatus: 'idle',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const flag = await canvas.findByRole('listitem', { name: 'Profile saved' });
        await expect(flag).toBeInTheDocument();
        await expect(within(flag).getByText('Profile saved')).toBeInTheDocument();
        await expect(within(flag).getByText('Preferred name is now “Ben C.”')).toBeInTheDocument();
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(flag);
    },
};

/** Profile saved names the field that changed, and how many more did. */
export const TestSavedNamesTheChange = {
    name: 'Test: Profile saved names what changed',
    tags: TEST,
    args: { tutor: BEN_CARTER_RECORD, tab: 'profile', loadStatus: 'ready' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Edit' }));
        const slack = canvas.getByLabelText('Slack email');
        await userEvent.clear(slack);
        await userEvent.type(slack, 'bcarter@example.org');
        const graduates = canvas.getByLabelText('Graduates');
        await userEvent.clear(graduates);
        await userEvent.type(graduates, 'Fall 2027');
        await userEvent.click(canvas.getByRole('button', { name: 'Save and update' }));
        const flag = await canvas.findByRole('listitem', { name: 'Profile saved' });
        await expect(within(flag).getByText('Slack email is now bcarter@example.org, and 1 more.')).toBeInTheDocument();
    },
};

/** University is picked from the same list Add tutors uses, not typed. */
export const TestUniversityIsPicked = {
    name: 'Test: University is picked from the list',
    tags: TEST,
    args: EditProfile.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const field = await canvas.findByRole('combobox', { name: /University/ });
        await expect(field).toHaveTextContent('Carnegie Mellon');
        await userEvent.click(field);
        const page = within(canvasElement.ownerDocument.body);
        await expect(await page.findByRole('option', { name: 'Pitt' })).toBeInTheDocument();
        await expect(page.queryByRole('option', { name: 'All' })).toBeNull();
        await userEvent.click(page.getByRole('option', { name: 'Pitt' }));
        await waitFor(() => expect(field).toHaveTextContent('Pitt'));
    },
};

/** On a phone, where the page is wider than the screen, Profile saved is whole in the window. */
export const TestSavedOnAPhone = {
    name: 'Test: Profile saved is in the window on a phone',
    tags: TEST,
    parameters: WITHOUT_CHROME,
    args: Saved.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByText('Profile saved');
        await expectFlagInWindow(() => canvas.getByText('Profile saved'));
    },
};

/** Board 4: Save didn't work (SectionMessage error on save failure, keeping fields). */
export const SaveDidntWork = {
    name: 'Save didn’t work',
    args: {
        tab: 'profile',
        profileStatus: 'failed',
        removeStatus: 'idle',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const alert = await canvas.findByRole('alert');
        await expect(alert).toBeInTheDocument();
        await expect(within(alert).getByText('Profile didn’t save')).toBeInTheDocument();
        await expect(within(alert).getByText('Your changes are kept. Check your connection, then Try again.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    },
};

/** Board 5: Status (Status tab showing clearance and onboarding details). */
export const Status = {
    name: 'Status',
    args: {
        tab: 'status',
        profileStatus: 'view',
        removeStatus: 'idle',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const clearances = await canvas.findByText('Clearances');
        await expect(clearances).toBeInTheDocument();
        await expectTabFillsPage(canvasElement);
        await expect(canvas.getByText('All on file')).toBeInTheDocument();
        await expect(canvas.getByText('15 of 15 (10 modules, 5 lessons)')).toBeInTheDocument();
        await expect(canvas.getByText('Sam Rivera (CMU, last names A to K)')).toBeInTheDocument();
    },
};

/** Board 6: Schedule (Schedule tab showing upcoming weekly sessions). */
export const Schedule = {
    name: 'Schedule',
    args: {
        tab: 'schedule',
        profileStatus: 'view',
        removeStatus: 'idle',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const firstTime = await canvas.findByText('Tue 1:40 PM');
        await expectTabFillsPage(canvasElement);
        await expect(canvas.getByText('Tue 1:40 PM')).toBeInTheDocument();
        await expect(canvas.getByText('Lincoln Middle · Ms. Whitaker')).toBeInTheDocument();
        await expect(canvas.getByText('5 of 5 tutors')).toBeInTheDocument();
        await expect(canvas.getAllByText('Fri 9:10 AM').length).toBeGreaterThanOrEqual(1);
        await expect(canvas.getAllByText('Roosevelt Middle · Ms. Park').length).toBeGreaterThanOrEqual(1);
        await expect(canvas.getByText('4 of 5 tutors')).toBeInTheDocument();
    },
};

/** Board 7: Remove tutor (Confirmation modal displayed). */
export const RemoveTutor = {
    name: 'Remove tutor',
    args: {
        tab: 'profile',
        profileStatus: 'view',
        removeStatus: 'confirming',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await canvas.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
        await expect(dialog).toBeInTheDocument();
        await expect(within(dialog).getByText(/He leaves Tue 1:40 PM Lincoln and Fri 9:10 AM Roosevelt/)).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Remove tutor' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Keep tutor' })).toBeInTheDocument();
        await expectModalInWindow(canvasElement, () => canvas.getByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' }));
    },
};

/** Board: Discard edits (Confirmation modal asking before leaving a record with edits). */
export const DiscardEdits = {
    name: 'Discard edits',
    args: {
        tab: 'profile',
        profileStatus: 'editing',
        removeStatus: 'idle',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const preferredInput = await canvas.findByLabelText('Preferred name');
        await userEvent.type(preferredInput, ' Jr.');
        const cancelBtn = canvas.getByRole('button', { name: 'Cancel' });
        await userEvent.click(cancelBtn);
        const body = within(canvasElement.ownerDocument.body);
        const dialog = await body.findByRole('alertdialog', { name: 'Discard edits?' });
        await expect(dialog).toBeInTheDocument();
        await expect(within(dialog).getByText(/Your edits to Ben Carter’s record are not saved/)).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Discard' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expectModalInWindow(canvasElement, () => body.getByRole('alertdialog', { name: 'Discard edits?' }));
    },
};

/** Board 8: Remove didn't work (Modal remains open with danger message and Try again button). */
export const RemoveDidntWork = {
    name: 'Remove didn’t work',
    args: {
        tab: 'profile',
        profileStatus: 'view',
        removeStatus: 'failed',
        loadStatus: 'ready',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await canvas.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
        await expect(dialog).toBeInTheDocument();
        const alert = within(dialog).getByRole('alert');
        await expect(within(alert).getByText('Ben Carter wasn’t removed')).toBeInTheDocument();
        const tryAgainBtn = within(dialog).getByRole('button', { name: 'Try again' });
        await expect(tryAgainBtn).toBeInTheDocument();
        await expectModalInWindow(canvasElement, () => canvas.getByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' }));
    },
};

/** Board 9: Loading (Skeleton state). */
export const Loading = {
    name: 'Loading',
    args: {
        loadStatus: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const statusMsg = await canvas.findByText('Loading tutor…');
        await expect(statusMsg).toBeInTheDocument();
        const busyRegion = canvasElement.querySelector('[aria-busy="true"]');
        await expect(busyRegion).toBeInTheDocument();
        const summary = canvasElement.querySelector('.plus-container-card');
        await expect(summary).toBeTruthy();
        const grid = summary.querySelector('[style*="grid-template-columns"]');
        await expect(grid.style.gridTemplateColumns).toContain('minmax(0');
        if (summary.clientWidth > 0) {
            await expect(summary.scrollWidth).toBeLessThanOrEqual(summary.clientWidth + 1);
        }
    },
};

/** Board 10: Couldn't load (Error state with retry). */
export const CouldntLoad = {
    name: 'Couldn’t load',
    args: {
        loadStatus: 'failed',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const header = await canvas.findByText('Tutor record didn’t load');
        await expect(header).toBeInTheDocument();
        await expect(canvas.getByText('The record timed out. Nothing was changed.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    },
};

// Set when a retry starts, so the play measures the loading state before it ends.
let finishLoading;

const RetryLoadHost = (props) => {
    const [loadStatus, setLoadStatus] = useState('failed');
    return (
        <TutorRecordPage
            {...props}
            loadStatus={loadStatus}
            onRetry={() => {
                finishLoading = () => setLoadStatus('ready');
                setLoadStatus('loading');
            }}
        />
    );
};

/** The breadcrumb keeps its place after the record failed to load, while it loads again, and once it has loaded. */
export const TestBreadcrumbStaysPut = {
    name: 'Test: breadcrumb stays put across load states',
    tags: TEST,
    render: (args) => <RetryLoadHost {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        // jsdom lays nothing out, so there every top is 0; the browser run measures them.
        const breadcrumbTop = () => canvas.getByRole('navigation', { name: 'breadcrumb' }).getBoundingClientRect().top;

        const retryBtn = await canvas.findByRole('button', { name: 'Try again' });
        const failedTop = breadcrumbTop();

        await userEvent.click(retryBtn);
        await canvas.findByText('Loading tutor…');
        const loadingTop = breadcrumbTop();

        finishLoading();
        await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
        const loadedTop = breadcrumbTop();

        await expect(loadingTop, 'loading against loaded').toBeCloseTo(loadedTop, 0);
        await expect(failedTop, 'failed against loaded').toBeCloseTo(loadedTop, 0);
    },
};

/** Walk: Edit, change a field, Save calls onSaveProfile once with the values. */
export const TestEditAndSave = {
    name: 'Test: edit and save profile',
    tags: TEST,
    args: {
        onSaveProfile: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const editBtn = await canvas.findByRole('button', { name: 'Edit' });
        await userEvent.click(editBtn);

        const preferredNameInput = await canvas.findByLabelText('Preferred name');
        await userEvent.clear(preferredNameInput);
        await userEvent.type(preferredNameInput, 'Ben C.');

        const saveBtn = canvas.getByRole('button', { name: 'Save and update' });
        await userEvent.click(saveBtn);

        await expect(args.onSaveProfile).toHaveBeenCalledTimes(1);
        await expect(args.onSaveProfile).toHaveBeenCalledWith(
            expect.objectContaining({
                preferredName: 'Ben C.',
            })
        );
    },
};

const SaveFailureHost = (props) => {
    const [profileStatus, setProfileStatus] = useState('editing');
    return (
        <TutorRecordPage
            {...props}
            profileStatus={profileStatus}
            onSaveProfile={(values) => {
                props.onSaveProfile?.(values);
                setProfileStatus('failed');
            }}
        />
    );
};

/** Walk: Type into field, save fails, typed value is kept and button reads Try again. */
export const TestSaveFailureAndRetry = {
    name: 'Test: save failure keeps entries and retries',
    tags: TEST,
    args: {
        onSaveProfile: fn(),
    },
    render: (args) => <SaveFailureHost {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const preferredNameInput = await canvas.findByLabelText('Preferred name');
        await userEvent.clear(preferredNameInput);
        await userEvent.type(preferredNameInput, 'Benny');

        const saveBtn = canvas.getByRole('button', { name: 'Save and update' });
        await userEvent.click(saveBtn);

        // Host flipped to failed
        const alert = await canvas.findByRole('alert');
        await expect(alert).toBeInTheDocument();

        // Typed value is still there
        await expect(canvas.getByLabelText('Preferred name')).toHaveValue('Benny');

        // Primary reads "Try again"
        const tryAgainBtn = canvas.getByRole('button', { name: 'Try again' });
        await expect(tryAgainBtn).toBeInTheDocument();

        // Retry calls onSaveProfile again with the kept value
        await userEvent.click(tryAgainBtn);
        await expect(args.onSaveProfile).toHaveBeenCalledTimes(2);
        await expect(args.onSaveProfile).toHaveBeenLastCalledWith(
            expect.objectContaining({
                preferredName: 'Benny',
            })
        );
    },
};

/** Walk: Cancel restores the view. */
export const TestCancelEdit = {
    name: 'Test: cancel edit restores view',
    tags: TEST,
    args: {
        onCancelEdit: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const editBtn = await canvas.findByRole('button', { name: 'Edit' });
        await userEvent.click(editBtn);

        const cancelBtn = await canvas.findByRole('button', { name: 'Cancel' });
        await userEvent.click(cancelBtn);

        await expect(args.onCancelEdit).toHaveBeenCalledTimes(1);
        await expect(canvas.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    },
};

/** Walk: Tab switching by click and by arrow keys. */
export const TestTabSwitching = {
    name: 'Test: tab switching by click and keyboard',
    tags: TEST,
    args: {
        onTabChange: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const statusTab = await canvas.findByRole('tab', { name: 'Status' });
        await userEvent.click(statusTab);

        await expect(args.onTabChange).toHaveBeenCalledWith('status');
        await expect(canvas.getByText('Clearances')).toBeInTheDocument();

        // Arrow navigation
        statusTab.focus();
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => {
            const scheduleTab = canvas.getByRole('tab', { name: 'Schedule' });
            expect(scheduleTab).toHaveFocus();
        });
    },
};

/** Walk: Remove tutor opens confirm, Keep tutor and Escape close it with focus on More button. */
export const TestRemoveModalAndDismissal = {
    name: 'Test: remove modal confirmation and dismissal',
    tags: TEST,
    args: {
        onConfirmRemove: fn(),
        onKeepTutor: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);

        const moreBtn = await canvas.findByRole('button', { name: /More actions/i });

        // A row found while the last menu is still leaving can be gone by the click (docs/engineering/coding.md § Stories and tests).
        const pickRemove = async () => {
            await waitFor(() => {
                expect(body.queryByRole('menuitem', { name: 'Remove from PLUS' })).toBeNull();
            });
            await userEvent.click(moreBtn);
            const item = await body.findByRole('menuitem', { name: 'Remove from PLUS' });
            await waitFor(() => expect(window.getComputedStyle(item).pointerEvents).not.toBe('none'));
            await userEvent.click(item);
        };

        await pickRemove();

        const dialog = await canvas.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
        await expect(dialog).toBeInTheDocument();

        // Dismiss with Escape key
        await userEvent.keyboard('{Escape}');
        await waitFor(() => {
            expect(canvas.queryByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' })).toBeNull();
        });
        await waitFor(() => {
            expect(moreBtn).toHaveFocus();
        });
        await expect(args.onKeepTutor).toHaveBeenCalled();

        // Reopen and test Keep tutor button
        await pickRemove();

        const dialogReopened = await canvas.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
        await expect(dialogReopened).toBeInTheDocument();

        const keepBtn = within(dialogReopened).getByRole('button', { name: 'Keep tutor' });
        await userEvent.click(keepBtn);
        await waitFor(() => {
            expect(canvas.queryByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' })).toBeNull();
        });
        await waitFor(() => {
            expect(moreBtn).toHaveFocus();
        });

        // Reopen and confirm removal
        await pickRemove();

        const dialogThird = await canvas.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
        const confirmBtn = within(dialogThird).getByRole('button', { name: 'Remove tutor' });
        await userEvent.click(confirmBtn);

        await expect(args.onConfirmRemove).toHaveBeenCalledWith('ben-carter');
    },
};

/** Walk: Disabled menu items do nothing. */
export const TestDisabledMenuItems = {
    name: 'Test: disabled menu items do nothing',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);

        const moreBtn = await canvas.findByRole('button', { name: /More actions/i });
        await userEvent.click(moreBtn);

        const leadItem = await body.findByRole('menuitem', { name: 'Make lead tutor' });
        await expect(leadItem).toHaveAttribute('aria-disabled', 'true');

        const moveItem = body.getByRole('menuitem', { name: 'Move to another supervisor' });
        await expect(moveItem).toHaveAttribute('aria-disabled', 'true');
    },
};

/** Walk: Sidebar close control calls onClose. */
export const TestSidebarClose = {
    name: 'Test: sidebar close calls onClose',
    tags: TEST,
    args: {
        onClose: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const sidebar = await canvas.findByRole('navigation', { name: 'Main' });
        // Close takes the count's place on hover and keyboard focus, so reach the tab first.
        const tab = within(sidebar).getByText('Ben Carter').closest('li');
        tab.querySelector('.plus-container-sidebar__row').focus();
        const closeBtn = within(sidebar).getByRole('button', { name: /Close Ben Carter/i });
        await userEvent.click(closeBtn);

        await expect(args.onClose).toHaveBeenCalledTimes(1);
    },
};

const PendingSaveHost = (props) => {
    const [profileStatus, setProfileStatus] = useState('editing');
    const [tutor, setTutor] = useState(BEN_CARTER_RECORD);
    return (
        <TutorRecordPage
            {...props}
            tutor={tutor}
            profileStatus={profileStatus}
            onSaveProfile={(values) => {
                props.onSaveProfile?.(values);
                setProfileStatus('saving');
                setTimeout(() => {
                    setTutor((prev) => ({ ...prev, ...values }));
                    setProfileStatus('saved');
                }, 300);
            }}
        />
    );
};

/** Walk: Typing while a save is pending keeps the text and keeps the form open. */
export const TestTypingWhileSavePending = {
    name: 'Test: typing while a save is pending keeps the text',
    tags: TEST,
    args: {
        onSaveProfile: fn(),
    },
    render: (args) => <PendingSaveHost {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const preferredNameInput = await canvas.findByLabelText('Preferred name');
        await userEvent.clear(preferredNameInput);
        await userEvent.type(preferredNameInput, 'Ben C.');

        const saveBtn = canvas.getByRole('button', { name: 'Save and update' });
        await userEvent.click(saveBtn);

        // While save is pending, user types additional text
        await userEvent.type(preferredNameInput, ' Jr.');

        // Wait for save to land (300ms in host)
        await new Promise((r) => setTimeout(r, 400));

        // The form stays open, unsaved, keeping the typed text
        await expect(canvas.getByLabelText('Preferred name')).toHaveValue('Ben C. Jr.');
        await expect(canvas.getByRole('button', { name: 'Save and update' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Edit' })).toBeNull();
    },
};

/** Walk: A blocked save moves focus to First name. */
export const TestBlockedSaveMovesFocusToFirstName = {
    name: 'Test: a blocked save moves focus to First name',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const editBtn = await canvas.findByRole('button', { name: 'Edit' });
        await userEvent.click(editBtn);

        const firstNameInput = await canvas.findByLabelText('First name');
        await userEvent.clear(firstNameInput);

        const saveBtn = canvas.getByRole('button', { name: 'Save and update' });
        await userEvent.click(saveBtn);

        // First name gets error message and focus moves to it
        await expect(canvas.getByText('Enter a first name')).toBeInTheDocument();
        await waitFor(() => {
            expect(firstNameInput).toHaveFocus();
        });
    },
};

/**
 * Every side of `element`'s focus ring that a box around it cuts off, with the box that cuts it.
 * In a box that scrolls, a side counts as cut when no amount of scrolling shows it: at 375 the
 * page keeps its own width and scrolls sideways, so a field is wider than the window.
 */
const cutSides = (element) => {
    const { outlineOffset, outlineWidth } = getComputedStyle(element);
    const reach = px(outlineOffset) + px(outlineWidth);
    const at = element.getBoundingClientRect();
    const slack = 0.5;
    const cuts = [];
    for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(box);
        const scrolls = [overflowX, overflowY].some((value) => value === 'auto' || value === 'scroll');
        const outer = box.getBoundingClientRect();
        const left = outer.left + box.clientLeft - (scrolls ? box.scrollLeft : 0);
        const top = outer.top + box.clientTop - (scrolls ? box.scrollTop : 0);
        const right = left + (scrolls ? box.scrollWidth : box.clientWidth);
        const bottom = top + (scrolls ? box.scrollHeight : box.clientHeight);
        const name = box.className || Object.keys(box.dataset)[0];
        if (overflowX !== 'visible') {
            if (at.left - reach < left - slack) cuts.push(`left by ${name}`);
            if (at.right + reach > right + slack) cuts.push(`right by ${name}`);
        }
        if (overflowY !== 'visible') {
            if (at.top - reach < top - slack) cuts.push(`top by ${name}`);
            if (at.bottom + reach > bottom + slack) cuts.push(`bottom by ${name}`);
        }
        // Past a box that scrolls, only that box's own edge matters.
        if (scrolls) break;
    }
    return cuts;
};

/** Where the views and every field and button in them sit. */
const places = (stage) => [stage, ...stage.querySelectorAll('input, button, h2')].map((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return [x, y, width, height].map(Math.round).join(' ');
});

const fieldRingAt = (width, height) => ({
    tags: TEST,
    args: { profileStatus: 'editing' },
    // The page on its own, so it's as wide as the window.
    parameters: { browserFrame: 'none' },
    play: async ({ canvasElement }) => {
        // jsdom lays nothing out, and plain Storybook has no runner to set the width or press a key.
        if (navigator.userAgent.includes('jsdom') || !inTestRunner()) return;
        await withTestViewport(width, height, async () => {
            const canvas = within(canvasElement);
            const firstName = await canvas.findByLabelText('First name');
            const field = firstName.closest('.plus-field'); // the box that draws the ring
            const stage = canvasElement.querySelector('[data-slide-views]');
            // A docked Sidebar slides away at the new width, and the page widens as it goes.
            await settleAnimations(stage.closest('.plus-frame'));

            // By keyboard: from the field after it, back to First name.
            canvas.getByLabelText('Last name').focus();
            await pressKey('Shift+Tab');
            await expect(firstName).toHaveFocus();
            await expect(firstName.matches(':focus-visible'), 'First name is keyboard-focused').toBe(true);
            await waitFor(() => {
                const ring = getComputedStyle(field);
                expect(ring.outlineStyle, 'First name shows its ring').toBe('solid');
                expect(px(ring.outlineOffset) + px(ring.outlineWidth), 'the ring reaches 4 past the field').toBe(4);
            });
            await expect(cutSides(field), 'no box cuts the ring').toEqual([]);

            // Open or clipped, the views and the fields sit in the same place.
            const open = places(stage);
            stage.style.overflow = 'hidden';
            await expect(places(stage), 'leaving the ring room moves nothing').toEqual(open);
            stage.style.removeProperty('overflow');

            // While a view slides, nothing shows past the edge.
            // Measured in the page, with the scrollbar's room held: a shorter view would otherwise
            // drop the scrollbar, widen the page and rewrap the lines above the views.
            const surface = canvasElement.querySelector('.plus-frame__surface');
            surface.style.scrollbarGutter = 'stable';
            const spot = () => [stage.offsetLeft, stage.offsetTop, stage.offsetWidth];
            const before = spot();
            const phases = [];
            const watch = new MutationObserver(() => {
                const { overflowX, overflowY } = getComputedStyle(stage);
                phases.push(`${stage.dataset.viewPhase} ${overflowX} ${overflowY}`);
            });
            watch.observe(stage, { attributes: true, attributeFilter: ['data-view-phase'] });
            await userEvent.click(canvas.getByRole('tab', { name: 'Status' }));
            await waitFor(() => expect(phases.length, 'the view slid, then settled').toBe(2), { timeout: 5000 });
            watch.disconnect();
            await expect(phases, 'clipped while it slides, open once it settles').toEqual(['sliding clip clip', 'settled visible visible']);
            await expect(spot(), 'the views stay in place').toEqual(before);
            surface.style.removeProperty('scrollbar-gutter');
        });
    },
});

/** Walk: a field focused by keyboard keeps all four sides of its ring, and a sliding view still stops at the edge. */
export const TestFieldRingIsWhole = {
    name: 'Test: a focused field keeps its whole ring at 1440',
    ...fieldRingAt(1440, 900),
};

/** Walk: the same at 375 wide. */
export const TestFieldRingIsWholeNarrow = {
    name: 'Test: a focused field keeps its whole ring at 375',
    ...fieldRingAt(375, 812),
};

const errorFieldRingAt = (width, height) => ({
    tags: TEST,
    args: { profileStatus: 'editing' },
    parameters: { browserFrame: 'none' },
    play: async ({ canvasElement }) => {
        if (navigator.userAgent.includes('jsdom') || !inTestRunner()) return;
        await withTestViewport(width, height, async () => {
            const canvas = within(canvasElement);
            const firstName = await canvas.findByLabelText('First name');
            await userEvent.clear(firstName);
            const saveBtn = canvas.getByRole('button', { name: 'Save and update' });
            await userEvent.click(saveBtn);
            await expect(canvas.getByText('Enter a first name')).toBeInTheDocument();
            await waitFor(() => {
                expect(firstName).toHaveFocus();
            });
            const field = firstName.closest('.plus-field');
            await waitFor(() => {
                const ring = getComputedStyle(field);
                expect(ring.outlineStyle, 'First name shows its error ring').toBe('solid');
                expect(px(ring.outlineOffset) + px(ring.outlineWidth), 'the ring reaches 4 past the field').toBe(4);
            });
            for (const mode of ['light', 'dark']) {
                applyColorModes(mode, 'no-preference');
                await expect(cutSides(field), `no box cuts the error ring in ${mode}`).toEqual([]);
            }
            applyColorModes('light', 'no-preference');
        });
    },
});

/** Walk: a field with an error keeps all four sides of its focus ring at 1440. */
export const TestErrorFieldRingIsWhole = {
    name: 'Test: a focused error field keeps its whole ring at 1440',
    ...errorFieldRingAt(1440, 900),
};

/** Walk: the same at 375 wide. */
export const TestErrorFieldRingIsWholeNarrow = {
    name: 'Test: a focused error field keeps its whole ring at 375',
    ...errorFieldRingAt(375, 812),
};
