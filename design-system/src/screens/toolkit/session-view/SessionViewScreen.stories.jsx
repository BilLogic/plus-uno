import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as sessionViewStates from './SessionView.stories.jsx';
import {
    SESSION_VIEW_PARTS,
    SESSION_VIEW_PURPOSE,
    SESSION_VIEW_STATES_PREFIX,
} from './sessionViewScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        name="Session view"
        area="Toolkit"
        purpose={SESSION_VIEW_PURPOSE}
        stories={sessionViewStates}
        defaultState="WholeFlow"
        parts={SESSION_VIEW_PARTS}
        statesStoryPrefix={SESSION_VIEW_STATES_PREFIX}
    />
);

/**
 * Toolkit › Session view: the tutor's view of one session, from Get ready to Reflect.
 */
export default {
    title: 'Screens/Toolkit/Session view',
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
        const combobox = canvas.getByRole('combobox', { name: 'State' });
        await expect(combobox).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of SESSION_VIEW_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }

        const initialValue = combobox.value;
        const options = Array.from(combobox.querySelectorAll('option')).map((o) => o.value);
        const nextState = options.find((opt) => opt && opt !== initialValue);
        if (nextState) {
            await userEvent.selectOptions(combobox, nextState);
            await expect(combobox).toHaveValue(nextState);
        }
    },
};
