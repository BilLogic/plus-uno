import React, { useRef, useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button, ButtonItem, DropdownMenu, Modal, TextField } from '@/components';
import { FrameModalLayer, FrameOverlayHost } from '@/flows/shared/FrameOverlay';
import InPlaceModalLayer from './InPlaceModalLayer.jsx';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('InPlaceModalLayer', () => {
    it('leaves Escape to an open menu inside it, even before focus has moved into the menu', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(
            <InPlaceModalLayer show onClose={onClose}>
                <DropdownMenu trigger={<Button text="More" />}>
                    <ButtonItem>Edit</ButtonItem>
                </DropdownMenu>
            </InPlaceModalLayer>,
        );
        const more = screen.getByRole('button', { name: 'More' });
        await user.click(more);
        const menu = await screen.findByRole('menu');
        await waitFor(() => expect(menu).toContainElement(document.activeElement));

        // Back to where focus still is when Escape comes right after the press that opened the menu.
        more.focus();
        expect(more).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());

        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    const Page = ({ dismissible, onClose }) => {
        const [open, setOpen] = useState(false);
        const close = (event) => { onClose?.(event); setOpen(false); };
        const start = useRef(null);
        return (
            <>
                <div inert={open || undefined}><button type="button" onClick={() => setOpen(true)}>Open it</button></div>
                <InPlaceModalLayer show={open} onClose={close} dismissible={dismissible} initialFocus={() => start.current}>
                    <Modal inline open={open} title="Edit note" onClose={close} footer={<Button ref={start} text="Save" />}>
                        <TextField label="Note" />
                    </Modal>
                </InPlaceModalLayer>
            </>
        );
    };
    const openPage = async (props) => {
        const user = userEvent.setup();
        render(<Page {...props} />);
        const opener = screen.getByRole('button', { name: 'Open it' });
        await user.click(opener);
        await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus());
        return { user, opener };
    };

    it('starts focus where it is asked to, and gives it back to the opener on Escape', async () => {
        const { user, opener } = await openPage();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(opener).toHaveFocus();
    });

    it('keeps Tab inside', async () => {
        // jsdom lays nothing out, so ui-sdk would find no tab stops.
        vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}]);
        const { user } = await openPage();
        const dialog = screen.getByRole('dialog', { name: 'Edit note' });
        for (let press = 0; press < 5; press += 1) {
            await user.tab();
                        expect(dialog).toContainElement(document.activeElement);
        }
    });

    it('closes once on Escape after a press on plain text left focus on the page', async () => {
        const onClose = vi.fn();
        const { user } = await openPage({ onClose });
        document.activeElement.blur();
        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves Escape to an unfinished word: %s', async (_, init) => {
        await openPage();
        const note = screen.getByRole('textbox', { name: 'Note' });
        note.focus();
        fireEvent.keyDown(note, { key: 'Escape', ...init });
        fireEvent.keyDown(document.body, { key: 'Escape', ...init });
        await new Promise((resolve) => { setTimeout(resolve, 20); });
        expect(screen.getByRole('dialog', { name: 'Edit note' })).toBeInTheDocument();
        fireEvent.keyDown(note, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('stays open on Escape when it has to be answered', async () => {
        const onClose = vi.fn();
        const { user } = await openPage({ dismissible: false, onClose });
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: 'Edit note' })).toBeInTheDocument();
    });
});

describe('FrameModalLayer', () => {
    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves Escape to an unfinished word, in it or on the page: %s', async (_, init) => {
        const onClose = vi.fn();
        render(
            <FrameOverlayHost>
                <FrameModalLayer onClose={onClose} initialFocus={(layer) => layer?.querySelector('input')}>
                    <Modal inline open title="Edit note" onClose={onClose}><TextField label="Note" /></Modal>
                </FrameModalLayer>
            </FrameOverlayHost>,
        );
        const note = await screen.findByRole('textbox', { name: 'Note' });
        await waitFor(() => expect(note).toHaveFocus());
        fireEvent.keyDown(note, { key: 'Escape', ...init });
        fireEvent.keyDown(document.body, { key: 'Escape', ...init });
        expect(onClose).not.toHaveBeenCalled();
        fireEvent.keyDown(note, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
