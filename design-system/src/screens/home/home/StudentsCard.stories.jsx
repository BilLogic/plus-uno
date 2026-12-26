import React from 'react';
import { expect, fn, within } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentsCard from '@/flows/home/StudentsCard.jsx';
import * as stories from './StudentsCard.stories.jsx';
import { DEFAULT_STUDENTS } from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Card', selector: '[data-testid="students-card"]', component: 'Card', description: 'Sunken card with its title inside', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '[data-testid="students-card"] h2', component: 'Heading', description: '"6 students in your group", or "Student progress" with no history', side: 'start', at: 'middle' },
    { label: 'Caption', selector: '[data-testid="students-card"] .plus-container-card-description span', component: 'Page-specific', description: '"Next session" or "This session"', side: 'start', at: 'middle' },
    { label: 'Likely', selector: '[data-testid="likely-label"]', component: 'Page-specific', description: 'Says the group comes from past pairings and is set when the session starts', side: 'end', at: 'end' },
    { label: 'All students', selector: '[data-testid="all-students-link"]', component: 'Link', description: 'Opens the Students page', side: 'end', at: 'top' },
    { label: 'Student row', selector: '[data-testid="students-card"] [data-testid^="student-row-"]', component: 'Page-specific', description: 'One link per student', side: 'bottom', at: 'start' },
    { label: 'Avatar', selector: '[data-testid="students-card"] .plus-avatar', component: 'Avatar', description: 'Initials, in the color every person has', side: 'start', at: 'middle' },
    { label: 'Name and note', selector: '[data-testid="students-card"] [data-testid^="student-row-"] span', component: 'Page-specific', description: 'Name in medium weight, then the newest note and who wrote it', side: 'start', at: 'middle' },
    { label: 'Minutes', selector: '[data-testid="students-card"] .plus-progressbar:first-of-type', component: 'ProgressBar', description: '"35 of 60 min"', side: 'end', at: 'middle' },
    { label: 'Skills', selector: '[data-testid="students-card"] .plus-progressbar:last-of-type', component: 'ProgressBar', description: '"3 of 5 skills"', side: 'end', at: 'middle' },
    { label: 'More', selector: '[data-testid="students-more-link"]', component: 'Link', description: '"+2 more in this group" when the group is longer than the card', side: 'end', at: 'bottom' },
];

export const RULES = [
    'Before the session the group is "Likely", from past pairings; it is set when the session starts.',
    'Each student shows minutes and skills against the goal, so the card reads without opening a student.',
    'Tutors share their notes on students, so each note ends with its author’s name.',
    'With no history the card says so and who assigns students. (Empty pattern)',
];

/**
 * The All students link centers on the title line, not on the title-and-caption block.
 * @param {HTMLElement} root
 */
const expectAllStudentsOnTitleLine = (root) => {
    const card = root.querySelector('[data-testid="students-card"]');
    expect(card).not.toBeNull();
    const title = card.querySelector('.plus-container-card-heading .plus-heading');
    expect(title, 'card title').not.toBeNull();
    const link = within(card).getByTestId('all-students-link');
    const titleBox = title.getBoundingClientRect();
    const linkBox = link.getBoundingClientRect();
    const titleCenter = titleBox.top + (titleBox.height / 2);
    const linkCenter = linkBox.top + (linkBox.height / 2);
    expect(Math.abs(linkCenter - titleCenter), 'All students center minus title center').toBeLessThan(1);
    const caption = card.querySelector('.plus-container-card-description');
    if (caption) {
        expect(caption.getBoundingClientRect().top).toBeGreaterThan(titleBox.bottom - 1);
    }
};

/**
 * The link labels, not their taller Button boxes, sit on the card's content edges.
 * @param {HTMLElement} root
 */
const expectLinkLabelsOnContentEdges = (root) => {
    const card = root.querySelector('[data-testid="students-card"]');
    // The header row spans the card's content, so its box is the content's two edges.
    const content = card.querySelector('.plus-container-card-heading').parentElement.getBoundingClientRect();
    const labelBox = (testId) => {
        const range = document.createRange();
        range.selectNodeContents(within(card).getByTestId(testId).querySelector('.plus-btn-text'));
        return range.getBoundingClientRect();
    };
    expect(Math.abs(labelBox('all-students-link').right - content.right), 'All students ends on the content edge').toBeLessThan(1.5);
    if (within(card).queryByTestId('students-more-link')) {
        expect(Math.abs(labelBox('students-more-link').left - content.left), 'More starts on the content edge').toBeLessThan(1.5);
    }
};

/** Play for a students card story: the header link sits on the title line, and both labels on the content edges. */
const playTitleLineLink = ({ canvasElement }) => {
    expectAllStudentsOnTitleLine(canvasElement);
    expectLinkLabelsOnContentEdges(canvasElement);
};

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
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"]');
        expect(livePart?.querySelector('[data-testid="students-card"]')).not.toBeNull();
        await anatomyPartsAreWhole(canvasElement, ANATOMY);
        expectAllStudentsOnTitleLine(livePart);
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
    play: playTitleLineLink,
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
    play: playTitleLineLink,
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
    play: playTitleLineLink,
};
