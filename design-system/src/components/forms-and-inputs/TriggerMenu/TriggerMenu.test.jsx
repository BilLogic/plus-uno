import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import TextArea from '../TextArea';
import TriggerMenu from './TriggerMenu';

afterEach(cleanup);

const lists = [{ char: '@', label: 'Students', items: [{ value: 'maya', label: 'Maya Chen' }, { value: 'omar', label: 'Omar Haddad' }] }];

const note = (props) => (
    <TriggerMenu lists={lists} {...props}>
        <TextArea label="Note" />
    </TriggerMenu>
);

describe('TriggerMenu', () => {
    it('opens a list on its character and writes the pick, keeping focus in the field', async () => {
        const user = userEvent.setup();
        const onSelect = vi.fn();
        render(note({ onSelect }));
        const field = screen.getByRole('textbox', { name: 'Note' });
        await user.type(field, '@om');
        expect(await screen.findByRole('listbox', { name: 'Students' })).toBeInTheDocument();
        await user.keyboard('{Enter}');
        await waitFor(() => expect(field).toHaveValue('@Omar Haddad '));
        expect(field).toHaveFocus();
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: 'omar' }), expect.objectContaining({ trigger: '@' }));
    });

    it('closes on Escape and leaves the text', async () => {
        const user = userEvent.setup();
        render(note());
        const field = screen.getByRole('textbox');
        await user.type(field, '@ma');
        await screen.findByRole('listbox');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
        expect(field).toHaveValue('@ma');
    });
});
