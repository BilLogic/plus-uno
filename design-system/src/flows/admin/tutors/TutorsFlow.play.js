import { expect, userEvent, waitFor, within } from 'storybook/test';

import { DESKTOP, expectModalInWindow } from '@/storybook-docs/lib/modal-in-window.js';
import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * From the Tutor list, opens Add tutors, then a tutor's Remove Modal: each
 * reads whole in the window over the covered Frame, Escape closes it, and
 * focus goes back to what opened it. The window is a desktop's from the start:
 * in the app, a resize that docks the Sidebar draws the page afresh.
 */
const walkTutorsModals = async (canvasElement) => {
    const canvas = within(canvasElement);
    const closesOnEscape = async (name, opener, role = 'dialog') => {
        const getDialog = () => canvas.getByRole(role, { name });
        await canvas.findByRole(role, { name });
        await expectModalInWindow(canvasElement, getDialog, [DESKTOP]);
        await waitFor(() => expect(getDialog()).toContainElement(canvasElement.ownerDocument.activeElement));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole(role, { name })).toBeNull());
        await waitFor(() => expect(opener).toHaveFocus());
    };

    const addTutors = await canvas.findByRole('button', { name: 'Add tutors' });
    await userEvent.click(addTutors);
    await closesOnEscape('Add a new tutor', addTutors);

    await userEvent.click(within(canvas.getByRole('main')).getByRole('button', { name: 'Ben Carter' }));
    await canvas.findByRole('heading', { level: 1, name: 'Ben Carter' });
    await waitFor(() => expect(canvasElement.querySelector('[data-drill-stage]')).toHaveAttribute('data-drill-phase', 'settled'), { timeout: 4000 });
    const more = canvas.getByRole('button', { name: 'More actions' });
    await userEvent.click(more);
    await clickWhenPointable(await within(canvasElement.ownerDocument.body).findByRole('menuitem', { name: 'Remove from PLUS' }));
    await closesOnEscape('Remove Ben Carter from PLUS?', more, 'alertdialog');
};

export const openTutorsModals = async (canvasElement) => {
    // jsdom has no window to size: there the walk checks Escape and focus alone.
    if (navigator.userAgent.includes('jsdom')) return walkTutorsModals(canvasElement);
    return withTestViewport(...DESKTOP, () => walkTutorsModals(canvasElement));
};
