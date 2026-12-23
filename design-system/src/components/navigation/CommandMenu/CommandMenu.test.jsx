import React, { useState } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { Modal } from '@/components';
import CommandMenu from './CommandMenu';

const SUGGESTED = [
    {
        value: 'write-reflection-today',
        label: 'Write the reflection for Wed, Nov 18',
        icon: 'pen-to-square',
        group: 'Suggested',
    },
    {
        value: 'goal-checkin',
        label: 'Start goal check-in',
        icon: 'bullseye',
        group: 'Suggested',
    },
    {
        value: 'sessions',
        label: 'Sessions',
        icon: 'calendar-days',
        group: 'Go to',
    },
];

const ACTIONS = [
    {
        value: 'reflections',
        label: 'Reflections',
        icon: 'pen-to-square',
        group: 'Go to',
    },
    {
        value: 'write-reflection',
        label: 'Write reflection',
        icon: 'pen-to-square',
    },
    {
        value: 'export-tutors',
        label: 'Export tutors',
        icon: 'download',
        keywords: ['download', 'csv'],
        shortcut: 'mod+shift+e',
    },
    {
        value: 'sessions',
        label: 'Sessions',
        icon: 'calendar-days',
        group: 'Go to',
    },
];

function Host({
    actions = ACTIONS,
    suggestedActions = SUGGESTED,
    onAction,
    onOpenChange,
    shortcut,
    loading = false,
    filter = true,
    initialOpen = false,
}) {
    const [open, setOpen] = useState(initialOpen);

    const handleOpenChange = (next, details) => {
        setOpen(next);
        onOpenChange?.(next, details);
    };

    return (
        <div>
            <button type="button" onClick={() => setOpen(true)}>
                Open menu
            </button>
            <CommandMenu
                open={open}
                onOpenChange={handleOpenChange}
                actions={actions}
                suggestedActions={suggestedActions}
                onAction={onAction}
                shortcut={shortcut}
                loading={loading}
                filter={filter}
            />
        </div>
    );
}

