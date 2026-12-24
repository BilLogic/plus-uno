import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { px } from '@/storybook-docs/lib/style-probes.js';
import { Button, InlineEditableTextfield, PromptInput, SearchField, Select } from '@/components';
import { keys, type } from '@/lib/trustedInput';
import InlineEdit from './InlineEdit';
import { LONG_SCHOOL, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '../../_internal/overflowPlays';
/**
 * `InlineEdit` and `InlineEditableTextfield`: text that becomes a field when pressed.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser and assert what a person could observe: that Enter and
 * leaving the field confirm and Escape cancels, that a refused value keeps the
 * editor open with its message, that the buttons can be left off, and that the
 * read view and the edit view are the same height in every color mode.
 */

export default {
    title: 'Components/Forms and inputs/Inline edit',
    component: InlineEdit,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A one-line read view that opens into an edit view when pressed, at the same size so nothing moves. '
                    + 'Enter or leaving the field confirms; Escape cancels. Not for use inside a form.',
            },
        },
    },
};

const column = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-3xl)', maxWidth: '400px' /* demo frame */ };

const height = (el) => Math.round(el.getBoundingClientRect().height);

/** A confirm that takes a moment, as a save does. */
const later = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 80));

/* ----------------------------------------------------------- the textfield */

export const Textfield = (args) => (
    <div style={column}>
        <InlineEditableTextfield
            label="Display name"
            defaultValue="Ada Lovelace"
            onConfirm={args.onConfirm}
            onCancel={args.onCancel}
        />
    </div>
);
Textfield.args = { onConfirm: fn(), onCancel: fn() };

Textfield.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    // The read view is a button named by the label and the text.
    const read = canvas.getByRole('button', { name: 'Display name Ada Lovelace' });
    await expect(canvas.queryByRole('textbox')).toBeNull();

    // Pressing it opens the field, with its text selected.
    await userEvent.click(read);
    const field = canvas.getByRole('textbox', { name: 'Display name' });
    await expect(field).toHaveValue('Ada Lovelace');
    await expect(field).toHaveFocus();
    await expect([field.selectionStart, field.selectionEnd]).toEqual([0, 'Ada Lovelace'.length]);
    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeTruthy();
    await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeTruthy();

    // Enter confirms, closes the field and puts the focus back on the read view.
    await userEvent.type(field, ' King{Enter}');
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onConfirm).toHaveBeenCalledWith('Ada Lovelace King');
    const again = canvas.getByRole('button', { name: 'Display name Ada Lovelace King' });
    await expect(again).toHaveFocus();

    // Escape cancels and keeps the old text.
    await userEvent.click(again);
    await userEvent.type(canvas.getByRole('textbox'), ' Byron{Escape}');
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole('button', { name: 'Display name Ada Lovelace King' })).toHaveFocus();

    // F2 opens it too, and an unchanged value closes without saving again.
    await userEvent.keyboard('{F2}');
    await expect(canvas.getByRole('textbox')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole('button', { name: 'Display name Ada Lovelace King' })).toHaveFocus();

    // The confirm button confirms; the cancel button cancels.
    await userEvent.click(canvas.getByRole('button', { name: 'Display name Ada Lovelace King' }));
    await userEvent.type(canvas.getByRole('textbox'), '!');
    await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Display name Ada Lovelace King!' })).toBeTruthy());
    await expect(args.onConfirm).toHaveBeenLastCalledWith('Ada Lovelace King!');

    await userEvent.click(canvas.getByRole('button', { name: 'Display name Ada Lovelace King!' }));
    await userEvent.type(canvas.getByRole('textbox'), 'x');
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Display name Ada Lovelace King!' })).toBeTruthy());
    await expect(args.onCancel).toHaveBeenCalledTimes(2);
};

/* --------------------------------------------------------- leaving confirms */

export const LeavingConfirms = (args) => (
    <div style={column}>
        <InlineEditableTextfield label="Nickname" defaultValue="Ada" onConfirm={args.onConfirm} />
        <div><Button>Somewhere else</Button></div>
    </div>
);
LeavingConfirms.args = { onConfirm: fn() };

