import { userEvent, within } from 'storybook/test';

/** The Reason field, named by its label. */
export const reasonField = (canvas) => canvas.getByRole('combobox', { name: /^Reason/ });

/** Picks `reason` from the Reason menu; the list renders outside the canvas. */
export const chooseReason = async (canvasElement, reason) => {
    await userEvent.click(reasonField(within(canvasElement)));
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('option', { name: reason }));
};
