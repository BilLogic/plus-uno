import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import PopupSelect from './PopupSelect';

const STATUS = [
    { value: 'upcoming', label: 'Upcoming' },
    { value: 'past', label: 'Past' },
    { value: 'cafe', label: 'Café' },
];

afterEach(() => cleanup());

describe('PopupSelect, with search', () => {
    it('opens with focus in the search, filters ignoring accents, picks and returns focus to the trigger', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<PopupSelect label="Status" options={STATUS} onValueChange={onValueChange} />);
        const trigger = screen.getByRole('button', { name: 'Status' });
        await user.click(trigger);
        const search = await screen.findByRole('combobox', { name: 'Search status' });
        await waitFor(() => expect(search).toHaveFocus());
        await user.type(search, 'cafe');
        expect(screen.getAllByRole('option').map((row) => row.textContent)).toEqual(['Café']);
        await user.keyboard('{Enter}');
        expect(onValueChange).toHaveBeenCalledWith('cafe', STATUS[2], expect.anything());
        await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Status: Café' })).toHaveFocus());
    });

    it('closes on Escape and gives focus back to the trigger', async () => {
        const user = userEvent.setup();
        render(<PopupSelect label="Status" options={STATUS} />);
        await user.click(screen.getByRole('button', { name: 'Status' }));
        await screen.findByRole('combobox', { name: 'Search status' });
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Status' })).toHaveFocus());
    });

    it('leaves focus on the control that was pressed outside', async () => {
        const user = userEvent.setup();
        render(<><PopupSelect label="Status" options={STATUS} /><input aria-label="Name" /></>);
        await user.click(screen.getByRole('button', { name: 'Status' }));
        await screen.findByRole('combobox', { name: 'Search status' });
        await user.click(screen.getByRole('textbox', { name: 'Name' }));
        await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0));
        expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    });

    it('hands a trigger function open', async () => {
        const user = userEvent.setup();
        const trigger = vi.fn(({ open }) => <button type="button">{open ? 'Open' : 'Shut'}</button>);
        render(<PopupSelect label="Status" options={STATUS} trigger={trigger} />);
        await user.click(screen.getByRole('button', { name: 'Shut' }));
        await screen.findByRole('button', { name: 'Open' });
        expect(trigger).toHaveBeenLastCalledWith(expect.objectContaining({ open: true }));
    });
});

describe('PopupSelect, without search', () => {
    it('takes focus on open, picks with Enter, closes and returns focus', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onChange = vi.fn();
        render(<PopupSelect label="Status" options={STATUS} isSearchable={false} onValueChange={onValueChange} onChange={onChange} />);
        await user.click(screen.getByRole('button', { name: 'Status' }));
        const list = await screen.findByRole('listbox', { name: 'Status' });
        await waitFor(() => expect(list).toHaveFocus());
        await user.keyboard('{ArrowDown}{Enter}');
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
        await waitFor(() => expect(screen.getByRole('button', { name: /Status: / })).toHaveFocus());
    });

    it('draws the highlighted row of a long list', async () => {
        const user = userEvent.setup();
        const many = Array.from({ length: 300 }, (_, i) => ({ value: i, label: `Row ${i}` }));
        render(<PopupSelect label="Row" options={many} isSearchable={false} />);
        await user.click(screen.getByRole('button', { name: 'Row' }));
        const list = await screen.findByRole('listbox', { name: 'Row' });
        await waitFor(() => expect(list).toHaveFocus());
        await user.keyboard('{End}');
        expect(await screen.findByRole('option', { name: 'Row 299' })).toBeInTheDocument();
    });

    it('points at the first match of a long list as typing changes its rows', async () => {
        const user = userEvent.setup();
        const many = Array.from({ length: 1000 }, (_, i) => ({ value: `r${i}`, label: `Row ${i}` }));
        render(<PopupSelect label="Row" options={many} />);
        await user.click(screen.getByRole('button', { name: 'Row' }));
        const search = await screen.findByRole('combobox', { name: 'Search row' });
        const active = () => document.getElementById(search.getAttribute('aria-activedescendant'));
        await waitFor(() => expect(active()).toHaveTextContent('Row 0'));
        await user.type(search, 'Row 5');
        await waitFor(() => expect(active()).toHaveTextContent('Row 5'));
        expect(active()).toHaveAttribute('aria-posinset', '1');
        expect(active()).toHaveAttribute('aria-setsize', '111');
        await user.keyboard('{ArrowDown}');
        await waitFor(() => expect(active()).toHaveTextContent('Row 50'));
    });

    it('closes when the row already picked is pressed', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<PopupSelect label="Status" options={STATUS} isSearchable={false} defaultValue="past" onValueChange={onValueChange} />);
        await user.click(screen.getByRole('button', { name: 'Status: Past' }));
        await user.click(await screen.findByRole('option', { name: 'Past' }));
        expect(onValueChange).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    });

    it('is held by open, asks through onOpenChange and can be cancelled', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn((open, details) => details.cancel());
        render(<PopupSelect label="Status" options={STATUS} isSearchable={false} onOpenChange={onOpenChange} />);
        await user.click(screen.getByRole('button', { name: 'Status' }));
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('takes open', async () => {
        render(<PopupSelect label="Status" options={STATUS} isSearchable={false} open />);
        expect(await screen.findByRole('listbox', { name: 'Status' })).toBeInTheDocument();
    });
});

describe('PopupSelect, for an agent', () => {
    it('is opened with setOpen and picked with setValue', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(<PopupSelect label="Agent status" options={STATUS} onValueChange={onValueChange} />);
        const entries = agent.snapshot().filter((item) => item.component === 'combobox');
        expect(entries).toHaveLength(1);
        expect(entries[0].actions).toEqual(expect.arrayContaining(['setOpen', 'setValue']));
        await agent.act({ steps: [{ ref: entries[0].ref, action: 'setOpen', args: [true] }] });
        await screen.findByRole('combobox', { name: 'Search agent status' });
        await agent.act({ steps: [{ ref: entries[0].ref, action: 'setValue', args: ['past'] }] });
        await waitFor(() => expect(onValueChange).toHaveBeenCalledWith('past', STATUS[1], expect.anything()));
    });
});

describe('PopupSelect options', () => {
    it.each([['with search', true], ['without search', false]])('keep `disabled` and `agentConfirm`, %s', async (_name, isSearchable) => {
        const onValueChange = vi.fn();
        const options = [
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'past', label: 'Past', disabled: true },
            { value: 'closed', label: 'Closed', agentConfirm: 'Closes the session for everyone' },
        ];
        render(<PopupSelect label="Status" options={options} isSearchable={isSearchable} onValueChange={onValueChange} defaultOpen />);
        const past = await screen.findByRole('option', { name: 'Past' });
        expect(past).toHaveAttribute('aria-disabled', 'true');
        await userEvent.click(past, { pointerEventsCheck: 0 });
        expect(onValueChange).not.toHaveBeenCalled();
        const closed = screen.getByRole('option', { name: 'Closed' });
        expect(closed.querySelector('[data-agent-confirm]') ?? closed.closest('[data-agent-confirm]')).toHaveAttribute('data-agent-confirm', 'Closes the session for everyone');
    });
});
