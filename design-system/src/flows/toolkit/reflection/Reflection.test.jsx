import { composeStories } from '@storybook/react';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, it } from 'vitest';

import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * The Reflection flow's story test, run on jsdom beside the Storybook browser
 * run: the Whole flow story's play walks the flow from the first screen to the
 * submitted confirmation, and another checks what Submit sends.
 */
const { WholeFlow, HiddenAnswersAreNotSent } = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await WholeFlow.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection', () => {
    it('walks from Session information to the submitted confirmation', async () => {
        await WholeFlow.run();
    }, 20000);

    it('sends only the answers that show', async () => {
        await HiddenAnswersAreNotSent.run();
    }, 20000);
});
