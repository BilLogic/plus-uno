import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import screenStoriesRaw from './ReflectionScreen.stories.jsx?raw';

export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return '';
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    return body.split('\n\n')[0].replace(/\s+/g, ' ').trim();
}

export const REFLECTION_PURPOSE = purposeOf(screenStoriesRaw);

export const REFLECTION_PARTS = [
    {
        name: 'Session info card',
        purpose: FLOW_PARTS_DATA.Toolkit.SessionInfoSection.description,
        docsId: 'screens-toolkit-reflection-session-info-card--docs',
    },
    {
        name: 'Student questions section',
        purpose: FLOW_PARTS_DATA.Toolkit.StudentQuestions.description,
        docsId: 'screens-toolkit-reflection-student-questions-section--docs',
    },
    {
        name: 'Whole session section',
        purpose: FLOW_PARTS_DATA.Toolkit.WholeSessionSection.description,
        docsId: 'screens-toolkit-reflection-whole-session-section--docs',
    },
    {
        name: 'Form feedback section',
        purpose: FLOW_PARTS_DATA.Toolkit.FormFeedbackSection.description,
        docsId: 'screens-toolkit-reflection-form-feedback-section--docs',
    },
    {
        name: 'Roster recap section',
        purpose: FLOW_PARTS_DATA.Toolkit.RosterRecapSection.description,
        docsId: 'screens-toolkit-reflection-roster-recap-section--docs',
    },
    {
        name: 'Recording upload section',
        purpose: FLOW_PARTS_DATA.Toolkit.RecordingUpload.description,
        docsId: 'screens-toolkit-reflection-recording-upload-section--docs',
    },
    {
        name: 'Submitted modal',
        purpose: FLOW_PARTS_DATA.Toolkit.SubmittedConfirmation.description,
        docsId: 'screens-toolkit-reflection-submitted-modal--docs',
    },
    {
        name: 'AI question block',
        purpose: FLOW_PARTS_DATA.Toolkit.AiQuestionBlock.description,
        docsId: 'screens-toolkit-reflection-ai-question-block--docs',
    },
    {
        name: 'AI note cleanup',
        purpose: FLOW_PARTS_DATA.Toolkit.AiNoteCleanup.description,
        docsId: 'screens-toolkit-reflection-ai-note-cleanup--docs',
    },
];

export const REFLECTION_STATES_PREFIX = 'screens-toolkit-reflection-states';
