import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as programAdministrationFlows from '@/flows/program-administration/programAdministrationFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './AiAccuracyScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of AiAccuracyScreen.stories.jsx */
export const AI_ACCURACY_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for the AI accuracy state stories */
export const AI_ACCURACY_STATES_PREFIX = 'screens-research-ai-accuracy-overview';

/** The Screen's docs page id. */
export const AI_ACCURACY_DOCS_ID = 'screens-research-ai-accuracy-overview--docs';

/** Owned parts of the AI accuracy screen, with purposes read directly from flow-parts.json. */
export const AI_ACCURACY_PARTS = [
    {
        name: FLOW_PARTS_DATA.Research.ReportsTable.name,
        purpose: FLOW_PARTS_DATA.Research.ReportsTable.description,
        docsId: 'screens-research-ai-accuracy-reports-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Research.AgreementTable.name,
        purpose: FLOW_PARTS_DATA.Research.AgreementTable.description,
        docsId: 'screens-research-ai-accuracy-agreement-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Research.ExperimentsTable.name,
        purpose: FLOW_PARTS_DATA.Research.ExperimentsTable.description,
        docsId: 'screens-research-ai-accuracy-experiments-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Research.ConfigurationsTable.name,
        purpose: FLOW_PARTS_DATA.Research.ConfigurationsTable.description,
        docsId: 'screens-research-ai-accuracy-configurations-table--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const AI_ACCURACY_PART_LINKS = Object.fromEntries(AI_ACCURACY_PARTS.map((p) => [p.name, p.docsId]));

/** The Flows that cross the AI accuracy screen */
export const AI_ACCURACY_FLOWS = flowsForScreen('Research/AI accuracy/Overview', [programAdministrationFlows]);