LeavingConfirms.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Nickname Ada' }));
    await userEvent.type(canvas.getByRole('textbox'), 'm');
    await userEvent.click(canvas.getByRole('button', { name: 'Somewhere else' }));
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onConfirm).toHaveBeenCalledWith('Adam');
    await expect(canvas.getByRole('button', { name: 'Nickname Adam' })).toBeTruthy();
    // Focus went where the person sent it, not back to the read view.
    await expect(canvas.getByRole('button', { name: 'Somewhere else' })).toHaveFocus();
};

/* ------------------------------------------------------------ keep it open */

export const KeepOpenOnBlur = (args) => (
    <div style={column}>
        <InlineEditableTextfield
            label="Role"
            defaultValue="Tutor"
            keepEditViewOpenOnBlur
            onConfirm={args.onConfirm}
        />
        <div><Button>Somewhere else</Button></div>
    </div>
);
KeepOpenOnBlur.args = { onConfirm: fn() };

KeepOpenOnBlur.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Role Tutor' }));
    await userEvent.type(canvas.getByRole('textbox'), 's');
    await userEvent.click(canvas.getByRole('button', { name: 'Somewhere else' }));
    // Leaving did not confirm.
    await expect(canvas.getByRole('textbox')).toHaveValue('Tutors');
    await expect(args.onConfirm).not.toHaveBeenCalled();

    await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onConfirm).toHaveBeenCalledWith('Tutors');
};

/* -------------------------------------------------------------- validation */

const refuse = (value) => (value.trim() ? undefined : 'Enter a name.');

export const Validation = (args) => (
    <div style={column}>
        <InlineEditableTextfield
            label="Course name"
            defaultValue="Lincoln Middle"
            validate={refuse}
            onConfirm={args.onConfirm}
        />
    </div>
);
Validation.args = { onConfirm: fn() };

Validation.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Course name Lincoln Middle' }));
    const field = canvas.getByRole('textbox', { name: 'Course name' });
    await userEvent.clear(field);
    await userEvent.keyboard('{Enter}');

    // The value is refused: the field stays open, marked invalid, with the message.
    await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('Enter a name.'));
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(args.onConfirm).not.toHaveBeenCalled();

    // Typing clears the message.
    await userEvent.type(field, 'Roosevelt K-8');
    await expect(canvas.queryByRole('alert')).toBeNull();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onConfirm).toHaveBeenCalledWith('Roosevelt K-8');
};

export const FailedConfirm = () => (
    <div style={column}>
        <InlineEditableTextfield
            label="Email"
            defaultValue="ada@example.com"
            onConfirm={async () => { await later(); throw new Error('That address is taken.'); }}
        />
    </div>
);

FailedConfirm.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Email ada@example.com' }));
    await userEvent.type(canvas.getByRole('textbox'), 'm{Enter}');
    await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('That address is taken.'));
    // It stays open and keeps what was typed.
    await expect(canvas.getByRole('textbox')).toHaveValue('ada@example.comm');
};

/* ----------------------------------------------------------- during a save */

/** A save that ends when the test says so. */
const heldSave = (mock) => {
    const saves = [];
    mock.mockImplementation(() => new Promise((resolve) => { saves.push(resolve); }));
    return () => saves.shift()();
};

/** Typing goes on while a save is on its way. Newer text keeps the edit open, and each edit is sent once. */
export const TypingDuringASave = (args) => (
    <div style={column}>
        <InlineEditableTextfield label="Session title" defaultValue="Ratios" onConfirm={args.onConfirm} onCancel={args.onCancel} />
    </div>
);
TypingDuringASave.args = { onConfirm: fn(), onCancel: fn() };

