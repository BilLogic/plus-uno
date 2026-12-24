// @vitest-environment jsdom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { askPerson, Button, DropdownMenu, ButtonItem, Modal, SectionMessage } from '@/components';
import { wordsFor } from './askPerson';
import { openOverlayCount } from '@/lib/overlay';
import { readQuestion } from '@/storybook-docs/lib/read-question.js';

const MARK = 'Removes Ben Carter from PLUS';
const QUESTION = 'Let the AI assistant remove this tutor?';

const press = (agent, ref) => agent.act({ steps: [{ ref, action: 'press' }] });
const question = () => screen.findByRole('alertdialog', { name: QUESTION });
const answer = async (name) => {
    const button = within(await question()).getByRole('button', { name });
    await readQuestion();
    fireEvent.click(button);
};

const someoneIsThere = () => document.visibilityState === 'visible' && !navigator.webdriver;
let assistant;
const fromBrowser = () => (typeof navigator !== 'undefined' && /\bClaude\b/.test(navigator.userAgent) ? 'Claude' : undefined);

const makeAgent = ({ ask, isPersonThere = someoneIsThere, assistant: name, timeout } = {}) => {
    if (name) assistant = name;
    return createAgent({
        timeout,
        allow: (step, { signal }) => {
            if (!step.confirm) return true;
            if (!ask || !isPersonThere()) {
                throw new Error(`Needs a person: "${step.confirm.replace('\n', '. ')}". Nobody is there to answer, so it did not run. Ask them to do it themselves.`);
            }
            return ask({ ...step, assistant: assistant ?? fromBrowser() ?? 'the AI assistant' }, signal);
        },
    });
};

const start = (isPersonThere = () => true) => makeAgent({ ask: askPerson, isPersonThere });

afterEach(async () => {
    cleanup();
    vi.restoreAllMocks();
    assistant = undefined;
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
        ["Don't allow", () => answer("Don't allow")],
        ['Close', () => answer('Close')],
        ['Escape', async () => fireEvent.keyDown(within(await question()).getByRole('button', { name: "Don't allow" }), { key: 'Escape' })],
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

    it('starts on Don\'t allow, so Enter never allows it', async () => {
        const agent = start();
        draw(vi.fn());
        const done = press(agent, 'Remove tutor');
        const dialog = await question();
        await waitFor(() => expect(within(dialog).getByRole('button', { name: "Don't allow" })).toHaveFocus());
        await answer("Don't allow");
        await done;
    });

    it('asks again for the next action', async () => {
        const agent = start();
        const onRemove = vi.fn();
        draw(onRemove);
        for (const name of ['Allow', "Don't allow"]) {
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
        expect(agent.snapshot().flatMap((entry) => entry.actions)).not.toContain('setOpen');
        const self = press(agent, 'Allow');
        await answer("Don't allow");
        expect((await done).ok).toBe(false);
        expect((await self).ok).toBe(false);
        expect(onRemove).not.toHaveBeenCalled();
    });

    it.each([false, true])('refuses an agent that closes the Modal it is asked in, since a no is the person\'s too (inline: %s)', async (inline) => {
        const agent = start();
        const onRemove = vi.fn();
        render(<Modal inline={inline} open title="Edit tutor"><Button text="Remove tutor" onClick={onRemove} data-agent-confirm={MARK} /></Modal>);
        const done = press(agent, 'Remove tutor');
        await question();
        // One agent does one thing at a time, so it takes another to try.
        const other = createAgent();
        const entry = other.snapshot().find(({ actions }) => actions?.includes('setOpen'));
        const closed = await other.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [false] }] });
        other.destroy?.();
        expect(closed.ok).toBe(false);
        expect(JSON.stringify(closed)).toContain('Only the person can answer');
        expect(screen.getByRole('alertdialog', { name: QUESTION })).toBeInTheDocument();
        await answer('Allow');
        expect((await done).ok).toBe(true);
        expect(onRemove).toHaveBeenCalledTimes(1);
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
        const dialog = await screen.findByRole('alertdialog', { name: 'Let the AI assistant take the fill-in?' });
        await readQuestion();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Allow' }));
        expect((await done).ok).toBe(true);
        expect(onTake).toHaveBeenCalledTimes(1);
    });
});

