import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentsPager from './StudentsPager.jsx';
import * as stories from './StudentsPager.stories.jsx';

const PAGER = '[data-testid="students-pager"]';

export const ANATOMY = [
    { label: 'Range', selector: `${PAGER} .body-sm`, component: 'Page-specific, --ds-text-subtle, tabular', description: '"1 to 50 of 189"', side: 'top', at: 'start' },
    { label: 'Previous', selector: `${PAGER} nav li:first-child button`, component: 'Pagination', description: 'Steps back one page; off on the first page', side: 'top', at: 'middle' },
    { label: 'Current page', selector: `${PAGER} nav [aria-current="page"]`, component: 'Pagination, selected', description: 'Selected fill and outline', side: 'end', at: 'middle' },
    { label: 'Next', selector: `${PAGER} nav li:last-child button`, component: 'Pagination', description: 'Steps on one page', side: 'top', at: 'end' },
];

export const RULES = [
    'The pager shows only once a list passes 50; it hides while the list loads or matches no one.',
    'Previous is off on the first page.',
];

const DEFAULT_PROPS = {
    total: 189,
    page: 1,
    onPageChange: fn(),
};

const renderPage = () => (
    <PartPage
        part="StudentsPager"
        flow="Toolkit"
        component={StudentsPager}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Flows/Toolkit/Parts/Students paging',
    component: StudentsPager,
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

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Students paging',
    parameters: {
        a11y: {
            config: {
                // The Part page draws the pager several times (the part, anatomy, states), so their navigations share one name, colliding under landmark-unique.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const FourPages = {
    name: '189 students',
    render: (args) => <StudentsPager {...args} />,
};

export const ThreePages = {
    name: '103 students',
    args: { total: 103 },
    render: (args) => <StudentsPager {...args} />,
};
