// @vitest-environment jsdom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { askPerson, Button, DropdownMenu, ButtonItem, Modal, SectionMessage } from '@/components';
import { openOverlayCount } from '@/lib/overlay';
import { startAgentBridge } from '@/lib/agentBridge';

const MARK = 'Removes Ben Carter from PLUS';
const QUESTION = 'An agent wants to press “Remove tutor”';

const press = (agent, ref) => agent.act({ steps: [{ ref, action: 'press' }] });
const question = () => screen.findByRole('alertdialog', { name: QUESTION });
const answer = async (name) => fireEvent.click(within(await question()).getByRole('button', { name }));

const start = (isPersonThere = () => true) => startAgentBridge({ ask: askPerson, isPersonThere });

afterEach(async () => {
    cleanup();
    vi.restoreAllMocks();
    delete window.agent;
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    document.body.innerHTML = '';
});

describe('an agent asks a person before a marked action', () => {
    const draw = (onRemove) => render(<Button text="Remove tutor" onClick={onRemove} data-agent-confirm={MARK} />);

    it('Allow runs it once, after the question has gone', async () => {
        const agent = start();
        const onRemove = vi.fn(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        draw(onRemove);
        const done = press(agent, 'Remove tutor');
        expect(await question()).toHaveAccessibleDescription(`${MARK}.`);
        expect(onRemove).not.toHaveBeenCalled();
        await answer('Allow');
        expect(await done).toMatchObject({ ok: true });
        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['Cancel', () => answer('Cancel')],
        ['Close', () => answer('Close')],
        ['Escape', async () => fireEvent.keyDown(within(await question()).getByRole('button', { name: 'Cancel' }), { key: 'Escape' })],
    ])('%s refuses it', async (_, refuse) => {
        const agent = start();
        const onRemove = vi.fn();
        draw(onRemove);
        const done = press(agent, 'Remove tutor');
        await refuse();
        const result = await done;
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('The person said no');
        expect(onRemove).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    });

    it('starts on Cancel, so Enter never allows it', async () => {
        const agent = start();
        draw(vi.fn());
        const done = press(agent, 'Remove tutor');
        const dialog = await question();
        await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus());
        await answer('Cancel');
        await done;
    });

    it('asks again for the next action', async () => {
        const agent = start();
        const onRemove = vi.fn();
        draw(onRemove);
        for (const name of ['Allow', 'Cancel']) {
            const done = press(agent, 'Remove tutor');
            await answer(name);
            await done;
        }
        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it('runs an unmarked action without asking', async () => {
        const agent = start();
        const onSave = vi.fn();
        render(<Button text="Save draft" onClick={onSave} />);
        expect((await press(agent, 'Save draft')).ok).toBe(true);
        expect(onSave).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('alertdialog')).toBeNull();
    });

    it('keeps the question from the agent, which cannot answer it', async () => {
        const agent = start();
        const onRemove = vi.fn();
        draw(onRemove);
        const done = press(agent, 'Remove tutor');
        await question();
        expect(agent.snapshot().map((entry) => entry.label)).not.toContain('Allow');
        const self = press(agent, 'Allow');
        await answer('Cancel');
        expect((await done).ok).toBe(false);
        expect((await self).ok).toBe(false);
        expect(onRemove).not.toHaveBeenCalled();
    });

    it('names the choice when the action is one of several', async () => {
        const agent = start();
        const onTake = vi.fn();
        render(
            <SectionMessage title="Fill-in open" actions={[{ text: 'Take it', onClick: onTake, 'data-agent-confirm': 'Takes the fill-in' }]}>
                One session needs a tutor.
            </SectionMessage>,
        );
        const { ref } = agent.snapshot().find((entry) => entry.component === 'section-message');
        const done = agent.act({ steps: [{ ref, action: 'choose', args: ['Take it'] }] });
        const dialog = await screen.findByRole('alertdialog', { name: 'An agent wants to press “Take it”' });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Allow' }));
        expect((await done).ok).toBe(true);
        expect(onTake).toHaveBeenCalledTimes(1);
    });
});

describe('a marked action inside something open', () => {
    const Remove = ({ onRemove, onClose }) => {
        const [isOpen, setOpen] = useState(true);
        const close = () => { onClose(); setOpen(false); };
        return (
            <Modal
                type="confirm"
                open={isOpen}
                title="Remove Ben?"
                onClose={close}
                primaryButton={{ text: 'Remove tutor', appearance: 'danger', onClick: onRemove, 'data-agent-confirm': MARK }}
            />
        );
    };

    it.each([['Allow', 1], ['Cancel', 0]])('a Modal stays open under the question: %s', async (name, times) => {
        const agent = start();
        const onRemove = vi.fn();
        const onClose = vi.fn();
        render(<Remove onRemove={onRemove} onClose={onClose} />);
        await screen.findByRole('alertdialog', { name: 'Remove Ben?' });
        const done = press(agent, 'Remove tutor');
        await answer(name);
        expect((await done).ok).toBe(times === 1);
        expect(onRemove).toHaveBeenCalledTimes(times);
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('alertdialog', { name: 'Remove Ben?' })).toBeInTheDocument();
        expect(openOverlayCount()).toBe(1);
    });

    it('Escape answers the question and leaves the Modal open', async () => {
        const agent = start();
        const onClose = vi.fn();
        render(<Remove onRemove={vi.fn()} onClose={onClose} />);
        await screen.findByRole('alertdialog', { name: 'Remove Ben?' });
        const done = press(agent, 'Remove tutor');
        fireEvent.keyDown(within(await question()).getByRole('button', { name: 'Cancel' }), { key: 'Escape' });
        expect((await done).ok).toBe(false);
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('alertdialog', { name: 'Remove Ben?' })).toBeInTheDocument();
    });

    it('an item in a closed menu, by its own name', async () => {
        const agent = start();
        const onRemove = vi.fn();
        render(
            <DropdownMenu trigger={<Button text="More" />}>
                <ButtonItem onClick={onRemove} data-agent-confirm={MARK}>Remove tutor</ButtonItem>
            </DropdownMenu>,
        );
        const done = agent.act({ steps: [{ ref: 'More', action: 'press', args: ['Remove tutor'] }] });
        await answer('Allow');
        expect((await done).ok).toBe(true);
        expect(onRemove).toHaveBeenCalledTimes(1);
    });
});

describe('with nobody there to answer', () => {
    const expectRefused = async (agent) => {
        const onRemove = vi.fn();
        render(<Button text="Remove tutor" onClick={onRemove} data-agent-confirm={MARK} />);
        const result = await press(agent, 'Remove tutor');
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(screen.queryByRole('alertdialog')).toBeNull();
        expect(onRemove).not.toHaveBeenCalled();
    };

    it('refuses in a browser a program drives', async () => {
        Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true });
        try {
            await expectRefused(startAgentBridge({ ask: askPerson }));
        } finally {
            delete navigator.webdriver;
        }
    });

    it('refuses in a tab nobody can see', async () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        await expectRefused(startAgentBridge({ ask: askPerson }));
    });

    it('refuses when the bridge was given no way to ask', async () => {
        await expectRefused(startAgentBridge({ isPersonThere: () => true }));
    });

    it('takes the question away and refuses when nobody answers in time', async () => {
        const agent = startAgentBridge({ ask: askPerson, isPersonThere: () => true, timeout: 50 });
        const onRemove = vi.fn();
        render(<Button text="Remove tutor" onClick={onRemove} data-agent-confirm={MARK} />);
        const result = await press(agent, 'Remove tutor');
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('nobody answered');
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        expect(onRemove).not.toHaveBeenCalled();
    });
});