describe('a marked action inside the open Modal', () => {
    const Remove = ({ onRemove, onClose = () => {}, keyboard }) => {
        const [isOpen, setOpen] = useState(true);
        const close = () => { onClose(); setOpen(false); };
        return (
            <Modal
                type="default"
                open={isOpen}
                title="Remove Ben?"
                onOpenChange={(open) => !open && close()}
                keyboard={keyboard}
                secondaryButton={{ text: 'Leave', onClick: close }}
                primaryButton={{ text: 'Remove tutor', appearance: 'danger', onClick: onRemove, 'data-agent-confirm': MARK }}
            >
                <input aria-label="Reason" />
            </Modal>
        );
    };
    const askInModal = async (props = {}) => {
        const agent = props.agent ?? start();
        const onRemove = vi.fn();
        const onClose = vi.fn();
        const view = render(<Remove onRemove={onRemove} onClose={onClose} keyboard={props.keyboard} />);
        await screen.findByRole('dialog', { name: 'Remove Ben?' });
        fireEvent.change(screen.getByRole('textbox', { name: 'Reason' }), { target: { value: 'Moved away' } });
        const done = press(agent, 'Remove tutor');
        const dialog = await question();
        return { onRemove, onClose, done, dialog, view };
    };
    const blankets = () => document.querySelectorAll('.plus-modal-blanket');

    it('asks in the same Modal: one panel, one Blanket, and only Don\'t allow and Allow', async () => {
        const { done, dialog } = await askInModal();
        expect(blankets()).toHaveLength(1);
        expect(openOverlayCount()).toBe(1);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(dialog).toHaveAccessibleDescription(`${MARK}.`);
        expect(within(dialog).getAllByRole('button').map((each) => each.textContent)).toEqual(["Don't allow", 'Allow']);
        expect(within(dialog).getByRole('button', { name: "Don't allow" })).toHaveFocus();
        await answer("Don't allow");
        await done;
    });

    it.each([
        ["Don't allow", () => answer("Don't allow"), true],
        ['Escape', async () => fireEvent.keyDown(within(await question()).getByRole('button', { name: "Don't allow" }), { key: 'Escape' }), true],
        ['Escape, where Escape does not close the Modal', async () => fireEvent.keyDown(within(await question()).getByRole('button', { name: "Don't allow" }), { key: 'Escape' }), false],
    ])('%s brings the content back as it was, with focus on the button the agent tried', async (_, refuse, keyboard) => {
        const { done, onRemove, onClose } = await askInModal({ keyboard });
        await refuse();
        expect((await done).ok).toBe(false);
        expect(onRemove).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: 'Remove Ben?' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Reason' })).toHaveValue('Moved away');
        expect(screen.getByRole('button', { name: 'Remove tutor' })).toHaveFocus();
    });

    it('Allow runs it once, on the content that came back', async () => {
        const { done, onRemove } = await askInModal();
        await answer('Allow');
        expect((await done).ok).toBe(true);
        expect(onRemove).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('textbox', { name: 'Reason' })).toHaveValue('Moved away');
    });

    it('a press on the Blanket answers nothing', async () => {
        const { done, onClose } = await askInModal();
        const [blanket] = blankets();
        fireEvent.pointerDown(blanket);
        fireEvent.mouseDown(blanket);
        fireEvent.click(blanket);
        expect(screen.getByRole('alertdialog', { name: QUESTION })).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
        await answer("Don't allow");
        await done;
    });

    it('refuses when the Modal leaves the page with the question open', async () => {
        const { done, onRemove, view } = await askInModal();
        view.unmount();
        expect((await done).ok).toBe(false);
        expect(onRemove).not.toHaveBeenCalled();
    });

    it('brings the content back when nobody answers in time', async () => {
        const { done, onRemove } = await askInModal({ agent: makeAgent({ ask: askPerson, isPersonThere: () => true, timeout: 200 }) });
        expect((await done).ok).toBe(false);
        expect(await screen.findByRole('dialog', { name: 'Remove Ben?' })).toBeInTheDocument();
        expect(onRemove).not.toHaveBeenCalled();
    });
});

it('listens for presses on what was under the question only for a moment after the answer, even in a tab that draws nothing', async () => {
    const holds = (spy) => spy.mock.calls.filter(([, listener]) => listener.name === 'hold').map(([type]) => type).sort();
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const types = ['click', 'keydown', 'mousedown', 'pointerdown'];
    const agent = start();
    render(<Button text="Remove tutor" data-agent-confirm={MARK} />);
    const done = press(agent, 'Remove tutor');
    const button = within(await question()).getByRole('button', { name: "Don't allow" });
    await readQuestion();
    expect(holds(added)).toEqual([]);
    const frame = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(() => 0);
    fireEvent.click(button);
    await waitFor(() => expect(holds(added)).toEqual(types));
    await waitFor(() => expect(holds(removed)).toEqual(types), { timeout: 2000 });
    frame.mockRestore();
    await done;
});