TypingDuringASave.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const finishSave = heldSave(args.onConfirm);

    await userEvent.click(canvas.getByRole('button', { name: 'Session title Ratios' }));
    const field = canvas.getByRole('textbox');
    await userEvent.keyboard('Fractions{Enter}{Enter}');
    await userEvent.type(field, ' and decimals');
    // The save is on its way, so Escape has nothing to stop, and what was typed stays.
    await userEvent.keyboard('{Escape}');
    await expect(field).toHaveValue('Fractions and decimals');
    finishSave();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Cancel' })).toBeEnabled());
    await expect(field, 'the newer text keeps the edit open').toHaveValue('Fractions and decimals');
    await expect(field).toHaveFocus();
    await expect(args.onConfirm.mock.calls).toEqual([['Fractions']]);
    await expect(args.onCancel).not.toHaveBeenCalled();

    // Confirmed again before the save is done, newer text waits and goes out next, in order.
    await userEvent.keyboard('{Enter}');
    await userEvent.type(field, ', again{Enter}');
    await expect(args.onConfirm).toHaveBeenCalledTimes(2);
    finishSave();
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(3));
    finishSave();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Session title Fractions and decimals, again' })).toHaveFocus());
    await expect(args.onConfirm.mock.calls).toEqual([['Fractions'], ['Fractions and decimals'], ['Fractions and decimals, again']]);
};

/* ------------------------------------------------------------ no buttons */

export const WithoutButtons = (args) => (
    <div style={column}>
        <InlineEditableTextfield
            label="Title"
            defaultValue="Warm-up"
            hideActionButtons
            onConfirm={args.onConfirm}
        />
    </div>
);
WithoutButtons.args = { onConfirm: fn() };

WithoutButtons.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Title Warm-up' }));
    await expect(canvas.queryByRole('button', { name: 'Confirm' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Cancel' })).toBeNull();
    await userEvent.type(canvas.getByRole('textbox'), ' up{Enter}');
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onConfirm).toHaveBeenCalledWith('Warm-up up');
};

/* ------------------------------------------------------------ start open */

export const StartsOpen = () => (
    <div style={column}>
        <InlineEditableTextfield label="Session title" defaultValue="Fractions" startWithEditViewOpen />
    </div>
);

StartsOpen.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Session title' });
    await expect(field).toHaveValue('Fractions');
    await expect(field).toHaveFocus();
};

/* -------------------------------------------------- same height, both views */

export const SameHeight = () => (
    <div style={column}>
        <InlineEditableTextfield label="Regular" defaultValue="Ada Lovelace" />
        <InlineEditableTextfield label="Compact" defaultValue="Ada Lovelace" spacing="compact" />
    </div>
);

SameHeight.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const measure = async (name, expected) => {
        const read = canvas.getByRole('button', { name });
        const readBox = read.getBoundingClientRect();
        await expect(Math.round(readBox.height)).toBe(expected);
        await userEvent.click(read);
        const field = canvas.getByRole('textbox').closest('.plus-field');
        const fieldBox = field.getBoundingClientRect();
        // Same height, same left edge, same top edge: nothing moved.
        await expect(Math.round(fieldBox.height)).toBe(expected);
        await expect(Math.round(fieldBox.left)).toBe(Math.round(readBox.left));
        await expect(Math.round(fieldBox.top)).toBe(Math.round(readBox.top));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    };

    await measure('Regular Ada Lovelace', 40);
    await measure('Compact Ada Lovelace', 32);

    // The read view's text starts where the field's text does.
    const read = canvas.getByRole('button', { name: 'Regular Ada Lovelace' });
    const readText = read.querySelector('.plus-inline-edit__text').getBoundingClientRect().left;
    await userEvent.click(read);
    const input = canvas.getByRole('textbox');
    const inputLeft = input.getBoundingClientRect().left;
    await expect(Math.round(readText)).toBe(Math.round(inputLeft));
    await userEvent.keyboard('{Escape}');

    // The sizes hold in every color mode, and the edit view is a visible box.
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const readButton = canvas.getByRole('button', { name: 'Regular Ada Lovelace' });
        await expect(px(getComputedStyle(readButton).height), mode).toBe(40);
        await expect(getComputedStyle(readButton).borderTopColor, mode).toBe('rgba(0, 0, 0, 0)');
        await userEvent.click(readButton);
        const box = canvas.getByRole('textbox').closest('.plus-field');
        await expect(px(getComputedStyle(box).height), mode).toBe(40);
        await expect(getComputedStyle(box).borderTopColor, mode).toBe(token('--ds-border-input'));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    });
};