describe('CommandMenu', () => {
    // jsdom has no layout, so ui-sdk would find no visible field to focus.
    const { checkVisibility } = Element.prototype;
    beforeAll(() => { Element.prototype.checkVisibility = () => true; });
    afterAll(() => { Element.prototype.checkVisibility = checkVisibility; });

    it('opens with focus in the field, shows suggestedActions in groups, and highlights the first action', async () => {
        const user = userEvent.setup();
        render(<Host />);

        await user.click(screen.getByRole('button', { name: 'Open menu' }));
        await screen.findByRole('dialog', { name: 'Command menu' });

        const input = screen.getByRole('combobox', { name: 'Search actions and pages' });
        await waitFor(() => expect(input).toHaveFocus());

        expect(screen.getByRole('group', { name: 'Suggested' })).toBeInTheDocument();
        expect(screen.getByRole('group', { name: 'Go to' })).toBeInTheDocument();

        const options = screen.getAllByRole('option');
        expect(options).toHaveLength(SUGGESTED.length);
        await waitFor(() => {
            expect(input).toHaveAttribute('aria-activedescendant', options[0].id);
        });
    });

    it('draws one heading for each group, and groups `actions` when nothing is suggested', async () => {
        render(<Host initialOpen suggestedActions={null} />);
        await screen.findByRole('dialog', { name: 'Command menu' });
        expect(screen.getAllByRole('group', { name: 'Go to' })).toHaveLength(1);
    });

    it('filters actions without headings, marks matches, searches keywords ignoring case, shows empty status, and clears back to focus', async () => {
        const user = userEvent.setup();
        render(<Host />);

        await user.click(screen.getByRole('button', { name: 'Open menu' }));
        await screen.findByRole('dialog', { name: 'Command menu' });
        const input = screen.getByRole('combobox', { name: 'Search actions and pages' });

        await user.type(input, 'REF');
        expect(screen.queryByRole('group')).not.toBeInTheDocument();

        const options = screen.getAllByRole('option');
        expect(options.map((opt) => opt.textContent)).toEqual(['Reflections', 'Write reflection']);

        const marks = document.querySelectorAll('.plus-command-menu mark');
        expect(marks.length).toBeGreaterThan(0);
        expect(marks[0].textContent.toLowerCase()).toBe('ref');

        await user.clear(input);
        await user.type(input, 'CSV');
        expect(screen.getByRole('option', { name: /Export tutors/ })).toBeInTheDocument();

        await user.clear(input);
        await user.type(input, 'refund');
        expect(screen.getByRole('status')).toHaveTextContent('No matches for \u201Crefund\u201D');

        await user.click(screen.getByRole('button', { name: 'Clear search' }));
        expect(input).toHaveValue('');
        await waitFor(() => expect(input).toHaveFocus());
    });

    it('skips disabled actions with ArrowDown, runs on Enter and click, ignores disabled clicks, and returns focus', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn();
        const onOpenChange = vi.fn();
        const items = [
            { value: 'first', label: 'First action' },
            { value: 'second', label: 'Second action', disabled: true },
            { value: 'third', label: 'Third action' },
        ];

        render(
            <Host
                actions={items}
                suggestedActions={items}
                onAction={onAction}
                onOpenChange={onOpenChange}
            />,
        );

        const button = screen.getByRole('button', { name: 'Open menu' });
        await user.click(button);
        await screen.findByRole('dialog', { name: 'Command menu' });
        const input = screen.getByRole('combobox', { name: 'Search actions and pages' });
        await waitFor(() => expect(input).toHaveFocus());

        const options = screen.getAllByRole('option');
        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
            expect(input).toHaveAttribute('aria-activedescendant', options[2].id);
        });

        await user.keyboard('{Enter}');
        expect(onAction).toHaveBeenCalledTimes(1);
        expect(onAction.mock.calls[0][0]).toBe('third');
        expect(onOpenChange).toHaveBeenLastCalledWith(
            false,
            expect.objectContaining({ reason: 'item-press' }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        await waitFor(() => expect(button).toHaveFocus());

        await user.click(button);
        await screen.findByRole('dialog', { name: 'Command menu' });
        const reopenedOptions = screen.getAllByRole('option');

        await user.click(reopenedOptions[1]);
        expect(onAction).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('dialog', { name: 'Command menu' })).toBeInTheDocument();

        await user.click(reopenedOptions[0]);
        expect(onAction).toHaveBeenCalledTimes(2);
        expect(onAction.mock.calls[1][0]).toBe('first');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('clears text on first Escape, closes on second Escape with escape-key reason, and reopens empty', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        render(<Host onOpenChange={onOpenChange} />);

        const button = screen.getByRole('button', { name: 'Open menu' });
        await user.click(button);
        await screen.findByRole('dialog', { name: 'Command menu' });
        const input = screen.getByRole('combobox', { name: 'Search actions and pages' });

        await user.type(input, 'ref');
        expect(input).toHaveValue('ref');

        await user.keyboard('{Escape}');
        expect(input).toHaveValue('');
        expect(screen.getByRole('dialog', { name: 'Command menu' })).toBeInTheDocument();

        await user.keyboard('{Escape}');
        expect(onOpenChange).toHaveBeenLastCalledWith(
            false,
            expect.objectContaining({ reason: 'escape-key' }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        await waitFor(() => expect(button).toHaveFocus());

        await user.click(button);
        await screen.findByRole('dialog', { name: 'Command menu' });
        expect(screen.getByRole('combobox', { name: 'Search actions and pages' })).toHaveValue('');
    });

    it('marks pending promise rows aria-busy, prevents duplicate Enter, closes on resolve, stays open on reject, and ignores stale promises', async () => {
        const user = userEvent.setup();
        let resolveFirst;
        let rejectSecond;
        let resolveStale;
        const onAction = vi
            .fn()
            .mockImplementationOnce(() => new Promise((r) => { resolveFirst = r; }))
            .mockImplementationOnce(() => new Promise((_, r) => { rejectSecond = r; }))
            .mockImplementationOnce(() => new Promise((r) => { resolveStale = r; }));

        render(<Host onAction={onAction} />);
        const button = screen.getByRole('button', { name: 'Open menu' });

        await user.click(button);
        await screen.findByRole('dialog', { name: 'Command menu' });
        await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus());

        await user.keyboard('{Enter}');
        expect(onAction).toHaveBeenCalledTimes(1);
        const row = screen.getAllByRole('option')[0];
        await waitFor(() => expect(row).toHaveAttribute('aria-busy', 'true'));

        await user.keyboard('{Enter}');
        expect(onAction).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        await act(async () => {
            resolveFirst();
        });
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        await user.click(button);
        await screen.findByRole('dialog', { name: 'Command menu' });
        await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus());

        await user.keyboard('{Enter}');
        expect(onAction).toHaveBeenCalledTimes(2);
        await act(async () => {
            rejectSecond(new Error('Network error'));
        });
        expect(screen.getByRole('dialog', { name: 'Command menu' })).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.getAllByRole('option')[0]).not.toHaveAttribute('aria-busy', 'true');
        });

        await user.keyboard('{Enter}');
        expect(onAction).toHaveBeenCalledTimes(3);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        await user.click(button);
        await screen.findByRole('dialog', { name: 'Command menu' });

        await act(async () => {
            resolveStale();
        });
        expect(screen.getByRole('dialog', { name: 'Command menu' })).toBeInTheDocument();
    });

    it('ignores page shortcuts without the shortcut prop, toggles with mod+k, and runs item shortcuts only while open', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn();
        const { unmount } = render(<Host onAction={onAction} />);

        await user.keyboard('{Control>}k{/Control}');
        await user.keyboard('{Meta>}k{/Meta}');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        unmount();

        const onOpenChange = vi.fn();
        render(<Host shortcut="mod+k" onAction={onAction} onOpenChange={onOpenChange} />);

        await user.keyboard('{Control>}{Shift>}e{/Shift}{/Control}');
        expect(onAction).not.toHaveBeenCalled();

        await user.keyboard('{Control>}k{/Control}');
        await screen.findByRole('dialog', { name: 'Command menu' });
        expect(onOpenChange).toHaveBeenLastCalledWith(
            true,
            expect.objectContaining({ reason: 'shortcut' }),
        );

        await user.keyboard('{Control>}k{/Control}');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(onOpenChange).toHaveBeenLastCalledWith(
            false,
            expect.objectContaining({ reason: 'shortcut' }),
        );

        await user.keyboard('{Control>}k{/Control}');
        await screen.findByRole('dialog', { name: 'Command menu' });
        const input = screen.getByRole('combobox', { name: 'Search actions and pages' });
        await user.type(input, 'export');

        const exportRow = screen.getByRole('option', { name: /Export tutors/ });
        expect(exportRow).toHaveAttribute('aria-keyshortcuts');

        await user.keyboard('{Control>}{Shift>}e{/Shift}{/Control}');
        expect(onAction).toHaveBeenCalledTimes(1);
        expect(onAction.mock.calls[0][0]).toBe('export-tutors');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('shows Searching when loading with no matches and keeps all actions when filter is false', async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <Host initialOpen loading filter={false} actions={[]} suggestedActions={[]} />,
        );

        await screen.findByRole('dialog', { name: 'Command menu' });
        expect(screen.getAllByText('Searching')).toHaveLength(1);
        expect(screen.getByText('Searching')).toHaveAttribute('role', 'status');

        rerender(
            <Host initialOpen loading={false} filter={false} actions={ACTIONS} suggestedActions={ACTIONS} />,
        );

        const input = screen.getByRole('combobox', { name: 'Search actions and pages' });
        await user.type(input, 'zzz');
        expect(screen.getAllByRole('option')).toHaveLength(ACTIONS.length);
    });

    it('allows an action to open another Modal in the same press', async () => {
        const user = userEvent.setup();

        function TwoModalsHost() {
            const [menuOpen, setMenuOpen] = useState(false);
            const [confirmOpen, setConfirmOpen] = useState(false);

            return (
                <div>
                    <button type="button" onClick={() => setMenuOpen(true)}>
                        Open menu
                    </button>
                    <CommandMenu
                        open={menuOpen}
                        onOpenChange={setMenuOpen}
                        actions={[{ value: 'confirm', label: 'Confirm export' }]}
                        onAction={() => setConfirmOpen(true)}
                    />
                    <Modal
                        open={confirmOpen}
                        onOpenChange={setConfirmOpen}
                        title="Confirm export"
                    >
                        <p>Ready to export.</p>
                    </Modal>
                </div>
            );
        }

        render(<TwoModalsHost />);
        await user.click(screen.getByRole('button', { name: 'Open menu' }));
        await screen.findByRole('dialog', { name: 'Command menu' });
        await waitFor(() => expect(screen.getByRole('combobox')).toHaveFocus());

        await user.keyboard('{Enter}');
        await screen.findByRole('dialog', { name: 'Confirm export' });
        expect(screen.queryByRole('dialog', { name: 'Command menu' })).not.toBeInTheDocument();
    });

    it('lists its agent layer by the dialog name', async () => {
        const agent = createAgent();
        render(<Host initialOpen />);
        await screen.findByRole('dialog', { name: 'Command menu' });
        expect(agent.snapshot().find((item) => item.component === 'command-menu')?.label).toBe('Command menu');
        expect(screen.queryAllByText('Command menu').filter((el) => !el.closest('[hidden]'))).toEqual([]);
    });

    it('tells agents what is loading, running and unavailable', async () => {
        const user = userEvent.setup();
        const agent = createAgent();
        let finish;
        const read = () => agent.snapshot().find((item) => item.component === 'command-menu');
        const actions = [
            { value: 'export', label: 'Export tutors' },
            { value: 'merge', label: 'Merge students', disabled: true },
        ];
        render(
            <Host initialOpen loading actions={actions} suggestedActions={null} onAction={() => new Promise((_, reject) => { finish = reject; })} />,
        );
        await screen.findByRole('dialog', { name: 'Command menu' });
        expect(read()).toMatchObject({ loading: true, running: [], unavailable: ['Merge students'] });

        await user.click(screen.getByRole('option', { name: 'Export tutors' }));
        await waitFor(() => expect(read().running).toEqual(['export']));
        await act(async () => { finish(new Error('Offline')); });
        await waitFor(() => expect(read().running).toEqual([]));
        expect(screen.getByRole('dialog', { name: 'Command menu' })).toBeInTheDocument();
    });

    it('exposes command state and actions to agents', async () => {
        const agent = createAgent();
        const onAction = vi.fn();

        render(<Host initialOpen onAction={onAction} />);
        await screen.findByRole('dialog', { name: 'Command menu' });

        const snap = agent.snapshot();
        const entry = snap.find((item) => item.component === 'command');
        expect(entry).toBeDefined();
        expect(entry.actions).toEqual(expect.arrayContaining(['run', 'setQuery']));
        expect(entry.items.length).toBeGreaterThan(0);
        expect(entry.items[0].label).toBeTruthy();
        expect(entry.label).toBe('Search actions and pages');

        // Not inside React's `act`, which holds every render until it ends: ui-sdk would see the query
        // stay put while the agent waits on it, as no browser ever shows.
        await agent.act({
            steps: [{ ref: entry.ref, action: 'setQuery', args: ['ref'] }],
        });

        expect(screen.getAllByRole('option').map((opt) => opt.textContent)).toEqual([
            'Reflections',
            'Write reflection',
        ]);

        await act(async () => {
            await agent.act({
                steps: [{ ref: entry.ref, action: 'run', args: ['reflections'] }],
            });
        });

        expect(onAction).toHaveBeenCalledTimes(1);
        expect(onAction.mock.calls[0][0]).toBe('reflections');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });
});
