import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import screenStoriesRaw from './SessionViewScreen.stories.jsx?raw';

export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return '';
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    return body.split('\n\n')[0].replace(/\s+/g, ' ').trim();
}

export const SESSION_VIEW_PURPOSE = purposeOf(screenStoriesRaw);

export const SESSION_VIEW_PARTS = [
    {
        name: 'Student table',
        purpose: FLOW_PARTS_DATA.Toolkit.StudentRows.description,
        docsId: 'screens-toolkit-session-view-student-table--docs',
    },
    {
        name: 'Student modal',
        purpose: FLOW_PARTS_DATA.Toolkit.StudentPopup.description,
        docsId: 'screens-toolkit-session-view-student-modal--docs',
    },
    {
        name: 'Checklist row',
        purpose: FLOW_PARTS_DATA.Toolkit.ChecklistRow.description,
        docsId: 'screens-toolkit-session-view-checklist-row--docs',
    },
    {
        name: 'Goal check-in section',
        purpose: FLOW_PARTS_DATA.Toolkit.GoalCheckin.description,
        docsId: 'screens-toolkit-session-view-goal-check-in-section--docs',
    },
    {
        name: 'Roster changes section',
        purpose: FLOW_PARTS_DATA.Toolkit.RosterChanges.description,
        docsId: 'screens-toolkit-session-view-roster-changes-section--docs',
    },
];

export const SESSION_VIEW_STATES_PREFIX = 'screens-toolkit-session-view-states';
