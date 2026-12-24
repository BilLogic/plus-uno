import React, { useEffect, useRef, useState } from 'react';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { askPerson, Button, ButtonItem, DropdownMenu, IconButton, Modal, TextField, Tooltip } from '@/components';
import { startAgentBridge } from '@/lib/agentBridge';
import { useFocusRecovery } from '@/lib/useFocusRecovery';

// jsdom lays nothing out, so ui-sdk would find no control to focus or tab to.
beforeEach(() => { vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}]); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const button = (name) => screen.getByRole('button', { name, hidden: true });
const outOfReach = (el) => Boolean(el.closest('[inert][aria-hidden="true"]'));

/** A page with a Modal over one positioned box of it, and a button on each side of the box's edge. */
const Page = ({ onClose, start = true, body, ...props }) => {
    const [open, setOpen] = useState(false);
    const close = (event) => { onClose?.(event); setOpen(false); };
    return (
        <main>
            <div style={{ position: 'relative' }}>
                <div><button type="button" onClick={() => setOpen(true)}>Open it</button></div>
                <Modal inline open={open} title="Edit note" onOpenChange={(open, details) => !open && close(details.event)} footer={<Button data-autofocus={start || undefined} text="Save" />} {...props}>
                    {body ?? <TextField label="Note" />}
                </Modal>
            </div>
            <button type="button">Beside</button>
        </main>
    );
};

const openPage = async (props, focused = 'Save') => {
    const user = userEvent.setup();
    render(<Page {...props} />);
    await user.click(button('Open it'));
    await waitFor(() => expect(button(focused)).toHaveFocus());
    return user;
};

