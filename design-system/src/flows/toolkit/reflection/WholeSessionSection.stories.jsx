import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import WholeSessionSection from './WholeSessionSection.jsx';
import * as stories from './WholeSessionSection.stories.jsx';

export const ANATOMY = [
    { label: 'Section', selector: '[data-testid="whole-session-section"]', component: 'Accordion', description: 'One item in the form; open or closed', side: 'top', at: 'start', holds: true },
    { label: 'Section icon', selector: '[data-testid="whole-session-icon"]', component: 'Tile', description: 'Marks a section that is about the session rather than one student', side: 'start', at: 'middle' },
    { label: 'Name and status line', selector: '[data-testid="whole-session-title"]', component: 'Heading / Page-specific', description: '"Whole session" uses Heading; status line is Page-specific (--ds-text-subtle, 12px/16px): "3 questions" when untouched, the count left, or the summary of the answers', side: 'top', at: 'middle' },
    { label: 'Check', selector: '[data-testid="whole-session-check"]', component: 'Icon', description: 'Shown once the section is complete', side: 'top', at: 'end' },
    { label: 'Chevron', selector: '[data-testid="whole-session-section"] .plus-accordion-chevron', component: 'Icon', description: 'Points up when open, down when closed', side: 'end', at: 'middle' },
    { label: 'Question', selector: '[data-testid="whole-session-section"] .plus-fieldset-legend', component: 'Fieldset legend, Page-specific', description: '"How did it go?"', side: 'start', at: 'middle' },
    { label: 'Stars', selector: '[data-testid="whole-session-rating"]', component: 'Rating', description: 'Five stars, one choice', side: 'start', at: 'middle' },
    { label: 'Rating caption', selector: '[data-testid="whole-session-rating"] .plus-rating-comments-label', component: 'Rating caption, Page-specific', description: 'One line that names the chosen score, such as "Tough, a lot needs adjusting"', side: 'end', at: 'middle' },
    { label: 'Follow-up question', selector: '[data-testid="whole-session-followup"]', component: 'CheckboxGroup, soft, inline', description: 'Multi-select: Pacing, Tech friction, Noise or space, Unstructured lesson, Curriculum gap, Rapport, Unclear support from lead, Other. Each option shows its definition in a tooltip on hover or focus; "Other" opens a required "Other, please specify" field', side: 'start', at: 'middle' },
    { label: 'AI follow-up question', selector: '[data-testid="whole-session-section"] .plus-ai-question', component: 'AiQuestionBlock', description: 'Optional question written for this session, when Tech friction is chosen at a rating of 3 or lower', side: 'start', at: 'middle' },
    { label: 'Supervisor question', selector: '[data-testid="whole-session-concern"]', component: 'CheckboxGroup, soft, inline', description: 'Asked for every session: "Anything your supervisor should know about this session?" Multi-select: No, School staff behavior, Tutor or lead behavior, Lead tutor joined late, Other concern. No clears the others; any concern requires "What happened?"', side: 'end', at: 'middle' },
];

export const RULES = [
    'It is the Wrap-up step, which follows Students.',
    'Submit stays enabled. Unanswered questions are marked in place ("Choose one" for Rating, "Select at least one option." for CheckboxGroup) and the collapsed header counts what is left.',
];

const defaultProps = {
    answers: {
        rating: 2,
        better: ['Tech friction'],
        worked: [],
        aiAnswer: '',
        concern: { choices: ['No'], description: '' },
    },
    supervisor: 'Sam R.',
    isOpen: true,
    showErrors: false,
    onAnswersChange: fn(),
    inAccordion: false,
};

const renderPage = () => (
    <PartPage
        part="WholeSessionSection"
        flow="Toolkit"
        component={WholeSessionSection}
        stories={stories}
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Flows/Toolkit/Parts/Whole session questions',
    component: WholeSessionSection,
    excludeStories: ['ANATOMY', 'RULES'],
    parameters: {
        layout: 'fullscreen',
    },
};

export const PartPageStory = {
    name: 'Part page',
    parameters: {
        a11y: {
            config: {
                // Multiple open accordion sections share the identical header text on this Part doc page, colliding under landmark-unique.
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

export const Open = {
    name: 'Open',
    args: {
        answers: { rating: 0, worked: [], better: [], aiAnswer: '', concern: { choices: [], description: '' } },
        isOpen: true,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const Rating1Tough = {
    name: 'Rating 1, Tough',
    args: {
        answers: { rating: 1, worked: [], better: ['Pacing'], aiAnswer: '', concern: { choices: ['No'], description: '' } },
        isOpen: true,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const Rating2AIFollowUp = {
    name: 'Rating 2, AI follow-up',
    args: {
        answers: { rating: 2, better: ['Tech friction'], worked: [], aiAnswer: '', concern: { choices: ['No'], description: '' } },
        isOpen: true,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const Rating3OK = {
    name: 'Rating 3, OK',
    args: {
        answers: { rating: 3, better: ['Pacing'], worked: ['Good pacing'], aiAnswer: '', concern: { choices: ['No'], description: '' } },
        isOpen: true,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const Rating4Good = {
    name: 'Rating 4, Good',
    args: {
        answers: { rating: 4, better: [], worked: ['Clear structure', 'Good pacing'], aiAnswer: '', concern: { choices: ['No'], description: '' } },
        isOpen: true,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const Rating5Great = {
    name: 'Rating 5, Great',
    args: {
        answers: { rating: 5, better: [], worked: ['Clear structure', 'Great pacing'], aiAnswer: '', concern: { choices: ['No'], description: '' } },
        isOpen: true,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const ConcernChosen = {
    name: 'Concern chosen',
    args: {
        answers: {
            rating: 2,
            better: ['Tech friction'],
            worked: [],
            aiAnswer: '',
            concern: {
                choices: ['School staff behavior'],
                description: 'School staff interrupted twice to ask about attendance records from last week.',
            },
        },
        isOpen: true,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const UnansweredOnSubmit = {
    name: 'Unanswered on submit',
    args: {
        answers: { rating: 0, worked: [], better: [], aiAnswer: '', concern: { choices: [], description: '' } },
        isOpen: true,
        showErrors: true,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};

export const Done = {
    name: 'Done',
    args: {
        answers: { rating: 4, better: [], worked: ['Student engagement'], aiAnswer: '', concern: { choices: ['No'], description: '' } },
        isOpen: false,
        showErrors: false,
        inAccordion: false,
    },
    render: (args) => <WholeSessionSection {...args} />,
};
