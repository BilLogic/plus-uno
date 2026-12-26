import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from './SessionView.stories.jsx';
import {
    SESSION_VIEW_PARTS,
    SESSION_VIEW_PURPOSE,
    SESSION_VIEW_STATES_PREFIX,
} from './sessionViewScreen.js';

const SESSION_VIEW_FLOWS = flowsForScreen('Toolkit/Sessions/Detail');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16162:34124"
        name='Session view'
        area='Toolkit'
        purpose={SESSION_VIEW_PURPOSE}
        stories={sessionViewStates}
        defaultState='WholeFlow'
        parts={SESSION_VIEW_PARTS}
        flows={SESSION_VIEW_FLOWS}
        statesStoryPrefix={SESSION_VIEW_STATES_PREFIX}
    />
);

/**
 * Toolkit › Session view: the tutor's view of one session, from Get ready to Reflect.
 * A goal check-in covers the page while it is open, so it is safe to share with the student.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Detail',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const SessionView = {
    tags: ['!dev'],
    name: 'Session view',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Session view' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-sessions-detail--whole-flow');

        await userEvent.click(combobox);
        // With more than 50 states the picker asks for a few letters before it lists any.
        await userEvent.clear(combobox);
        await userEvent.type(combobox, 'Get ready');
        const option = await within(document.body).findByRole('option', { name: /^Get ready$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-sessions-detail--get-ready');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of SESSION_VIEW_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
    },
};
