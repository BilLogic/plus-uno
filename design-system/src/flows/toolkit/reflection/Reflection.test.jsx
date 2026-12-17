import { composeStories } from '@storybook/react';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, it } from 'vitest';

import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * The Reflection flow's story test, run on jsdom beside the Storybook browser
 * run: the Whole flow story's play walks the flow from the first screen to the
 * submitted confirmation.
 */
const { WholeFlow } = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection', () => {
    it('walks from Session information to the submitted confirmation', async () => {
        await WholeFlow.run();
    }, 20000);
});
