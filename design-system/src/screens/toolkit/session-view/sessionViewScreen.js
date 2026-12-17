import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './SessionViewScreen.stories.jsx?raw';

export { purposeOf };

export const SESSION_VIEW_PURPOSE = purposeOf(screenStoriesRaw);

export const SESSION_VIEW_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.StudentTable.name,
        purpose: FLOW_PARTS_DATA.Toolkit.StudentTable.description,
        docsId: 'screens-toolkit-session-view-student-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.StudentModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.StudentModal.description,
        docsId: 'screens-toolkit-session-view-student-modal--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.ChecklistRow.name,
        purpose: FLOW_PARTS_DATA.Toolkit.ChecklistRow.description,
        docsId: 'screens-toolkit-session-view-checklist-row--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.GoalCheckInSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.GoalCheckInSection.description,
        docsId: 'screens-toolkit-session-view-goal-check-in-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.RosterChangesSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.RosterChangesSection.description,
        docsId: 'screens-toolkit-session-view-roster-changes-section--docs',
    },
];

export const SESSION_VIEW_STATES_PREFIX = 'screens-toolkit-session-view-states';
