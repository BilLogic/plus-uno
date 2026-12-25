import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import AiFeedbackCard from './AiFeedbackCard.jsx';
import LessonView from './LessonView.jsx';

/** #4307: a rating can be changed, and a rating already given is not asked about again. */
const Card = ({ start, onSubmit = () => {} }) => {
    const [rating, setRating] = useState(start);
    return <AiFeedbackCard status={start ? 'rated' : 'shown'} rating={rating} onSubmitRating={(payload) => { onSubmit(payload); setRating(payload.rating); }} />;
};

const toggle = (name) => screen.getByRole('button', { name });

describe('rating the AI feedback', () => {
    it('changes Helpful to Not helpful, then takes its comment', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();
        render(<Card start="helpful" onSubmit={onSubmit} />);

        await user.click(toggle('Not helpful'));
        expect(toggle('Not helpful')).toHaveAttribute('aria-pressed', 'true');
        expect(onSubmit).toHaveBeenLastCalledWith({ rating: 'not-helpful' });

        const field = screen.getByRole('textbox', { name: /What would have helped/ });
        expect(field).toHaveFocus();
        await user.type(field, 'Shorter');
        await user.click(screen.getByRole('button', { name: 'Send' }));
        expect(onSubmit).toHaveBeenLastCalledWith({ rating: 'not-helpful', comment: 'Shorter' });
        expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('does not ask again for a rating given earlier', () => {
        render(<Card start="not-helpful" />);
        expect(toggle('Not helpful')).toHaveAttribute('aria-pressed', 'true');
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    });
});

describe('a warning on a lesson question', () => {
    const lesson = { id: 'l', title: 'Lesson', sections: [{ id: 's', title: 'Section' }] };
    const view = (id) => <LessonView lesson={lesson} question={{ id, title: `Question ${id}` }} onSaveAndExit={() => {}} />;

    it('stays with the question that raised it', async () => {
        const user = userEvent.setup();
        const { rerender } = render(view('one'));
        await user.click(screen.getByRole('button', { name: 'Finish' }));
        const warning = () => screen.queryByText('Write your answer in a full sentence.');
        expect(warning()).toBeInTheDocument();

        rerender(view('two'));
        expect(warning()).toBeNull();
    });
});
