import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './FeedbackScreen.stories.jsx?raw';

export { purposeOf };

export const FEEDBACK_PURPOSE = purposeOf(screenStoriesRaw);

export const FEEDBACK_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.FeedbackItem.name,
        purpose: FLOW_PARTS_DATA.Toolkit.FeedbackItem.description,
        docsId: 'screens-toolkit-feedback-feedback-item--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.FeedbackStreak.name,
        purpose: FLOW_PARTS_DATA.Toolkit.FeedbackStreak.description,
        docsId: 'screens-toolkit-feedback-feedback-streak--docs',
    },
];

export const FEEDBACK_STATES_PREFIX = 'screens-toolkit-feedback-overview';