describe('how the question looks and where it comes from', () => {
    it.each([['danger', 'danger'], ['primary', 'primary'], ['default', 'primary']])('Allow for a %s button is %s', async (appearance, tone) => {
        const agent = start();
        render(<Button text="Remove tutor" appearance={appearance} data-agent-confirm={MARK} />);
        const done = press(agent, 'Remove tutor');
        expect(within(await question()).getByRole('button', { name: 'Allow' })).toHaveClass(`plus-btn--${tone}`);
        await answer("Don't allow");
        await done;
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

describe('what the question says', () => {
    const titleOf = async (label, confirm, bridge = {}) => {
        const agent = makeAgent({ ask: askPerson, isPersonThere: () => true, ...bridge });
        render(<Button text={label} data-agent-confirm={confirm} />);
        const done = press(agent, label);
        const dialog = await screen.findByRole('alertdialog');
        const title = within(dialog).getByRole('heading').textContent;
        await readQuestion();
        fireEvent.click(within(dialog).getByRole('button', { name: "Don't allow" }));
        await done;
        return title;
    };

    it.each([
        ['Delete student', 'Deletes the student for everyone', 'delete this student'],
        ['Save goals', 'Saves goals for Maya', 'save these goals'],
        ['Send', 'Sends the message', 'send the message'],
        ['Finish', 'Finishes the lesson', 'finish the lesson'],
        ['Undo all', 'Undoes every change', 'undo every change'],
        ['Take it', 'Takes the fill-in at Lincoln Middle', 'take the fill-in at Lincoln Middle'],
        ['Request lead tutor', 'Asks for a lead tutor in Slack', 'ask for a lead tutor in Slack'],
        ['Delete roster.pdf', 'Permanently deletes roster.pdf', 'permanently delete roster.pdf'],
        ['Add tutor to PLUS', 'Adds the tutor\nSends them an invite', 'add the tutor'],
        ['Delete session now', 'Deletes the session for Ana and her tutor', 'delete the session for Ana and her tutor'],
        ['Absent', 'Marks Maya Torres Absent', 'mark Maya Torres Absent'],
        ['Remove tutor', 'Removes Ben Carter from PLUS\nGives 2 weekly seats to fill-ins', 'remove Ben Carter from PLUS'],
    ])('%s, which "%s"', async (label, confirm, does) => {
        expect(await titleOf(label, confirm)).toBe(`Let the AI assistant ${does}?`);
    });

    it.each([
        ['Take fill-in', 'Takes the fill-in at Roosevelt Middle\nPuts Wed Nov 25 on your schedule', 'take the fill-in at Roosevelt Middle', 'Puts Wed Nov 25 on your schedule.'],
        ['Delete', 'Permanently deletes the option Reading and maths skills\nRemoves it for everyone', 'permanently delete the option Reading and maths skills', 'Removes it for everyone.'],
        ['Delete', 'Permanently deletes Notes and plans, which vary.pdf\nYou can’t undo this', 'permanently delete Notes and plans, which vary.pdf', 'You can’t undo this.'],
        ['Take', 'Takes the fill-in at Arts and letters Middle', 'take the fill-in at Arts and letters Middle', 'Takes the fill-in at Arts and letters Middle.'],
        ['Send reply', 'Sends your reply to Sam R.', 'send this reply', 'Sends your reply to Sam R.'],
        ['Send', 'Sends the message\n', 'send the message', 'Sends the message.'],
    ])('%s, marked %j: the line is what the title leaves out, or the whole sentence', (label, confirm, does, text) => {
        expect(wordsFor({ label, action: 'press', confirm })).toEqual({ title: `Let the AI assistant ${does}?`, text });
    });

    it('shows the two parts in the question', async () => {
        const agent = start();
        render(<Button text="Take fill-in" data-agent-confirm={'Takes the fill-in at Arts and letters Middle\nPuts it on your schedule'} />);
        const done = press(agent, 'Take fill-in');
        const dialog = await screen.findByRole('alertdialog', { name: 'Let the AI assistant take the fill-in at Arts and letters Middle?' });
        expect(dialog).toHaveAccessibleDescription('Puts it on your schedule.');
        await readQuestion();
        fireEvent.click(within(dialog).getByRole('button', { name: "Don't allow" }));
        await done;
    });

    it('gives the line one period, where a name brings its own', () => {
        const textOf = (confirm) => wordsFor({ label: 'Send', action: 'press', confirm }).text;
        expect(textOf('Sends your reply to Sam R.')).toBe('Sends your reply to Sam R.');
        expect(textOf('Sends your reply to Sam')).toBe('Sends your reply to Sam.');
    });

    it('names Claude when the bridge was told, or the browser says so', async () => {
        expect(await titleOf('Delete student', 'Deletes the student for everyone', { assistant: 'Claude' })).toBe('Let Claude delete this student?');
        cleanup();
        delete window.agent;
        vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 Claude/1.2 Chrome/140 Safari/537');
        expect(await titleOf('Delete student', 'Deletes the student for everyone')).toBe('Let Claude delete this student?');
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
            await expectRefused(makeAgent({ ask: askPerson }));
        } finally {
            delete navigator.webdriver;
        }
    });

    it('refuses in a tab nobody can see', async () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        await expectRefused(makeAgent({ ask: askPerson }));
    });

    it('refuses when the bridge was given no way to ask', async () => {
        await expectRefused(makeAgent({ isPersonThere: () => true }));
    });

    it('takes the question away and refuses when nobody answers in time', async () => {
        const agent = makeAgent({ ask: askPerson, isPersonThere: () => true, timeout: 50 });
        const onRemove = vi.fn();
        render(<Button text="Remove tutor" onClick={onRemove} data-agent-confirm={MARK} />);
        const result = await press(agent, 'Remove tutor');
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('nobody answered');
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        expect(onRemove).not.toHaveBeenCalled();
    });
});
