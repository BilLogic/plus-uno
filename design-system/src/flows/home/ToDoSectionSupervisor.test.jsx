import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ToDoSectionSupervisor from './ToDoSectionSupervisor.jsx';
import { DEFAULT_SUPERVISOR_TODO_ITEMS } from './fixtures.js';

describe('ToDoSectionSupervisor accessible button names', () => {
    it('gives each Excuse and Unexcused button an accessible name with the person so none share a name', () => {
        render(<ToDoSectionSupervisor />);

        const excuseButtons = screen.getAllByRole('button', { name: /^Excuse/ });
        expect(excuseButtons.length).toBeGreaterThan(1);
        const excuseNames = excuseButtons.map((btn) => btn.getAttribute('aria-label') || btn.textContent);
        const uniqueExcuses = new Set(excuseNames);
        expect(uniqueExcuses.size).toBe(excuseButtons.length);

        const unexcusedButtons = screen.getAllByRole('button', { name: /^Unexcused/ });
        expect(unexcusedButtons.length).toBeGreaterThan(1);
        const unexcusedNames = unexcusedButtons.map((btn) => btn.getAttribute('aria-label') || btn.textContent);
        const uniqueUnexcused = new Set(unexcusedNames);
        expect(uniqueUnexcused.size).toBe(unexcusedButtons.length);

        expect(screen.getByRole('button', { name: 'Excuse: Amelia Blue' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Unexcused: Amelia Blue' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Excuse: Nina Becker' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Unexcused: Nina Becker' })).toBeInTheDocument();
    });

    it('adds the session to the accessible name if the same person repeats', () => {
        const repeatingItems = [
            DEFAULT_SUPERVISOR_TODO_ITEMS[0], // Amelia Blue · Thu 2:10 PM, Garfield
            {
                ...DEFAULT_SUPERVISOR_TODO_ITEMS[0],
                id: 'calloff-amelia-blue-second',
                title: 'Amelia Blue · Fri 10:00 AM, Lincoln',
            },
        ];

        render(<ToDoSectionSupervisor items={repeatingItems} />);

        expect(screen.getByRole('button', { name: 'Excuse: Amelia Blue, Thu 2:10 PM, Garfield' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Excuse: Amelia Blue, Fri 10:00 AM, Lincoln' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Unexcused: Amelia Blue, Thu 2:10 PM, Garfield' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Unexcused: Amelia Blue, Fri 10:00 AM, Lincoln' })).toBeInTheDocument();
    });
});
