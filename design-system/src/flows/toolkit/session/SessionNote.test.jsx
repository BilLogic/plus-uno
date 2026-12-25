import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import SessionFlow from './SessionFlow.jsx';

const table = vi.hoisted(() => ({ draws: 0 }));

vi.mock('./StudentTable.jsx', async (importOriginal) => {
    const actual = await importOriginal();
    const Counted = (props) => {
        table.draws += 1;
        return <actual.default {...props} />;
    };
    return { ...actual, default: Counted };
});

describe('typing a student’s note', () => {
    it('does not redraw the Students list beside it', () => {
        render(<SessionFlow initialStage="work-with-students" />);
        fireEvent.click(screen.getAllByRole('button', { name: /^Notes and goals, / })[0]);
        const note = screen.getByRole('textbox', { name: 'Today’s note' });
        const before = table.draws;
        expect(before).toBeGreaterThan(0);
        for (const text of ['W', 'Wo', 'Wor', 'Work']) fireEvent.change(note, { target: { value: text } });
        expect(note).toHaveValue('Work');
        expect(table.draws).toBe(before);
    });
});
