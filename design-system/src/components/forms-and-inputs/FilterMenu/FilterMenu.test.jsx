import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FilterMenu from './FilterMenu';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

const categories = [
    { id: 'status', label: 'Status', options: ['Open', 'Closed'] },
];

describe('FilterMenu', () => {
    it('opens from its trigger', async () => {
        const user = userEvent.setup();
        render(<FilterMenu categories={categories} />);
        await user.click(screen.getByRole('button', { name: 'Filters' }));
        expect(await screen.findByRole('checkbox', { name: 'Open' })).toBeInTheDocument();
    });

    it('takes open, and the old isOpen', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { rerender } = render(<FilterMenu categories={categories} open />);
        expect(await screen.findByRole('checkbox', { name: 'Open' })).toBeInTheDocument();
        rerender(<FilterMenu categories={categories} isOpen={false} />);
        await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Open' })).toBeNull());
    });

    it('hands a trigger function open, the old isOpen, and the count', () => {
        const trigger = vi.fn(() => <button type="button">Mine</button>);
        render(<FilterMenu categories={categories} defaultValue={{ status: ['Open'] }} trigger={trigger} />);
        expect(trigger).toHaveBeenCalledWith({ open: false, isOpen: false, count: 1 });
    });

    it('disables an option that says disabled or isDisabled', async () => {
        const user = userEvent.setup();
        render(
            <FilterMenu
                categories={[{
                    id: 'status',
                    label: 'Status',
                    options: [
                        { value: 'a', label: 'Alpha', disabled: true },
                        { value: 'b', label: 'Beta', isDisabled: true },
                        { value: 'c', label: 'Gamma' },
                    ],
                }]}
            />,
        );
        await user.click(screen.getByRole('button', { name: 'Filters' }));
        expect(await screen.findByRole('checkbox', { name: 'Alpha' })).toBeDisabled();
        expect(screen.getByRole('checkbox', { name: 'Beta' })).toBeDisabled();
        expect(screen.getByRole('checkbox', { name: 'Gamma' })).toBeEnabled();
    });
});
