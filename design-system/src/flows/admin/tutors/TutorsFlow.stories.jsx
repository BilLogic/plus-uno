import React from 'react';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';

import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';

import TutorsFlow from './TutorsFlow.jsx';
import { openTutorsModals } from './TutorsFlow.play.js';
import {
    MY_TUTORS,
    SUPERVISOR_ACCOUNT,
} from './fixtures.js';

const TEST = ['!dev'];

/**
 * Tutors journey tests: a supervisor finds a tutor in the Tutor list, opens
 * the Tutor record and comes back to the same list, reminds tutors who owe
 * reflections or recordings, exports the list, and adds tutors one at a time
 * or from a CSV. State lives in memory. Tagged !dev so the Storybook tests
 * run them and the sidebar leaves the page out.
 *
 * Board stories rest; only Test stories interact.
 */
export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Tutors journey',
    component: TutorsFlow,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    argTypes: {
        initialScreen: {
            control: 'select',
            options: ['list', 'record'],
            description: 'Screen to open first',
        },
        initialView: {
            control: 'select',
            options: ['my-tutors', 'all-tutors', 'onboarding'],
            description: 'Roster view',
        },
        saveProfileOutcome: {
            control: 'select',
            options: ['success', 'failure', 'fail-first'],
            description: 'Outcome when Save and update is clicked',
        },
        removeOutcome: {
            control: 'select',
            options: ['success', 'failure', 'fail-first'],
            description: 'Outcome when Remove tutor is confirmed',
        },
        remindOutcome: {
            control: 'select',
            options: ['sent', 'failed', 'fail-first'],
            description: 'Outcome when reminders are sent',
        },
    },
    args: {
        tutors: MY_TUTORS,
        account: SUPERVISOR_ACCOUNT,
        initialScreen: 'list',
        initialView: 'my-tutors',
        saveProfileOutcome: 'success',
        removeOutcome: 'success',
        remindOutcome: 'sent',
        onOpenTutor: fn(),
        onBackToList: fn(),
        onRemind: fn(),
        onRemindSelected: fn(),
        onExport: fn(),
        onSaveProfile: fn(),
        onRemoveTutor: fn(),
        onAddTutorsSuccess: fn(),
        onImportTutorsSuccess: fn(),
        onInbox: fn(),
    },
};

/**
 * Whole journey for interactive hand use.
 * Board stories rest; only Test stories interact.
 */
export const WholeFlow = {
    name: 'Whole flow',
    tags: TEST,
    render: (args) => {
        const key = [
            args.initialScreen,
            args.initialView,
            args.saveProfileOutcome,
            args.removeOutcome,
            args.remindOutcome,
        ].join(':');
        return <TutorsFlow key={key} {...args} />;
    },
};

/**
 * 1. Tutor list — walks roster filtering, view switching, Export both ways,
 * and opening a tutor record with focus returning to the opener row.
 */
