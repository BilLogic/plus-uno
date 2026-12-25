import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { ChoiceQuestion } from './StudentQuestionsSection.jsx';
import { GOAL_PROGRESS_OPTIONS } from './StudentsStep.fixtures.js';

afterEach(() => {
    cleanup();
});

const Harness = () => {
    const [answer, setAnswer] = useState({ choice: null, other: '' });
    return (
        <ChoiceQuestion
            legend="Goal progress this week"
            options={GOAL_PROGRESS_OPTIONS}
            answer={answer}
            onChoose={(choice) => setAnswer((prev) => ({ ...prev, choice }))}
            onOther={(other) => setAnswer((prev) => ({ ...prev, other }))}
        />
    );
};

describe('ChoiceQuestion', () => {
    it('shows the Other text field under the radio group instead of inside the option, keeping name and focus order', async () => {
        const user = userEvent.setup();
        render(<Harness />);

        const otherRadio = screen.getByRole('radio', { name: 'Other' });
        await user.click(otherRadio);
        expect(otherRadio).toHaveFocus();

        const group = screen.getByRole('radiogroup', { name: 'Goal progress this week' });
        const note = screen.getByRole('textbox', { name: 'Other, please specify' });
        expect(group).not.toContainElement(note);
        expect(note.closest('.plus-radio-group-item')).toBeNull();
        expect(group.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        await user.tab();
        expect(note).toHaveFocus();
    });
});