/** One story per spacing, for the Examples tab. */
export const SpacingDefault = () => (
    <div style={column}>
        <InlineEditableTextfield label="Display name" defaultValue="Ada Lovelace" />
    </div>
);

export const SpacingCompact = () => (
    <div style={column}>
        <InlineEditableTextfield label="Display name" defaultValue="Ada Lovelace" spacing="compact" />
    </div>
);

/* ----------------------------------------------- the buttons add no height */

export const ButtonsDoNotMoveThePage = () => (
    <div style={column}>
        <InlineEditableTextfield label="Name" defaultValue="Ada" />
        <p id="below">Content below the field.</p>
    </div>
);

ButtonsDoNotMoveThePage.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const below = canvasElement.querySelector('#below');
    const before = below.getBoundingClientRect().top;
    await userEvent.click(canvas.getByRole('button', { name: 'Name Ada' }));
    await expect(canvas.getByRole('button', { name: 'Confirm' })).toBeTruthy();
    await expect(Math.round(below.getBoundingClientRect().top)).toBe(Math.round(before));
};

/* -------------------------------------------------- the general component */

export const WithAnotherEditView = () => {
    const [level, setLevel] = useState('Intermediate');
    return (
        <div style={column}>
            <InlineEdit
                label="Level"
                defaultValue={level}
                readView={() => level}
                onConfirm={(next) => setLevel(next)}
                editView={({ id, value, onChange }) => (
                    <Select
                        id={id}
                        aria-labelledby={`${id}-label`}
                        value={value}
                        options={[
                            { label: 'Beginner', value: 'Beginner' },
                            { label: 'Intermediate', value: 'Intermediate' },
                            { label: 'Advanced', value: 'Advanced' },
                        ]}
                        clearable={false}
                        onValueChange={onChange}
                    />
                )}
            />
        </div>
    );
};

WithAnotherEditView.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Level Intermediate' }));
    const select = canvas.getByRole('combobox', { name: 'Level' });
    await expect(select).toHaveFocus();
    await userEvent.click(select);
    const option = await within(canvasElement.ownerDocument.body).findByRole('option', { name: 'Advanced' });
    await userEvent.click(option);
    await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Level Advanced' })).toBeTruthy());
};

/** One Escape closes the open list, and the next one cancels the edit. */
export const EscapeWithAListOpen = (args) => (
    <div style={column}>
        <InlineEdit
            label="Subject"
            defaultValue="Algebra"
            readView={() => 'Algebra'}
            onCancel={args.onCancel}
            editView={({ id, value, onChange }) => (
                <Select id={id} aria-labelledby={`${id}-label`} value={value} options={['Algebra', 'Biology'].map((name) => ({ label: name, value: name }))} onValueChange={onChange} />
            )}
        />
    </div>
);
EscapeWithAListOpen.args = { onCancel: fn() };

EscapeWithAListOpen.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Subject Algebra' }));
    const select = canvas.getByRole('combobox', { name: 'Subject' });
    if (select.getAttribute('aria-expanded') !== 'true') await userEvent.click(select);
    await page.findByRole('option', { name: 'Biology' });

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('option')).toBeNull());
    await expect(args.onCancel, 'the list closed and nothing else').not.toHaveBeenCalled();
    await expect(select).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Subject Algebra' })).toHaveFocus());
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
};

/** Suggestions under a Search field count as an open list too. */
export const EscapeWithSuggestionsOpen = (args) => (
    <div style={column}>
        <InlineEdit
            label="Student"
            defaultValue=""
            readView={() => 'Add a student'}
            onCancel={args.onCancel}
            editView={({ value, onChange }) => <SearchField label="Student" placeholder="Search students" value={value} onValueChange={onChange} suggestions={['Ada Moss', 'Adam Reyes']} />}
        />
    </div>
);
EscapeWithSuggestionsOpen.args = { onCancel: fn() };

EscapeWithSuggestionsOpen.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Student Add a student' }));
    await userEvent.keyboard('Ad');
    await page.findByRole('option', { name: 'Ada Moss' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('option')).toBeNull());
    await expect(args.onCancel, 'the list closed and nothing else').not.toHaveBeenCalled();
    await expect(canvas.getByPlaceholderText('Search students')).toHaveValue('Ad');
};

