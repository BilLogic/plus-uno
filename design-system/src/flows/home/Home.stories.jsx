import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { MotionPreferenceContext } from '@/lib/motionPreference';
import { TUTOR } from '../toolkit/fixtures.js';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_LESSONS,
} from '../training/lessons/fixtures.js';
import { JOURNEY_LESSON_CONTENT } from '../training/lessons/lessonFixtures.js';
import AppFlow from '../app/AppFlow.jsx';
import HomePage from './HomePage.jsx';
import { DEFAULT_NOW, HOME_SESSION_DEFAULT } from './fixtures.js';

/**
 * Flows › Home › Tutor: the tutor's landing page after logging in.
 * Shows the greeting and the Today card (next session countdown,
 * day timeline with Now, primary action, and Next 5 days).
 */
export default {
    title: 'Flows/Home/Tutor',
    component: HomePage,
    tags: ['!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_DEFAULT,
        account: TUTOR,
        lessonsLeft: 3,
        inboxCount: 3,
        onInbox: fn(),
        onOpenSession: fn(),
        onJoinZoom: fn(),
        onBackToSession: fn(),
        onSelectSession: fn(),
    },
};

/**
 * The tutor Home screen at rest.
 * Shows greeting, Next session card, Next 5 days, To do,
 * 6 students in your group, 58 sessions tutored so far, and Clips.
 */
export const Tutor = {
    name: 'Tutor',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Next session card
        await expect(canvas.getByText('Next session')).toBeInTheDocument();
        await expect(canvas.getByTestId('countdown')).toHaveTextContent('in 35 min');
        await expect(canvas.getByText('Lincoln Middle, Ms. Whitaker')).toBeInTheDocument();
        await expect(canvas.getByText('3:30 to 4:30')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Open session' })).toBeInTheDocument();

        // Timeline
        await expect(canvas.getByTestId('day-timeline')).toBeInTheDocument();
        await expect(canvas.getByTestId('now-marker')).toBeInTheDocument();
        await expect(canvas.getByText('8 am')).toBeInTheDocument();
        await expect(canvas.getByText('5 pm')).toBeInTheDocument();

        // Next 5 days
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        const todayTile = canvas.getByTestId('day-tile-today');
        await expect(todayTile).toBeInTheDocument();
        await expect(todayTile).toHaveTextContent('Thu 19');
        await expect(todayTile).toHaveTextContent('3:30');
        await expect(todayTile).toHaveTextContent('Today');

        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByText("Reflection for Tuesday's session")).toBeInTheDocument();
        await expect(canvas.getByText(/Certified Tutor · 18 of 27 lessons/)).toBeInTheDocument();

        // Students card
        const studentsCard = canvas.getByTestId('students-card');
        await expect(within(studentsCard).getByRole('heading', { level: 2, name: '6 students in your group' })).toBeInTheDocument();

        // Semester map
        await expect(canvas.getByRole('heading', { level: 2, name: '58 sessions tutored so far' })).toBeInTheDocument();

        // Clips
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();
    },
};

/**
 * The tutor Home loading state.
 * Real section headings stay, content is skeleton shaped as drawn,
 * and the To do tabs are hidden until loaded.
 */
export const TutorLoading = {
    name: 'Tutor loading',
    args: {
        status: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // Real page heading and date line stay
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Screen reader announcement
        await expect(canvas.getByText('Loading Home…')).toBeInTheDocument();

        // Real section headings stay
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();

        // To do tabs are hidden until loaded
        await expect(canvas.queryByRole('tab', { name: /All/ })).toBeNull();
        await expect(canvas.queryByRole('tab', { name: /To do/ })).toBeNull();
        await expect(canvas.queryByRole('tab', { name: /Done/ })).toBeNull();

        // Skeletons are drawn across cards
        const skeletons = canvasElement.querySelectorAll('.plus-skeleton');
        await expect(skeletons.length).toBeGreaterThan(0);
    },
};

/**
 * The tutor Home error state when sessions do not load.
 * The session card keeps its frame, hugs a warning message with the board's copy
 * and Try again (no icon), while every other card stays loaded and usable.
 */
