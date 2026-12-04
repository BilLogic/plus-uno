import { expect, userEvent, waitFor, within } from 'storybook/test';

import NoShowFlow from './NoShowFlow.jsx';
import { NO_SHOW_REASONS } from './NoShowFlow.fixtures.js';
import { chooseReason, reasonField } from './NoShowFlow.play.js';
import { renderNoShow } from './renderNoShow.jsx';

/**
 * Toolkit › No-show › Form: the Missed session form on its own, one story per
 * state the boards draw (8.1 to 8.4). A story opens the flow with its props:
 * answers to start from (`initialAnswers`) or the gaps already marked
 * (`initialTried`); Reason open's play opens the menu as the tutor does. A
 * story named for a board rests on that board. Walks through and past a
 * state are the `Test:` stories at the end, kept out of the sidebar (`!dev`).
 * A story with a play is a test: `Form.test.jsx` runs each one on jsdom, and
 * the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/no-show/Form.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/No-show/Form',
    component: NoShowFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    render: renderNoShow,
};

/** The one-line error a field shows under itself: the text inside its error caption, which is the alert. */
const fieldError = (canvas, text) => canvas.queryByText(text, { selector: '[role="alert"] *' });

/** Test stories run in the suite but stay out of the sidebar. */
const TEST = ['!dev'];

/* ---------- the boards: each story rests on its state ---------- */

/** 8.1 — The untouched form: Reason shows "Choose a reason". */
export const Default = {};

/** 8.2 — The Reason menu open on its seven reasons, Other last. The play opens it, as the tutor does. */
export const ReasonOpen = {
    name: 'Reason open',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(reasonField(canvas));
        const options = await within(canvasElement.ownerDocument.body).findAllByRole('option');
        await expect(options.map((option) => option.textContent.trim())).toEqual(NO_SHOW_REASONS);
    },
};

/** 8.3 — Other chosen: the required "What happened?" opens under Reason. */
export const Other = {
    args: { initialAnswers: { reason: 'Other' } },
};

/** 8.4 — Submit with no reason: Reason is marked with "Choose one" in place. */
export const SubmitWithoutReason = {
    name: 'Error',
    args: { initialTried: true },
};

/* ---------- walks through and past a state ---------- */

/**
 * Submit with gaps marks each blank required field in place and keeps the
 * tutor on the form. After that first Submit the marks stay live: picking
 * Other with "What happened?" blank marks it at once, filling a field clears
 * its mark, and Submit goes on to the confirmation.
 */
export const SubmitWithGaps = {
    name: 'Test: submit with gaps',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const submit = () => userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

        await canvas.findByRole('heading', { level: 1, name: 'Missed session' });
        await expect(fieldError(canvas, 'Choose one'), 'nothing is marked before Submit').toBeNull();
        await expect(reasonField(canvas)).toHaveAttribute('aria-required', 'true');

        await submit();
        await expect(canvas.getByText('Choose one')).toBeInTheDocument();
        await expect(reasonField(canvas)).toHaveAttribute('aria-invalid', 'true');
        await waitFor(() => expect(reasonField(canvas)).toHaveFocus());
        await expect(canvas.queryByRole('dialog'), 'the tutor stays on the form').toBeNull();

        await chooseReason(canvasElement, 'Other');
        await expect(reasonField(canvas), 'a chosen reason clears its mark').not.toHaveAttribute('aria-invalid', 'true');
        const whatHappened = canvas.getByRole('textbox', { name: 'What happened?' });
        await expect(whatHappened).toHaveAttribute('aria-required', 'true');
        await expect(fieldError(canvas, 'Say what happened'), 'after a failed Submit, Other opened blank is marked at once').toBeInTheDocument();
        await expect(whatHappened).toHaveAttribute('aria-invalid', 'true');

        await submit();
        await waitFor(() => expect(whatHappened).toHaveFocus());
        await expect(canvas.queryByRole('dialog')).toBeNull();

        await userEvent.type(whatHappened, 'My bus never came.');
        // The caption leaves with an exit motion, so the field's own state says the mark is gone.
        await expect(whatHappened).not.toHaveAttribute('aria-invalid', 'true');
        await submit();
        await canvas.findByRole('dialog', { name: 'Sent to Sam R.' });
    },
};
