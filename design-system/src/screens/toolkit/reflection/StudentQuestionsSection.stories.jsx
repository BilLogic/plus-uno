import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentQuestionsSection from '@/flows/toolkit/reflection/StudentQuestionsSection.jsx';
import { STUDENTS } from '@/flows/toolkit/fixtures.js';
import { TIDY, followUpFor } from '@/flows/toolkit/reflection/StudentsStep.fixtures.js';
import * as stories from './StudentQuestionsSection.stories.jsx';

const iris = STUDENTS[0];
const irisFollowUp = followUpFor(iris, 'Needs support');

export const ANATOMY = [
    { label: 'Section', selector: '[data-testid="student-questions-item"]', component: 'Accordion', description: 'One item per student; open or closed', side: 'top', at: 'start', holds: true },
    { label: 'Student avatar', selector: '[data-testid="student-questions-item"] .plus-avatar', component: 'Avatar', description: "Initials, in the color every person has, 32", side: 'start', at: 'middle' },
    { label: 'Name and status line', selector: '[data-testid="student-questions-header"]', component: 'Heading and Page-specific', description: 'Name as Heading (h4); Page-specific status line in small subtle text: goals when open, "3 questions" or the summary when closed', side: 'top', at: 'middle' },
    { label: 'Chevron', selector: '[data-testid="student-questions-item"] .plus-accordion-chevron', component: 'Icon', description: 'Points up when open, down when closed', side: 'end', at: 'middle' },
    { label: 'Session record', selector: '[data-testid="student-questions-item"] .plus-facts', component: 'Page-specific', description: 'Tinted read-only block showing Attendance and Engagement as label and value', side: 'start', at: 'middle' },
    { label: 'Session note', selector: '[data-testid="student-questions-item"] .plus-ai-note', component: 'TextArea with AI cleanup', description: 'Editable here until submit. Tidy up is documented in Part: AI note cleanup', side: 'start', at: 'middle' },
    { label: 'Question', selector: '[data-testid="student-questions-item"] .plus-fieldset-legend', component: 'Page-specific', description: 'Group legend naming each answer group', side: 'start', at: 'middle' },
    { label: 'Answers', selector: '[data-testid="student-questions-options"]', component: 'RadioGroup, soft appearance', description: 'Single select: Goal progress (Ahead of goal, On track, Needs support, Other) and Effort (Went above and beyond, Consistent, Gave up quickly, Other). Selected option takes the selected fill and a trailing check', side: 'end', at: 'middle' },
    { label: 'Supervisor question', selector: '[data-testid="student-questions-supervisor"]', component: 'CheckboxGroup, soft, inline', description: 'Asked for every student: "Anything your supervisor should know about Iris?" Multi-select (No, Behavioral concern, Well-being concern, Other concern); No clears the others', side: 'start', at: 'middle' },
    { label: 'AI follow-up question', selector: '.plus-ai-question', component: 'Page-specific', description: 'Optional question written for this student, after Goal progress and Effort', side: 'start', at: 'middle' },
];

export const RULES = [
    'One section is open at a time. Finishing one opens the next. (Bill 16 Nov)',
    'More than one concern can apply, so picking one leaves the section open. An agent that answers while the tutor is typing leaves it open too.',
    'What happened is hidden while the answer is No, comes back with the concern, and is not sent while it is hidden. A follow-up answer does the same with its question.',
    'Single-select questions use soft RadioGroup rows. (Bill 19 Nov)',
    'The "session did not happen" report never appears in a student section. (Bill 16 Nov)',
];

const defaultProps = {
    student: iris,
    index: 0,
    open: true,
    isComplete: false,
    recorded: { attendance: 'Present', engagement: 'Partially engaged' },
    note: iris.note.text,
    progress: { choice: 'Needs support' },
    effort: { choice: 'Went above and beyond' },
    followUp: irisFollowUp,
    asked: true,
    followUpAnswer: '',
    concern: { choices: ['No'], description: '' },
    inAccordion: false,
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:7786"
        part="StudentQuestionsSection"
        flow="Toolkit"
        component={StudentQuestionsSection}
        stories={stories}
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Student questions section',
    component: StudentQuestionsSection,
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
    name: 'Student questions section',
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

export const Collapsed = {
    tags: ['!dev'],
    name: 'Collapsed',
    args: {
        student: iris,
        index: 0,
        open: false,
        isComplete: false,
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};

export const Open = {
    tags: ['!dev'],
    name: 'Open',
    args: {
        student: iris,
        index: 0,
        open: true,
        isComplete: false,
        recorded: { attendance: 'Present', engagement: 'Partially engaged' },
        note: iris.note.text,
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};

export const OpenWithAnswers = {
    tags: ['!dev'],
    name: 'Open with answers',
    args: {
        student: iris,
        index: 0,
        open: true,
        isComplete: false,
        recorded: { attendance: 'Present', engagement: 'Partially engaged' },
        note: iris.note.text,
        progress: { choice: 'Needs support' },
        effort: { choice: 'Gave up quickly' },
        followUp: irisFollowUp,
        asked: true,
        concern: { choices: ['No'], description: '' },
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};

export const OpenWithError = {
    tags: ['!dev'],
    name: 'Open with error',
    args: {
        student: iris,
        index: 0,
        open: true,
        isComplete: false,
        recorded: { attendance: 'Present', engagement: 'Partially engaged' },
        note: iris.note.text,
        showErrors: true,
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};

export const Done = {
    tags: ['!dev'],
    name: 'Done',
    args: {
        student: iris,
        index: 0,
        open: false,
        isComplete: true,
        recorded: { attendance: 'Present', engagement: 'Partially engaged' },
        progress: { choice: 'Needs support' },
        effort: { choice: 'Went above and beyond' },
        concern: { choices: ['No'], description: '' },
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};

export const ReadOnly = {
    tags: ['!dev'],
    name: 'Read-only',
    args: {
        student: iris,
        index: 0,
        open: true,
        readOnly: true,
        recorded: { attendance: 'Present', engagement: 'Partially engaged' },
        note: iris.note.text,
        progress: 'Needs support',
        effort: 'Gave up quickly',
        concern: { choices: ['No'], description: '' },
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};

export const ConcernChosen = {
    tags: ['!dev'],
    name: 'Concern chosen',
    args: {
        student: iris,
        index: 0,
        open: true,
        isComplete: false,
        recorded: { attendance: 'Present', engagement: 'Partially engaged' },
        note: iris.note.text,
        progress: { choice: 'Needs support' },
        effort: { choice: 'Gave up quickly' },
        concern: {
            choices: ['Well-being concern'],
            description: "Said she hasn't been sleeping because it's loud at home; head down most of the session.",
        },
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};

export const CollapsedWithError = {
    tags: ['!dev'],
    name: 'Collapsed with error',
    args: {
        student: iris,
        index: 0,
        open: false,
        isComplete: false,
        summary: '3 left',
        showErrors: true,
        inAccordion: false,
    },
    render: (args) => <StudentQuestionsSection {...args} />,
};
