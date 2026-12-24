import React, { useState } from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { announce } from '@ui-sdk/core';

import { useGoneWhileOpen } from './useGoneWhileOpen.js';

vi.mock('@ui-sdk/core', async (load) => ({ ...(await load()), announce: vi.fn() }));

const LIST = ['ana', 'ben', 'cleo'].map((id) => ({ id }));

/** A list beside a Panel for its open record, with a search that hides the rest. */
const Bench = ({ list, isUnknown = false, words = ({ id }) => `${id} went` }) => {
    const [openId, setOpenId] = useState(null);
    const [search, setSearch] = useState('');
    const shown = list.filter(({ id }) => id.includes(search));
    const index = shown.findIndex(({ id }) => id === openId);
    const open = shown[index] ?? null;
    const gone = useGoneWhileOpen({
        open,
        index,
        words,
        isGone: ({ id }) => {
            if (id !== openId) return false;
            return isUnknown ? null : !list.some((other) => other.id === id);
        },
    });
    return (
        <>
            <input aria-label="Search" value={search} onChange={(event) => setSearch(event.target.value)} />
            {list.map(({ id }) => <button key={id} type="button" onClick={() => setOpenId(id)}>{`Open ${id}`}</button>)}
            <div role="complementary" tabIndex={-1}>
                {open && <button type="button">{`Decide ${open.id}`}</button>}
                {gone && <p data-gone-panel="">{`${gone.record.id} was at ${gone.index}`}</p>}
                <button type="button" onClick={() => setOpenId(null)}>Close</button>
            </div>
        </>
    );
};

const without = (id) => LIST.filter((record) => record.id !== id);

describe('useGoneWhileOpen', () => {
    beforeEach(() => announce.mockClear());
    afterEach(cleanup);

    it('keeps the record that went, with the place it had, and says so once', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Bench list={LIST} />);
        await user.click(screen.getByRole('button', { name: 'Open ben' }));
        rerender(<Bench list={without('ben')} />);
        expect(screen.getByText('ben was at 1')).toBeInTheDocument();
        rerender(<Bench list={without('ben').slice(0, 1)} />);
        expect(screen.getByText('ben was at 1')).toBeInTheDocument();
        expect(announce.mock.calls).toEqual([['ben went']]);

        await user.click(screen.getByRole('button', { name: 'Close' }));
        expect(screen.queryByText(/was at/)).toBeNull();
    });

    it('says each record that goes, one after another', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Bench list={LIST} />);
        await user.click(screen.getByRole('button', { name: 'Open ben' }));
        rerender(<Bench list={without('ben')} />);
        await user.click(screen.getByRole('button', { name: 'Open cleo' }));
        rerender(<Bench list={LIST.slice(0, 1)} />);
        expect(announce.mock.calls).toEqual([['ben went'], ['cleo went']]);
    });

    it('moves focus to the Panel only when focus went with the record', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Bench list={LIST} />);
        await user.click(screen.getByRole('button', { name: 'Open ben' }));
        screen.getByRole('button', { name: 'Decide ben' }).focus();
        rerender(<Bench list={without('ben')} />);
        await waitFor(() => expect(screen.getByRole('complementary')).toHaveFocus());

        await user.click(screen.getByRole('button', { name: 'Open cleo' }));
        act(() => screen.getByRole('textbox').focus());
        rerender(<Bench list={LIST.slice(0, 1)} />);
        expect(screen.getByText('cleo was at 1')).toBeInTheDocument();
        expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('is quiet about a record the Panel was not showing, or that comes back', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Bench list={LIST} />);
        await user.click(screen.getByRole('button', { name: 'Open ben' }));
        await user.type(screen.getByRole('textbox'), 'cleo');
        rerender(<Bench list={without('ben')} />);
        expect(screen.queryByText(/was at/)).toBeNull();
        expect(announce).not.toHaveBeenCalled();

        await user.clear(screen.getByRole('textbox'));
        await user.click(screen.getByRole('button', { name: 'Open cleo' }));
        rerender(<Bench list={LIST.slice(0, 1)} />);
        rerender(<Bench list={LIST} />);
        expect(screen.getByRole('button', { name: 'Decide cleo' })).toBeInTheDocument();
        expect(screen.queryByText(/was at/)).toBeNull();
    });

    it('keeps the record it showed while the caller does not know yet', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Bench list={LIST} />);
        await user.click(screen.getByRole('button', { name: 'Open ben' }));
        rerender(<Bench list={[]} isUnknown />);
        expect(screen.queryByText(/was at/)).toBeNull();
        rerender(<Bench list={without('ben')} />);
        expect(screen.getByText('ben was at 1')).toBeInTheDocument();
        expect(announce.mock.calls).toEqual([['ben went']]);

        rerender(<Bench list={[]} isUnknown />);
        expect(screen.getByText('ben was at 1'), 'what is shown stays shown').toBeInTheDocument();
        rerender(<Bench list={without('ben')} />);
        expect(announce.mock.calls).toEqual([['ben went']]);

        rerender(<Bench list={[]} isUnknown />);
        await user.click(screen.getByRole('button', { name: 'Close' }));
        expect(screen.queryByText(/was at/), 'closing still closes it').toBeNull();
    });

    it('says nothing when something else says it', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Bench list={LIST} words={() => ''} />);
        await user.click(screen.getByRole('button', { name: 'Open ben' }));
        rerender(<Bench list={without('ben')} words={() => ''} />);
        expect(screen.getByText('ben was at 1')).toBeInTheDocument();
        expect(announce).not.toHaveBeenCalled();
    });
});
