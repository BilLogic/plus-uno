import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MotionPreferenceContext } from '@/lib/motionPreference';
import { TUTOR } from '../toolkit/fixtures.js';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_LESSONS,
} from '../training/lessons/fixtures.js';
import { DRAWN_ANSWER, JOURNEY_LESSON_CONTENT } from '../training/lessons/lessonFixtures.js';
import AppFlow from '../app/AppFlow.jsx';
import * as stories from '@/screens/home/home/Home.stories.jsx';

/**
 * Home screen, tutor and lead tutor states on jsdom: the page opens on its own, and every
 * story in `Home.stories.jsx` that has a play (a drawn board or a drawn
 * interaction) runs here as its own test.
 */
/** The supervisor's stories carry parameters.homeRole 'supervisor' in Home.stories.jsx and run in SupervisorHome.test.jsx. */
const isSupervisorStory = (key) => stories[key]?.parameters?.homeRole === 'supervisor';
const composed = composeStories(stories);

const origRemove = Node.prototype.removeChild;
Node.prototype.removeChild = function(child) {
    if (child && child.parentNode !== this) {
        return child;
    }
    return origRemove.call(this, child);
};

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Tutor.load();
    document.body.innerHTML = '';
});

describe('Home screen, tutor and lead tutor states', () => {
    it('opens on its own', async () => {
        render(<composed.Tutor />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play && !isSupervisorStory(key)) it(Story.storyName ?? key, async () => { await Story.run(); }, 30000);
    }

    it('loading shows headings, skeletons, no tabs', async () => {
        const { container } = render(<composed.TutorLoading />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        expect(screen.getByText('Thursday, Nov 19')).toBeInTheDocument();
        expect(screen.getByText('Loading Home…')).toBeInTheDocument();

        // Real section headings stay
        expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();

        // To do tabs are hidden until loaded
        expect(screen.queryByRole('tab', { name: /All/ })).toBeNull();
        expect(screen.queryByRole('tab', { name: /To do/ })).toBeNull();

        // Skeletons are drawn
        const skeletons = container.querySelectorAll('.plus-skeleton');
        expect(skeletons.length).toBeGreaterThan(0);
    }, 30000);

    it('failed sessions card shows board copy and Try again while other cards work; Try again loads the card', async () => {
        const user = userEvent.setup();
        const onRetry = vi.fn();
        render(<composed.TutorError onRetry={onRetry} />);

        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

        // Session card keeps frame and hugs warning with board copy
        const sessionCard = screen.getByTestId('next-session-card');
        const alert = within(sessionCard).getByRole('alert');
        expect(alert).toHaveClass('warning');
        expect(alert).not.toHaveClass('danger');
        expect(within(sessionCard).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();
        expect(within(sessionCard).getByText("Sessions didn't load.").tagName).toBe('STRONG');

        const retryBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
        expect(retryBtn).toBeInTheDocument();
        expect(retryBtn.querySelector('svg, .plus-icon')).toBeNull();

        // Other cards stay loaded and usable as drawn
        expect(screen.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /All/ })).toBeInTheDocument();
        expect(screen.getByTestId('students-card')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: '58 sessions tutored so far' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();

        // Try again asks the story's host, which loads the card
        await user.click(retryBtn);

        expect(await within(sessionCard).findByText('Next session')).toBeInTheDocument();
        expect(within(sessionCard).getByTestId('countdown')).toHaveTextContent('in 35 min');
        expect(within(sessionCard).getByRole('button', { name: 'Open session' })).toBeInTheDocument();
        expect(within(sessionCard).queryByRole('alert')).toBeNull();
        expect(onRetry).toHaveBeenCalledWith('sessions');
        // Try again took its own button away: focus lands on the card's primary action.
        await waitFor(() => expect(document.activeElement).toHaveAttribute('data-primary-action'));
    }, 30000);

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
        const startLessonBtn = within(certRow).getByRole('button', { name: 'Start lesson: Using Motivational Strategies' });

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
        const restoredBtn = within(restoredRow).getByRole('link');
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
        const startLessonBtn = within(certRow).getByRole('button', { name: 'Start lesson: Using Motivational Strategies' });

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
        const restoredBtn = within(restoredRow).getByRole('link');
        await waitFor(() => {
            expect(restoredBtn).toHaveFocus();
        });
    }, 30000);
});
