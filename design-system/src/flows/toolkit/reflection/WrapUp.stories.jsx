import ReflectionFlow from './ReflectionFlow.jsx';
import { renderReflection } from './renderReflection.jsx';

/**
 * Toolkit › Reflection › Wrap-up: this screen on its own, one story per state
 * the boards draw. A story opens the flow on the screen with `initialScreen`,
 * and can start from answers (`initialAnswers`) or with the gaps already
 * marked (`initialTried`). A story with a play is a test: `WrapUp.test.jsx`
 * runs each one on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/reflection/WrapUp.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Reflection/Wrap-up',
    component: ReflectionFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderReflection,
    args: { initialScreen: 'wrap-up' },
};

/** Step 3: the whole-session questions, then Submit. */
export const Default = {};
