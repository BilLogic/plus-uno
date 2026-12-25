import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import NoShowFlow from "@/flows/toolkit/no-show/NoShowFlow.jsx";
import { NO_SHOW_REASONS } from "@/flows/toolkit/no-show/NoShowFlow.fixtures.js";
import { chooseReason, reasonField } from "@/flows/toolkit/no-show/NoShowFlow.play.js";
import { renderNoShow } from "@/flows/toolkit/no-show/renderNoShow.jsx";

export default {
    title: "Screens/Toolkit/Reflections/No-show",
    component: NoShowFlow,
    tags: ["!dev", "!autodocs"],
    parameters: { layout: "fullscreen", fullPage: true },
    render: renderNoShow,
};

const fieldError = (canvas, text) => canvas.queryByText(text, { selector: '[role="alert"] *' });
const TEST = ["!dev"];

export const WholeFlow = {
    name: 'Whole flow',
    render: renderNoShow,
    args: { onLeave: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);

        await canvas.findByRole('heading', { level: 1, name: 'Missed session' });
        await expect(canvas.getByText('Lincoln Middle · Ms. Whitaker · Thu Nov 5, 3:30–4:30 PM')).toBeInTheDocument();
        await expect(canvas.getByText("You weren't marked present. Tell Sam R. what happened. You can’t edit it after you submit.")).toBeInTheDocument();
        await expect(reasonField(canvas)).toHaveTextContent('Choose a reason');
        await expect(canvas.queryByRole('textbox', { name: 'What happened?' }), 'What happened? waits for Other').toBeNull();

        await userEvent.click(reasonField(canvas));
        const options = await body.findAllByRole('option');
        await expect(options.map((option) => option.textContent.trim())).toEqual(NO_SHOW_REASONS);
        await userEvent.click(body.getByRole('option', { name: 'Other' }));

        const whatHappened = await canvas.findByRole('textbox', { name: 'What happened?' });
        await userEvent.type(whatHappened, 'My car broke down on the way.');
        await userEvent.type(canvas.getByRole('textbox', { name: /^Anything to add\?/ }), 'I called the school office.');

        await chooseReason(canvasElement, 'Family emergency');
        await expect(canvas.queryByRole('textbox', { name: 'What happened?' }), 'only Other asks what happened').toBeNull();

        await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
        const sent = await canvas.findByRole('dialog', { name: 'Sent to Sam R.' });
        await expect(sent).toHaveTextContent('Sam R. decides if it is excused.');
        const back = within(sent).getByRole('button', { name: 'Back to reflections' });
        await waitFor(() => expect(back).toHaveFocus());
        await expect(canvas.queryByRole('button', { name: 'Submit' }), 'the form is out of reach behind the confirmation').toBeNull();

        await userEvent.click(back);
        await expect(args.onLeave).toHaveBeenCalledTimes(1);
    },
};


/* ---------- Form states ---------- */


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
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/no-show/NoShow.stories.jsx
 */

/** The one-line error a field shows under itself: the text inside its error caption, which is the alert. */

/** Test stories run in the suite but stay out of the sidebar. */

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


/* ---------- Sent state ---------- */


/**
 * Toolkit › No-show › Sent: the confirmation on its own, over the form the
 * tutor sent, as board 8.5 draws it. A story with a play is a test:
 * `Sent.test.jsx` runs each one on jsdom, and the Storybook run in the
 * browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/no-show/NoShow.stories.jsx
 */

/** 8.5 — Sent over the filled form: Sam R. decides if it is excused; one way back to Reflections. */
export const Sent = {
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

/** A send that fails the first time and lands the second. */
const failsOnce = () => {
    let sends = 0;
    return fn(() => {
        sends += 1;
        return sends === 1
            ? new Promise((resolve, reject) => setTimeout(() => reject(new Error('offline')), 300))
            : Promise.resolve();
    });
};

/** Test: a Submit that fails keeps the form and says so; Try again sends it. */
export const TestSubmitFails = {
    name: 'Test: a failed Submit is told',
    tags: TEST,
    args: { initialAnswers: { reason: 'Illness' }, onSubmit: failsOnce() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const submit = await canvas.findByRole('button', { name: 'Submit' });
        await userEvent.click(submit);
        await waitFor(() => expect(submit).toHaveAttribute('aria-busy', 'true'));
        await canvas.findByText('Your explanation didn’t submit');
        await expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull();
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Sent to Sam R.' });
        await expect(args.onSubmit).toHaveBeenCalledTimes(2);
    },
};