export const TestTutorList = {
    name: 'Test: Tutor list',
    tags: TEST,
    args: {
        tutors: MY_TUTORS,
        account: SUPERVISOR_ACCOUNT,
        onOpenTutor: fn(),
        onBackToList: fn(),
        onExport: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const listH1 = await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        await expect(listH1).toBeInTheDocument();

        // 1. Search with no matches shows filtered-empty state, then Reset filters
        const searchInput = canvas.getByPlaceholderText('Search tutor name');
        await userEvent.type(searchInput, 'Nobody Matches');
        await expect(await canvas.findByText('No match in My tutors')).toBeInTheDocument();
        const resetSearchBtn = canvas.getByRole('button', { name: 'Reset filters' });
        await userEvent.click(resetSearchBtn);
        await expect(canvas.queryByText('No match in My tutors')).not.toBeInTheDocument();

        // 2. Filter with labeled button: Status -> Inactive, then reset
        const statusFilterBtn = canvas.getByRole('button', { name: 'Status: All' });
        await userEvent.click(statusFilterBtn);
        const inactiveOption = await body.findByRole('option', { name: 'Inactive' });
        await clickWhenPointable(inactiveOption);
        await expect(await canvas.findByRole('button', { name: 'Liam Brown' })).toBeInTheDocument();
        const resetFilterBtn = canvas.getByRole('button', { name: 'Reset filters' });
        await userEvent.click(resetFilterBtn);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Status: All' })).toBeInTheDocument();
        });

        // 3. Switch "View:" to Onboarding
        const viewBtn = canvas.getByRole('button', { name: 'View: My tutors' });
        await userEvent.click(viewBtn);
        const onboardingOption = await body.findByRole('option', { name: 'Onboarding' });
        await clickWhenPointable(onboardingOption);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'View: Onboarding' })).toBeInTheDocument();
        });
        await expect(await canvas.findByText('Onboarding steps')).toBeInTheDocument();

        // 4. Switch "View:" to All tutors
        const viewBtnOnboarding = canvas.getByRole('button', { name: 'View: Onboarding' });
        await userEvent.click(viewBtnOnboarding);
        const allTutorsOption = await body.findByRole('option', { name: 'All tutors' });
        await clickWhenPointable(allTutorsOption);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'View: All tutors' })).toBeInTheDocument();
        });
        await expect(await canvas.findByRole('button', { name: 'University: All' })).toBeInTheDocument();

        // 5. Switch back to My tutors
        const viewBtnAll = canvas.getByRole('button', { name: 'View: All tutors' });
        await userEvent.click(viewBtnAll);
        const myTutorsOption = await body.findByRole('option', { name: 'My tutors' });
        await clickWhenPointable(myTutorsOption);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'View: My tutors' })).toBeInTheDocument();
        });

        // 6. Export way 1: via "..." menu -> "Export this list", then Not now
        const moreBtn = canvas.getByRole('button', { name: 'More actions' });
        await userEvent.click(moreBtn);
        const exportMenuItem = await body.findByRole('menuitem', { name: 'Export this list' });
        await userEvent.click(exportMenuItem);
        const menuExportModal = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(menuExportModal).toBeInTheDocument();
        const notNowBtn = within(menuExportModal).getByRole('button', { name: 'Not now' });
        await userEvent.click(notNowBtn);
        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Export tutors' })).not.toBeInTheDocument();
        });

        // 7. Export way 2: select row by tutor name -> click Export -> assert onExport
        const devTutorLink = canvas.getByRole('button', { name: 'Dev Kapoor' });
        const devRow = devTutorLink.closest('tr');
        const devCheckbox = within(devRow).getByRole('checkbox');
        await userEvent.click(devCheckbox);

        const bulkExportBtn = canvas.getByRole('button', { name: 'Export' });
        await userEvent.click(bulkExportBtn);
        const bulkExportModal = await body.findByRole('dialog', { name: 'Export tutors' });
        await expect(bulkExportModal).toBeInTheDocument();
        const confirmExportBtn = within(bulkExportModal).getByRole('button', { name: 'Export' });
        await userEvent.click(confirmExportBtn);
        await expect(args.onExport).toHaveBeenCalled();
        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Export tutors' })).not.toBeInTheDocument();
        });

        // 8. Open tutor record by name, verify focus on h1, climb back out with focus returning to opener
        const main = canvas.getByRole('main');
        const nav = canvas.getByRole('navigation', { name: 'Main' });
        const benButton = within(main).getByRole('button', { name: 'Ben Carter' });
        await userEvent.click(benButton);
        await expect(args.onOpenTutor).toHaveBeenCalledWith('ben-carter');

        const recordH1 = await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
        await waitFor(() => expect(recordH1).toHaveFocus());

        // Session tab appears in Sidebar
        const sessionTab = within(nav).getByRole('button', { name: 'Ben Carter' });
        await expect(sessionTab).toBeInTheDocument();
        await expect(sessionTab).toHaveAttribute('aria-current', 'page');

        const breadcrumbBack = canvas.getByRole('link', { name: 'Tutors' });
        await userEvent.click(breadcrumbBack);

        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        const drillStage = canvasElement.querySelector('[data-drill-stage]');
        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
        await waitFor(() => expect(within(main).getByRole('button', { name: 'Ben Carter' })).toHaveFocus());
        await expect(args.onBackToList).toHaveBeenCalled();

        // Session tab remains under Tutors in Sidebar after climb back
        const persistentTab = within(nav).getByRole('button', { name: 'Ben Carter' });
        await expect(persistentTab).toBeInTheDocument();
        await expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');
    },
};

