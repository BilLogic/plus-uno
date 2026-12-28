import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';

import { createAgent } from '@ui-sdk/react/agent';
import { keys, type } from '@/lib/trustedInput';
import TextArea from '../TextArea';
import TriggerMenu from './TriggerMenu';

// ui-sdk opens a list only on a person's own events, which lib/trustedInput makes.
const typeText = (text) => act(() => type(text));
const press = (...names) => act(() => keys(...names));

afterEach(cleanup);

const lists = [{ char: '@', label: 'Students', items: [{ value: 'maya', label: 'Maya Chen' }, { value: 'omar', label: 'Omar Haddad' }] }];

const note = (props) => (
    <TriggerMenu lists={lists} {...props}>
        <TextArea label="Note" />
    </TriggerMenu>
);

describe('TriggerMenu', () => {
    it('opens a list on its character and writes the pick, keeping focus in the field', async () => {
        const onSelect = vi.fn();
        render(note({ onSelect }));
        const field = screen.getByRole('textbox', { name: 'Note' });
        field.focus();
        await typeText('@om');
        expect(await screen.findByRole('listbox', { name: 'Students' })).toBeInTheDocument();
        await press('Enter');
        await waitFor(() => expect(field).toHaveValue('@Omar Haddad '));
        expect(field).toHaveFocus();
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: 'omar' }), expect.objectContaining({ trigger: '@' }));
    });

    it('closes on Escape and leaves the text', async () => {
        render(note());
        const field = screen.getByRole('textbox');
        field.focus();
        await typeText('@ma');
        await screen.findByRole('listbox');
        await press('Escape');
        await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
        expect(field).toHaveValue('@ma');
    });

    it('lets an agent read the list and pick from it', async () => {
        render(note());
        screen.getByRole('textbox').focus();
        await typeText('@');
        await screen.findByRole('listbox');
        const agent = createAgent();
        const entries = agent.snapshot();
        expect(entries.filter((entry) => !entry.label)).toEqual([]);
        const menu = entries.find((entry) => entry.component === 'trigger-menu');
        const result = await act(() => agent.act({ steps: [{ ref: menu.ref, action: 'choose', args: ['omar'] }] }));
        expect(result).toEqual(expect.objectContaining({ ok: true }));
        await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('@Omar Haddad '));
    });
    it('stays closed after Escape when the page makes its lists again on every draw', async () => {
        const Page = () => {
            const [open, setOpen] = React.useState(false);
            return (
                <TriggerMenu lists={[{ ...lists[0] }]} onOpenChange={setOpen}>
                    <TextArea label="Note" data-list={String(open)} />
                </TriggerMenu>
            );
        };
        render(<Page />);
        screen.getByRole('textbox').focus();
        await typeText('@');
        await screen.findByRole('listbox');
        await press('Escape');
        await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
        await act(() => new Promise((done) => setTimeout(done, 50)));
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('lets an agent read the names and pick one without opening the list', async () => {
        const onSelect = vi.fn();
        render(note({ onSelect }));
        const agent = createAgent();
        const entry = agent.snapshot().find((each) => each.component === 'mention-list');
        expect(entry.names).toEqual({ '@': ['Maya Chen', 'Omar Haddad'] });
        const textbox = screen.getByRole('textbox');
        act(() => { textbox.focus(); });
        await act(() => agent.act({ steps: [{ ref: entry.ref, action: 'mention', args: ['@', 'Omar Haddad'] }] }));
        await waitFor(() => expect(textbox).toHaveValue('@Omar Haddad '));
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: 'omar' }), expect.objectContaining({ trigger: '@', source: 'agent' }));
    });
});
