import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentsCard from './StudentsCard.jsx';
import * as stories from './StudentsCard.stories.jsx';
import { DEFAULT_STUDENTS } from './fixtures.js';

export const ANATOMY = [
    { label: 'Card', selector: '[data-testid="students-card"]', component: 'Card', description: 'Raised card with its title inside', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '[data-testid="students-card"] h2', component: 'Heading', description: '"6 students in your group", or "Student progress" with no history', side: 'start', at: 'middle' },
    { label: 'Caption', selector: '[data-testid="students-card"] span', component: 'Page-specific', description: '"Next session" or "This session"', side: 'start', at: 'middle' },
    { label: 'Likely', selector: '[data-testid="students-card"] [tabindex="0"]', component: 'Tooltip', description: 'Says the group comes from past pairings and is set when the session starts', side: 'top', at: 'middle' },
    { label: 'All students', selector: '[data-testid="students-card"] a', component: 'Link', description: 'Opens the Students page', side: 'end', at: 'top' },
    { label: 'Student row', selector: '[data-testid="students-card"] [data-testid^="student-row-"]', component: 'Page-specific', description: 'One link per student', side: 'bottom', at: 'start' },
    { label: 'Avatar', selector: '[data-testid="students-card"] .plus-avatar', component: 'Avatar', description: 'Initials on the student’s tint', side: 'start', at: 'middle' },
    { label: 'Name and note', selector: '[data-testid="students-card"] [data-testid^="student-row-"] span', component: 'Page-specific', description: 'Name in medium weight, then one subtle line', side: 'start', at: 'middle' },
    { label: 'Minutes', selector: '[data-testid="students-card"] .plus-progressbar:first-of-type', component: 'ProgressBar', description: '"35 of 60 min"', side: 'end', at: 'middle' },
    { label: 'Skills', selector: '[data-testid="students-card"] .plus-progressbar:last-of-type', component: 'ProgressBar', description: '"3 of 5 skills"', side: 'end', at: 'middle' },
    { label: 'More', selector: '[data-testid="students-card"] a:last-of-type', component: 'Link', description: '"+2 more in this group" when the group is longer than the card', side: 'end', at: 'bottom' },
];

export const RULES = [
    'Before the session the group is "Likely", from past pairings; it is set when the session starts. (Bill 15 Nov)',
    'Each student shows minutes and skills against the goal, so the card reads without opening a student. (Bill 15 Nov)',
    'With no history the card says so and who assigns students. (Empty pattern)',
];

const renderPage = () => (
    <PartPage
        part="StudentsCard"
        flow="Home"
        component={StudentsCard}
        stories={stories}
        defaultProps={{
            title: '6 students in your group',
            caption: 'Next session',
            isLikely: true,
            students: DEFAULT_STUDENTS,
            moreCount: 2,
            onAllStudents: fn(),
            onMoreGroup: fn(),
            onSelectStudent: fn(),
        }}
        partWidth="fill"
        anatomy={ANATOMY}
        anatomyWidth={960}
        rules={RULES}
    />
);

export default {
    title: 'Flows/Home/Parts/Students card',
    component: StudentsCard,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    args: {
        title: '6 students in your group',
        caption: 'Next session',
        isLikely: true,
        students: DEFAULT_STUDENTS,
        moreCount: 2,
        onAllStudents: fn(),
        onMoreGroup: fn(),
        onSelectStudent: fn(),
    },
};

export const PartPageStory = {
    name: 'Students card',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="students-card"]');
        expect(livePart).not.toBeNull();
    },
};

export const Default = {
    name: 'Default',
    args: {
        title: '6 students in your group',
        caption: 'Next session',
        isLikely: true,
        students: DEFAULT_STUDENTS,
        moreCount: 2,
    },
    render: (args) => <StudentsCard {...args} />,
};

export const DuringTheSession = {
    name: 'During the session',
    args: {
        title: '6 students in your group',
        caption: 'This session',
        isLikely: false,
        students: DEFAULT_STUDENTS,
        moreCount: 2,
    },
    render: (args) => <StudentsCard {...args} />,
};

export const NoStudentHistory = {
    name: 'No student history',
    args: {
        title: 'Student progress',
        caption: 'Next session',
        isLikely: false,
        students: [],
        moreCount: 0,
    },
    render: (args) => <StudentsCard {...args} />,
};