/**
 * 1b. Tutor list resting states: list load failure with Try again, and onboarding-empty view.
 */
export const TestTutorListStates = {
    name: 'Test: Tutor list (states)',
    tags: TEST,
    args: {
        tutors: MY_TUTORS.filter((t) => t.status !== 'Onboarding' && t.onboardingSteps >= 15),
        initialListStatus: 'error',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);

        // List load failure with Try again
        await expect(await canvas.findByText('Tutors didn’t load')).toBeInTheDocument();
        const tryAgainBtn = canvas.getByRole('button', { name: 'Try again' });
        await userEvent.click(tryAgainBtn);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument();

        // Onboarding empty state when nobody is onboarding
        const viewBtn = canvas.getByRole('button', { name: 'View: My tutors' });
        await userEvent.click(viewBtn);
        const onboardingOption = await body.findByRole('option', { name: 'Onboarding' });
        await clickWhenPointable(onboardingOption);
        await expect(await canvas.findByText('Nobody is onboarding')).toBeInTheDocument();
    },
};

/**
 * 2. Remind tutors who owe reflections or recordings — Missing filter, single and bulk remind
 * with failure first then Remind again. Rows picked strictly by tutor name.
 */
export const TestRemindTutors = {
    name: 'Test: Remind tutors who owe reflections or recordings',
    tags: TEST,
    args: {
        tutors: MY_TUTORS,
        account: SUPERVISOR_ACCOUNT,
        remindOutcome: 'fail-first',
        onRemind: fn(),
        onRemindSelected: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });

        // Missing filter: isolate tutors who owe
        const missingFilterBtn = canvas.getByRole('button', { name: 'Missing: All' });
        await userEvent.click(missingFilterBtn);
        const anyOption = await body.findByRole('option', { name: 'Any' });
        await clickWhenPointable(anyOption);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Missing: Any' })).toBeInTheDocument();
        });

        // Single remind: first fails, second succeeds
        const remindDevBtn = await canvas.findByRole('button', { name: 'Remind Dev Kapoor' });
        await userEvent.click(remindDevBtn);
        await expect(args.onRemind).toHaveBeenCalledWith('dev-kapoor');
        await expect(await canvas.findByText('Reminder didn’t send')).toBeInTheDocument();

        // Remind again
        await userEvent.click(canvas.getByRole('button', { name: 'Remind Dev Kapoor' }));
        await expect(await canvas.findByText('Reminder sent')).toBeInTheDocument();
        await expect(canvas.getByText('To Dev Kapoor in Slack')).toBeInTheDocument();

        // Reset filter
        const resetBtn = canvas.getByRole('button', { name: 'Reset filters' });
        await userEvent.click(resetBtn);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Missing: All' })).toBeInTheDocument();
        });

        // Bulk remind: pick rows by tutor name
        const devRow = canvas.getByRole('button', { name: 'Dev Kapoor' }).closest('tr');
        await userEvent.click(within(devRow).getByRole('checkbox'));
        const evanRow = canvas.getByRole('button', { name: 'Evan Brooks' }).closest('tr');
        await userEvent.click(within(evanRow).getByRole('checkbox'));

        // First bulk attempt fails
        const bulkRemindBtn = canvas.getByRole('button', { name: 'Remind, 2' });
        await userEvent.click(bulkRemindBtn);
        await expect(args.onRemindSelected).toHaveBeenCalled();
        await expect(await canvas.findByText('Reminder didn’t send')).toBeInTheDocument();
        await expect(canvas.getByText(/Nothing was sent to the 2 tutors/)).toBeInTheDocument();

        // Choose Remind again (succeeds)
        await userEvent.click(canvas.getByRole('button', { name: 'Remind, 2' }));
        await expect(await canvas.findByText('Reminder sent')).toBeInTheDocument();
        await expect(canvas.getByText('To 2 tutors in Slack')).toBeInTheDocument();
    },
};