/** A list that opens while the caret stays in the text closes first too. */
export const EscapeWithATypedListOpen = (args) => (
    <div style={{ ...column, paddingBlockStart: '200px' /* room for the list above */ }}>
        <InlineEdit
            label="Prompt"
            defaultValue=""
            readView={() => 'Add a prompt'}
            onCancel={args.onCancel}
            editView={({ value, onChange }) => <PromptInput label="Prompt" value={value} onValueChange={onChange} skills={[{ value: 'plan', label: 'Plan a session' }]} />}
        />
    </div>
);
EscapeWithATypedListOpen.args = { onCancel: fn() };

EscapeWithATypedListOpen.play = async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole('button', { name: 'Prompt Add a prompt' }));
    const field = canvas.getByRole('textbox', { name: 'Prompt' });
    await expect(field).toHaveFocus();
    await type('/');
    await page.findByRole('option', { name: /Plan a session/ });

    await keys('Escape');
    await waitFor(() => expect(page.queryByRole('option')).toBeNull());
    await expect(args.onCancel, 'the list closed and nothing else').not.toHaveBeenCalled();
    await expect(field).toHaveFocus();

    await keys('Escape');
    await waitFor(() => expect(canvas.queryByRole('textbox')).toBeNull());
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
};

/* --------------------------------------------------------------- placeholder */

export const Placeholder = () => (
    <div style={column}>
        <InlineEditableTextfield label="Nickname" defaultValue="" placeholder="Add a nickname" />
    </div>
);

Placeholder.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Nickname Add a nickname' })).toBeTruthy();
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => (
    <div style={column}>
        <InlineEditableTextfield {...args} />
    </div>
);
Interactive.args = {
    label: 'Display name',
    defaultValue: 'Ada Lovelace',
    placeholder: 'Add a name',
    spacing: 'default',
    keepEditViewOpenOnBlur: false,
    hideActionButtons: false,
    readViewFitContainerWidth: false,
};

/** Truncate: the read view keeps one line and ends in an ellipsis; its full text opens in a Tooltip on hover and focus, only while it is clipped, and the read view keeps its height. */
export const Overflow = () => (
    <div style={{ width: '280px' /* demo frame */ }}>
        <InlineEditableTextfield label="School" defaultValue={LONG_SCHOOL} />
        <InlineEditableTextfield label="Grade" defaultValue="Grade 7" />
    </div>
);
Overflow.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const read = canvas.getByRole('button', { name: `School ${LONG_SCHOOL}` });
    const short = canvas.getByRole('button', { name: 'Grade Grade 7' });
    await expect(read.querySelector('.plus-inline-edit__text').scrollWidth).toBeGreaterThan(read.querySelector('.plus-inline-edit__text').clientWidth);
    await expectNoSilentClip(canvasElement);
    await expectInsideWell(read, canvasElement.firstElementChild);
    await expect(height(read), 'the clipped read view keeps its height').toBe(height(short));
    await expectFullTextReachable(canvasElement, read, LONG_SCHOOL);
};

/** Truncate: the edit view is the Text field, so a value longer than it keeps one line, has no Tooltip, and focus reaches the whole value. */
export const OverflowEditing = () => (
    <div style={{ width: '280px' /* demo frame */ }}>
        <InlineEditableTextfield label="School" defaultValue={LONG_SCHOOL} startWithEditViewOpen />
    </div>
);
OverflowEditing.play = async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'School' });
    await expect(input.scrollWidth).toBeGreaterThan(input.clientWidth);
    await expectNoSilentClip(canvasElement);
    await expectInsideWell(input.closest('.plus-field'), canvasElement.firstElementChild);
    // The field is a native input: its whole value is there and scrolls into view, with no Tooltip.
    await expect(input).toHaveValue(LONG_SCHOOL);
    await expect(input).toHaveFocus();
    input.scrollLeft = input.scrollWidth;
    await expect(input.scrollLeft).toBeGreaterThan(0);
    await expect(within(canvasElement.ownerDocument.body).queryByRole('tooltip')).toBeNull();
};