describe('Modal in place', () => {
    it('starts focus on the marked control, or on the first one', async () => {
        await openPage();
        cleanup();
        await openPage({ start: false }, 'Close');
    });

    it('starts a question on its safe choice', async () => {
        await openPage({ type: 'confirm', footer: undefined, secondaryButton: { text: 'Keep it' }, primaryButton: { text: 'Delete', appearance: 'danger' } }, 'Keep it');
        expect(screen.getByRole('alertdialog', { name: 'Edit note' })).toBeInTheDocument();
    });

    it('takes focus when the page draws it open', async () => {
        render(<Modal inline open title="Sent" showCloseButton={false} footer={<Button text="Back" />} />);
        await waitFor(() => expect(button('Back')).toHaveFocus());
    });

    it('gives focus back to what opened it on Escape', async () => {
        const user = await openPage();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(button('Open it')).toHaveFocus();
    });

    it('leaves focus where the page put it as the Modal closed', async () => {
        const Adds = () => {
            const [open, setOpen] = useState(false);
            const [added, setAdded] = useState(false);
            const result = useRef(null);
            useEffect(() => { if (added) result.current.focus(); }, [added]);
            return (
                <main>
                    <button type="button" onClick={() => setOpen(true)}>Open it</button>
                    {added && <button type="button" ref={result}>See it</button>}
                    <Modal inline open={open} title="Add" footer={<Button data-autofocus text="Add" onClick={() => { setOpen(false); setAdded(true); }} />} />
                </main>
            );
        };
        const user = userEvent.setup();
        render(<Adds />);
        await user.click(button('Open it'));
        await waitFor(() => expect(button('Add')).toHaveFocus());
        await user.click(button('Add'));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await new Promise((resolve) => { setTimeout(resolve, 50); });
        expect(button('See it')).toHaveFocus();
    });

    it.each([['Ben', 'Cy'], ['Cy', 'Ben']])('hands focus on when the item that opened it is deleted: %s to %s', async (gone, next) => {
        const List = () => {
            const ref = useRef(null);
            const [names, setNames] = useState(['Ana', 'Ben', 'Cy']);
            const [going, setGoing] = useState(null);
            useFocusRecovery(ref, { items: 'li' });
            return (
                <main style={{ position: 'relative' }}>
                    <ul ref={ref}>
                        {names.map((name) => <li key={name}><button type="button" onClick={() => setGoing(name)}>{`Delete ${name}`}</button></li>)}
                    </ul>
                    <Modal
                        inline
                        type="confirm"
                        open={going !== null}
                        title="Delete student?"
                        onOpenChange={(open) => !open && setGoing(null)}
                        footer={<><Button text="Keep" /><Button text="Delete" appearance="danger" onClick={() => { setNames(names.filter((name) => name !== going)); setGoing(null); }} /></>}
                    />
                </main>
            );
        };
        const user = userEvent.setup();
        render(<List />);
        await user.click(button(`Delete ${gone}`));
        await waitFor(() => expect(button('Keep')).toHaveFocus());
        await user.click(button('Delete'));
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        await waitFor(() => expect(button(`Delete ${next}`)).toHaveFocus());
    });

    it('puts what is behind it out of reach, and leaves the page around its container alone', async () => {
        const user = await openPage();
        expect(outOfReach(button('Open it'))).toBe(true);
        expect(outOfReach(button('Beside'))).toBe(false);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(outOfReach(button('Open it'))).toBe(false));
    });

    it('keeps every Tab press inside', async () => {
        const user = await openPage();
        const dialog = screen.getByRole('dialog', { name: 'Edit note' });
        for (let press = 0; press < 5; press += 1) {
            await user.tab();
            expect(dialog).toContainElement(document.activeElement);
        }
    });

    it('closes once on Escape after a press on plain text left focus on the page', async () => {
        const onClose = vi.fn();
        const user = await openPage({ onClose });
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

    it('stays open on Escape and on a Blanket press when it has to be answered', async () => {
        const onClose = vi.fn();
        const user = await openPage({ keyboard: false, blanket: 'static', onClose });
        await user.keyboard('{Escape}');
        await user.click(document.querySelector('.plus-modal-blanket'));
        expect(onClose).not.toHaveBeenCalled();
        expect(button('Save')).toHaveFocus();
    });

    it('closes on a Blanket press, and not on a press elsewhere in the page', async () => {
        const onOpenChange = vi.fn();
        const user = await openPage({ onOpenChange });
        await user.click(button('Beside'));
        expect(onOpenChange).not.toHaveBeenCalled();
        await user.click(document.querySelector('.plus-modal-blanket'));
        expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'outside-press' }));
    });

    it('leaves Escape to an open menu inside it, even before focus has moved into the menu', async () => {
        const onClose = vi.fn();
        const user = await openPage({ onClose, body: <DropdownMenu trigger={<Button text="More" />}><ButtonItem>Edit</ButtonItem></DropdownMenu> });
        await user.click(button('More'));
        const menu = await screen.findByRole('menu');
        await waitFor(() => expect(menu).toContainElement(document.activeElement));
        // Back to where focus still is when Escape comes right after the press that opened the menu.
        button('More').focus();
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());
        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('closes on the Escape that a Tooltip inside it would stop', async () => {
        const onClose = vi.fn();
        const user = await openPage({ onClose, body: <Tooltip text="Copy link" delayShow={0}><IconButton icon="copy" label="Copy" isTooltipDisabled /></Tooltip> });
        await user.tab({ shift: true });
        button('Copy').focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });

    it.each([[true], [false]])('asks an agent\'s question in its own content, and Escape is a no (keyboard: %s)', async (keyboard) => {
        const onClose = vi.fn();
        const onRemove = vi.fn();
        const user = await openPage({
            keyboard,
            onClose,
            body: <><TextField label="Note" /><Button text="Remove tutor" onClick={onRemove} data-agent-confirm="Removes Ben from PLUS" /></>,
        });
        await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Left in May');
        // An agent is refused while they are still in the field.
        await user.tab();
        const agent = startAgentBridge({ ask: askPerson, isPersonThere: () => true });
        const ask = () => agent.act({ steps: [{ ref: 'Remove tutor', action: 'press' }] });
        const question = () => screen.findByRole('alertdialog', { name: 'Let the AI assistant remove this tutor?' });

        let done = ask();
        await question();
        expect(document.querySelectorAll('.plus-modal')).toHaveLength(1);
        await waitFor(() => expect(button("Don't allow")).toHaveFocus());
        await user.keyboard('{Escape}');
        expect((await done).ok).toBe(false);
        expect(onRemove).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('Left in May');
        expect(button('Remove tutor')).toHaveFocus();

        done = ask();
        await question();
        await readQuestion();
        await user.click(button('Allow'));
        expect((await done).ok).toBe(true);
        expect(onRemove).toHaveBeenCalledTimes(1);
        delete window.agent;
    });
});

describe('Modal as a picture', () => {
    it('takes no focus, hears no Escape and leaves the page alone', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(<main><button type="button">Before</button><Modal inline="static" open title="Edit note" onOpenChange={onClose} footer={<Button text="Save" />} /></main>);
        await user.click(button('Before'));
        await user.keyboard('{Escape}');
        expect(button('Before')).toHaveFocus();
        expect(outOfReach(button('Before'))).toBe(false);
        expect(onClose).not.toHaveBeenCalled();
    });
});
