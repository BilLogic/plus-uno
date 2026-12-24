import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import InlineEditableTextfield from './InlineEditableTextfield';

describe('InlineEditableTextfield, invalid icon', () => {
    it('draws the danger icon once when a refused edit leaves the field open, and none before', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <InlineEditableTextfield
                label="Display name"
                defaultValue="Ada"
                startWithEditViewOpen
                validate={() => 'Use at least six letters.'}
            />,
        );
        expect(container.querySelector('.plus-field__invalid-icon')).toBeNull();
        await user.type(screen.getByRole('textbox'), 'Bo');
        await user.click(screen.getByRole('button', { name: /confirm/i }));
        await waitFor(() => expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true'));
        const icons = container.querySelectorAll('.plus-field__invalid-icon');
        expect(icons).toHaveLength(1);
        expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
    });
});

describe('InlineEditableTextfield, ordered save queue and React key switching', () => {
    it('never sends the same confirmed text twice across save "ab", type "abc", backspace, Enter', async () => {
        const user = userEvent.setup();
        const saves = [];
        const onConfirm = vi.fn(() => new Promise((resolve) => { saves.push(resolve); }));
        render(<InlineEditableTextfield label="Display name" defaultValue="a" onConfirm={onConfirm} />);

        await user.click(screen.getByRole('button', { name: 'Display name a' }));
        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'ab{Enter}');
        expect(onConfirm.mock.calls).toEqual([['ab']]);

        await user.type(screen.getByRole('textbox'), 'c{Backspace}{Enter}');
        expect(onConfirm.mock.calls).toEqual([['ab']]);

        saves.shift()();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Display name ab' })).toBeInTheDocument());
    });

    it('reports a failed confirm even when a newer one is waiting', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const user = userEvent.setup();
            const saves = [];
            const onConfirm = vi.fn(() => new Promise((resolve, reject) => { saves.push({ resolve, reject }); }));
            render(<InlineEditableTextfield label="Display name" defaultValue="a" onConfirm={onConfirm} />);

            await user.click(screen.getByRole('button', { name: 'Display name a' }));
            await user.clear(screen.getByRole('textbox'));
            await user.type(screen.getByRole('textbox'), 'ab{Enter}');
            await user.type(screen.getByRole('textbox'), 'c{Enter}');

            saves.shift().reject(new Error('Could not save ab.'));
            expect(await screen.findByRole('alert')).toHaveTextContent('Could not save ab.');
            expect(errorSpy).toHaveBeenCalledWith('Could not save ab.');
            await waitFor(() => expect(onConfirm.mock.calls).toEqual([['ab'], ['abc']]));

            saves.shift().resolve();
            await waitFor(() => expect(screen.getByRole('button', { name: 'Display name abc' })).toBeInTheDocument());
        } finally {
            errorSpy.mockRestore();
        }
    });

    it('switches records by React key while waiting confirms on the unmounted field still go out', async () => {
        const user = userEvent.setup();
        const saves = [];
        const calls = [];
        const Host = () => {
            const [records, setRecords] = useState({ A: 'Open', B: 'Published' });
            const [record, setRecord] = useState('A');
            const confirmFor = (target) => (next) => new Promise((resolve) => {
                calls.push([target, next]);
                saves.push(() => {
                    setRecords((held) => ({ ...held, [target]: next }));
                    resolve();
                });
            });
            return (
                <>
                    <InlineEditableTextfield key={record} label="Status" value={records[record]} onConfirm={confirmFor(record)} />
                    <button type="button" onClick={() => setRecord('B')}>Switch</button>
                </>
            );
        };
        render(<Host />);

        await user.click(screen.getByRole('button', { name: 'Status Open' }));
        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Draft{Enter}');
        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Absent{Enter}');
        expect(calls).toEqual([['A', 'Draft']]);

        await user.click(screen.getByRole('button', { name: 'Switch' }));
        await user.click(screen.getByRole('button', { name: 'Status Published' }));
        await user.clear(screen.getByRole('textbox'));
        await user.type(screen.getByRole('textbox'), 'Closed{Enter}');
        expect(calls).toEqual([['A', 'Draft'], ['B', 'Closed']]);

        saves.shift()();
        await waitFor(() => expect(calls).toEqual([['A', 'Draft'], ['B', 'Closed'], ['A', 'Absent']]));
        saves.shift()();
        saves.shift()();
        await waitFor(() => expect(screen.getByRole('button', { name: 'Status Closed' })).toBeInTheDocument());
    });
});
