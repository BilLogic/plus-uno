import React from 'react';
import { expect, fn } from 'storybook/test';

import { AiQuestionBlock } from '@/components';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import { followUpFor } from '@/flows/toolkit/reflection/StudentsStep.fixtures.js';
import { STUDENTS } from '@/flows/toolkit/fixtures.js';
import * as stories from './AIFollowUp.stories.jsx';

const irisFollowUp = followUpFor(STUDENTS[0], 'Needs support');

export const ANATOMY = [
    { label: 'Card', selector: '.plus-ai-question', component: 'Card, raised', description: 'Holds the question in the student section, at the full width of the questions', side: 'top', at: 'start', holds: true },
    { label: 'AI mark', selector: '.plus-ai-question__icon', component: 'AiIcon', description: 'The AI icon in the AI color. It pulses only while thinking', side: 'start', at: 'middle' },
    { label: 'Title', selector: '.plus-ai-question__title', component: 'Page-specific', description: '"Follow-up question"', side: 'start', at: 'middle' },
    { label: 'Written-for tag', selector: '.plus-ai-question .plus-tag', component: 'Tag, purple', description: 'Names the student the question was written for', side: 'end', at: 'middle' },
    { label: 'Sources summary', selector: '.plus-ai-question__thought button', component: 'Button, subtle', description: 'Says how many sources were read: "Thought through 4 sources"', side: 'start', at: 'middle' },
    { label: 'Question', selector: '.plus-ai-question__question', component: 'Page-specific, body large', description: 'One open question about this student', side: 'top', at: 'middle' },
    { label: 'Answer', selector: '.plus-ai-question textarea', component: 'TextArea', description: 'Two rows, with the placeholder "Write what you noticed"', side: 'end', at: 'middle' },
    { label: 'Status', selector: '.plus-ai-question__status', component: 'Page-specific, small', description: 'While it reads: names the source being read right now', side: 'start', at: 'middle' },
    { label: 'Source trail', selector: '.plus-ai-trail', component: 'Page-specific, uses Icon', description: 'While it reads: your notes, previous reflections, past transcript, past recording, in that order', side: 'start', at: 'middle' },
    { label: 'Evidence preview', selector: '.plus-ai-trail__frame', component: 'Page-specific, sunken frame', description: 'While it reads: the lines being read, with the one that matters highlighted', side: 'end', at: 'middle' },
    { label: 'Finding', selector: '.plus-ai-trail__finding', component: 'Page-specific, small, AI color', description: 'While it reads: one line on what that source showed', side: 'end', at: 'middle' },
];

export const RULES = [];

const defaultProps = {
    name: 'Iris',
    status: 'ready',
    sources: irisFollowUp.sources,
    read: 4,
    question: irisFollowUp.question,
    answer: '',
    onAnswerChange: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:13514"
        part="AiQuestionBlock"
        flow="Toolkit"
        component={AiQuestionBlock}
        stories={stories}
        partWidth="fill"
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * One question written for this student or session. It reads the tutor's notes
 * and past sessions, shows what it read, then asks the tutor to interpret what happened.
 */
export default {
    title: 'Screens/Toolkit/Reflections/AI question block',
    component: AiQuestionBlock,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
};

export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'AI question block',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

export const ReadingYourNotes = {
    tags: ['!dev'],
    name: 'Reading your notes',
    args: {
        name: 'Iris',
        status: 'generating',
        sources: irisFollowUp.sources,
        read: 0,
        question: irisFollowUp.question,
        answer: '',
        onAnswerChange: fn(),
    },
    render: (args) => <AiQuestionBlock {...args} />,
};

export const ReadingPastReflections = {
    tags: ['!dev'],
    name: 'Reading past reflections',
    args: {
        name: 'Iris',
        status: 'generating',
        sources: irisFollowUp.sources,
        read: 1,
        question: irisFollowUp.question,
        answer: '',
        onAnswerChange: fn(),
    },
    render: (args) => <AiQuestionBlock {...args} />,
};

export const ReadingAPastTranscript = {
    tags: ['!dev'],
    name: 'Reading a past transcript',
    args: {
        name: 'Iris',
        status: 'generating',
        sources: irisFollowUp.sources,
        read: 2,
        question: irisFollowUp.question,
        answer: '',
        onAnswerChange: fn(),
    },
    render: (args) => <AiQuestionBlock {...args} />,
};

export const CheckingAPastRecording = {
    tags: ['!dev'],
    name: 'Checking a past recording',
    args: {
        name: 'Iris',
        status: 'generating',
        sources: irisFollowUp.sources,
        read: 3,
        question: irisFollowUp.question,
        answer: '',
        onAnswerChange: fn(),
    },
    render: (args) => <AiQuestionBlock {...args} />,
};

export const QuestionReady = {
    tags: ['!dev'],
    name: 'Question ready',
    args: {
        name: 'Iris',
        status: 'ready',
        sources: irisFollowUp.sources,
        read: 4,
        question: irisFollowUp.question,
        answer: '',
        onAnswerChange: fn(),
    },
    render: (args) => <AiQuestionBlock {...args} />,
};
