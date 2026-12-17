import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './ReflectionsScreen.stories.jsx?raw';

export { purposeOf };

export const REFLECTIONS_PURPOSE = purposeOf(screenStoriesRaw);

export const REFLECTIONS_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.ReflectionsTable.name,
        purpose: FLOW_PARTS_DATA.Toolkit.ReflectionsTable.description,
        docsId: 'screens-toolkit-reflections-reflections-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.ReflectionChartsCard.name,
        purpose: FLOW_PARTS_DATA.Toolkit.ReflectionChartsCard.description,
        docsId: 'screens-toolkit-reflections-reflection-charts-card--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.ReflectionDueCard.name,
        purpose: FLOW_PARTS_DATA.Toolkit.ReflectionDueCard.description,
        docsId: 'screens-toolkit-reflections-reflection-due-card--docs',
    },
];

export const REFLECTIONS_STATES_PREFIX = 'screens-toolkit-reflections-overview';
