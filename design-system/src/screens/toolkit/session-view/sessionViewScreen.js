import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './SessionViewScreen.stories.jsx?raw';

export { purposeOf };

export const SESSION_VIEW_PURPOSE = purposeOf(screenStoriesRaw);

export const SESSION_VIEW_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.StudentTable.name,
        purpose: FLOW_PARTS_DATA.Toolkit.StudentTable.description,
        docsId: 'screens-toolkit-sessions-student-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.StudentModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.StudentModal.description,
        docsId: 'screens-toolkit-sessions-student-modal--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.ChecklistRow.name,
        purpose: FLOW_PARTS_DATA.Toolkit.ChecklistRow.description,
        docsId: 'screens-toolkit-sessions-checklist-row--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.GoalCheckInSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.GoalCheckInSection.description,
        docsId: 'screens-toolkit-sessions-goal-check-in-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.RosterChangesSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.RosterChangesSection.description,
        docsId: 'screens-toolkit-sessions-roster-changes-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.AddToRosterModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.AddToRosterModal.description,
        docsId: 'screens-toolkit-sessions-add-to-roster-modal--docs',
    },
];

export const SESSION_VIEW_STATES_PREFIX = 'screens-toolkit-sessions-detail';