export const TutorError = {
    name: 'Tutor error',
    args: {
        sessionsStatus: 'error',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // Real page heading and date line stay
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Next session card keeps its frame and hugs warning message
        const sessionCard = canvas.getByTestId('next-session-card');
        await expect(sessionCard).toBeInTheDocument();

        // Wait for warning message to settle
        await waitFor(async () => {
            const alert = within(sessionCard).getByRole('alert');
            await expect(alert).toBeInTheDocument();
            await expect(alert).toHaveClass('warning');
            await expect(alert).not.toHaveClass('danger');
        });
        await expect(within(sessionCard).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();
        await expect(within(sessionCard).getByText("Sessions didn't load.").tagName).toBe('STRONG');

        // Try again action with no icon
        const tryAgainBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
        await expect(tryAgainBtn).toBeInTheDocument();
        await expect(tryAgainBtn.querySelector('svg, .plus-icon')).toBeNull();

        // Other cards stay loaded and usable as drawn
        // Next 5 days
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next 5 days' })).toBeInTheDocument();
        await expect(canvas.getByText('As of 2:40')).toBeInTheDocument();
        const todayTile = canvas.getByTestId('day-tile-today');
        await expect(todayTile).toHaveTextContent('Thu 19');
        await expect(todayTile).toHaveTextContent('3:30');

        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: /All/ })).toBeInTheDocument();
        await expect(canvas.getByText("Reflection for Tuesday's session")).toBeInTheDocument();
        const writeReflectionBtn = canvas.getByRole('button', { name: 'Write reflection' });
        await expect(writeReflectionBtn).toHaveClass('plus-btn--primary');

        // Students card
        const studentsCard = canvas.getByTestId('students-card');
        await expect(within(studentsCard).getByRole('heading', { level: 2, name: '6 students in your group' })).toBeInTheDocument();

        // Semester map
        await expect(canvas.getByRole('heading', { level: 2, name: '58 sessions tutored so far' })).toBeInTheDocument();

        // Clips
        await expect(canvas.getByRole('heading', { level: 2, name: 'Clips' })).toBeInTheDocument();
    },
};

/**
 * Test story: Try again on a failed session card reloads the card in-memory.
 */
export const TestTryAgainLoadsCard = {
    name: 'Test › Try again loads the card',
    args: {
        sessionsStatus: 'error',
        onRetry: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        // Starts in error state
        const sessionCard = canvas.getByTestId('next-session-card');
        await expect(within(sessionCard).getByRole('alert')).toBeInTheDocument();
        await expect(within(sessionCard).getByText((_, el) => el?.textContent?.trim() === "Sessions didn't load. Your Zoom link is also in Slack.")).toBeInTheDocument();

        const retryBtn = within(sessionCard).getByRole('button', { name: 'Try again' });
        await expect(retryBtn).toBeInTheDocument();

        // Click Try again
        await userEvent.click(retryBtn);

        // Sessions card reloads: Next session, in 35 min, Open session are back
        await expect(await within(sessionCard).findByText('Next session')).toBeInTheDocument();
        await expect(within(sessionCard).getByTestId('countdown')).toHaveTextContent('in 35 min');
        await expect(within(sessionCard).getByRole('button', { name: 'Open session' })).toBeInTheDocument();
        await expect(within(sessionCard).queryByRole('alert')).toBeNull();

        // onRetry callback was called
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

/**
 * Test story: Write reflection drills from Home into the form, and climbing back
 * lands on Home with focus on the opener row's button.
 */
export const TestWriteReflectionClimbBack = {
    name: 'Test › Write reflection from Home climbs back with focus',
    render: () => (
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
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        expect(homeH1).toBeInTheDocument();

        // Find the "Write reflection" button on Tuesday's row
        const writeBtn = canvas.getByRole('button', { name: 'Write reflection' });
        await userEvent.click(writeBtn);

        // Drilled into reflection form: find heading Session information
        const formHeading = await canvas.findByRole('heading', { level: 1, name: 'Session information' });
        await waitFor(() => expect(formHeading).toBeInTheDocument(), { timeout: 10000 });

        // Climb back: click Save and exit
        const saveAndExitBtn = await canvas.findByText('Save and exit');
        await userEvent.click(saveAndExitBtn);

        // Restores Home and focuses opener button
        const returnedHomeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await waitFor(() => expect(returnedHomeH1).toBeInTheDocument(), { timeout: 10000 });
        const restoredBtn = canvas.getByRole('button', { name: 'Write reflection' });
        await waitFor(() => expect(restoredBtn).toHaveFocus(), { timeout: 10000 });
    },
};

/**
 * Test story: Start lesson on the Certified Tutor row drills into the lesson, and
 * climbing back lands on Home with focus on the opener row's button.
 */
export const TestStartLessonClimbBack = {
    name: 'Test › Start lesson from Home climbs back with focus',
    render: () => (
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
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const homeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        expect(homeH1).toBeInTheDocument();

        // Find the Certified Tutor row's Start lesson button
        const certRow = canvasElement.querySelector('[data-drill-row="certified-tutor-progress"]');
        expect(certRow).not.toBeNull();
        const startLessonBtn = within(certRow).getByRole('button', { name: 'Start lesson' });
        await userEvent.click(startLessonBtn);

        // Drilled into lesson: find heading "Using Motivational Strategies"
        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toBeInTheDocument(), { timeout: 10000 });

        // Climb back: click Save and exit
        const saveAndExitBtn = await canvas.findByText('Save and exit');
        await userEvent.click(saveAndExitBtn);

        // Restores Home and focuses opener button
        const returnedHomeH1 = await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
        await waitFor(() => expect(returnedHomeH1).toBeInTheDocument(), { timeout: 10000 });
        const restoredRow = canvasElement.querySelector('[data-drill-row="certified-tutor-progress"]');
        const restoredBtn = within(restoredRow).getByRole('button', { name: 'Start lesson' });
        await waitFor(() => expect(restoredBtn).toHaveFocus(), { timeout: 10000 });
    },
};
