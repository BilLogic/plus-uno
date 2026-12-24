import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import OnboardingStepsTable from '@/flows/training/onboarding/OnboardingStepsTable.jsx';
import { lessonRowsOf, LESSONS, moduleRowsOf, MODULES } from '@/flows/training/onboarding/fixtures.js';
import * as stories from './OnboardingStepsTable.stories.jsx';

const STEPS = '[data-testid="onboarding-steps"]';
const MODULES_TABLE = `${STEPS} .plus-dynamic-table:first-of-type`;
const CURRENT_ROW = `${MODULES_TABLE} tbody tr:nth-child(5)`;
const LOCKED_ROW = `${MODULES_TABLE} tbody tr:nth-child(6)`;
// A cell shared by several rows: the part takes the first row whose marker fits, so cells of the current row do not stack their markers.
const ROWS = `${MODULES_TABLE} tbody`;

export const ANATOMY = [
    { label: 'Section heading', selector: `${STEPS} .plus-container-section-title`, component: 'Heading', description: '"Onboarding modules", then "Lessons"', side: 'top', at: 'start' },
    { label: 'Count', selector: `${STEPS} .plus-container-section-description`, component: 'Page-specific', description: 'Steps done of the table\'s steps: "4 of 10 done"', side: 'top', at: 'middle' },
    { label: 'Column heads', selector: `${MODULES_TABLE} thead tr`, component: 'DynamicTable', description: 'Module (or Lesson), Time, Status, and a hidden Action head', side: 'top', at: 'end' },
    { label: 'Title', selector: `${CURRENT_ROW} td:nth-child(1)`, component: 'Button, link', description: 'The step\'s number, its cover where it has one, then its title, which opens a done or current step', side: 'start', at: 'middle' },
    { label: 'Cover', selector: `${MODULES_TABLE} tbody tr:nth-child(1) td:nth-child(1) span[aria-hidden="true"]`, component: 'Image', description: 'A small 16:9 thumbnail of the module\'s or lesson\'s art, decorative; a step with no cover leaves its place empty', side: 'start', at: 'start' },
    { label: 'Locked title', selector: `${LOCKED_ROW} td:nth-child(1)`, component: 'Tooltip', description: 'A later module\'s title in the subtlest text; it takes focus, and its tooltip names the module that unlocks it', side: 'start', at: 'middle' },
    { label: 'Time', selector: `${ROWS} td:nth-child(2)`, component: 'DynamicTable, tabular', description: 'Minutes the step takes, in --ds-text-subtle', side: 'end', at: 'middle' },
    { label: 'Status', selector: `${ROWS} .plus-status`, component: 'StatusTag', description: 'Done (success), In progress (info), Locked or Not started (neutral)', side: 'end', at: 'middle' },
    { label: 'Action', selector: `${ROWS} td:nth-child(4) button`, component: 'Button, default, compact', description: 'One per row at most: Start on a lesson not started. The current module has none: the card above the tables continues it', side: 'end', at: 'middle' },
];

export const RULES = [
    'Modules go in strict order: a module opens once the one before it is done, and a locked title says which module unlocks it.',
    'A module or lesson with a cover shows it as a small 16:9 thumbnail before its title; one without keeps the place empty, so every title starts at the same left edge.',
    'Lessons are open alongside the modules; each one not started has its own Start.',
    'The step on the card above the tables has its button there, so its row draws none: the current module, or the next lesson once every module is done.',
    'While onboarding loads, each table keeps its heading and draws skeleton rows.',
];

const DEFAULT_PROPS = {
    modules: { meta: `4 of ${MODULES.length} done`, rows: moduleRowsOf(4) },
    lessons: { meta: `2 of ${LESSONS.length} done`, rows: lessonRowsOf(2) },
    onOpenModule: fn(),
    onOpenLesson: fn(),
    onStartLesson: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16393:57260"
        statePicker
        part="OnboardingStepsTable"
        flow="Training"
        component={OnboardingStepsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Training/Onboarding/Onboarding steps table',
    component: OnboardingStepsTable,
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
    name: 'Onboarding steps table',
    tags: TEST,
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the tables several times (the part, anatomy, states), so their names repeat.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${STEPS}`);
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

export const ModulesInProgress = {
    name: 'Modules in progress',
    tags: TEST,
    render: (args) => <OnboardingStepsTable {...args} />,
};

export const Loading = {
    name: 'Loading',
    tags: TEST,
    args: { isLoading: true },
    render: (args) => <OnboardingStepsTable {...args} />,
};
