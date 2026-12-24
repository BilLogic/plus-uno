import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AddTutorsModal from './AddTutorsModal.jsx';
import {
    CSV_INITIAL_ATTENTION_ROWS,
    CSV_INITIAL_SUMMARY,
    SAMPLE_DUPLICATE_TUTOR,
    SAMPLE_FAILED_TUTOR,
} from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('AddTutorsModal', () => {
    describe('Individual tutor tab', () => {
        it('renders modal with title "Add a new tutor", tabs, fields, and footer buttons', () => {
            render(<AddTutorsModal show onClose={vi.fn()} />);

            const dialog = screen.getByRole('dialog', { name: 'Add a new tutor' });
            expect(dialog).toBeInTheDocument();

            expect(screen.getByRole('heading', { name: 'Add a new tutor' })).toBeInTheDocument();

            // Close button (xmark)
            expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();

            // Tabs
            const tablist = screen.getByRole('tablist');
            expect(tablist).toBeInTheDocument();
            const indTab = within(tablist).getByRole('tab', { name: 'Individual tutor' });
            const multTab = within(tablist).getByRole('tab', { name: 'Multiple tutors' });
            expect(indTab).toHaveAttribute('aria-selected', 'true');
            expect(multTab).toHaveAttribute('aria-selected', 'false');

            // Fields
            expect(screen.getByRole('textbox', { name: 'First name' })).toHaveValue('');
            expect(screen.getByRole('textbox', { name: 'Last name' })).toHaveValue('');
            expect(screen.getByRole('combobox', { name: 'University' })).toHaveTextContent('Carnegie Mellon');

            const emailField = screen.getByRole('textbox', { name: 'PLUS account email' });
            expect(emailField).toHaveValue('');
            expect(emailField).toHaveAttribute('placeholder', 'name@example.edu');
            expect(screen.getByText("They'll get an email invite to log in with Google.")).toBeInTheDocument();

            const supervisorField = screen.getByRole('textbox', { name: 'Assigned supervisor' });
            expect(supervisorField).toHaveAttribute('readonly');
            expect(supervisorField).toHaveAttribute('placeholder', '—');
            expect(supervisorField).toHaveValue('');
            expect(screen.getByText('Set by the supervisor rule for the tutor’s university and last name.')).toBeInTheDocument();

            // Footer
            expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
            expect(within(dialog).getByRole('button', { name: 'Add tutor' })).toBeEnabled();
        });

        it('University Select turns off clear x with clearable={false}', () => {
            render(<AddTutorsModal show onClose={vi.fn()} />);
            const combobox = screen.getByRole('combobox', { name: 'University' });
            expect(combobox).toBeInTheDocument();
            // Verify there is no clear button for the select
            expect(screen.queryByRole('button', { name: /clear/i })).toBeNull();
        });

        it('assigns supervisor based on University and Last name rule', () => {
            render(<AddTutorsModal show onClose={vi.fn()} />);

            const lastNameInput = screen.getByRole('textbox', { name: 'Last name' });
            const supervisorField = screen.getByRole('textbox', { name: 'Assigned supervisor' });

            // Carnegie Mellon + A-K -> Sam Rivera
            fireEvent.change(lastNameInput, { target: { value: 'Chen' } });
            expect(supervisorField).toHaveValue('Sam Rivera · last names A to K');

            // Carnegie Mellon + L-Z -> Dana Morris
            fireEvent.change(lastNameInput, { target: { value: 'Whitlock' } });
            expect(supervisorField).toHaveValue('Dana Morris · last names L to Z');

            // Empty last name -> empty
            fireEvent.change(lastNameInput, { target: { value: '' } });
            expect(supervisorField).toHaveValue('');
        });

        it('marks every empty field on submit and reads the first one: focus is on it, and no message is announced as well', () => {
            render(<AddTutorsModal show onClose={vi.fn()} />);

            const addButton = screen.getByRole('button', { name: 'Add tutor' });
            fireEvent.click(addButton);

            const firstNameErr = screen.getByText('Enter a first name');
            expect(firstNameErr).toBeInTheDocument();

            const lastNameErr = screen.getByText('Enter a last name');
            expect(lastNameErr).toBeInTheDocument();

            const emailErr = screen.getByText('Enter an email');
            expect(emailErr).toBeInTheDocument();

            const firstNameInput = screen.getByRole('textbox', { name: 'First name' });
            expect(firstNameInput).toHaveAttribute('aria-invalid', 'true');
            expect(firstNameInput).toHaveFocus();
            expect(firstNameInput).toHaveAccessibleDescription('Enter a first name');
            expect(screen.queryByRole('alert')).toBeNull();
        });

        it('shows duplicate email error replacing caption with link to profile and calls onOpenTutor on click', () => {
            const onOpenTutor = vi.fn();
            render(
                <AddTutorsModal
                    show
                    onClose={vi.fn()}
                    initialValues={SAMPLE_DUPLICATE_TUTOR}
                    onOpenTutor={onOpenTutor}
                />
            );

            expect(screen.getByRole('textbox', { name: 'First name' })).toHaveValue('Marcus');
            expect(screen.getByRole('textbox', { name: 'Last name' })).toHaveValue('Chen');
            expect(screen.getByRole('textbox', { name: 'Assigned supervisor' })).toHaveValue('Sam Rivera · last names A to K');

            const emailInput = screen.getByRole('textbox', { name: 'PLUS account email' });
            expect(emailInput).toHaveValue('marcus.chen@example.edu');
            expect(emailInput).toHaveAttribute('aria-invalid', 'true');

            expect(screen.getByText(/Use a different email, or/)).toBeInTheDocument();
            const profileLink = screen.getByRole('link', { name: 'open Marcus Chen’s profile' });
            expect(profileLink).toHaveClass('plus-link');
            expect(screen.getByText(/Use a different email, or/)).toHaveTextContent(/^Use a different email, or open Marcus Chen’s profile\.$/);
            expect(screen.queryByText("They'll get an email invite to log in with Google.")).toBeNull();

            fireEvent.click(profileLink);
            expect(onOpenTutor).toHaveBeenCalledTimes(1);
            expect(onOpenTutor).toHaveBeenCalledWith(SAMPLE_DUPLICATE_TUTOR);
        });

        it('takes the profile link’s click on the Link itself: it opens the tutor and stays on the page', () => {
            const onOpenTutor = vi.fn();
            render(
                <AddTutorsModal
                    show
                    onClose={vi.fn()}
                    initialValues={SAMPLE_DUPLICATE_TUTOR}
                    onOpenTutor={onOpenTutor}
                />
            );

            const sentence = screen.getByText(/Use a different email, or/);
            const profileLink = screen.getByRole('link', { name: 'open Marcus Chen’s profile' });
            // No wrapper catches the click: the Link sits straight in the sentence.
            expect(profileLink.parentElement).toBe(sentence);

            // fireEvent returns false when the handler called preventDefault: the hash link does not navigate.
            expect(fireEvent.click(profileLink)).toBe(false);
            expect(onOpenTutor).toHaveBeenCalledTimes(1);
            expect(onOpenTutor).toHaveBeenCalledWith(SAMPLE_DUPLICATE_TUTOR);
        });

        it('renders failed add state with danger SectionMessage, kept entries, and "Try again" button', () => {
            render(
                <AddTutorsModal
                    show
                    onClose={vi.fn()}
                    defaultFailed
                    initialValues={SAMPLE_FAILED_TUTOR}
                />
            );

            // Danger SectionMessage
            const alert = screen.getByRole('alert');
            expect(within(alert).getByText('Tutor wasn’t added')).toBeInTheDocument();
            expect(within(alert).getByText('Your entries are kept. Check your connection, then Try again.')).toBeInTheDocument();

            // Kept entries
            expect(screen.getByRole('textbox', { name: 'First name' })).toHaveValue('Tessa');
            expect(screen.getByRole('textbox', { name: 'Last name' })).toHaveValue('Whitlock');
            expect(screen.getByRole('textbox', { name: 'PLUS account email' })).toHaveValue('tessa.whitlock@example.edu');
            expect(screen.getByRole('textbox', { name: 'Assigned supervisor' })).toHaveValue('Dana Morris · last names L to Z');

            // Button replaced by Try again
            expect(screen.queryByRole('button', { name: 'Add tutor' })).toBeNull();
            expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
        });

        it('starts focus on First name field when opened', async () => {
            render(<AddTutorsModal show onClose={vi.fn()} />);
            await waitFor(() => {
                expect(screen.getByRole('textbox', { name: 'First name' })).toHaveFocus();
            });
        });

        it('blocks submit and shows error when email lacks a domain or is invalid', () => {
            const onSuccess = vi.fn();
            render(
                <AddTutorsModal
                    show
                    onClose={vi.fn()}
                    onSuccess={onSuccess}
                    initialValues={{
                        firstName: 'Jane',
                        lastName: 'Doe',
                        email: 'janedoe',
                    }}
                />
            );

            const addButton = screen.getByRole('button', { name: 'Add tutor' });
            fireEvent.click(addButton);

            expect(screen.getByText('Add the domain, like @example.edu')).toBeInTheDocument();
            const emailInput = screen.getByRole('textbox', { name: 'PLUS account email' });
            expect(emailInput).toHaveAttribute('aria-invalid', 'true');
            expect(emailInput).toHaveFocus();
            expect(onSuccess).not.toHaveBeenCalled();
        });

        it('blocks submit and shows error when email is in takenEmails', () => {
            const onSuccess = vi.fn();
            render(
                <AddTutorsModal
                    show
                    onClose={vi.fn()}
                    onSuccess={onSuccess}
                    takenEmails={['other.tutor@example.edu']}
                    initialValues={{
                        firstName: 'Jane',
                        lastName: 'Doe',
                        email: 'other.tutor@example.edu',
                    }}
                />
            );

            const addButton = screen.getByRole('button', { name: 'Add tutor' });
            fireEvent.click(addButton);

            expect(screen.getByText(/Use a different email/)).toBeInTheDocument();
            const emailInput = screen.getByRole('textbox', { name: 'PLUS account email' });
            expect(emailInput).toHaveAttribute('aria-invalid', 'true');
            expect(emailInput).toHaveFocus();
            expect(onSuccess).not.toHaveBeenCalled();
        });

        it('calls onSuccess when adding a valid tutor', () => {
            const onSuccess = vi.fn();
            render(<AddTutorsModal show onClose={vi.fn()} onSuccess={onSuccess} />);

            fireEvent.change(screen.getByRole('textbox', { name: 'First name' }), { target: { value: 'Amelia' } });
            fireEvent.change(screen.getByRole('textbox', { name: 'Last name' }), { target: { value: 'Blue' } });
            fireEvent.change(screen.getByRole('textbox', { name: 'PLUS account email' }), { target: { value: 'amelia.blue@example.edu' } });

            fireEvent.click(screen.getByRole('button', { name: 'Add tutor' }));

            expect(onSuccess).toHaveBeenCalledTimes(1);
            expect(onSuccess).toHaveBeenCalledWith({
                firstName: 'Amelia',
                lastName: 'Blue',
                university: 'Carnegie Mellon',
                email: 'amelia.blue@example.edu',
                supervisor: 'Sam Rivera · last names A to K',
            });
        });

        it('calls onClose when "Not now" or Close button is clicked', () => {
            const onClose = vi.fn();
            render(<AddTutorsModal show onClose={onClose} />);

            fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
            expect(onClose).toHaveBeenCalledTimes(1);

            fireEvent.click(screen.getByRole('button', { name: 'Close' }));
            expect(onClose).toHaveBeenCalledTimes(2);
        });
    });

    describe('Multiple tutors tab', () => {
        it('shows step 1 template preview with Core static table and step 2 upload zone with Core FileUpload', () => {
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" />);

            expect(screen.getByRole('heading', { name: 'Get the template' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Download template' })).toBeInTheDocument();

            // Preview columns in Core StaticTable
            const preview = screen.getByLabelText('CSV template columns');
            expect(preview).toBeInTheDocument();
            expect(within(preview).getByText('first name')).toBeInTheDocument();
            expect(within(preview).getByText('Amelia')).toBeInTheDocument();
            expect(within(preview).getByText('last name')).toBeInTheDocument();
            expect(within(preview).getByText('Blue')).toBeInTheDocument();
            expect(within(preview).getByText('university')).toBeInTheDocument();
            expect(within(preview).getByText('Carnegie Mellon')).toBeInTheDocument();
            expect(within(preview).getByText('PLUS account email')).toBeInTheDocument();
            expect(within(preview).getByText('amelia.blue@example.edu')).toBeInTheDocument();

            // Step 2 upload zone
            expect(screen.getByRole('heading', { name: 'Upload your CSV' })).toBeInTheDocument();
            expect(screen.getByText('CSV file, up to 200 rows')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Choose file' })).toBeInTheDocument();

            // Import button rendered and disabled
            const importBtn = screen.getByRole('button', { name: 'Import tutors' });
            expect(importBtn).toBeInTheDocument();
            expect(importBtn).toBeDisabled();
        });

        it('disables primary button on upload and parsing steps, and enables on rows step', () => {
            const { unmount } = render(
                <AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="upload" />
            );
            expect(screen.getByRole('button', { name: 'Import tutors' })).toBeDisabled();
            unmount();

            render(
                <AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="parsing" />
            );
            expect(screen.getByRole('button', { name: 'Import tutors' })).toBeDisabled();
            cleanup();

            render(
                <AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="rows" />
            );
            expect(screen.getByRole('button', { name: 'Import 21 tutors' })).toBeEnabled();
        });

        it('raises a Flag when clicking "Download template"', () => {
            const onDownloadTemplate = vi.fn();
            const onFlag = vi.fn();
            render(
                <AddTutorsModal
                    show
                    onClose={vi.fn()}
                    defaultActiveTab="multiple"
                    onDownloadTemplate={onDownloadTemplate}
                    onFlag={onFlag}
                />
            );

            const downloadBtn = screen.getByRole('button', { name: 'Download template' });
            fireEvent.click(downloadBtn);

            expect(onDownloadTemplate).toHaveBeenCalledTimes(1);
            expect(onFlag).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ title: 'Downloaded CSV template', description: 'plus-tutors-template.csv' }));
        });

        it('renders reading the file (parsing) state with progress bar and percent', () => {
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="parsing" />);

            expect(screen.getByText('fall-2026-tutors.csv')).toBeInTheDocument();
            expect(screen.getByText('68%')).toBeInTheDocument();
            expect(screen.getByRole('progressbar', { name: 'Checking 24 rows' })).toHaveAttribute('aria-valuenow', '68');
            expect(screen.getByText('Checking 24 rows against universities and current tutors…')).toBeInTheDocument();

            const importBtn = screen.getByRole('button', { name: 'Import tutors' });
            expect(importBtn).toBeInTheDocument();
            expect(importBtn).toBeDisabled();
        });

        it('simulates parsing then transitions to rows when a file is selected', async () => {
            vi.useFakeTimers();
            try {
                render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="upload" />);

                const fileInput = document.querySelector('input[type="file"]');
                const mockFile = new File(['mock'], 'fall-2026-tutors.csv', { type: 'text/csv' });
                fireEvent.change(fileInput, { target: { files: [mockFile] } });

                // Transitioned to parsing
                expect(screen.getByText('fall-2026-tutors.csv')).toBeInTheDocument();
                expect(screen.getByText('68%')).toBeInTheDocument();

                // Advance timer to finish simulated parsing
                act(() => {
                    vi.advanceTimersByTime(200);
                });

                // Transitioned to rows
                expect(screen.getByText('3 rows need attention')).toBeInTheDocument();
                expect(screen.getByText('21 tutors ready to import')).toBeInTheDocument();
            } finally {
                vi.useRealTimers();
            }
        });

        it('renders rows need attention review state with warning message, table, ready summary, and enabled Import button', () => {
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="rows" />);

            // File row
            expect(screen.getByText(/fall-2026-new-tutors.csv/)).toBeInTheDocument();
            expect(screen.getByText(/24 rows/)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Use a different file' })).toBeInTheDocument();

            // Warning SectionMessage
            expect(screen.getByText('3 rows need attention')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Download 3 rows' })).toBeInTheDocument();

            // Table headers and attention rows
            expect(screen.getByRole('table')).toBeInTheDocument();
            expect(screen.getByRole('columnheader', { name: 'Tutor' })).toBeInTheDocument();
            expect(screen.getByRole('columnheader', { name: 'Issue' })).toBeInTheDocument();

            // Row 1: Leah Park
            expect(screen.getByText('Leah Park')).toBeInTheDocument();
            expect(screen.getByText('Already a tutor since Sep 14')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Skip duplicate' })).toBeInTheDocument();

            // Row 2: Jae Min Cho
            expect(screen.getByText('Jae Min Cho')).toBeInTheDocument();
            expect(screen.getByText('Add the domain, like @example.edu')).toBeInTheDocument();
            const jaeMinInput = screen.getByRole('textbox', { name: 'Email for Jae Min Cho' });
            expect(jaeMinInput).toHaveValue('jae.cho@example');

            // Row 3: Sofia Reyes
            expect(screen.getByText('Sofia Reyes')).toBeInTheDocument();
            expect(screen.getByText('University “Carnegie Melon” isn’t one we know')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Use Carnegie Mellon' })).toBeInTheDocument();

            // Success summary
            expect(screen.getByText(/21 tutors ready to import/)).toBeInTheDocument();
            expect(screen.getByText(/12 Carnegie Mellon, 6 Pitt, 3 Duquesne/)).toBeInTheDocument();

            // Caption under ready message
            expect(screen.getByText(CSV_INITIAL_SUMMARY.supervisorNotice)).toBeInTheDocument();

            // Footer button
            const importBtn = screen.getByRole('button', { name: 'Import 21 tutors' });
            expect(importBtn).toBeEnabled();
        });

        it('raises a Flag when downloading attention rows', () => {
            const onFlag = vi.fn();
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="rows" onFlag={onFlag} />);

            const downloadBtn = screen.getByRole('button', { name: 'Download 3 rows' });
            fireEvent.click(downloadBtn);

            expect(onFlag).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ title: 'Downloaded 3 rows that need attention', description: 'fall-2026-tutors-errors.csv' }));
        });

        it('updates counts when skipping duplicate row', () => {
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="rows" />);

            const skipBtn = screen.getByRole('button', { name: 'Skip duplicate' });
            fireEvent.click(skipBtn);

            // Attention count drops from 3 to 2
            expect(screen.getByText('2 rows need attention')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Download 2 rows' })).toBeInTheDocument();
            expect(screen.queryByText('Leah Park')).toBeNull();

            // Ready count remains 21
            expect(screen.getByRole('button', { name: 'Import 21 tutors' })).toBeInTheDocument();
        });

        it('updates counts and moves tutor to ready when fixing email in place', () => {
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="rows" />);

            const jaeMinInput = screen.getByRole('textbox', { name: 'Email for Jae Min Cho' });
            fireEvent.change(jaeMinInput, { target: { value: 'jae.cho@example.edu' } });
            fireEvent.keyDown(jaeMinInput, { key: 'Enter', code: 'Enter' });

            // Attention count drops to 2
            expect(screen.getByText('2 rows need attention')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Download 2 rows' })).toBeInTheDocument();
            expect(screen.queryByRole('textbox', { name: 'Email for Jae Min Cho' })).toBeNull();

            // Ready count increases to 22 (CMU count becomes 13)
            expect(screen.getByText(/22 tutors ready to import/)).toBeInTheDocument();
            expect(screen.getByText(/13 Carnegie Mellon, 6 Pitt, 3 Duquesne/)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Import 22 tutors' })).toBeInTheDocument();
        });

        it('updates counts and moves tutor to ready when clicking "Use Carnegie Mellon"', () => {
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="rows" />);

            const useCmuBtn = screen.getByRole('button', { name: 'Use Carnegie Mellon' });
            fireEvent.click(useCmuBtn);

            // Attention count drops to 2
            expect(screen.getByText('2 rows need attention')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Download 2 rows' })).toBeInTheDocument();
            expect(screen.queryByText('Sofia Reyes')).toBeNull();

            // Ready count increases to 22
            expect(screen.getByText(/22 tutors ready to import/)).toBeInTheDocument();
            expect(screen.getByText(/13 Carnegie Mellon, 6 Pitt, 3 Duquesne/)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Import 22 tutors' })).toBeInTheDocument();
        });

        it('resolving all attention rows updates attention warning and ready count to 23', () => {
            render(<AddTutorsModal show onClose={vi.fn()} defaultActiveTab="multiple" defaultStep="rows" />);

            // Fix Jae Min
            const jaeMinInput = screen.getByRole('textbox', { name: 'Email for Jae Min Cho' });
            fireEvent.change(jaeMinInput, { target: { value: 'jae.cho@example.edu' } });
            fireEvent.keyDown(jaeMinInput, { key: 'Enter', code: 'Enter' });

            // Fix Sofia
            fireEvent.click(screen.getByRole('button', { name: 'Use Carnegie Mellon' }));

            // Fix Leah (skip)
            fireEvent.click(screen.getByRole('button', { name: 'Skip duplicate' }));

            // Attention count is 0, warning SectionMessage disappears
            expect(screen.queryByText(/rows need attention/)).toBeNull();

            // Ready count is 23
            expect(screen.getByText(/23 tutors ready to import/)).toBeInTheDocument();
            expect(screen.getByText(/14 Carnegie Mellon, 6 Pitt, 3 Duquesne/)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Import 23 tutors' })).toBeInTheDocument();
        });

        it('calls onImport with ready and skipped counts when clicking Import button', () => {
            const onImport = vi.fn();
            render(<AddTutorsModal show onClose={vi.fn()} onImport={onImport} defaultActiveTab="multiple" defaultStep="rows" />);

            const importBtn = screen.getByRole('button', { name: 'Import 21 tutors' });
            fireEvent.click(importBtn);

            expect(onImport).toHaveBeenCalledTimes(1);
            expect(onImport).toHaveBeenCalledWith({
                type: 'multiple',
                addedCount: 21,
                skippedCount: 3,
            });
        });
    });
});
