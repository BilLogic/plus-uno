import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './StudentsScreen.stories.jsx?raw';

export { purposeOf };

export const STUDENTS_PURPOSE = purposeOf(screenStoriesRaw);

export const STUDENTS_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.StudentsTable.name,
        purpose: FLOW_PARTS_DATA.Toolkit.StudentsTable.description,
        docsId: 'screens-toolkit-students-students-table--docs',
    },
];

export const STUDENTS_STATES_PREFIX = 'screens-toolkit-students-overview';
