import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';

/**
 * Toolkit › Reflection › Students: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `Students.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/Students.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection/Students',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderReflection,
    args: { initialScreen: 'students' },
};

/** Step 2: one section per present or late student. */
export const Default = {};
