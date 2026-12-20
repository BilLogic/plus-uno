import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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