/** Two tutors are picked and one of them is removed from PLUS: back on the list, only the other is still selected. */
export const TestRemovedTutorIsNotSelected = {
    name: 'Test: a removed tutor is no longer selected',
    tags: TEST,
    args: { onRemindSelected: fn(), onRemoveTutor: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        for (const name of ['Dev Kapoor', 'Marcus Chen']) {
            await userEvent.click(within((await canvas.findByRole('button', { name })).closest('tr')).getByRole('checkbox'));
        }
        await userEvent.click(canvas.getByRole('button', { name: 'Dev Kapoor' }));
        await canvas.findByRole('heading', { level: 1, name: 'Dev Kapoor' });
        await userEvent.click(await canvas.findByRole('button', { name: /More actions/i }));
        await clickWhenPointable(await body.findByRole('menuitem', { name: 'Remove from PLUS' }));
        const dialog = await body.findByRole('alertdialog', { name: 'Remove Dev Kapoor from PLUS?' });
        await userEvent.click(within(dialog).getByRole('button', { name: 'Remove tutor' }));
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });

        const bar = await canvas.findByRole('columnheader', { name: /selected/ });
        await expect(within(bar).getByText('1 selected')).toBeInTheDocument();
        await userEvent.click(within(bar).getByRole('button', { name: 'Remind, 1' }));
        await expect(args.onRemindSelected.mock.calls).toEqual([[['marcus-chen']]]);
    },
};

/**
 * 3. Tutor record — edit profile through failure to Saved; switch tabs; remove tutor
 * through failure to success with focus returning to list h1.
 */
