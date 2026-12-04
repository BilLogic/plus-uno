import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ProgressTracker, { PROGRESS_TRACKER_SPACINGS } from '.';

const ITEMS = [
    { id: 'one', label: 'Session information', status: 'visited' },
    { id: 'two', label: 'Student reflection', status: 'current' },
    { id: 'three', label: 'Form feedback', status: 'unvisited' },
];

describe('ProgressTracker spacing', () => {
    it('uses PLUS spacing vocabulary (default, compact, spacious) with default as default', () => {
        expect(PROGRESS_TRACKER_SPACINGS).toEqual(['default', 'compact', 'spacious']);
        const { container, rerender } = render(<ProgressTracker items={ITEMS} />);
        expect(container.querySelector('.plus-progress-tracker')).toHaveClass('plus-progress-tracker--default');
        rerender(<ProgressTracker items={ITEMS} spacing="spacious" />);
        expect(container.querySelector('.plus-progress-tracker')).toHaveClass('plus-progress-tracker--spacious');
        rerender(<ProgressTracker items={ITEMS} spacing="compact" />);
        expect(container.querySelector('.plus-progress-tracker')).toHaveClass('plus-progress-tracker--compact');
    });
});

describe('ProgressTracker done and current', () => {
    it('announces a visited-current step as completed and as the current step', () => {
        render(
            <ProgressTracker
                items={[
                    { id: 'one', label: 'Session information', status: 'visited' },
                    { id: 'two', label: 'Students', status: 'visited-current' },
                    { id: 'three', label: 'Wrap-up', status: 'visited' },
                ]}
            />,
        );
        const step = screen.getByText('Students').closest('[aria-current]');
        expect(step).toHaveAttribute('aria-current', 'step');
        expect(within(step).getByRole('img', { name: 'Completed' })).toBeInTheDocument();
        expect(screen.getAllByRole('img', { name: 'Completed' }), 'every done step says so').toHaveLength(3);
    });

    it('names a visited step that can be opened again "Completed" then its label, once', () => {
        render(<ProgressTracker items={[{ id: 'one', label: 'Session information', status: 'visited', onClick: () => {} }]} />);
        expect(screen.getByRole('button')).toHaveAccessibleName('Completed Session information');
    });
});
