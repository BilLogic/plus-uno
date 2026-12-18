import NoShowFlow from '@/flows/toolkit/no-show/NoShowFlow.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as noShowStates from './NoShow.stories.jsx';
import {
    NO_SHOW_PARTS,
    NO_SHOW_PURPOSE,
    NO_SHOW_STATES_PREFIX,
} from './noShowScreen.js';

const NO_SHOW_FLOWS = flowsForScreen('Toolkit/Reflections/No-show');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16191:45087"
        name='No-show'
        area='Toolkit'
        purpose={NO_SHOW_PURPOSE}
        stories={noShowStates}
        defaultState='WholeFlow'
        parts={NO_SHOW_PARTS}
        flows={NO_SHOW_FLOWS}
        statesStoryPrefix={NO_SHOW_STATES_PREFIX}
    />
);

/**
 * Toolkit › No-show: the short form a tutor who was not marked present sends Sam R. in place of a reflection, then the sent confirmation.
 */
export default {
    title: 'Screens/Toolkit/Reflections/No-show',
    component: NoShowFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const NoShow = {
    tags: ['!dev'],
    name: 'No-show',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'No-show' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-no-show--whole-flow');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^Sent$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-no-show--sent');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of NO_SHOW_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
    },
};
