import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import EscalationsTable from '@/flows/admin/sessions/EscalationsTable.jsx';
import EscalationPanel from '@/flows/admin/sessions/EscalationPanel.jsx';
import { ESCALATIONS } from '@/flows/admin/sessions/escalationFixtures.js';
import { NOW } from '@/flows/admin/sessions/scheduleFixtures.js';
import * as stories from './EscalationsTable.stories.jsx';

const escalation = (id) => ESCALATIONS.find((e) => e.id === id);
const PANEL_PROPS = {
    supervisor: 'Sam Rivera',
    now: NOW,
    draft: { note: '', isShared: false },
    onDraft: fn(),
    onChange: fn(),
    onCloseEscalation: fn(),
    onOpenSession: fn(),
    onNext: fn(),
    onClose: fn(),
};
const Q = '[data-testid="escalations"]';

export const ANATOMY = [
    { label: 'Due rule', selector: `${Q} .plus-container-section-description`, component: 'Page-specific', description: 'When each priority is due', side: 'top', at: 'start' },
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches escalations by person, tutor, school or words', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Status (Open, Closed), Scope and Concern, right after Search', side: 'top', at: 'end' },
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable', description: 'Sortable columns, the soonest due first', side: 'end', at: 'middle' },
    { label: 'Row link', selector: `${Q} tbody a`, component: 'DynamicTable row link, Avatar', description: 'Who it is about, with the tutor who raised it and the school; opens the Panel', side: 'start', at: 'middle' },
    { label: 'Priority', selector: `${Q} tbody .plus-status`, component: 'StatusTag', description: 'High in red, Medium and Low in gray', side: 'bottom', at: 'middle' },
    { label: 'Others', selector: `${Q} button:not(.plus-filter-btn):last-of-type`, component: 'Button', description: 'How many are open for other supervisors, and Show all tutors', side: 'bottom', at: 'start' },
];

export const RULES = [
    'Scope opens on My tutors: escalations from the supervisor’s own tutors, and any they own whoever’s tutor raised it. The table says how many more are open for others.',
    'High is due the next school day, Medium and Low in 2 school days. Weekends do not count. A due date set by hand stays when the priority changes.',
    'A new escalation starts at Medium, and the supervisor changes it.',
    'Priority, owner and due date save as they change. One that does not save goes back, and a Flag says so with Try again.',
    'Closing asks for a note. It leaves the queue as its own Flag with Undo, and is recorded once: when the Flag’s time ends, it is dismissed or the page is left.',
    'The tutor who raised it always sees Closed. They get the note, by email, only when it is shared, and the switch says which.',
    'A note stays with its escalation when the Panel steps away and back. If someone else closes the escalation first, the Panel says so and the note is not sent.',
    'Closed escalations are read only.',
];

const DEFAULT_PROPS = {
    escalations: ESCALATIONS,
    supervisor: 'Sam Rivera',
    now: NOW,
    onChange: fn(),
    onClose: fn(),
    onUndoClose: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16878:194424"
        part="EscalationsTable"
        statePicker
        flow="Admin"
        component={EscalationsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Escalations table',
    component: EscalationsTable,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Escalations table',
    tags: ['!dev'],
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the part several times (the part, anatomy, states), so its landmarks share one name.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${Q}`);
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        expect(canvasElement.querySelector('[data-testid="part-properties"]')).not.toBeNull();
        await anatomyPartsAreWhole(canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Open = {
    tags: ['!dev'],
    name: 'Open',
    render: (args) => <EscalationsTable {...args} />,
};

export const AllTutors = {
    tags: ['!dev'],
    name: 'All tutors',
    args: { defaultFilters: { scope: 'all' } },
    render: (args) => <EscalationsTable {...args} />,
};

export const Closed = {
    tags: ['!dev'],
    name: 'Closed',
    args: { defaultFilters: { status: 'closed' } },
    render: (args) => <EscalationsTable {...args} />,
};

export const EscalationPanelOpen = {
    tags: ['!dev'],
    name: 'Escalation Panel',
    render: () => <EscalationPanel {...PANEL_PROPS} escalation={escalation('jalen-thompson')} />,
};

export const SharedNote = {
    tags: ['!dev'],
    name: 'Note shared with the tutor',
    render: () => <EscalationPanel {...PANEL_PROPS} escalation={escalation('jalen-thompson')} draft={{ note: 'Talked with Jalen and his teacher. He moves to a smaller group on Monday.', isShared: true }} />,
};

export const FromACoachingReview = {
    tags: ['!dev'],
    name: 'From a coaching review',
    render: () => <EscalationPanel {...PANEL_PROPS} escalation={escalation('theo-lang')} />,
};

export const ClosedPanel = {
    tags: ['!dev'],
    name: 'Closed escalation Panel',
    render: () => <EscalationPanel {...PANEL_PROPS} escalation={escalation('kiera-wintervale')} />,
};

export const NoOpenEscalations = {
    tags: ['!dev'],
    name: 'No open escalations',
    args: { escalations: ESCALATIONS.filter((e) => e.closed) },
    render: (args) => <EscalationsTable {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <EscalationsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <EscalationsTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <EscalationsTable {...args} />,
};
