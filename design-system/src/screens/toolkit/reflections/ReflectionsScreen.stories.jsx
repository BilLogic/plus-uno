import ReflectionsPage from '@/flows/toolkit/reflections/ReflectionsPage.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionsStates from './Reflections.stories.jsx';
import {
    REFLECTIONS_PARTS,
    REFLECTIONS_PURPOSE,
    REFLECTIONS_STATES_PREFIX,
} from './reflectionsScreen.js';

const REFLECTIONS_FLOWS = flowsForScreen('Toolkit/Reflections/Overview');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16167:22235"
        name='Reflections'
        area='Toolkit'
        purpose={REFLECTIONS_PURPOSE}
        stories={reflectionsStates}
        defaultState='Owed'
        parts={REFLECTIONS_PARTS}
        flows={REFLECTIONS_FLOWS}
        statesStoryPrefix={REFLECTIONS_STATES_PREFIX}
    />
);

/**
 * Toolkit › Reflections: the tutor's own reflections on one page. Before the
 * first session it says when the first one is due and links to the Help Center.
 */
export default {
    title: 'Screens/Toolkit/Reflections/Overview',
    component: ReflectionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const Reflections = {
    tags: ['!dev'],
    name: 'Reflections',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-overview--owed');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^Submitted$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-overview--submitted');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of REFLECTIONS_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
    },
};
