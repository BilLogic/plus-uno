import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button, InlineEditableTextfield, TextArea, TextField } from '@/components';

/**
 * The subtle Text field and Text area during a slow save, and all three fields
 * that edit in place when the page moves to another record meanwhile.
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
                component: 'What the fields that edit in place do while a save is on its way.',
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

        // Leaving during a save queues newer text and sends it once the first save is done.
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

/** A field keyed by its record, showing one record after another. */
const Records = ({ draw, onSave }) => {
    const [records, setRecords] = useState({ 1: 'one', 2: 'two' });
    const [id, setId] = useState(1);
    const saveFor = (target) => async (next) => {
        await onSave(target, next);
        setRecords((held) => ({ ...held, [target]: next }));
    };
    return (
        <div style={{ display: 'grid', gap: 'var(--stack-lg)', justifyItems: 'start', maxWidth: '360px' /* demo frame */ }}>
            {draw(id, records[id], saveFor(id))}
            <Button text="Next student" onClick={() => setId(2)} />
            <ul aria-label="Saved">{Object.values(records).map((text) => <li key={text}>{text}</li>)}</ul>
        </div>
    );
};

/** What was confirmed on one record still goes out after the field unmounts with a React key change. */
const movesOn = (open, confirm) => async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const finishSave = heldSave(args.onSave);
    const field = await open(canvas);
    await userEvent.clear(field);
    await userEvent.type(field, 'B');
    await userEvent.keyboard(confirm);
    await userEvent.type(field, 'C');
    await userEvent.keyboard(confirm);
    await expect(args.onSave).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('button', { name: 'Next student' }));
    finishSave();
    await waitFor(() => expect(args.onSave).toHaveBeenCalledTimes(2));
    finishSave();
    await waitFor(() => expect(canvas.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['BC', 'two']));
    await expect(args.onSave.mock.calls).toEqual([[1, 'B'], [1, 'BC']]);
};
const byLabel = async (canvas) => canvas.getByRole('textbox', { name: 'Covered today' });

export const TextFieldNextRecord = {
    args: { onSave: fn() },
    render: ({ onSave }) => <Records onSave={onSave} draw={(key, value, save) => <TextField key={key} label="Covered today" appearance="subtle" value={value} onSave={save} />} />,
    play: async (context) => {
        await movesOn(byLabel, '{Enter}')(context);
        const field = await byLabel(within(context.canvasElement));
        await waitFor(() => expect(field).toHaveValue('two'));
    },
};

export const TextAreaNextRecord = {
    args: { onSave: fn() },
    render: ({ onSave }) => <Records onSave={onSave} draw={(key, value, save) => <TextArea key={key} label="Covered today" appearance="subtle" value={value} onSave={save} />} />,
    play: async (context) => {
        await movesOn(byLabel, '{Control>}{Enter}{/Control}')(context);
        const field = await byLabel(within(context.canvasElement));
        await waitFor(() => expect(field).toHaveValue('two'));
    },
};

export const InlineEditNextRecord = {
    args: { onSave: fn() },
    render: ({ onSave }) => <Records onSave={onSave} draw={(key, value, save) => <InlineEditableTextfield key={key} label="Covered today" value={value} onConfirm={save} />} />,
    play: async (context) => {
        const open = async (canvas) => {
            await userEvent.click(canvas.getByRole('button', { name: 'Covered today one' }));
            return byLabel(canvas);
        };
        await movesOn(open, '{Enter}')(context);
        await waitFor(() => expect(within(context.canvasElement).getByRole('button', { name: 'Covered today two' })).toBeVisible());
    },
};
