import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import NoShowFlow from './NoShowFlow.jsx';
import { NO_SHOW_REASONS } from './NoShowFlow.fixtures.js';
import { chooseReason, reasonField } from './NoShowFlow.play.js';
import { renderNoShow } from './renderNoShow.jsx';

/**
 * Toolkit › No-show: the short form a tutor who was not marked present sends
 * Sam R. in place of a reflection, then the sent confirmation. The whole flow
 * clicks through from the empty form to the confirmation; each screen also
 * opens on its own, in its own stories file under this title. Answers live in
 * memory and reset on reload.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/no-show/NoShow.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/No-show',
    component: NoShowFlow,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

/**
 * The whole flow: the empty form, the Reason menu with its seven reasons in
 * order, Other opening "What happened?", the optional note, then Submit and
 * the confirmation, whose button goes back to Reflections.
 */
export const WholeFlow = {
    name: 'Whole flow',
    render: renderNoShow,
    args: { onLeave: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);

        await canvas.findByRole('heading', { level: 1, name: 'Missed session' });
        await expect(canvas.getByText('Lincoln Middle · Ms. Whitaker · Thu Nov 5, 3:30 to 4:30')).toBeInTheDocument();
        await expect(canvas.getByText("You weren't marked present. Tell Sam R. what happened.")).toBeInTheDocument();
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
