import { expect, within } from 'storybook/test';

import NoShowFlow from './NoShowFlow.jsx';
import { renderNoShow } from './renderNoShow.jsx';

/**
 * Toolkit › No-show › Sent: the confirmation on its own, over the form the
 * tutor sent, as board 8.5 draws it. A story with a play is a test:
 * `Sent.test.jsx` runs each one on jsdom, and the Storybook run in the
 * browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/no-show/Sent.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/No-show/Sent',
    component: NoShowFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderNoShow,
};

/** 8.5 — Sent over the filled form: Sam R. decides if it is excused; one way back to Reflections. */
export const Default = {
    name: 'Sent',
    args: {
        initialScreen: 'sent',
        initialAnswers: { reason: 'Family emergency', notes: 'I had to take my sister to urgent care.' },
    },
    play: async ({ canvasElement }) => {
        const dialog = await within(canvasElement).findByRole('dialog', { name: 'Sent to Sam R.' });
        await expect(dialog).toHaveTextContent('Sam R. decides if it is excused.');
        await expect(within(dialog).getAllByRole('button')).toHaveLength(1);
        await expect(within(dialog).getByRole('button', { name: 'Back to reflections' })).toBeInTheDocument();
    },
};
