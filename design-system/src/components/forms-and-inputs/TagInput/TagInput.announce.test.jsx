import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { heard } from '@/lib/heard';
import { createAgent } from '@ui-sdk/react/agent';
import TagInput from './TagInput';

const OPTIONS = [
    { value: 'prep', label: 'Session prep' },
    { value: 'goals', label: 'Goals' },
];

const openMenu = async () => {
    const entry = screen.getByRole('combobox');
    fireEvent.focus(entry);
    fireEvent.click(entry);
    fireEvent.click(await screen.findByRole('button', { name: 'Options for Session prep' }));
    return screen.findByRole('textbox', { name: 'Name' });
};

describe('TagInput, announcements', () => {
    it("says each change once, through ui-sdk's announcer", async () => {
        const user = userEvent.setup();
        render(<TagInput label="Topics" options={OPTIONS} />);
        await user.click(screen.getByRole('combobox'));
        await user.click(await screen.findByRole('option', { name: 'Goals' }));
        await waitFor(() => expect(heard()).toBe('Goals added'));
        const saying = Array.from(document.querySelectorAll('[aria-live], [role="status"]'))
            .filter((region) => region.textContent.includes('Goals added'));
        expect(saying).toHaveLength(1);
        await user.click(screen.getByRole('button', { name: 'Remove Goals' }));
        await waitFor(() => expect(heard()).toBe('Goals removed'));
    });
});

describe('TagInput, the name in the "…" menu', () => {
    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('Enter finishes the word and does not rename: %s', async (_, init) => {
        const onRename = vi.fn();
        render(<TagInput label="Topics" options={OPTIONS} onRename={onRename} />);
        const name = await openMenu();
        fireEvent.change(name, { target: { value: '準備' } });
        fireEvent.keyDown(name, { key: 'Enter', ...init });
        fireEvent.keyDown(name, { key: 'Escape', ...init });
        expect(onRename).not.toHaveBeenCalled();
        expect(name).toBeInTheDocument();
        fireEvent.keyDown(name, { key: 'Enter' });
        expect(onRename).toHaveBeenCalledWith('prep', '準備');
    });

    it('takes a press, so the caret goes where the person points', async () => {
        render(<TagInput label="Topics" options={OPTIONS} onRename={vi.fn()} />);
        const name = await openMenu();
        expect(fireEvent.mouseDown(name)).toBe(true);
    });

    it("lists an option's menu to an agent by the option it changes", async () => {
        const agent = createAgent();
        render(<TagInput label="Topics" options={OPTIONS} onRename={() => {}} />);
        await openMenu();
        await waitFor(() => expect(agent.snapshot().find((entry) => entry.component === 'popover' && entry.label === 'Options for Session prep')).toBeDefined());
    });
});
