import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AttendanceStrip from './AttendanceStrip.jsx';
import TutorsFlow, { createRecordForTutor, FLOW_PATTERNS } from './TutorsFlow.jsx';
import { clearOpenTabs, createOpenTabsStore, OpenTabsProvider } from '@/components';
import {
    ALL_TUTORS,
    DRAWN_TUTOR_RECORDS,
    MY_TUTORS,
    ONBOARDING_TUTORS,
    SUPERVISOR_ACCOUNT,
} from './fixtures.js';
import * as stories from './TutorsFlow.stories.jsx';

const composed = composeStories(stories);

beforeEach(() => {
    sessionStorage.clear();
    clearOpenTabs();
});

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    sessionStorage.clear();
    clearOpenTabs();
});

describe('Flows › Admin › Tutors journey (TutorsFlow)', () => {
    describe('Constants and exports', () => {
        it('exports FLOW_PATTERNS with valid pattern names', () => {
            expect(FLOW_PATTERNS).toEqual(['Common actions', 'Navigation']);
        });
    });

    describe('Record building (item 1)', () => {
        it('builds record only from tutor fixture data with supervisor and emails', () => {
            const tutorItem = MY_TUTORS.find((t) => t.name === 'Amelia Blue');
            expect(tutorItem).toBeDefined();

            const record = createRecordForTutor(tutorItem, SUPERVISOR_ACCOUNT);
            expect(record.id).toBe('amelia-blue');
            expect(record.name).toBe('Amelia Blue');
            expect(record.firstName).toBe('Amelia');
            expect(record.lastName).toBe('Blue');
            expect(record.preferredName).toBe('Amelia');
            expect(record.plusEmail).toBe('amelia.blue@example.edu');
            expect(record.slackEmail).toBe('ablue@example.edu');
            expect(record.university).toBe('Carnegie Mellon');
            expect(record.supervisor).toBe('Sam Rivera · last names A to K');
            expect(record.removeImpact).toContain('Amelia Blue leaves');
            expect(record.removeImpact).toContain('Reflections and attendance stay in the record.');
            expect(record.removeImpact).not.toMatch(/\b(He|She|His|Her)\b/);
        });

        it('says on every record how many were missed, which is excused and unexcused together', () => {
            const records = [...ALL_TUTORS, ...MY_TUTORS, ...ONBOARDING_TUTORS].map((tutor) => ({
                listed: tutor.unexcused,
                record: DRAWN_TUTOR_RECORDS[tutor.id] ?? createRecordForTutor(tutor, SUPERVISOR_ACCOUNT),
            }));
            expect(records.length).toBeGreaterThan(150);
            records.forEach(({ listed, record }) => {
                const count = (kind) => record.attendance.weeks.filter((week) => week === kind).length;
                const { unmount } = render(<AttendanceStrip weeks={record.attendance.weeks} />);
                const said = screen.getByRole('group').getAttribute('aria-label');
                unmount();
                const missed = Number(said.match(/(\d+) missed/)?.[1] ?? 0);
                expect(record.unexcusedThisTerm.count, `${record.name}: the record agrees with the list`).toBe(listed);
                expect(count('unexcused'), `${record.name}: ${said}, ${listed} unexcused`).toBe(listed);
                expect(count('excused') + count('unexcused'), `${record.name}: ${said}`).toBe(missed);
            });
        });

        it.each(['Diego Alvarez', 'Leo Adair', 'Gwen Dalton', 'Felix Hart'])('says %s missed one session, excused', (name) => {
            const record = createRecordForTutor(ALL_TUTORS.find((tutor) => tutor.name === name), SUPERVISOR_ACCOUNT);
            render(<AttendanceStrip weeks={record.attendance.weeks} />);
            expect(screen.getByRole('group')).toHaveAccessibleName('Attendance, last 10 weeks: 1 missed, excused');
            expect(record.unexcusedThisTerm.count).toBe(0);
        });

        it('never signs up more tutors than a session needs', () => {
            const rosterRecords = [...ALL_TUTORS, ...MY_TUTORS].map((t) => createRecordForTutor(t, SUPERVISOR_ACCOUNT));
            const slots = [...Object.values(DRAWN_TUTOR_RECORDS), ...rosterRecords].flatMap((record) => record.schedule);
            expect(slots.length).toBeGreaterThan(0);
            slots.forEach((slot) => expect(slot.signedUp).toBeLessThanOrEqual(slot.needed));
        });

        it('assigns Dana Morris supervisor for CMU tutors with surnames L to Z', () => {
            const zoeTutor = ALL_TUTORS.find((t) => t.surname === 'Lang');
            expect(zoeTutor).toBeDefined();
            const record = createRecordForTutor(zoeTutor, SUPERVISOR_ACCOUNT);
            expect(record.supervisor).toBe('Dana Morris · last names L to Z');
        });

        it('gives a tutor with none booked only the records sentence with no pronoun', () => {
            const liamBrown = MY_TUTORS.find((t) => t.name === 'Liam Brown');
            expect(liamBrown).toBeDefined();
            expect(liamBrown.nextSession).toBe('None booked');

            const record = createRecordForTutor(liamBrown, SUPERVISOR_ACCOUNT);
            expect(record.removeImpact).toBe('Reflections and attendance stay in the record.');
        });
    });

    describe('Unknown id handling', () => {
        it('displays Couldn’t load state when given an unknown tutor id instead of falling back to Ben Carter', async () => {
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                    initialScreen="record"
                    initialActiveTutorId="unknown-tutor-999"
                />,
            );

            expect(await screen.findByText('Tutor record didn’t load')).toBeInTheDocument();
            expect(screen.getByText('The record timed out. Nothing was changed.')).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 1, name: 'Ben Carter' })).not.toBeInTheDocument();
        });
    });

    describe('List state surviving (item 3)', () => {
        it('preserves view, filters, search, and page across drill into a record and climb out', async () => {
            const user = userEvent.setup();
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // 1. Switch view to Onboarding
            const viewBtn = screen.getByRole('button', { name: 'View: My tutors' });
            await user.click(viewBtn);
            const onboardingOption = await screen.findByRole('option', { name: 'Onboarding' });
            await user.click(onboardingOption);
            await waitFor(() => {
                expect(screen.getByRole('button', { name: 'View: Onboarding' })).toBeInTheDocument();
            });

            // 2. Open Caleb Fox record
            const calebBtn = await screen.findByRole('link', { name: 'Caleb Fox' });
            await user.click(calebBtn);

            // Record h1 rendered
            const recordH1 = await screen.findByRole('heading', { level: 1, name: 'Caleb Fox' });
            expect(recordH1).toBeInTheDocument();

            // 3. Return via breadcrumb link
            const breadcrumbBack = screen.getByRole('link', { name: 'Tutors' });
            await user.click(breadcrumbBack);

            // 4. View is still Onboarding and opener row has focus
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            expect(screen.getByRole('button', { name: 'View: Onboarding' })).toBeInTheDocument();
            const main = screen.getByRole('main');
            await waitFor(() => {
                expect(within(main).getByRole('link', { name: 'Caleb Fox' })).toHaveFocus();
            });

            // Session tab stays under Tutors in Sidebar
            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Caleb Fox' })).toBeInTheDocument();
        }, 30_000);
    });

    describe('Sidebar session tabs', { timeout: 20_000 }, () => {
        it('no opened tutor shows no tabs', async () => {
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const nav = screen.getByRole('navigation', { name: 'Main' });
            const tutorsBtn = within(nav).getByRole('button', { name: 'Tutors' });
            expect(tutorsBtn).toHaveAttribute('aria-current', 'page');
            expect(within(nav).queryByRole('button', { name: 'Ben Carter' })).not.toBeInTheDocument();
            expect(within(nav).queryByRole('button', { name: 'Amelia Blue' })).not.toBeInTheDocument();
            expect(within(nav).queryByRole('button', { name: 'Caleb Fox' })).not.toBeInTheDocument();
        });

        it('tab stays after climb back', async () => {
            const user = userEvent.setup();
            const onOpenTutor = vi.fn();
            const onBackToList = vi.fn();

            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                    onOpenTutor={onOpenTutor}
                    onBackToList={onBackToList}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Open Ben Carter
            const benRowBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benRowBtn);
            expect(onOpenTutor).toHaveBeenCalledWith('ben-carter');

            // On record: h1 is Ben Carter, sidebar tab for Ben Carter is active
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            const sessionTab = within(nav).getByRole('button', { name: 'Ben Carter' });
            expect(sessionTab).toBeInTheDocument();
            expect(sessionTab).toHaveAttribute('aria-current', 'page');

            // Climb back to list via breadcrumb
            const breadcrumbBack = screen.getByRole('link', { name: 'Tutors' });
            await user.click(breadcrumbBack);

            // List is displayed, focus returns to opener
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            expect(onBackToList).toHaveBeenCalled();

            // Session tab stays under Tutors in Sidebar, Tutors row is active
            const persistentTab = within(nav).getByRole('button', { name: 'Ben Carter' });
            expect(persistentTab).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');
        });

        it('select tab from list opens record', async () => {
            const user = userEvent.setup();

            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Open Ben Carter and climb back to list
            const benRowBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benRowBtn);
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const breadcrumbBack = screen.getByRole('link', { name: 'Tutors' });
            await user.click(breadcrumbBack);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Click the persistent session tab in Sidebar from the list
            const sessionTab = within(nav).getByRole('button', { name: 'Ben Carter' });
            await user.click(sessionTab);

            // Should drill into Ben Carter's record
            const recordH1 = await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            expect(recordH1).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toHaveAttribute('aria-current', 'page');
        });

        it('close tab on list stays on list', async () => {
            const user = userEvent.setup();

            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Open Ben Carter and climb back to list
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Session tab is present
            expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();

            // Close the session tab from the list
            const closeBtn = within(nav).getByRole('button', { name: 'Close Ben Carter' });
            await user.click(closeBtn);

            // Tab is removed from Sidebar
            expect(within(nav).queryByRole('button', { name: 'Ben Carter' })).not.toBeInTheDocument();
            // Stays on list
            expect(screen.getByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');
        });

        it('two opened tutors keep two tabs', async () => {
            const user = userEvent.setup();

            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // 1. Open Ben Carter, climb back
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // 2. Open Caleb Fox, climb back
            await user.click(within(main).getByRole('link', { name: 'Caleb Fox' }));
            await screen.findByRole('heading', { level: 1, name: 'Caleb Fox' });
            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Both tabs are present in Sidebar
            expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Caleb Fox' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');

            // Selecting Ben Carter opens Ben Carter's record
            await user.click(within(nav).getByRole('button', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toHaveAttribute('aria-current', 'page');

            // Selecting Caleb Fox tab from Ben's record opens Caleb Fox's record
            await user.click(within(nav).getByRole('button', { name: 'Caleb Fox' }));
            await screen.findByRole('heading', { level: 1, name: 'Caleb Fox' });
            expect(within(nav).getByRole('button', { name: 'Caleb Fox' })).toHaveAttribute('aria-current', 'page');
        });

        it('with a record open, selecting the Tutors row in the Sidebar returns to the list, keeps the tab, and calls onBackToList', async () => {
            const user = userEvent.setup();
            const onBackToList = vi.fn();

            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                    onBackToList={onBackToList}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Open Ben Carter
            const benRowBtn = within(main).getByRole('link', { name: 'Ben Carter' });
            await user.click(benRowBtn);
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Selecting the Tutors row in the Sidebar
            const tutorsSidebarBtn = within(nav).getByRole('button', { name: 'Tutors' });
            await user.click(tutorsSidebarBtn);

            // Returns to the list
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Keeps the tab
            const sessionTab = within(nav).getByRole('button', { name: 'Ben Carter' });
            expect(sessionTab).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');

            // Calls onBackToList
            expect(onBackToList).toHaveBeenCalledTimes(1);
        });

        it('takes an email a save gave a tutor, and frees the old one', async () => {
            const user = userEvent.setup();
            render(<TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const open = async (name) => {
                await user.click(within(screen.getByRole('main')).getByRole('link', { name }));
                await screen.findByRole('heading', { level: 1, name });
            };
            const saveEmail = async (email) => {
                await user.click(screen.getByRole('button', { name: 'Edit' }));
                await user.clear(screen.getByLabelText('PLUS email'));
                await user.type(screen.getByLabelText('PLUS email'), email);
                await user.click(screen.getByRole('button', { name: 'Save and update' }));
            };
            const back = async () => {
                await user.click(screen.getByRole('link', { name: 'Tutors' }));
                await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            };

            await open('Ben Carter');
            await saveEmail('new.address@example.edu');
            await back();
            await open('Caleb Fox');
            await saveEmail('new.address@example.edu');
            expect(screen.getByText('Use a different email')).toBeInTheDocument();

            // The old email was freed when Ben saved the new one; Caleb can now take it
            await user.clear(screen.getByLabelText('PLUS email'));
            await user.type(screen.getByLabelText('PLUS email'), 'ben.carter@example.edu');
            await user.click(screen.getByRole('button', { name: 'Save and update' }));
            expect(screen.queryByText('Use a different email')).toBeNull();
            expect(screen.getByText('Profile saved')).toBeInTheDocument();
        });

        it('switching to another tutor tab resets edit mode and profile saved', async () => {
            const user = userEvent.setup();

            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // 1. Open Ben Carter, climb back
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });
            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // 2. Open Caleb Fox
            await user.click(within(main).getByRole('link', { name: 'Caleb Fox' }));
            await screen.findByRole('heading', { level: 1, name: 'Caleb Fox' });

            // Start editing Caleb Fox
            await user.click(screen.getByRole('button', { name: 'Edit' }));
            expect(screen.getByRole('button', { name: 'Save and update' })).toBeInTheDocument();

            // Switch to Ben Carter via tab
            await user.click(within(nav).getByRole('button', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Ben Carter is in view mode, not edit mode
            expect(screen.queryByRole('button', { name: 'Save and update' })).toBeNull();
            expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();

            // Start editing Ben Carter, type something
            await user.click(screen.getByRole('button', { name: 'Edit' }));
            const preferredInput = screen.getByLabelText('Preferred name');
            await user.clear(preferredInput);
            await user.type(preferredInput, 'Benny');

            // Clicking Ben Carter tab again does not reset or discard edit
            await user.click(within(nav).getByRole('button', { name: 'Ben Carter' }));
            expect(screen.getByRole('button', { name: 'Save and update' })).toBeInTheDocument();
            expect(screen.getByLabelText('Preferred name')).toHaveValue('Benny');
        });

        it('two tutors with the same name have distinct records and actions on one do not hit the other', async () => {
            const user = userEvent.setup();
            const twoTutors = [
                {
                    id: 'alex-cmu',
                    name: 'Alex Chen',
                    surname: 'Chen',
                    firstName: 'Alex',
                    lastName: 'Chen',
                    preferredName: 'Alex',
                    university: 'Carnegie Mellon',
                    role: 'Tutor',
                    status: 'Active',
                    missing: '—',
                    unexcused: 0,
                    attendance: 100,
                    onboardingSteps: 15,
                    nextSession: 'None booked',
                    tutoringSince: 'Sep 14',
                    isMine: true,
                },
                {
                    id: 'alex-pitt',
                    name: 'Alex Chen',
                    surname: 'Chen',
                    firstName: 'Alex',
                    lastName: 'Chen',
                    preferredName: 'Alex',
                    university: 'Pitt',
                    role: 'Tutor',
                    status: 'Active',
                    missing: '—',
                    unexcused: 0,
                    attendance: 100,
                    onboardingSteps: 15,
                    nextSession: 'None booked',
                    tutoringSince: 'Sep 14',
                    isMine: true,
                },
            ];

            render(<TutorsFlow tutors={twoTutors} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            const rows = screen.getAllByRole('row').slice(1);
            expect(rows).toHaveLength(2);

            // Ticking one row does not tick the other
            const checkboxes = screen.getAllByRole('checkbox');
            // checkboxes[0] is select-all, checkboxes[1] is row 0, checkboxes[2] is row 1
            await user.click(checkboxes[1]);
            expect(checkboxes[1]).toBeChecked();
            expect(checkboxes[2]).not.toBeChecked();

            // Opening the second tutor (Pitt) opens Pitt's record
            const openButtons = screen.getAllByRole('link', { name: 'Alex Chen' });
            await user.click(openButtons[1]);
            await screen.findByRole('heading', { level: 1, name: 'Alex Chen' });
            expect(screen.getByText('Pitt')).toBeInTheDocument();

            // Removing the second tutor removes only the second tutor
            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            await user.click(moreBtn);
            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            await user.click(removeMenuItem);
            const dialog = await screen.findByRole('alertdialog', { name: 'Remove Alex Chen from PLUS?' });
            const confirmBtn = within(dialog).getByRole('button', { name: 'Remove tutor' });
            await user.click(confirmBtn);

            // Back on list, one Alex Chen remains (the Carnegie Mellon one)
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const remainingRows = screen.getAllByRole('row').slice(1);
            expect(remainingRows).toHaveLength(1);
        });

        it('adding a tutor with an existing name assigns a distinct id', async () => {
            const user = userEvent.setup();
            render(<TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Add tutor button
            await user.click(screen.getByRole('button', { name: 'Add tutors' }));
            const dialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });

            // Fill in the same name as Ben Carter
            const firstNameInput = within(dialog).getByLabelText('First name');
            const lastNameInput = within(dialog).getByLabelText('Last name');
            const emailInput = within(dialog).getByLabelText('PLUS account email');

            await user.type(firstNameInput, 'Ben');
            await user.type(lastNameInput, 'Carter');
            await user.type(emailInput, 'ben.carter.2@example.edu');

            await user.click(within(dialog).getByRole('button', { name: 'Add tutor' }));

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
            });

            // Both Ben Carters exist in the list
            const main = screen.getByRole('main');
            const benButtons = within(main).getAllByRole('link', { name: 'Ben Carter' });
            expect(benButtons).toHaveLength(2);
            const rowId = (link) => link.closest('[data-drill-row]').dataset.drillRow;
            expect(rowId(benButtons[0])).not.toBe(rowId(benButtons[1]));
        });

        it('open tutor tabs are kept after a reload', async () => {
            const user = userEvent.setup();
            const { unmount } = render(<TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Open Ben Carter
            const main = screen.getByRole('main');
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(nav).getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();

            // Simulate reload by unmounting and mounting fresh with a new store reading sessionStorage
            unmount();

            const reloadedStore = createOpenTabsStore();
            render(
                <OpenTabsProvider store={reloadedStore}>
                    <TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />
                </OpenTabsProvider>
            );
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            const reloadedNav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(reloadedNav).getByRole('button', { name: 'Ben Carter' })).toBeInTheDocument();
        });

        it('importing tutors actually adds them to the list', async () => {
            const user = userEvent.setup();
            const onImportTutorsSuccess = vi.fn();
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                    onImportTutorsSuccess={onImportTutorsSuccess}
                />,
            );
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Open Add tutors
            await user.click(screen.getByRole('button', { name: 'Add tutors' }));
            const dialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });

            // Switch to Multiple tutors tab
            const multipleTab = within(dialog).getByRole('tab', { name: 'Multiple tutors' });
            await user.click(multipleTab);

            // Upload CSV file
            const fileInput = dialog.querySelector('input[type="file"]');
            fireEvent.change(fileInput, { target: { files: [new File(['name'], 'fall-2026-tutors.csv', { type: 'text/csv' })] } });

            // Wait for attention rows
            await within(dialog).findByText('3 rows need attention');

            // Skip duplicate
            await user.click(within(dialog).getByRole('button', { name: 'Skip duplicate for Leah Park' }));

            // Import 21 tutors
            const importBtn = within(dialog).getByRole('button', { name: 'Import 21 tutors' });
            await user.click(importBtn);

            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
            });

            // Done flag appears
            expect(await screen.findByText('21 tutors added, 3 rows skipped')).toBeInTheDocument();
            expect(onImportTutorsSuccess).toHaveBeenCalled();

            // The table has more tutors now: 7 of the 21 imported tutors belong to Sam Rivera (my-tutors)
            // Aria Hernandez is one of the 7 new tutors for Sam Rivera and appears in the list
            // The list is by last name, so search rather than assume page 1
            const main = screen.getByRole('main');
            await user.type(within(main).getByRole('searchbox'), 'Aria Hernandez');
            expect(within(main).getByRole('link', { name: 'Aria Hernandez' })).toBeInTheDocument();
        });

        it('closing Add tutors keeps its entries without opening a confirm Modal', async () => {
            const user = userEvent.setup();
            render(<TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // 1. Open Add tutors
            await user.click(screen.getByRole('button', { name: 'Add tutors' }));
            const dialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });

            // Type values
            const firstNameInput = within(dialog).getByLabelText('First name');
            const lastNameInput = within(dialog).getByLabelText('Last name');
            const emailInput = within(dialog).getByLabelText('PLUS account email');

            await user.type(firstNameInput, 'Sam');
            await user.type(lastNameInput, 'Taylor');
            await user.type(emailInput, 'sam.taylor@example.edu');

            // Close via "Not now"
            const notNowBtn = within(dialog).getByRole('button', { name: 'Not now' });
            await user.click(notNowBtn);

            // Dialog is closed, never asks in a confirm Modal
            await waitFor(() => {
                expect(screen.queryByRole('dialog', { name: 'Add a new tutor' })).toBeNull();
            });
            expect(screen.queryByRole('alertdialog')).toBeNull();

            // Reopen Add tutors
            await user.click(screen.getByRole('button', { name: 'Add tutors' }));
            const reopenedDialog = await screen.findByRole('dialog', { name: 'Add a new tutor' });

            // Entries are kept
            expect(within(reopenedDialog).getByLabelText('First name')).toHaveValue('Sam');
            expect(within(reopenedDialog).getByLabelText('Last name')).toHaveValue('Taylor');
            expect(within(reopenedDialog).getByLabelText('PLUS account email')).toHaveValue('sam.taylor@example.edu');
        });

        it('closing a tab with unsaved edits asks in confirm Modal', async () => {
            const user = userEvent.setup();
            render(<TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Open Ben Carter
            const main = screen.getByRole('main');
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Start editing and type
            await user.click(screen.getByRole('button', { name: 'Edit' }));
            const preferredInput = screen.getByLabelText('Preferred name');
            await user.clear(preferredInput);
            await user.type(preferredInput, 'Benny');

            // Click close tab in sidebar
            const nav = screen.getByRole('navigation', { name: 'Main' });
            const closeTabBtn = within(nav).getByRole('button', { name: 'Close Ben Carter' });
            await user.click(closeTabBtn);

            // Confirm modal appears
            const dialog = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            expect(dialog).toBeInTheDocument();
            expect(within(dialog).getByText(/Your edits to Ben Carter’s record are not saved/)).toBeInTheDocument();

            // Clicking Back keeps tab and edits
            await user.click(within(dialog).getByRole('button', { name: 'Back' }));
            expect(screen.queryByRole('alertdialog', { name: 'Discard edits?' })).toBeNull();
            expect(screen.getByLabelText('Preferred name')).toHaveValue('Benny');

            // Closing tab and confirming Discard closes tab and returns to list
            await user.click(closeTabBtn);
            const dialogAgain = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            await user.click(within(dialogAgain).getByRole('button', { name: 'Discard' }));

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
        });

        it('switching to another tab with unsaved edits asks in confirm Modal', async () => {
            const user = userEvent.setup();
            render(<TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Open Caleb Fox, then back
            await user.click(within(main).getByRole('link', { name: 'Caleb Fox' }));
            await screen.findByRole('heading', { level: 1, name: 'Caleb Fox' });
            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Open Ben Carter
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Start editing and type
            await user.click(screen.getByRole('button', { name: 'Edit' }));
            const preferredInput = screen.getByLabelText('Preferred name');
            await user.clear(preferredInput);
            await user.type(preferredInput, 'Benny');

            // Try to switch to Caleb Fox tab
            await user.click(within(nav).getByRole('button', { name: 'Caleb Fox' }));

            // Confirm modal appears
            const dialog = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            expect(dialog).toBeInTheDocument();

            // Clicking Back keeps Ben Carter in edit mode
            await user.click(within(dialog).getByRole('button', { name: 'Back' }));
            expect(screen.queryByRole('alertdialog', { name: 'Discard edits?' })).toBeNull();
            expect(screen.getByLabelText('Preferred name')).toHaveValue('Benny');

            // Trying again and confirming Discard opens Caleb Fox
            await user.click(within(nav).getByRole('button', { name: 'Caleb Fox' }));
            const dialogAgain = await screen.findByRole('alertdialog', { name: 'Discard edits?' });
            await user.click(within(dialogAgain).getByRole('button', { name: 'Discard' }));

            await screen.findByRole('heading', { level: 1, name: 'Caleb Fox' });
        });

        it('closing an inactive tutor tab from the sidebar does not prompt to discard active record edits', async () => {
            const user = userEvent.setup();
            render(<TutorsFlow tutors={MY_TUTORS} account={SUPERVISOR_ACCOUNT} />);
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            const main = screen.getByRole('main');
            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Open Caleb Fox, creating a tab
            await user.click(within(main).getByRole('link', { name: 'Caleb Fox' }));
            await screen.findByRole('heading', { level: 1, name: 'Caleb Fox' });

            // Navigate back to Tutors list
            await user.click(screen.getByRole('link', { name: 'Tutors' }));
            await screen.findByRole('heading', { level: 1, name: 'Tutors' });

            // Open Ben Carter (Caleb Fox tab is still in sidebar as an inactive tab)
            await user.click(within(main).getByRole('link', { name: 'Ben Carter' }));
            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            // Start editing Ben Carter and type unsaved changes
            await user.click(screen.getByRole('button', { name: 'Edit' }));
            const preferredInput = screen.getByLabelText('Preferred name');
            await user.clear(preferredInput);
            await user.type(preferredInput, 'Benny');

            // Close Caleb Fox's tab from the sidebar
            const closeCalebBtn = within(nav).getByRole('button', { name: 'Close Caleb Fox' });
            await user.click(closeCalebBtn);

            // Should NOT open discard modal
            expect(screen.queryByRole('alertdialog', { name: 'Discard edits?' })).toBeNull();

            // Ben Carter is still active with edits intact
            expect(screen.getByRole('heading', { level: 1, name: 'Ben Carter' })).toBeInTheDocument();
            expect(screen.getByLabelText('Preferred name')).toHaveValue('Benny');

            // Caleb Fox tab is closed from sidebar
            expect(within(nav).queryByRole('button', { name: 'Close Caleb Fox' })).toBeNull();
        });
    });

    describe('Remind and remove failure handling', () => {
        it('shows danger Flag when remind fails', async () => {
            const user = userEvent.setup();
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                    remindOutcome="failed"
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const remindDevBtn = screen.getByRole('button', { name: 'Remind Hugo Baker' });
            await user.click(remindDevBtn);

            expect(await screen.findByText('Reminder didn’t send')).toBeInTheDocument();
            expect(screen.getByText(/Nothing was sent to Hugo Baker/)).toBeInTheDocument();
        });

        it('shows danger SectionMessage and stays open when remove confirmation fails', async () => {
            const user = userEvent.setup();
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                    initialScreen="record"
                    initialActiveTutorId="ben-carter"
                    removeOutcome="failed"
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            await user.click(moreBtn);

            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            await user.click(removeMenuItem);

            const dialog = await screen.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
            expect(dialog).toBeInTheDocument();

            const confirmBtn = within(dialog).getByRole('button', { name: 'Remove tutor' });
            await user.click(confirmBtn);

            expect(await within(dialog).findByText('Ben Carter wasn’t removed')).toBeInTheDocument();
            expect(within(dialog).getByText(/Nothing changed\. Check your connection, then Try again\./)).toBeInTheDocument();
            expect(dialog).toBeInTheDocument();
        });

        it('shows the Remove Modal sentence starting "He leaves Tue 1:40 PM Lincoln and Fri 9:10 AM Roosevelt" when opening Ben in the journey', async () => {
            const user = userEvent.setup();
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const benBtn = screen.getByRole('link', { name: 'Ben Carter' });
            await user.click(benBtn);

            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            await user.click(moreBtn);

            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            await user.click(removeMenuItem);

            const dialog = await screen.findByRole('alertdialog', { name: 'Remove Ben Carter from PLUS?' });
            expect(dialog).toBeInTheDocument();

            expect(
                within(dialog).getByText(/^He leaves Tue 1:40 PM Lincoln and Fri 9:10 AM Roosevelt/),
            ).toBeInTheDocument();
            expect(
                within(dialog).getByText(
                    'He leaves Tue 1:40 PM Lincoln and Fri 9:10 AM Roosevelt; both seats go to fill-ins. His reflections and attendance stay in the record.',
                ),
            ).toBeInTheDocument();
        });
    });

    describe('Story play loop', () => {
        for (const [name, Story] of Object.entries(composed)) {
            if (!Story.play) continue;
            it(`plays story: ${Story.storyName || name}`, async () => {
                const { container } = render(<Story />);
                await Story.play({ canvasElement: container, args: Story.args });
            }, 30_000);
        }
    });
});
