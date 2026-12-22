import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ButtonGroup, IconButton } from '@/components';

/**
 * Rows a person can remove, and the plays that press through removing them.
 * Stories only: the Static, Dynamic and Tree tables all keep focus the same way.
 */

/** An icon button for a row. The row already shows its name, so it goes in the accessible name and the Tooltip only. */
export const RowIconButton = ({ label, ...props }) => (
    <IconButton label={label} tooltip={label} appearance="subtle" spacing="compact" {...props} />
);

const NAMES = ['Jordan Blake', 'Casey Rivera', 'Morgan Lee', 'Priya Shah'];

/** The names left, an Edit and a Remove button for one, and the props of the Modal that asks first when `asks`. */
export const useRemovable = ({ asks = false, initial = NAMES } = {}) => {
    const [names, setNames] = React.useState(initial);
    const [asking, setAsking] = React.useState(null);
    const remove = (name) => setNames((rest) => rest.filter((other) => other !== name));
    const removeButton = (name) => (
        <RowIconButton icon="trash" label={`Remove ${name}`} onClick={() => (asks ? setAsking(name) : remove(name))} />
    );
    const editAndRemove = (name) => (
        <ButtonGroup>
            <RowIconButton icon="pen" label={`Edit ${name}`} onClick={() => {}} />
            {removeButton(name)}
        </ButtonGroup>
    );
    const modalProps = {
        type: 'confirm',
        open: asking !== null,
        title: 'Remove this person?',
        onOpenChange: (open) => !open && setAsking(null),
        primaryButton: { text: 'Yes, remove', onClick: () => { remove(asking); setAsking(null); } },
    };
    return { names, setNames, remove, removeButton, editAndRemove, modalProps };
};

const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

/**
 * Removes rows by keyboard. Focus goes to the next row, the one before at the
 * end, then where `whenEmpty` says. It lands on the name cell, never on a
 * control, so a second press, or a key held down, takes no second row.
 */
export const removeRowsPlay = ({ asks = false, whenEmpty }) => async ({ canvasElement }) => {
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
        await waitFor(() => expect(canvasElement.ownerDocument.activeElement.closest('[role="alertdialog"]')).not.toBeNull());
        yes.focus();
        await userEvent.keyboard('{Enter>5/}');
    };
    /** Escape answers no: the question closes, everyone stays and focus is back on the button. */
    const backOut = async (name) => {
        const rows = left();
        removeOf(name).focus();
        await userEvent.keyboard('{Enter}');
        await page.findByRole('alertdialog');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(page.queryByRole('alertdialog'), 'Escape closes the question').toBeNull());
        await expect(left(), 'and removes no one').toBe(rows);
        await waitFor(() => expect(removeOf(name)).toHaveFocus());
    };
    const expectOn = async (name, rows) => {
        await waitFor(() => expect(nameCellOf(canvas, name)).toHaveFocus());
        await pause(500);
        await expect(nameCellOf(canvas, name), 'focus stays once the rows have settled').toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await pause(100);
        await expect(left(), 'pressing Enter again removes no one').toBe(rows);
        await expect(page.queryByRole('alertdialog'), 'and asks about no one').toBeNull();
    };

    for (const button of canvas.getAllByRole('button')) await expectNameUnseen(button);
    if (asks) await backOut('Casey Rivera');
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
export const nameCellOf = (canvas, name) => canvas.getByText(name, { ignore: '.visually-hidden, script, style' }).closest('td');

/** A row button says whose it is in its accessible name, not in its drawn words, and sits in the row's last cell. */
export const expectNameUnseen = async (button) => {
    const row = button.closest('tr');
    const name = [...row.cells].map((cell) => cell.textContent.trim()).find(Boolean); // a checkbox cell has no words
    const drawn = button.cloneNode(true);
    drawn.querySelectorAll('.visually-hidden').forEach((hidden) => hidden.remove());
    await expect(button).toHaveAccessibleName(expect.stringContaining(name));
    await expect(drawn.textContent, 'the row already says whose button it is').not.toContain(name);
    await expect(button.closest('td')).toBe(row.cells[row.cells.length - 1]);
};
