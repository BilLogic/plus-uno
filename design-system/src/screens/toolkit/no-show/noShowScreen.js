import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './NoShowScreen.stories.jsx?raw';

export { purposeOf };

export const NO_SHOW_PURPOSE = purposeOf(screenStoriesRaw);

export const NO_SHOW_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.NoShowModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.NoShowModal.description,
        docsId: 'screens-toolkit-reflections-no-show-modal--docs',
    },
];

export const NO_SHOW_STATES_PREFIX = 'screens-toolkit-reflections-no-show';
