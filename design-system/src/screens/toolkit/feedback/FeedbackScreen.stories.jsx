import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as feedbackStates from './Feedback.stories.jsx';
import {
    FEEDBACK_PARTS,
    FEEDBACK_PURPOSE,
    FEEDBACK_STATES_PREFIX,
} from './feedbackScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        name='Feedback'
        area='Toolkit'
        purpose={FEEDBACK_PURPOSE}
        stories={feedbackStates}
        defaultState='Current'
        parts={FEEDBACK_PARTS}
        statesStoryPrefix={FEEDBACK_STATES_PREFIX}
    />
);

/**
 * Toolkit › Feedback: the tutor's two-week wrap.
 */
export default {
    title: 'Screens/Toolkit/Feedback',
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
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-feedback-states--current');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^An earlier period, from the period select$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-feedback-states--earlier');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of FEEDBACK_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
    },
};
