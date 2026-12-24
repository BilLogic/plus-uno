import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as feedbackStates from './Feedback.stories.jsx';
import {
    FEEDBACK_PARTS,
    FEEDBACK_PURPOSE,
    FEEDBACK_STATES_PREFIX,
} from './feedbackScreen.js';

const FEEDBACK_FLOWS = flowsForScreen('Toolkit/Feedback/Overview');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16197:33506"
        name='Feedback'
        area='Toolkit'
        purpose={FEEDBACK_PURPOSE}
        stories={feedbackStates}
        defaultState='Current'
        parts={FEEDBACK_PARTS}
        flows={FEEDBACK_FLOWS}
        statesStoryPrefix={FEEDBACK_STATES_PREFIX}
    />
);

/**
 * Toolkit › Feedback: the tutor's two-week wrap. The streak names on-time reflections and says "ended with" for an earlier period; Doing well has words, no bar, and the Sidebar's Feedback count goes down as AI items are rated.
 */
export default {
    title: 'Screens/Toolkit/Feedback/Overview',
    component: FeedbackPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const Feedback = {
    tags: ['!dev'],
    name: 'Feedback',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Feedback' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-feedback-overview--current');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^An earlier period, from the period select$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-feedback-overview--earlier');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const partsSection = canvasElement.querySelector('section[aria-labelledby="heading-parts"]');
        for (const part of FEEDBACK_PARTS) {
            await expect(within(partsSection).getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
        for (const flow of FEEDBACK_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
