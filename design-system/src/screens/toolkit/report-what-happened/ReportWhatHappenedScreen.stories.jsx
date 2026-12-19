import ReportFlow from '@/flows/toolkit/report/ReportFlow.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reportStates from './Report.stories.jsx';
import {
    REPORT_WHAT_HAPPENED_PARTS,
    REPORT_WHAT_HAPPENED_PURPOSE,
    REPORT_WHAT_HAPPENED_STATES_PREFIX,
} from './reportWhatHappenedScreen.js';

const REPORT_WHAT_HAPPENED_FLOWS = flowsForScreen('Toolkit/Reflections/Report what happened');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16191:45088"
        name='Report what happened'
        area='Toolkit'
        purpose={REPORT_WHAT_HAPPENED_PURPOSE}
        stories={reportStates}
        defaultState='WholeFlow'
        parts={REPORT_WHAT_HAPPENED_PARTS}
        flows={REPORT_WHAT_HAPPENED_FLOWS}
        statesStoryPrefix={REPORT_WHAT_HAPPENED_STATES_PREFIX}
    />
);

/**
 * Toolkit › Report what happened: the form a tutor sends instead of a reflection when the session did not happen and no attendance was recorded.
 */
export default {
    title: 'Screens/Toolkit/Reflections/Report what happened',
    component: ReportFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const ScreenPageStory = {
    tags: ['!dev'],
    name: 'Screen page',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Report what happened' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-report-what-happened--whole-flow');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^Report what happened$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-reflections-report-what-happened--report-what-happened');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of REPORT_WHAT_HAPPENED_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
    },
};
