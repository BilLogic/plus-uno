import { expect, within } from 'storybook/test';

import { getScreenStoryId } from './ScreenPage.jsx';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from './toolkitScreens.js';

/**
 * Shared play-function assertions for a Toolkit Flow documentation page.
 * Verifies the heading, ordered step rows and their live state frames, optional
 * not-built note, Done when text, optional walk frame, and Screen links.
 *
 * @param {HTMLElement} canvasElement - Story canvas root element.
 * @param {object} flow - Flow record from a phase `*Flows.js` module.
 */
export const assertFlowPage = async (canvasElement, flow) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole('heading', { level: 1, name: flow.name })).toBeInTheDocument();

    const rows = flow.steps.map((st, idx) => canvas.getByTestId(`step-row-${st.number || idx + 1}`));
    for (const row of rows) {
        await expect(row).toBeInTheDocument();
    }

    const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
    const expected = flow.steps.map((st) => getScreenStoryId(TOOLKIT_STATES_PREFIXES[st.screen], st.state));
    await expect(shown).toEqual(expected);

    if (flow.notBuilt) {
        await expect(canvas.getByTestId('flow-not-built')).toHaveTextContent(flow.notBuilt);
    }

    await expect(canvas.getByText(flow.doneWhen)).toBeInTheDocument();

    if (flow.walk) {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Play the walk' })).toBeInTheDocument();
    }

    const uniqueScreens = [...new Set(flow.steps.map((st) => st.screen).filter(Boolean))];
    for (const screenName of uniqueScreens) {
        const screenLink = canvas.getByRole('link', { name: screenName });
        await expect(screenLink).toHaveAttribute('href', `./?path=/docs/${TOOLKIT_SCREEN_LINKS[screenName]}`);
    }
};

export default assertFlowPage;
