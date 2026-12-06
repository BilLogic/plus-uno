import React from 'react';
import { expect, fn, waitFor, within } from 'storybook/test';

import HomePage from './HomePage.jsx';
import { DEFAULT_NOW, HOME_SESSION_DEFAULT, TUTOR } from './fixtures.js';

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
        onBackToToday: fn(),
        onSelectSession: fn(),
    },
};

/**
 * HM-Tutor: The tutor Home screen.
 * Shows greeting "Good afternoon, Jordan", date "Thursday, Nov 19",
 * and the Today card (Next session in 35 min, Open session, day timeline, Next 5 days).
 */
export const Tutor = {
    name: 'Tutor',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        await expect(canvas.getByText('Thursday, Nov 19')).toBeInTheDocument();

        // Next session card
        await expect(canvas.getByText('Next session')).toBeInTheDocument();
        await expect(canvas.getByText('in 35 min')).toBeInTheDocument();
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
    },
};
