import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './ReflectionScreen.stories.jsx?raw';

export { purposeOf };

export const REFLECTION_PURPOSE = purposeOf(screenStoriesRaw);

export const REFLECTION_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.SessionInfoCard.name,
        purpose: FLOW_PARTS_DATA.Toolkit.SessionInfoCard.description,
        docsId: 'screens-toolkit-reflections-session-info-card--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.StudentQuestionsSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.StudentQuestionsSection.description,
        docsId: 'screens-toolkit-reflections-student-questions-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.WholeSessionSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.WholeSessionSection.description,
        docsId: 'screens-toolkit-reflections-whole-session-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.FormFeedbackSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.FormFeedbackSection.description,
        docsId: 'screens-toolkit-reflections-form-feedback-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.RosterRecapSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.RosterRecapSection.description,
        docsId: 'screens-toolkit-reflections-roster-recap-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.RecordingUploadSection.name,
        purpose: FLOW_PARTS_DATA.Toolkit.RecordingUploadSection.description,
        docsId: 'screens-toolkit-reflections-recording-upload-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.SubmittedModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.SubmittedModal.description,
        docsId: 'screens-toolkit-reflections-submitted-modal--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.AiQuestionBlock.name,
        purpose: FLOW_PARTS_DATA.Toolkit.AiQuestionBlock.description,
        docsId: 'screens-toolkit-reflections-ai-question-block--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.AiNoteCleanup.name,
        purpose: FLOW_PARTS_DATA.Toolkit.AiNoteCleanup.description,
        docsId: 'screens-toolkit-reflections-ai-note-cleanup--docs',
    },
];

export const REFLECTION_STATES_PREFIX = 'screens-toolkit-reflections-detail';
