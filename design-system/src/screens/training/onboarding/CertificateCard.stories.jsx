import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import CertificateCard from '@/flows/training/onboarding/CertificateCard.jsx';
import { ONBOARDING_PAGE } from '@/flows/training/onboarding/fixtures.js';
import * as stories from './CertificateCard.stories.jsx';

const PART = '[data-testid="onboarding-certificate"]';
const CERTIFICATE = `${PART} > .plus-container-card:first-child`;
const STEPS = `${PART} > .plus-container-card:last-child`;

export const ANATOMY = [
    { label: 'Certificate card', selector: CERTIFICATE, component: 'Card, raised', description: 'One raised Card, shown in place of the next-step card', side: 'top', at: 'start', holds: true },
    { label: 'Certificate face', selector: `${CERTIFICATE} [data-color-mode="light"]`, component: 'CertificateFace', description: 'The drawn onboarding frame, with the words over it', side: 'start', at: 'middle' },
    { label: 'Certificate text', selector: `${CERTIFICATE} h2`, component: 'Heading', description: '"Certificate of onboarding", the tutor\'s name, then modules and lessons done, time and date', side: 'top', at: 'middle' },
    { label: 'Next step', selector: `${CERTIFICATE} button`, component: 'Button, primary', description: '"Pick your first session"', side: 'end', at: 'middle' },
    { label: 'Completed steps', selector: STEPS, component: 'Card, Accordion', description: 'A sunken Card with two Accordion rows, one for the modules and one for the lessons', side: 'end', at: 'end', holds: true },
    { label: 'Check', selector: `${STEPS} .plus-accordion-elem`, component: 'Icon, success', description: 'Circle-check in the success color', side: 'start', at: 'end' },
];

export const RULES = [
    'The certificate replaces the next-step card once all 15 steps are done.',
    'The certificate has one next step: Pick your first session.',
    'The finished modules and lessons stay folded until the tutor opens them.',
];

const DEFAULT_PROPS = {
    certificate: ONBOARDING_PAGE.done.certificate,
    modules: ONBOARDING_PAGE.done.modules,
    lessons: ONBOARDING_PAGE.done.lessons,
    onPickFirstSession: fn(),
    onOpenModule: fn(),
    onOpenLesson: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16393:58169"
        statePicker
        part="CertificateCard"
        flow="Training"
        component={CertificateCard}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Training/Onboarding/Certificate card',
    component: CertificateCard,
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
    name: 'Certificate card',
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

export const Done = {
    name: 'Done',
    tags: TEST,
    render: (args) => <CertificateCard {...args} />,
};
