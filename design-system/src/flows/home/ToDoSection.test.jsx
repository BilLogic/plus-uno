import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ToDoSection from './ToDoSection.jsx';

describe('ToDoSection accessible button names', () => {
    it('gives each Start lesson button an accessible name containing its lesson title and shares no names', () => {
        render(<ToDoSection />);

        const startLessonButtons = screen.getAllByRole('button', { name: /^Start lesson/ });
        expect(startLessonButtons).toHaveLength(4);

        const names = startLessonButtons.map((btn) => btn.getAttribute('aria-label') || btn.textContent);
        const uniqueNames = new Set(names);
        expect(uniqueNames.size).toBe(startLessonButtons.length);

        expect(screen.getByRole('button', { name: 'Start lesson: Responding to Negative Self-Talk' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Start lesson: Asking Questions to Guide Thinking' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Start lesson: Checking for Understanding' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Start lesson: Using Motivational Strategies' })).toBeInTheDocument();
    });
});
