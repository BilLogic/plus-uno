import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './LeadSessionScreen.stories.jsx?raw';

export const LEAD_SESSION_PURPOSE = purposeOf(screenStoriesRaw);

export const LEAD_SESSION_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.ChecklistRow.name,
        purpose: FLOW_PARTS_DATA.Toolkit.ChecklistRow.description,
        docsId: 'screens-toolkit-sessions-checklist-row--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.RosterSectionLeadTutor.name,
        purpose: FLOW_PARTS_DATA.Toolkit.RosterSectionLeadTutor.description,
        docsId: 'screens-toolkit-sessions-roster-section-lead-tutor--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.AddTutorModalLeadTutor.name,
        purpose: FLOW_PARTS_DATA.Toolkit.AddTutorModalLeadTutor.description,
        docsId: 'screens-toolkit-sessions-add-tutor-modal-lead-tutor--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.AssignmentsSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.AssignmentsSection.description,
        docsId: 'screens-toolkit-sessions-assignments-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.RequestTutorsPanelLeadTutor.name,
        purpose: FLOW_PARTS_DATA.Toolkit.RequestTutorsPanelLeadTutor.description,
        docsId: 'screens-toolkit-sessions-request-tutors-panel-lead-tutor--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.StudentTable.name,
        purpose: FLOW_PARTS_DATA.Toolkit.StudentTable.description,
        docsId: 'screens-toolkit-sessions-student-table--docs',
    },
];

export const LEAD_SESSION_STATES_PREFIX = 'screens-toolkit-sessions-detail-lead-tutor';
