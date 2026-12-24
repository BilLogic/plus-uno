import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import OnboardingModuleCard from '@/flows/training/onboarding/OnboardingModuleCard.jsx';
import { ONBOARDING_PAGE } from '@/flows/training/onboarding/fixtures.js';
import * as stories from './OnboardingModuleCard.stories.jsx';

const PART = '[data-testid="lead-tutor-module"]';
const MODULE = `${PART} > .plus-container-card:first-child`;
const RECORD = `${PART} > .plus-container-card:last-child`;

export const ANATOMY = [
    { label: 'Module card', selector: MODULE, component: 'Card, raised', description: 'A raised card with the module and its one action', side: 'top', at: 'start', holds: true },
    { label: 'Title', selector: `${MODULE} h2`, component: 'Heading', description: '"Lead Tutor Onboarding"', side: 'start', at: 'middle' },
    { label: 'Start', selector: `${MODULE} button`, component: 'Button, primary', description: 'One per card: "Start module"', side: 'end', at: 'middle' },
    { label: 'Record', selector: RECORD, component: 'Card, sunken', description: 'A flat block, no shadow: what the tutor completed first', side: 'end', at: 'end', holds: true },
    { label: 'Check', selector: `${RECORD} .fa-circle-check`, component: 'Icon, success', description: 'Marks the onboarding as complete', side: 'start', at: 'end' },
    { label: 'Record title', selector: `${RECORD} h2`, component: 'Heading', description: '"Onboarding complete", then what was done and when', side: 'top', at: 'end' },
];

export const RULES = [
    'Module 11 is for leads only. It gates nothing, so it carries no count and nothing to unlock.',
    'The record is flat, not raised, so the module card stays the one action.',
];

const DEFAULT_PROPS = {
    leadModule: ONBOARDING_PAGE.lead.leadModule,
    record: ONBOARDING_PAGE.lead.record,
    onStartLeadModule: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16393:58366"
        statePicker
        part="OnboardingModuleCard"
        flow="Training"
        component={OnboardingModuleCard}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Training/Onboarding/Onboarding module card (Lead tutor)',
    component: OnboardingModuleCard,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

const TEST = ['!dev'];

/** The full Part page with the six blocks. */
export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'Onboarding module card (Lead tutor)',
    tags: TEST,
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${PART}`);
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const ModuleToStart = {
    name: 'Module to start',
    tags: TEST,
    render: (args) => <OnboardingModuleCard {...args} />,
};
