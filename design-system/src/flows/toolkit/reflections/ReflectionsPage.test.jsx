import React, { useState } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ReflectionsPage, { ReflectionsPageBody } from './ReflectionsPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('ReflectionsPage', () => {
    it('selects pill and calls onViewChange when uncontrolled and onViewChange is provided', async () => {
        const user = userEvent.setup();
        const onViewChange = vi.fn();

        render(<ReflectionsPage onViewChange={onViewChange} />);

        const toWritePill = screen.getByRole('tab', { name: 'To write' });
        await user.click(toWritePill);

        expect(toWritePill).toHaveAttribute('aria-selected', 'true');
        expect(onViewChange).toHaveBeenCalledWith('to-write');
    });

    it('delegates to onViewChange without local update when view is controlled', async () => {
        const user = userEvent.setup();
        const onViewChange = vi.fn();

        const Controlled = () => {
            const [view, setView] = useState('all');
            return (
                <ReflectionsPage
                    view={view}
                    onViewChange={(next) => {
                        onViewChange(next);
                        setView(next);
                    }}
                />
            );
        };

        render(<Controlled />);

        const toWritePill = screen.getByRole('tab', { name: 'To write' });
        await user.click(toWritePill);

        expect(toWritePill).toHaveAttribute('aria-selected', 'true');
        expect(onViewChange).toHaveBeenCalledWith('to-write');
    });

    it('does not select pill locally when controlled and parent does not update view', async () => {
        const user = userEvent.setup();
        const onViewChange = vi.fn();

        render(<ReflectionsPage view="all" onViewChange={onViewChange} />);

        const toWritePill = screen.getByRole('tab', { name: 'To write' });
        await user.click(toWritePill);

        expect(toWritePill).toHaveAttribute('aria-selected', 'false');
        expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
        expect(onViewChange).toHaveBeenCalledWith('to-write');
    });

    it('formats row times with en dash and AM/PM in the table cells', () => {
        render(<ReflectionsPage />);
        const cells = screen.getAllByRole('cell');
        const cellTexts = cells.map((cell) => cell.textContent);
        expect(cellTexts).toContain('3:30–4:30 PM');
        expect(cellTexts).toContain('2:15–3:15 PM');
        expect(cellTexts).not.toContain('3:30 to 4:30');
    });

    it('returns focus to the opener after the sidebar fade finishes', async () => {
        const swap = document.createElement('div');
        swap.className = 'plus-template-sidebar__swap';
        swap.setAttribute('data-swapping', 'true');
        document.body.appendChild(swap);
        const row = document.createElement('div');
        row.setAttribute('data-drill-row', 'banner');
        const opener = document.createElement('button');
        opener.textContent = 'Write reflection';
        row.appendChild(opener);
        document.body.appendChild(row);
        opener.focus();

        render(<ReflectionsPageBody />);

        expect(opener).not.toHaveFocus();
        swap.removeAttribute('data-swapping');
        await waitFor(() => expect(opener).toHaveFocus());
    });

    it('leaves the page title focused when the sidebar is fading in', () => {
        const swap = document.createElement('div');
        swap.className = 'plus-template-sidebar__swap';
        swap.setAttribute('data-swapping', 'true');
        document.body.appendChild(swap);
        const title = document.createElement('h1');
        title.tabIndex = -1;
        title.textContent = 'Reflections';
        document.body.appendChild(title);
        title.focus();

        render(<ReflectionsPageBody />);

        expect(title).toHaveFocus();
    });
});
