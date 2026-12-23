import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { TextArea, TextField } from '@/components';

/**
 * The subtle Text field and Text area during a slow save.
 *
 * Both edit in place through one hook, `lib/field/useInlineEdit.js`, with the
 * same rules as Inline edit: typing goes on, one edit is sent once, and Escape
 * waits. A save here ends when the test says so.
 */

export default {
    title: 'Components/Forms and inputs/Edit in place',
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'What a subtle Text field and Text area do while a save is on its way.',
            },
        },
    },
};

const heldSave = (mock) => {
    const saves = [];
    mock.mockImplementation(() => new Promise((resolve, reject) => { saves.push({ resolve, reject }); }));
    return (error) => (error ? saves.shift().reject(error) : saves.shift().resolve());
};

const Held = ({ field: Field, onSave }) => {
    const [saved, setSaved] = useState('Slope');
    return (
        <div style={{ maxWidth: '360px' /* demo frame */ }}>
            <Field label="Covered today" appearance="subtle" value={saved} onSave={async (next) => { await onSave(next); setSaved(next); }} />
        </div>
    );
};

const saved = (canvas) => waitFor(() => expect(canvas.queryByRole('status')).toBeNull());

export const TextFieldDuringASave = {
    args: { onSave: fn() },
    render: ({ onSave }) => <Held field={TextField} onSave={onSave} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const field = canvas.getByRole('textbox', { name: 'Covered today' });
        const finishSave = heldSave(args.onSave);

        // Enter, back in, Enter: one edit, one save. Escape has nothing to stop.
        await userEvent.type(field, ' and area{Enter}');
        await userEvent.click(field);
        await userEvent.keyboard('{Enter}');
        await userEvent.click(field);
        await userEvent.keyboard('{Escape}');
        await expect(field).toHaveValue('Slope and area');
        await userEvent.type(field, ', mostly');
        finishSave();
        await saved(canvas);
        await expect(field, 'what was typed during the save stays').toHaveValue('Slope and area, mostly');
        await expect(field).toHaveFocus();
        await expect(args.onSave.mock.calls).toEqual([['Slope and area']]);

        // Leaving during a save sends newer text once that save is done.
        await userEvent.keyboard('{Enter}');
        await userEvent.type(field, ' area');
        await userEvent.tab();
        await expect(args.onSave).toHaveBeenCalledTimes(2);
        finishSave();
        await waitFor(() => expect(args.onSave).toHaveBeenCalledTimes(3));
        finishSave();
        await saved(canvas);
        await expect(args.onSave).toHaveBeenLastCalledWith('Slope and area, mostly area');
        await expect(field).toHaveValue('Slope and area, mostly area');
    },
};

export const TextAreaDuringASave = {
    args: { onSave: fn() },
    render: ({ onSave }) => <Held field={TextArea} onSave={onSave} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const field = canvas.getByRole('textbox', { name: 'Covered today' });
        const finishSave = heldSave(args.onSave);

        await userEvent.type(field, ' and area');
        await userEvent.keyboard('{Control>}{Enter}{Enter}{Enter}{/Control}');
        await userEvent.keyboard('{Escape}');
        await userEvent.type(field, ', mostly');
        finishSave();
        await saved(canvas);
        await expect(args.onSave.mock.calls).toEqual([['Slope and area']]);
        await expect(field).toHaveValue('Slope and area, mostly');
        await expect(canvas.getByRole('button', { name: 'Save' }), 'the newer text is still to save').toBeEnabled();

        // A failed save keeps the text and says why until someone types.
        await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
        finishSave(new Error('You’re offline.'));
        await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('You’re offline.'));
        await expect(field).toHaveValue('Slope and area, mostly');
        await userEvent.type(field, '.');
        await waitFor(() => expect(canvas.queryByRole('alert')).toBeNull());

        // Now Escape cancels, back to what was saved.
        await userEvent.keyboard('{Escape}');
        await expect(field).toHaveValue('Slope and area');
        await expect(args.onSave).toHaveBeenCalledTimes(2);
    },
};
