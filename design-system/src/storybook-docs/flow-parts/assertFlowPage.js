import { expect, within } from 'storybook/test';

import { displayScreenName, doneWhenLine } from './FlowPage.jsx';
import { getScreenStoryId } from './ScreenPage.jsx';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from './toolkitScreens.js';

/** Looks up a Screen map by qualified key first, then plain display name. */
const lookupScreen = (map, screenKey) => map[screenKey] ?? map[displayScreenName(screenKey)];

/**
 * Shared play-function assertions for a Flow documentation page.
 * Verifies the heading, ordered step rows and their live state frames, optional
 * not-built note, Done when text, optional walk frame, scenario and path, and the Starts from link.
 *
 * @param {HTMLElement} canvasElement - Story canvas root element.
 * @param {object} flow - Flow record from a phase `*Flows.js` module.
 * @param {{ screenLinks?: Record<string, string>, statesPrefixes?: Record<string, string> }} [maps] - The page's own maps, when its Flow starts or runs outside Toolkit.
 */
export const assertFlowPage = async (canvasElement, flow, { screenLinks = TOOLKIT_SCREEN_LINKS, statesPrefixes = TOOLKIT_STATES_PREFIXES } = {}) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('heading', { level: 1, name: flow.name })).toBeInTheDocument();

    const rows = flow.steps.map((st, idx) => canvas.getByTestId(`step-row-${st.number || idx + 1}`));
    for (const row of rows) {
        await expect(row).toBeInTheDocument();
    }

    const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
    const expected = flow.steps.map((st) => getScreenStoryId(lookupScreen(statesPrefixes, st.screen), st.state));
    await expect(shown).toEqual(expected);

    if (flow.notBuilt) {
        await expect(canvas.getByTestId('flow-not-built')).toHaveTextContent(flow.notBuilt);
    }

    await expect(canvas.getByText(doneWhenLine(flow.doneWhen))).toBeInTheDocument();

    if (flow.walk) {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Play the walk' })).toBeInTheDocument();
    }

    // Scenario and path, as the record carries them
    const scenarioLine = canvas.getByTestId('flow-scenario');
    await expect(scenarioLine).toHaveTextContent(flow.scenario);
    if (flow.path) await expect(scenarioLine).toHaveTextContent(flow.path);

    // Starts from: the Screen the first step opens, linked to its page
    const startKey = flow.steps[0].screen;
    const startLink = canvas.getByRole('link', { name: displayScreenName(startKey) });
    await expect(startLink).toHaveAttribute('href', `./?path=/docs/${lookupScreen(screenLinks, startKey)}`);
};

export default assertFlowPage;
