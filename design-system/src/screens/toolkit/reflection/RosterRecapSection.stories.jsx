import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RosterRecapSection from '@/flows/toolkit/reflection/RosterRecapSection.jsx';
import { ROSTER_CHANGES } from '@/flows/toolkit/reflection/WrapUpStep.fixtures.js';
import * as stories from './RosterRecapSection.stories.jsx';

export const ANATOMY = [
    { label: 'Section', selector: '[data-testid="roster-recap-section"]', component: 'Accordion', description: 'Separated-container item on the Wrap-up step; open or closed', side: 'top', at: 'start', holds: true },
    { label: 'Section icon', selector: '[data-testid="roster-recap-icon"]', component: 'Tile', description: 'Tile in the neutral fill marking session roster changes', side: 'start', at: 'middle' },
    { label: 'Title and status line', selector: '[data-testid="roster-recap-section"] .plus-accordion-title', component: 'Heading / Page-specific', description: '"Roster changes you sent" uses Heading; status line shows "Optional · 2 today" in 12px/16px subtle text', side: 'top', at: 'middle' },
    { label: 'Chevron', selector: '[data-testid="roster-recap-section"] .plus-accordion-chevron', component: 'Icon', description: 'Points up when open, down when closed', side: 'end', at: 'middle' },
    { label: 'Helper line', selector: '[data-testid="roster-recap-helper"]', component: 'Page-specific', description: 'Explains that Sam R. decides on each request and that submitting or exiting does not change the list', side: 'start', at: 'middle' },
    { label: 'Change summary', selector: '[data-testid="roster-recap-change-row"]', component: 'Page-specific', description: 'Student name over the move target or previous name and the time it was sent or saved', side: 'start', at: 'middle' },
    { label: 'Status tag', selector: '[data-testid="roster-recap-section"] .plus-status', component: 'StatusTag', description: 'Pending (warning) on move requests; Saved (success) on preferred-name edits', side: 'end', at: 'middle' },
    { label: 'Row actions', selector: '[data-testid="roster-recap-change-row"] button', component: 'Button, subtle, compact', description: 'Edit and Withdraw on a pending move request; Undo on a saved preferred-name edit', side: 'end', at: 'middle' },
];

export const RULES = [];

const defaultProps = {
    rosterChanges: ROSTER_CHANGES,
    supervisor: 'Sam R.',
    isOpen: true,
    inAccordion: false,
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:11218"
        part="RosterRecapSection"
        flow="Toolkit"
        component={RosterRecapSection}
        stories={stories}
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Roster recap section',
    component: RosterRecapSection,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
};

export const PartPageStory = {
    tags: ['!dev'],
    name: 'Roster recap section',
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // Multiple open accordion sections share the identical visible header text on this Part doc page, colliding under landmark-unique.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

export const OpenPendingAndSaved = {
    tags: ['!dev'],
    name: 'Open, pending and saved',
    args: {
        rosterChanges: ROSTER_CHANGES,
        supervisor: 'Sam R.',
        isOpen: true,
        inAccordion: false,
    },
    render: (args) => <RosterRecapSection {...args} />,
};

export const Collapsed = {
    tags: ['!dev'],
    name: 'Collapsed',
    args: {
        rosterChanges: ROSTER_CHANGES,
        supervisor: 'Sam R.',
        isOpen: false,
        inAccordion: false,
    },
    render: (args) => <RosterRecapSection {...args} />,
};
