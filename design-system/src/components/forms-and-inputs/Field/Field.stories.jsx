import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import Field from './Field';
import Listbox from '../Listbox';
import { groupArgTypes } from '@/lib/propGroups.js';

const ROOMS = ['Room 101', 'Room 204', 'Library'];

/**
 * A list that stays open, one of the controls PLUS draws no Field around for
 * you. Field calls it with the id, names and states to put on the control.
 */
const own = ({ 'aria-invalid': invalid, ...wiring }) => <Listbox {...wiring} invalid={Boolean(invalid)} options={ROOMS} />;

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
    argTypes: groupArgTypes(Field, { children: { control: false }, className: { control: false } }),
};

export const InUse = () => (
    <Field label="Room" caption="Ask your supervisor if you are not sure" labelMarker="required" required>
        {own}
    </Field>
);
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('listbox', { name: /^Room/ });
    await expect(list).toHaveAccessibleDescription('Ask your supervisor if you are not sure');
    await userEvent.tab();
    await expect(list.contains(document.activeElement)).toBe(true);
};

export const Tones = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', maxWidth: 'var(--field-width-lg)' }}>
        <Field label="Help" caption="Pick where you will tutor">{own}</Field>
        <Field label="Invalid" invalid errorMessage="Pick a room">{own}</Field>
        <Field label="Warning" warningMessage="This room is nearly full">{own}</Field>
        <Field label="Success" successMessage="Room saved">{own}</Field>
        <Field label="Disabled" disabled caption="Opens at 9:00 AM">{own}</Field>
    </div>
);

export const Interactive = (args) => <Field {...args}>{own}</Field>;
Interactive.args = { label: 'Room', caption: 'Ask your supervisor if you are not sure', invalid: false, errorMessage: 'Pick a room', isLabelHidden: false, required: false, disabled: false };
