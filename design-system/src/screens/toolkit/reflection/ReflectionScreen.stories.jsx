import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionStates from './Reflection.stories.jsx';
import {
    REFLECTION_PARTS,
    REFLECTION_PURPOSE,
    REFLECTION_STATES_PREFIX,
} from './reflectionScreen.js';

const REFLECTION_FLOWS = flowsForScreen('Toolkit/Reflections/Detail');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16176:26224"
        name='Reflection'
        area='Toolkit'
        purpose={REFLECTION_PURPOSE}
        stories={reflectionStates}
        defaultState='WholeFlow'
        parts={REFLECTION_PARTS}
        flows={REFLECTION_FLOWS}
        statesStoryPrefix={REFLECTION_STATES_PREFIX}
    />
);

/**
 * Toolkit › Reflection: the tutor's three-step Reflect form for one past session (Session information, Students, Wrap-up), then the submitted confirmation.
 */
export default {
    title: 'Screens/Toolkit/Reflections/Detail',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const Reflection = {
    tags: ['!dev'],
    name: 'Reflection',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Reflection' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-detail--whole-flow');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^Add recording$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-detail--session-information');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of REFLECTION_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
    },
};
