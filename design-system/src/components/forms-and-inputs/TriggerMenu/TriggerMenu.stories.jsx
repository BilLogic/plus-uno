import React, { useState } from 'react';
import { expect, waitFor, within } from 'storybook/test';

import { keys, type } from '@/lib/trustedInput';
import TextArea from '../TextArea';
import TriggerMenu from './TriggerMenu';
import { groupArgTypes } from '@/lib/propGroups.js';

const people = [
    { value: 'maya', label: 'Maya Chen', description: 'Grade 7' },
    { value: 'omar', label: 'Omar Haddad', description: 'Grade 6' },
];
const tags = [{ value: 'follow-up', label: 'follow-up' }, { value: 'absent', label: 'absent' }];
const lists = [
    { char: '@', label: 'Students', items: people },
    { char: '#', label: 'Tags', items: tags },
];

/**
 * `TriggerMenu` -- a list that opens as a person types `@`, `#` or another
 * character in a text field.
 *
 * THE TEST SEAM IS THIS FILE. The plays type the character, pick with the
 * keyboard and check what was written, with focus kept in the field.
 */
export default {
    title: 'Components/Forms and inputs/Trigger menu',
    component: TriggerMenu,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'A list that opens as a person types a character in a text field.' } },
    },
    argTypes: groupArgTypes(TriggerMenu, { children: { control: false }, lists: { control: false }, onSelect: { control: false }, onOpenChange: { control: false }, className: { control: false } }),
};

const Note = (args) => {
    const [note, setNote] = useState('');
    return (
        <TriggerMenu lists={lists} {...args}>
            <TextArea label="Session note" placeholder="Type @ for a student, # for a tag" rows={3} value={note} onValueChange={setNote} />
        </TriggerMenu>
    );
};

export const InUse = () => <div style={{ paddingBlockStart: 'var(--field-width-xs)' }}><Note /></div>;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const field = canvas.getByRole('textbox', { name: 'Session note' });
    field.focus();
    await type('Met @om');
    await waitFor(() => expect(body.getByRole('option', { name: /Omar Haddad/ })).toBeVisible());
    await keys('Enter');
    await waitFor(() => expect(field).toHaveValue('Met @Omar Haddad '));
    await expect(document.activeElement).toBe(field);
};

export const Interactive = (args) => <Note {...args} />;
