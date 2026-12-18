import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentsCard from '@/flows/home/StudentsCard.jsx';
import * as stories from './StudentsCard.stories.jsx';
import { DEFAULT_STUDENTS } from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Card', selector: '[data-testid="students-card"]', component: 'Card', description: 'Sunken card with its title inside', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '[data-testid="students-card"] h2', component: 'Heading', description: '"6 students in your group", or "Student progress" with no history', side: 'start', at: 'middle' },
    { label: 'Caption', selector: '[data-testid="students-card"] .plus-template-card-description span', component: 'Page-specific', description: '"Next session" or "This session"', side: 'start', at: 'middle' },
    { label: 'Likely', selector: '[data-testid="likely-label"]', component: 'Page-specific', description: 'Says the group comes from past pairings and is set when the session starts', side: 'end', at: 'end' },
    { label: 'All students', selector: '[data-testid="all-students-link"]', component: 'Link', description: 'Opens the Students page', side: 'end', at: 'top' },
    { label: 'Student row', selector: '[data-testid="students-card"] [data-testid^="student-row-"]', component: 'Page-specific', description: 'One link per student', side: 'bottom', at: 'start' },
    { label: 'Avatar', selector: '[data-testid="students-card"] .plus-avatar', component: 'Avatar', description: 'Initials on the student’s tint', side: 'start', at: 'middle' },
    { label: 'Name and note', selector: '[data-testid="students-card"] [data-testid^="student-row-"] span', component: 'Page-specific', description: 'Name in medium weight, then one subtle line', side: 'start', at: 'middle' },
    { label: 'Minutes', selector: '[data-testid="students-card"] .plus-progressbar:first-of-type', component: 'ProgressBar', description: '"35 of 60 min"', side: 'end', at: 'middle' },
    { label: 'Skills', selector: '[data-testid="students-card"] .plus-progressbar:last-of-type', component: 'ProgressBar', description: '"3 of 5 skills"', side: 'end', at: 'middle' },
    { label: 'More', selector: '[data-testid="students-more-link"]', component: 'Link', description: '"+2 more in this group" when the group is longer than the card', side: 'end', at: 'bottom' },
];

export const RULES = [
    'Before the session the group is "Likely", from past pairings; it is set when the session starts.',
    'Each student shows minutes and skills against the goal, so the card reads without opening a student.',
    'With no history the card says so and who assigns students. (Empty pattern)',
];

const renderPage = () => (
    <PartPage
        figmaNode="16393:26787"
        part="StudentsCard"
        statePicker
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
    title: 'Screens/Home/Students card',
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
    parameters: { redline: { gallery: true } },
    name: 'Students card',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="students-card"]');
        expect(livePart).not.toBeNull();
        await anatomyPartsAreWhole(canvasElement, ANATOMY);
    },
};

export const Default = {
    tags: ['!dev'],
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
    tags: ['!dev'],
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
    tags: ['!dev'],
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
