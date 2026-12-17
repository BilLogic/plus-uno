import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as onboardingFlows from '@/flows/onboarding/onboardingFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './OnboardingScreen.stories.jsx?raw';

export { purposeOf };

/** The Screen's purpose, read from the meta docblock of OnboardingScreen.stories.jsx. */
export const ONBOARDING_PURPOSE = purposeOf(screenStoriesRaw);

/** The Screen's docs page id, which Training Flows and Overview link to. */
export const ONBOARDING_DOCS_ID = 'screens-training-onboarding-overview--docs';

/** Owned parts for the Onboarding screen, with purposes read directly from flow-parts.json. */
export const ONBOARDING_PARTS = [
    {
        name: FLOW_PARTS_DATA.Training.OnboardingStepsTable.name,
        purpose: FLOW_PARTS_DATA.Training.OnboardingStepsTable.description,
        docsId: 'screens-training-onboarding-onboarding-steps-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Training.CertificateCard.name,
        purpose: FLOW_PARTS_DATA.Training.CertificateCard.description,
        docsId: 'screens-training-onboarding-certificate-card--docs',
    },
    {
        name: FLOW_PARTS_DATA.Training.OnboardingModuleCard.name,
        purpose: FLOW_PARTS_DATA.Training.OnboardingModuleCard.description,
        docsId: 'screens-training-onboarding-onboarding-module-card-lead-tutor--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const ONBOARDING_PART_LINKS = Object.fromEntries(ONBOARDING_PARTS.map((p) => [p.name, p.docsId]));

/** Flows that cross the Onboarding screen. */
export const ONBOARDING_FLOWS = flowsForScreen('Training/Onboarding/Overview', onboardingFlows);

/** The Storybook story prefix for Onboarding state stories. */
export const ONBOARDING_STATES_PREFIX = 'screens-training-onboarding-overview';
