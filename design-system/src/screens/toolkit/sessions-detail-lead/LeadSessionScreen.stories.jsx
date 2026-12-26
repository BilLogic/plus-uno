import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import React from 'react';
import { expect, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as leadSessionStates from './LeadSession.stories.jsx';
import { LEAD_SESSION_PARTS, LEAD_SESSION_PURPOSE, LEAD_SESSION_STATES_PREFIX } from './leadSessionScreen.js';

const LEAD_SESSION_FLOWS = flowsForScreen('Toolkit/Sessions/Detail (Lead tutor)');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16881:337571"
        name="Session view (Lead tutor)"
        area="Toolkit"
        purpose={LEAD_SESSION_PURPOSE}
        stories={leadSessionStates}
        defaultState="Assignments"
        parts={LEAD_SESSION_PARTS}
        flows={LEAD_SESSION_FLOWS}
        statesStoryPrefix={LEAD_SESSION_STATES_PREFIX}
    />
);

/**
 * Toolkit › Session view (Lead tutor): one session as the tutor who leads it sees it, from setting up Zoom to Reflect.
 * Roster and Assignments come before the students: who is here, and who works with whom.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Detail (Lead tutor)',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderScreenDocs },
    },
};

export const LeadSessionView = {
    tags: ['!dev'],
    name: 'Session view (Lead tutor)',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Session view (Lead tutor)' })).toBeInTheDocument();
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame.getAttribute('data-story-id')).toBe(`${LEAD_SESSION_STATES_PREFIX}--assignments`);
        for (const part of LEAD_SESSION_PARTS) {
            await expect(canvas.getByRole('link', { name: part.name })).toBeInTheDocument();
        }
    },
};
