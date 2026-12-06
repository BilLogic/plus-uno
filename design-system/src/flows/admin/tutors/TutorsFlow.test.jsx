import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TutorsFlow, { createRecordForTutor, FLOW_PATTERNS } from './TutorsFlow.jsx';
import {
    ALL_TUTORS,
    MY_TUTORS,
    SUPERVISOR_ACCOUNT,
} from './fixtures.js';
import * as stories from './TutorsFlow.stories.jsx';

const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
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
            const calebBtn = await screen.findByRole('button', { name: 'Caleb Fox' });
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
            await waitFor(() => {
                expect(screen.getByRole('button', { name: 'Caleb Fox' })).toHaveFocus();
            });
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
            const remindDevBtn = screen.getByRole('button', { name: 'Remind Dev Kapoor' });
            await user.click(remindDevBtn);

            expect(await screen.findByText('Reminder didn’t send')).toBeInTheDocument();
            expect(screen.getByText(/Nothing was sent to Dev Kapoor/)).toBeInTheDocument();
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

            const dialog = await screen.findByRole('dialog', { name: 'Remove Ben Carter from PLUS?' });
            expect(dialog).toBeInTheDocument();

            const confirmBtn = within(dialog).getByRole('button', { name: 'Remove tutor' });
            await user.click(confirmBtn);

            expect(await within(dialog).findByText('Ben Carter wasn’t removed')).toBeInTheDocument();
            expect(within(dialog).getByText(/Nothing changed\. Check your connection, then Try again\./)).toBeInTheDocument();
            expect(dialog).toBeInTheDocument();
        });

        it('shows the Remove Modal sentence starting "He leaves Tue 1:40 Lincoln and Fri 9:10 Roosevelt" when opening Ben in the journey', async () => {
            const user = userEvent.setup();
            render(
                <TutorsFlow
                    tutors={MY_TUTORS}
                    account={SUPERVISOR_ACCOUNT}
                />,
            );

            await screen.findByRole('heading', { level: 1, name: 'Tutors' });
            const benBtn = screen.getByRole('button', { name: 'Ben Carter' });
            await user.click(benBtn);

            await screen.findByRole('heading', { level: 1, name: 'Ben Carter' });

            const moreBtn = screen.getByRole('button', { name: /More actions/i });
            await user.click(moreBtn);

            const removeMenuItem = await screen.findByRole('menuitem', { name: 'Remove from PLUS' });
            await user.click(removeMenuItem);

            const dialog = await screen.findByRole('dialog', { name: 'Remove Ben Carter from PLUS?' });
            expect(dialog).toBeInTheDocument();

            expect(
                within(dialog).getByText(/^He leaves Tue 1:40 Lincoln and Fri 9:10 Roosevelt/),
            ).toBeInTheDocument();
            expect(
                within(dialog).getByText(
                    'He leaves Tue 1:40 Lincoln and Fri 9:10 Roosevelt; both seats go to fill-ins. His reflections and attendance stay in the record.',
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
