import React from 'react';
import { composeStories } from '@storybook/react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { MotionPreferenceContext } from '@/lib/motionPreference';
import { TUTOR } from '../toolkit/fixtures.js';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_LESSONS,
} from '../training/lessons/fixtures.js';
import { JOURNEY_LESSON_CONTENT } from '../training/lessons/lessonFixtures.js';
import AppFlow from '../app/AppFlow.jsx';
import * as stories from './Home.stories.jsx';

/**
 * Flows › Home › Tutor on jsdom: the page opens on its own, and every
 * story in `Home.stories.jsx` that has a play (a drawn board or a drawn
 * interaction) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Home › Tutor', () => {
    it('opens on its own', async () => {
        render(<composed.Tutor />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 30000);
    }

    describe('AppFlow drill and climb transitions from Home', () => {
        it('drills into reflection form from Home and climbs back with focus on opener button', async () => {
            const user = userEvent.setup();
            const { container } = render(
                <MotionPreferenceContext.Provider value={true}>
                    <AppFlow
                        role="tutor"
                        initialSignedIn={true}
                        initialArea="home"
                        account={TUTOR}
                        lessons={JOURNEY_LESSONS}
                        assigned={JOURNEY_ASSIGNED}
                        lessonContent={JOURNEY_LESSON_CONTENT}
                    />
                </MotionPreferenceContext.Provider>
            );

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

            // Find opener row for Tuesday's reflection
            const reflectionRow = container.querySelector('[data-drill-row="reflection-tuesday"]');
            expect(reflectionRow).not.toBeNull();
            const writeBtn = within(reflectionRow).getByRole('button', { name: 'Write reflection' });

            // Drill into reflection form
            await user.click(writeBtn);

            // Wait for drilled form
            const formHeading = await screen.findByRole('heading', { level: 1, name: 'Session information' });
            expect(formHeading).toBeInTheDocument();

            // Save and exit climbs back
            const saveAndExit = await screen.findByText('Save and exit');
            await user.click(saveAndExit);

            // Back on Home with focus on opener button
            await waitFor(() => {
                expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            });
            const restoredRow = container.querySelector('[data-drill-row="reflection-tuesday"]');
            const restoredBtn = within(restoredRow).getByRole('button', { name: 'Write reflection' });
            await waitFor(() => {
                expect(restoredBtn).toHaveFocus();
            });
        }, 30000);

        it('drills into lesson from Home and climbs back with focus on opener button', async () => {
            const user = userEvent.setup();
            const { container } = render(
                <MotionPreferenceContext.Provider value={true}>
                    <AppFlow
                        role="tutor"
                        initialSignedIn={true}
                        initialArea="home"
                        account={TUTOR}
                        lessons={JOURNEY_LESSONS}
                        assigned={JOURNEY_ASSIGNED}
                        lessonContent={JOURNEY_LESSON_CONTENT}
                    />
                </MotionPreferenceContext.Provider>
            );

            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

            // Find opener row for Certified Tutor
            const certRow = container.querySelector('[data-drill-row="certified-tutor-progress"]');
            expect(certRow).not.toBeNull();
            const startLessonBtn = within(certRow).getByRole('button', { name: 'Start lesson' });

            // Drill into lesson
            await user.click(startLessonBtn);

            // Wait for drilled lesson
            const lessonHeading = await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            expect(lessonHeading).toBeInTheDocument();

            // Save and exit climbs back
            const saveAndExit = await screen.findByText('Save and exit');
            await user.click(saveAndExit);

            // Back on Home with focus on opener button
            await waitFor(() => {
                expect(screen.getByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
            });
            const restoredRow = container.querySelector('[data-drill-row="certified-tutor-progress"]');
            const restoredBtn = within(restoredRow).getByRole('button', { name: 'Start lesson' });
            await waitFor(() => {
                expect(restoredBtn).toHaveFocus();
            });
        }, 30000);
    });
});
