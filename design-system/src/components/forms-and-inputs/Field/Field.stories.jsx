import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import Field from './Field';

/** A stand-in for a control of your own. */
const Own = (props) => <input type="search" className="form-control" {...props} />;

/**
 * `Field` -- the label, caption and error of a PLUS field around a control of
 * your own.
 */
export default {
    title: 'Components/Forms and inputs/Field',
    component: Field,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'A label, caption and error around a control PLUS has no field for.' } },
    },
    argTypes: { children: { control: false }, className: { control: false } },
};

export const InUse = () => (
    <Field label="Room code" caption="Ask your supervisor for it" labelMarker="required" required>
        <Own />
    </Field>
);
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Room code'));
    await expect(document.activeElement).toBe(canvas.getByRole('searchbox'));
};

export const Tones = () => (
    <>
        <Field label="Help" caption="What goes here"><Own /></Field>
        <Field label="Invalid" invalid errorMessage="Enter a room code"><Own /></Field>
        <Field label="Warning" warningMessage="This room is nearly full"><Own /></Field>
        <Field label="Success" successMessage="Code accepted"><Own /></Field>
        <Field label="Disabled" disabled caption="Opens at 9:00 AM"><Own /></Field>
    </>
);

export const Interactive = (args) => <Field {...args}><Own /></Field>;
Interactive.args = { label: 'Room code', caption: 'Ask your supervisor for it', invalid: false, errorMessage: 'Enter a room code', isLabelHidden: false, required: false, disabled: false };
