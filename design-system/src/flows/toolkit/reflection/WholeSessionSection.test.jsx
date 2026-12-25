import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import WholeSessionSection from './WholeSessionSection';

describe('WholeSessionSection', () => {
    it('keeps every option named when the section is on the page twice, as on its docs page', () => {
        const answers = { rating: 2, better: ['Pacing'], concern: { choices: [], description: '' } };
        render(
            <>
                <WholeSessionSection answers={answers} />
                <WholeSessionSection answers={answers} />
            </>,
        );
        expect(screen.getAllByRole('checkbox', { name: 'Pacing' })).toHaveLength(2);
        const unnamed = screen.getAllByRole('checkbox').filter((box) => !box.labels?.length);
        expect(unnamed).toEqual([]);
    });

    it('names the rating with the question "How did it go?"', () => {
        render(<WholeSessionSection answers={{ rating: 3, concern: { choices: [], description: '' } }} />);
        expect(screen.getByRole('radiogroup', { name: 'How did it go?' })).toBeInTheDocument();
    });
});
