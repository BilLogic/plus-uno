import React, { useEffect, useRef } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { registerShortcut } from '@ui-sdk/core/shortcuts';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { PageView } from './PageView';

const PageUnderTest = ({ onKeyDown }) => (
    <main>
        <button type="button">Outside</button>
        <PageView mode="always">
            <button type="button" onKeyDown={onKeyDown}>In the page</button>
            <input aria-label="Note" />
        </PageView>
    </main>
);

const open = async (props) => {
    const user = userEvent.setup();
    render(<PageUnderTest {...props} />);
    await user.click(screen.getByRole('button', { name: 'Full screen' }));
    await screen.findByRole('dialog', { name: 'Full screen preview' });
    return user;
};

describe('PageView, full screen', () => {
    it('opens and closes from the keyboard, and focus follows', async () => {
        const user = userEvent.setup();
        render(<PageUnderTest />);
        screen.getByRole('button', { name: 'Full screen' }).focus();
        await user.keyboard('{Enter}');
        await screen.findByRole('dialog', { name: 'Full screen preview' });
        // Where focus lands needs a real layout: the FullScreen story checks it.
        screen.getByRole('button', { name: 'Exit full screen' }).focus();
        await user.keyboard('{Enter}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(screen.getByRole('button', { name: 'Full screen' })).toHaveFocus());
    });

    it('keeps Tab inside the layer', async () => {
        const user = await open();
        const dialog = screen.getByRole('dialog');
        for (let i = 0; i < 6; i += 1) {
            await user.tab();
            expect(dialog).toContainElement(document.activeElement);
        }
    });

    it('stays in full screen when a control already handled Escape', async () => {
        const user = await open({ onKeyDown: (event) => event.key === 'Escape' && event.preventDefault() });
        screen.getByRole('button', { name: 'In the page' }).focus();
        await user.keyboard('{Escape}');
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('leaves full screen when nothing else handled Escape', async () => {
        const user = await open();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('keeps the same page, with what was typed in it, on the way in and out', async () => {
        const user = userEvent.setup();
        render(<PageUnderTest />);
        const note = screen.getByLabelText('Note');
        await user.type(note, 'draft');
        await user.click(screen.getByRole('button', { name: 'Full screen' }));
        await screen.findByRole('dialog');
        expect(screen.getByLabelText('Note')).toBe(note);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(screen.getByLabelText('Note')).toBe(note);
        expect(note).toHaveValue('draft');
        expect(note).toBeVisible();
    });

    it('leaves the page its own shortcuts: before, in and after full screen', async () => {
        const onShortcut = vi.fn();
        const Page = () => {
            const ref = useRef(null);
            useEffect(() => registerShortcut('ctrl+[', onShortcut, { layer: () => ref.current }), []);
            return <div ref={ref}>Page</div>;
        };
        const user = userEvent.setup();
        render(<PageView mode="always"><Page /></PageView>);
        const press = () => fireEvent.keyDown(document.body, { key: '[', ctrlKey: true });
        press();
        expect(onShortcut).toHaveBeenCalledTimes(1);
        await user.click(screen.getByRole('button', { name: 'Full screen' }));
        await screen.findByRole('dialog');
        press();
        expect(onShortcut).toHaveBeenCalledTimes(2);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        press();
        expect(onShortcut).toHaveBeenCalledTimes(3);
    });

    it('is no dialog, and hides nothing, until it opens', () => {
        const { container } = render(<PageUnderTest />);
        const layer = container.querySelector('.plus-page-view');
        for (const name of ['role', 'aria-modal', 'aria-labelledby', 'hidden', 'tabindex']) expect(layer).not.toHaveAttribute(name);
    });
});
