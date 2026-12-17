import { composeStories } from '@storybook/react';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, it } from 'vitest';

import * as stories from '@/screens/toolkit/no-show/NoShow.stories.jsx';

/**
 * The No-show flow's story test, run on jsdom beside the Storybook browser
 * run: the Whole flow story's play walks from the empty form to the sent
 * confirmation and back to Reflections.
 */
const { WholeFlow } = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › No-show', () => {
    it('walks from the empty form to the sent confirmation', async () => {
        await WholeFlow.run();
    }, 20000);
});
