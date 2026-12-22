import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button, Modal } from '@/components';

/**
 * Rows a person can remove, and the plays that press through removing them.
 * Stories only: the Static, Dynamic and Tree tables all keep focus the same way.
 */

const NAMES = ['Jordan Blake', 'Casey Rivera', 'Morgan Lee', 'Priya Shah'];

/** The names left, a Remove button for one, and the Modal that asks first when `asks`. */
export const useRemovable = ({ asks = false, initial = NAMES } = {}) => {
    const [names, setNames] = React.useState(initial);
    const [asking, setAsking] = React.useState(null);
    const remove = (name) => setNames((rest) => rest.filter((other) => other !== name));
    const removeButton = (name) => (
        <Button key="remove" text={`Remove ${name}`} appearance="subtle" spacing="compact" onClick={() => (asks ? setAsking(name) : remove(name))} />
    );
    const modal = asks && (
        <Modal
            open={asking !== null}
            title="Remove this person?"
            onClose={() => setAsking(null)}
            primaryButton={{ text: 'Yes, remove', onClick: () => { remove(asking); setAsking(null); } }}
        />
    );
    return { names, setNames, remove, removeButton, modal };
};

const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

/**
 * Removes rows by keyboard. Focus goes to the next row, the one before at the
 * end, then where `whenEmpty` says. It never lands on Remove, so a second
 * press, or a key held down, takes no second row. `landing` finds what takes
 * focus in a person's row.
 */
export const removeRowsPlay = ({ asks = false, landing, whenEmpty }) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    const removeOf = (name) => canvas.getByRole('button', { name: `Remove ${name}` });
    const left = () => canvas.getAllByRole('button', { name: /^Remove / }).length;
    const press = async (name) => {
        removeOf(name).focus();
        // Held down: the key repeats before it is let go.
        await userEvent.keyboard(asks ? '{Enter}' : '{Enter>5/}');
        if (!asks) return;
        const yes = await page.findByRole('button', { name: 'Yes, remove' });
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement.closest('[role="dialog"]')).not.toBeNull());
        yes.focus();
        await userEvent.keyboard('{Enter>5/}');
    };
    const expectOn = async (name, rows) => {
        await waitFor(() => expect(landing(canvas, name)).toHaveFocus());
        await pause(500);
        await expect(landing(canvas, name), 'focus stays once the rows have settled').toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await pause(100);
        await expect(left(), 'pressing Enter again removes no one').toBe(rows);
        await expect(page.queryByRole('dialog'), 'and asks about no one').toBeNull();
    };

    await press('Casey Rivera');
    await expectOn('Morgan Lee', 3);
    await press('Priya Shah');
    await expectOn('Morgan Lee', 2);
    await press('Jordan Blake');
    await expectOn('Morgan Lee', 1);
    await press('Morgan Lee');
    await waitFor(() => expect(whenEmpty(canvas)).toHaveFocus());
};

/** The cell that names a person. */
export const nameCellOf = (canvas, name) => canvas.getByText(name).closest('td');
