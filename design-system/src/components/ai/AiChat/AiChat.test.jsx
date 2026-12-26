import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { AiChat } from '@/components';

describe('AiChat without its button (the floating chat)', () => {
    it('leaves Escape to a menu open inside it, even before focus has moved into the menu', async () => {
        const user = userEvent.setup();
        render(<AiChat launcher={false} defaultOpen storageKey={null}><p>Page</p></AiChat>);
        const chat = await screen.findByRole('dialog', { name: 'AI chat' });
        const more = within(chat).getByRole('button', { name: 'More actions' });
        await user.click(more);
        const menu = await screen.findByRole('menu');
        await waitFor(() => expect(menu).toContainElement(document.activeElement));

        // Back to where focus still is when Escape comes right after the press that opened the menu.
        more.focus();
        expect(more).toHaveFocus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(screen.getByRole('dialog', { name: 'AI chat' })).toBeInTheDocument();

        more.focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'AI chat' })).toBeNull());
    });
});

describe('AiChat docked in the Panel', () => {
    const previousWidth = window.innerWidth;
    beforeEach(() => {
        // Wide enough for the Panel to dock beside the page.
        window.innerWidth = 1440;
        // jsdom lays nothing out, so ui-sdk would find no element visible enough to focus.
        vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(() => [{}]);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        window.innerWidth = previousWidth;
    });

    it('takes focus in its prompt when it opens from the button, and Escape there closes it', async () => {
        const user = userEvent.setup();
        render(<AiChat defaultMode="panel" storageKey={null}><p>Page</p></AiChat>);
        await user.click(screen.getByRole('button', { name: 'AI chat' }));
        const panel = await screen.findByRole('complementary', { name: 'AI chat' });
        await waitFor(() => expect(within(panel).getByRole('textbox', { name: 'Message to AI chat' })).toHaveFocus());

        // A menu open inside it takes the first Escape.
        await user.click(within(panel).getByRole('button', { name: 'More actions' }));
        await screen.findByRole('menu');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(screen.getByRole('complementary', { name: 'AI chat' })).toBeInTheDocument();

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'AI chat' })).toBeNull());
    });
});

// jsdom has no `inert`: ui-sdk sets the property, which is not an attribute there, so read both.
const isInert = (node) => {
    for (let current = node; current; current = current.parentElement) {
        if (current.hasAttribute('inert') || current.inert === true) return true;
    }
    return false;
};

describe('AiChat full screen', () => {
    // Opens the popup, then moves it to full screen, the way a person does.
    const fullscreen = async () => {
        const user = userEvent.setup();
        render(<AiChat defaultOpen storageKey={null}><p>Page</p></AiChat>);
        await user.click(await screen.findByRole('button', { name: 'Full screen' }));
        return user;
    };

    it('traps the page, and an agent finds the dialog', async () => {
        const agent = createAgent();
        await fullscreen();
        const chat = await screen.findByRole('dialog', { name: 'AI chat' });
        expect(chat).toHaveClass('plus-ai-chat__fullscreen');
        await waitFor(() => expect(isInert(screen.getByText('Page'))).toBe(true));
        const entry = agent.snapshot().find((item) => item.component === 'dialog');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('AI chat');
        expect(entry.open).toBe(true);
    });

    it('closes only the open menu on the first Escape, then leaves full screen', async () => {
        const user = await fullscreen();
        const chat = await screen.findByRole('dialog', { name: 'AI chat' });
        await user.click(within(chat).getByRole('button', { name: 'More actions' }));
        const menu = await screen.findByRole('menu');
        // A menu opened in full screen mounts on the body: it must not be made inert with the page.
        expect(isInert(menu)).toBe(false);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(document.querySelector('.plus-ai-chat__fullscreen')).not.toBeNull();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(document.querySelector('.plus-ai-chat__fullscreen')).toBeNull());
    });
});

describe('AiChat that starts in full screen', () => {
    afterEach(() => { window.sessionStorage.clear(); });

    it('leaves full screen to the popup on Escape', async () => {
        const user = userEvent.setup();
        render(<AiChat defaultMode="fullscreen" defaultOpen storageKey={null}><p>Page</p></AiChat>);
        await screen.findByRole('dialog', { name: 'AI chat' });
        expect(document.querySelector('.plus-ai-chat__fullscreen')).not.toBeNull();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(document.querySelector('.plus-ai-chat__fullscreen')).toBeNull());
        expect(document.querySelector('.plus-ai-chat--popup')).not.toBeNull();
        await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message to AI chat' })).toHaveFocus());
    });

    it('leaves full screen to the popup with Exit full screen', async () => {
        const user = userEvent.setup();
        render(<AiChat defaultMode="fullscreen" defaultOpen storageKey={null}><p>Page</p></AiChat>);
        await user.click(await screen.findByRole('button', { name: 'Exit full screen' }));
        await waitFor(() => expect(document.querySelector('.plus-ai-chat__fullscreen')).toBeNull());
        expect(document.querySelector('.plus-ai-chat--popup')).not.toBeNull();
    });
});

