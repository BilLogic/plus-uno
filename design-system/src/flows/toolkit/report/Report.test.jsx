import { composeStories } from '@storybook/react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/report-what-happened/Report.stories.jsx';

/**
 * Flows › Toolkit › Report what happened on jsdom, beside the Storybook
 * browser run: the form opens on its own, the Whole flow story walks from
 * the empty form to the Report sent Modal, and every other story with a play
 * (submit with gaps among them) runs as its own test.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    // A story can end with focus on a reason, its example open in a Tooltip portaled to the body; blur first so it closes before the body is cleared.
    await act(async () => { document.activeElement?.blur?.(); });
    cleanup();
    await composed.ReportWhatHappened.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Report what happened', () => {
    it('opens on its own', async () => {
        render(<composed.ReportWhatHappened />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Report what happened' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
