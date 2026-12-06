import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { MotionPreferenceContext } from '@/lib/motionPreference';
import { TUTOR } from '../toolkit/fixtures.js';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_LESSONS,
} from '../training/lessons/fixtures.js';
import { DRAWN_ANSWER, JOURNEY_LESSON_CONTENT } from '../training/lessons/lessonFixtures.js';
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

    it('drills into lesson from Home and climbs back via Sidebar Back with focus on opener', async () => {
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
        expect(await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Inner sidebar shows Lessons back button
        const backBtn = await screen.findByRole('button', { name: 'Lessons' });
        expect(backBtn).toBeInTheDocument();

        // Click Sidebar Back
        await user.click(backBtn);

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

    it('drills into lesson from Home and climbs back via Finish with focus on opener', async () => {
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
                    defaultAnswer={DRAWN_ANSWER}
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
        expect(await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Next through to finish
        const next1 = await screen.findByRole('button', { name: 'Next' });
        await user.click(next1);
        const next2 = await screen.findByRole('button', { name: 'Next' });
        await user.click(next2);
        const finishBtn = await screen.findByRole('button', { name: 'Finish' });
        await user.click(finishBtn);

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
