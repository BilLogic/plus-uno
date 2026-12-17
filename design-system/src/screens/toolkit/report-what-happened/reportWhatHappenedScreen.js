import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './ReportWhatHappenedScreen.stories.jsx?raw';

export { purposeOf };

export const REPORT_WHAT_HAPPENED_PURPOSE = purposeOf(screenStoriesRaw);

export const REPORT_WHAT_HAPPENED_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.ReportCard.name,
        purpose: FLOW_PARTS_DATA.Toolkit.ReportCard.description,
        docsId: 'screens-toolkit-report-what-happened-report-card--docs',
    },
];

export const REPORT_WHAT_HAPPENED_STATES_PREFIX = 'screens-toolkit-report-what-happened-states';
