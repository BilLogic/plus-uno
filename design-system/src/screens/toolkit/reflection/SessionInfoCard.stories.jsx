import React from 'react';
import { expect, fn, waitFor } from 'storybook/test';

import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import SessionInfoCard from '@/flows/toolkit/reflection/SessionInfoCard.jsx';
import { REFLECTION_SESSION } from '@/flows/toolkit/fixtures.js';
import { SESSION_INFORMATION_FIXTURES } from '@/flows/toolkit/reflection/SessionInformationStep.fixtures.js';
import * as stories from './SessionInfoCard.stories.jsx';

export const ANATOMY = [
    { label: 'Section', selector: '[data-testid="session-info-section"]', component: 'Card', description: 'Holds who was in this session and how they engaged', side: 'top', at: 'start', holds: true },
    { label: 'Section icon', selector: '[data-testid="session-info-icon"]', component: 'Tile', description: 'Marks a section about the session', side: 'start', at: 'middle' },
    { label: 'Title', selector: '[data-testid="session-info-title"]', component: 'Heading', description: '"Students" in heading 4', side: 'start', at: 'middle' },
    { label: 'Count', selector: '[data-testid="session-info-count"]', component: 'Page-specific', description: 'Present, late and absent; updates with each edit (12/16, --ds-text-subtle)', side: 'end', at: 'middle' },
    { label: 'Column labels', selector: '[data-testid="session-info-columns"]', component: 'Page-specific', description: 'Student, Attendance and Engagement (12/16, --ds-text-subtle)', side: 'start', at: 'middle' },
    { label: 'Student', selector: '[data-testid="session-info-student"]', component: 'Avatar', description: 'Avatar and truncated student name (--ds-text) for each student on the roster', side: 'start', at: 'middle', holds: true },
    { label: 'Attendance', selector: '[id^="session-information-attendance-"]', component: 'Select', description: 'Present, Late or Absent, carried over from the session', side: 'end', at: 'middle' },
    { label: 'Engagement', selector: '[id^="session-information-engagement-"]', component: 'Select', description: 'Fully, Partially or Not engaged; off when Absent', side: 'end', at: 'middle' },
];

export const RULES = [
    'Attendance and engagement carry over from the session, and the tutor can correct them here.',
    'Marking a student Absent turns off Engagement and removes them from the Students step; marking an absent student present turns Engagement on and adds them back.',
    'If nothing was recorded, the step offers Record attendance and Report what happened.',
];

const carriedOverAttendance = Object.fromEntries(
    REFLECTION_SESSION.students.map((student) => [
        student.id,
        { attendance: student.attendance, engagement: student.engagement },
    ])
);

const defaultProps = {
    session: REFLECTION_SESSION,
    attendance: carriedOverAttendance,
    onChange: fn(),
    showErrors: false,
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:6603"
        part="SessionInfoCard"
        flow="Toolkit"
        component={SessionInfoCard}
        stories={stories}
        partWidth="fill"
        defaultProps={defaultProps}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Session info card',
    component: SessionInfoCard,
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
    name: 'Session info card',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const title = canvasElement.querySelector('#heading-the-part');
        await expect(title).toBeInTheDocument();
    },
};

export const CarriedOver = {
    tags: ['!dev'],
    name: 'Carried over',
    args: {
        session: REFLECTION_SESSION,
        attendance: carriedOverAttendance,
        onChange: fn(),
        showErrors: false,
    },
    render: (args) => <SessionInfoCard {...args} />,
};

export const MissingValues = {
    tags: ['!dev'],
    name: 'Missing values',
    args: {
        session: REFLECTION_SESSION,
        attendance: {
            ...carriedOverAttendance,
            'wren-haddad': { attendance: null, engagement: null },
        },
        onChange: fn(),
        showErrors: true,
    },
    render: (args) => <SessionInfoCard {...args} />,
};

/** On a phone, each name has its own line with its two fields under it, so no field covers a name or is cut. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: ['!dev', '!autodocs'],
    args: CarriedOver.args,
    render: (args) => <SessionInfoCard {...args} />,
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        for (const width of [375, 320]) {
            await withTestViewport(width, 812, async () => {
                const card = canvasElement.querySelector('[data-testid="session-info-section"]');
                await waitFor(() => {
                    const edge = card.getBoundingClientRect().right;
                    for (const name of card.querySelectorAll('[data-testid="session-info-student"]')) {
                        const row = name.parentElement;
                        const fields = [...row.querySelectorAll('.plus-field')];
                        expect(fields).toHaveLength(2);
                        for (const field of fields) {
                            const box = field.getBoundingClientRect();
                            expect(box.top, `a field sits under the name at ${width}`).toBeGreaterThanOrEqual(name.getBoundingClientRect().bottom);
                            expect(box.right, `a field ends inside the card at ${width}`).toBeLessThanOrEqual(edge);
                            const cut = [...field.querySelectorAll('*')].filter((el) => getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth);
                            expect(cut.map((el) => el.textContent), `every value reads whole at ${width}`).toEqual([]);
                        }
                    }
                });
            });
        }
    },
};