export const TestTutorRecord = {
    name: 'Test: Tutor record',
    tags: TEST,
    args: {
        tutors: MY_TUTORS,
        account: SUPERVISOR_ACCOUNT,
        saveProfileOutcome: 'fail-first',
        removeOutcome: 'fail-first',
        onOpenTutor: fn(),
        onSaveProfile: fn(),
        onRemoveTutor: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });

        // Open Ben Carter
        const benBtn = canvas.getByRole('button', { name: 'Ben Carter' });
        await userEvent.click(benBtn);

        const recordH1 = await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
        await waitFor(() => expect(recordH1).toHaveFocus());

        // Edit Profile
        const editBtn = canvas.getByRole('button', { name: 'Edit' });
        await userEvent.click(editBtn);

        const preferredNameInput = canvas.getByLabelText('Preferred name');
        await userEvent.clear(preferredNameInput);
        await userEvent.type(preferredNameInput, 'Ben C.');

        // Save fails first attempt
        const saveBtn = canvas.getByRole('button', { name: 'Save and update' });
        await userEvent.click(saveBtn);
        const alert = await canvas.findByRole('alert');
        await expect(within(alert).getByText('Profile didn’t save')).toBeInTheDocument();

        // Try again succeeds
        const tryAgainBtn = canvas.getByRole('button', { name: 'Try again' });
        await userEvent.click(tryAgainBtn);
        await expect(await canvas.findByText('Profile saved')).toBeInTheDocument();
        await expect(canvas.getByText(/Preferred name is now/)).toBeInTheDocument();
        await expect(args.onSaveProfile).toHaveBeenCalledWith(expect.objectContaining({ preferredName: 'Ben C.' }));

        // Tabs: Status and Schedule
        const statusTab = canvas.getByRole('tab', { name: 'Status' });
        await userEvent.click(statusTab);
        await expect(canvas.getByText('Clearances')).toBeInTheDocument();

        const schedTab = canvas.getByRole('tab', { name: 'Schedule' });
        await userEvent.click(schedTab);
        await expect(canvas.getByText('Tue 1:40 PM')).toBeInTheDocument();

        // Remove from PLUS: More menu -> Remove from PLUS
        const moreBtn = await canvas.findByRole('button', { name: /More actions/i });
        await userEvent.click(moreBtn);

        const removeMenuItem = await body.findByRole('menuitem', { name: 'Remove from PLUS' });
        await waitFor(() => expect(window.getComputedStyle(removeMenuItem).pointerEvents).not.toBe('none'));
        await userEvent.click(removeMenuItem);

        const removeDialog = await body.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
        await expect(removeDialog).toBeInTheDocument();
        await expect(
            within(removeDialog).getByText(
                'He leaves Tue 1:40 PM Lincoln and Fri 9:10 AM Roosevelt; both seats go to fill-ins. His reflections and attendance stay in the record.',
            ),
        ).toBeInTheDocument();

        // First remove attempt fails
        const confirmRemoveBtn = within(removeDialog).getByRole('button', { name: 'Remove tutor' });
        await userEvent.click(confirmRemoveBtn);
        await expect(await within(removeDialog).findByText('Ben Carter wasn’t removed')).toBeInTheDocument();

        // Try again succeeds
        const retryRemoveBtn = within(removeDialog).getByRole('button', { name: 'Try again' });
        await userEvent.click(retryRemoveBtn);

        // Back on list: Ben Carter is removed, focus lands on list h1
        const listH1 = await canvas.findByRole('heading', { level: 1, name: 'Tutors' });
        await waitFor(() => expect(listH1).toHaveFocus());
        const drillStage = canvasElement.querySelector('[data-drill-stage]');
        await waitFor(() => expect(drillStage).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
        await expect(canvas.queryByRole('button', { name: 'Ben Carter' })).not.toBeInTheDocument();
        await expect(args.onRemoveTutor).toHaveBeenCalledWith('ben-carter');

        // A Flag says so, with no Undo: the Modal asked first.
        const removedFlag = within((await canvas.findByText('Removed Ben Carter')).closest('.plus-flag'));
        await expect(removedFlag.getByText('2 weekly seats go to fill-ins.')).toBeInTheDocument();
        await expect(removedFlag.queryByRole('button', { name: 'Undo' })).toBeNull();
        await userEvent.click(removedFlag.getByRole('button', { name: 'Dismiss flag' }));
        await waitFor(() => expect(canvas.queryByText('Removed Ben Carter')).toBeNull());
    },
};

/**
 * 3b. Tutor record resting states: record loading and couldn't load with Try again.
 */
export const TestTutorRecordStates = {
    name: 'Test: Tutor record (states)',
    tags: TEST,
    args: {
        tutors: MY_TUTORS,
        initialScreen: 'record',
        initialActiveTutorId: 'ben-carter',
        initialRecordLoadStatus: 'failed',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByText('Tutor record didn’t load')).toBeInTheDocument();
        const tryAgainBtn = canvas.getByRole('button', { name: 'Try again' });
        await userEvent.click(tryAgainBtn);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' })).toBeInTheDocument();
    },
};

/**
 * 4. Add tutors — duplicate email and add failed; single add resulting in Pending row;
 * multiple CSV upload with fixing or skipping an attention row before Import.
 */