describe('AiChat announcements', () => {
    afterEach(() => { window.sessionStorage.clear(); });

    const spoken = (chat) => within(chat).getAllByRole('status').filter((node) => node.textContent.startsWith('AI:'));

    it('says an answer once, in plain words, and leaves the log quiet', async () => {
        const user = userEvent.setup();
        render(
            <AiChat launcher={false} defaultOpen storageKey={null} respond={() => '## Plan\n\nRead the **docs**, see [the page](https://example.com).'}>
                <p>Page</p>
            </AiChat>,
        );
        const chat = await screen.findByRole('dialog', { name: 'AI chat' });
        expect(within(chat).getByRole('log', { name: 'Conversation' })).toHaveAttribute('aria-live', 'off');
        expect(spoken(chat)).toHaveLength(0);

        await user.type(within(chat).getByRole('textbox', { name: 'Message to AI chat' }), 'Help{Enter}');
        await waitFor(() => expect(spoken(chat)).toHaveLength(1));
        expect(spoken(chat)[0]).toHaveTextContent('AI: Plan Read the docs, see the page.');
    });

    it('says nothing for a conversation that was restored', async () => {
        window.sessionStorage.setItem('restored-chat-messages', JSON.stringify([
            { id: 'u0-a', role: 'user', text: 'Hi' },
            { id: 'a1-a', role: 'ai', text: 'Hello there' },
        ]));
        render(<AiChat launcher={false} defaultOpen storageKey="restored-chat"><p>Page</p></AiChat>);
        const chat = await screen.findByRole('dialog', { name: 'AI chat' });
        expect(within(chat).getByText('Hello there')).toBeInTheDocument();
        expect(spoken(chat)).toHaveLength(0);
    });
});

describe('AiChat for an agent', () => {
    afterEach(() => { window.sessionStorage.clear(); });

    it('reads the chat, drafts a message, and cannot send it', async () => {
        window.sessionStorage.setItem('agent-chat-messages', JSON.stringify([
            { id: 'u0-a', role: 'user', text: 'Hi' },
            { id: 'a1-a', role: 'ai', text: 'Hello there', feedback: 'up' },
        ]));
        const agent = createAgent();
        const respond = vi.fn();
        render(<AiChat launcher={false} defaultOpen storageKey="agent-chat" respond={respond}><p>Page</p></AiChat>);
        await screen.findByRole('dialog', { name: 'AI chat' });

        const chat = agent.snapshot().find((item) => item.component === 'ai-chat');
        expect(chat).toMatchObject({
            label: 'AI chat',
            mode: 'popup',
            loading: false,
            messages: [
                { role: 'user', text: 'Hi', rating: null },
                { role: 'ai', text: 'Hello there', rating: 'up' },
            ],
        });
        expect(chat.actions).toContain('setMode');

        const prompt = agent.snapshot().find((item) => item.component === 'prompt-input');
        const drafted = await agent.act({ steps: [{ ref: prompt.ref, action: 'setValue', args: ['A question'] }] });
        expect(drafted.ok).toBe(true);
        expect(screen.getByRole('textbox', { name: 'Message to AI chat' })).toHaveValue('A question');

        const send = agent.snapshot().find((item) => item.label === 'Send');
        const result = await agent.act({ steps: [{ ref: send.ref, action: 'press', args: [] }] });
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(respond).not.toHaveBeenCalled();
        expect(screen.getByRole('textbox', { name: 'Message to AI chat' })).toHaveValue('A question');
    });
});

describe('AiChat Popup docs story on a phone', () => {
    it('does not open by default when the viewport is narrower than 768px, so the page text stays visible', async () => {
        const { Popup } = await import('./AiChat.stories.jsx');
        const previousWidth = window.innerWidth;
        try {
            window.innerWidth = 375;
            expect(Popup.args.defaultOpen).toBe(false);
        } finally {
            window.innerWidth = previousWidth;
        }
    });
});
