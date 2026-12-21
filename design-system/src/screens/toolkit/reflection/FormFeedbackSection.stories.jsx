import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import FormFeedbackSection from '@/flows/toolkit/reflection/FormFeedbackSection.jsx';
import * as stories from './FormFeedbackSection.stories.jsx';

export const ANATOMY = [
    { label: 'Section title', selector: '[data-testid="form-feedback-section"] .plus-container-card-title', component: 'Heading, as="h3"', description: '"Form feedback"', side: 'start', at: 'middle' },
    { label: 'Cadence note', selector: '[data-testid="form-feedback-section"] .plus-container-card-description', component: 'Page-specific, small subtle text', description: '"Asked at most every 3 weeks." in --subtle', side: 'start', at: 'middle' },
    { label: 'Intuitiveness question', selector: '#wrap-up-form-feedback-rating .plus-fieldset-legend', component: 'Page-specific legend', description: 'Required question asking how intuitive the reflection form was on a 1 to 5 scale', side: 'start', at: 'middle' },
    { label: '1–5 scale', selector: '#wrap-up-form-feedback-rating [role="radiogroup"]', component: 'RadioGroup, soft, inline', description: 'Five 40px buttons labeled 1 to 5; the selected option takes the selected fill and border ring', side: 'start', at: 'middle' },
    { label: 'Experience field', selector: '#wrap-up-form-feedback-experience', component: 'TextArea, optional', description: '"How was your reflection experience? (optional)" with helper prompt asking about unclear or unnecessary questions', side: 'start', at: 'middle' },
    { label: 'Additional comments field', selector: '#wrap-up-form-feedback-comments', component: 'TextArea, optional', description: '"Any additional comments or concerns? (optional)"', side: 'end', at: 'middle' },
];

export const RULES = [
    'The 1 to 5 intuitiveness rating is required and uses a soft inline RadioGroup of 40px buttons rather than a ButtonGroup.',
    'Both open-ended TextAreas are marked "(optional)" while the required rating carries no asterisk.',
];

const defaultProps = {
    formFeedback: {
        rating: null,
        experience: '',
        comments: '',
    },
    onAnswersChange: fn(),
    isMissing: false,
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:10077"
        part="FormFeedbackSection"
        flow="Toolkit"
        component={FormFeedbackSection}
        stories={stories}
        partWidth="fill"
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Form feedback section',
    component: FormFeedbackSection,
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
    parameters: { redline: { gallery: true } },
    name: 'Form feedback section',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

export const Empty = {
    tags: ['!dev'],
    name: 'Empty',
    args: {
        formFeedback: {
            rating: null,
            experience: '',
            comments: '',
        },
        isMissing: false,
    },
    render: (args) => <FormFeedbackSection {...args} />,
};

export const RatedOnly = {
    tags: ['!dev'],
    name: 'Rated only',
    args: {
        formFeedback: {
            rating: 5,
            experience: '',
            comments: '',
        },
        isMissing: false,
    },
    render: (args) => <FormFeedbackSection {...args} />,
};

export const RatedWithComments = {
    tags: ['!dev'],
    name: 'Rated with comments',
    args: {
        formFeedback: {
            rating: 4,
            experience: 'Carrying attendance and engagement over from the session made the student sections much faster.',
            comments: 'No other issues today.',
        },
        isMissing: false,
    },
    render: (args) => <FormFeedbackSection {...args} />,
};

export const UnansweredOnSubmit = {
    tags: ['!dev'],
    name: 'Unanswered on submit',
    args: {
        formFeedback: {
            rating: null,
            experience: '',
            comments: '',
        },
        isMissing: true,
    },
    render: (args) => <FormFeedbackSection {...args} />,
};