export const TestAddTutors = {
    name: 'Test: Add tutors',
    tags: TEST,
    args: {
        tutors: MY_TUTORS,
        account: SUPERVISOR_ACCOUNT,
        defaultAddTutorsModal: { defaultFailed: true },
        onAddTutorsSuccess: fn(),
        onImportTutorsSuccess: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await canvas.findByRole('heading', { level: 1, name: 'Tutors' });

        // Open Add tutors modal (starts with failed message from defaultAddTutorsModal)
        const addTutorsBtn = canvas.getByRole('button', { name: 'Add tutors' });
        await userEvent.click(addTutorsBtn);

        const addModal = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(addModal).toBeInTheDocument();
        await expect(within(addModal).getByText(/Your entries are kept\. Check your connection, then Try again\./)).toBeInTheDocument();

        // 1. Try again clears failed message
        const tryAgainBtn = within(addModal).getByRole('button', { name: 'Try again' });
        await userEvent.click(tryAgainBtn);

        // 2. Duplicate email error
        await userEvent.type(within(addModal).getByRole('textbox', { name: 'First name' }), 'Marcus');
        await userEvent.type(within(addModal).getByRole('textbox', { name: 'Last name' }), 'Chen');
        await userEvent.type(within(addModal).getByRole('textbox', { name: 'PLUS account email' }), 'marcus.chen@example.edu');

        const submitAddBtn = within(addModal).getByRole('button', { name: 'Add tutor' });
        await userEvent.click(submitAddBtn);
        await expect(within(addModal).getByText(/Use a different email, or/)).toBeInTheDocument();
        await expect(within(addModal).getByRole('link', { name: /open Marcus Chen’s profile/i })).toBeInTheDocument();

        // 3. Fix email and submit successfully
        const emailInput = within(addModal).getByRole('textbox', { name: 'PLUS account email' });
        await userEvent.clear(emailInput);
        await userEvent.type(emailInput, 'alex.chen@example.edu');

        const firstNameInput = within(addModal).getByRole('textbox', { name: 'First name' });
        await userEvent.clear(firstNameInput);
        await userEvent.type(firstNameInput, 'Alex');

        await userEvent.click(within(addModal).getByRole('button', { name: 'Add tutor' }));

        // Modal closes, Pending row added
        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).not.toBeInTheDocument();
        });

        await expect(await canvas.findByText('Added Alex Chen')).toBeInTheDocument();
        const alexLink = canvas.getByRole('button', { name: 'Alex Chen' });
        const alexRow = alexLink.closest('tr');
        await expect(within(alexRow).getByText('Pending')).toBeInTheDocument();
        await expect(args.onAddTutorsSuccess).toHaveBeenCalled();

        // 4. Multiple tutors CSV import with fixing or skipping a row
        await userEvent.click(canvas.getByRole('button', { name: 'Add tutors' }));
        const importModal = await body.findByRole('dialog', { name: 'Add a new tutor' });
        await expect(importModal).toBeInTheDocument();

        const multipleTab = within(importModal).getByRole('tab', { name: 'Multiple tutors' });
        await userEvent.click(multipleTab);

        const fileInput = importModal.querySelector('input[type="file"]');
        fireEvent.change(fileInput, { target: { files: [new File(['name'], 'fall-2026-tutors.csv', { type: 'text/csv' })] } });

        // Wait for attention rows
        await expect(await within(importModal).findByText('3 rows need attention', {}, { timeout: 3000 })).toBeInTheDocument();

        // Skip duplicate row
        const skipBtn = within(importModal).getByRole('button', { name: 'Skip duplicate' });
        await userEvent.click(skipBtn);

        // Click Import
        const importBtn = within(importModal).getByRole('button', { name: 'Import 21 tutors' });
        await userEvent.click(importBtn);

        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Add a new tutor' })).not.toBeInTheDocument();
        });

        // Done flag appears with download skipped rows
        await expect(await canvas.findByText('21 tutors added, 3 rows skipped')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Download skipped rows' })).toBeInTheDocument();
        await expect(args.onImportTutorsSuccess).toHaveBeenCalled();
    },
};

/** Add tutors and Remove tutor cover the whole Frame and read whole in the window. */
export const TestModalsCoverTheFrame = {
    name: 'Test: Add tutors and Remove tutor cover the Frame',
    tags: TEST,
    play: ({ canvasElement }) => openTutorsModals(canvasElement),
};
