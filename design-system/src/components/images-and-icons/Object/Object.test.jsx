import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StudentIcon, SessionIcon } from './Object';

describe('Object icons', () => {
    it('labels itself with the kind by default', () => {
        render(<SessionIcon />);
        expect(screen.getByRole('img', { name: 'Session' })).toBeInTheDocument();
    });

    it('lets a caller override the label', () => {
        render(<StudentIcon label="Known issue" />);
        expect(screen.getByRole('img', { name: 'Known issue' })).toBeInTheDocument();
    });

    it('goes decorative with an empty label', () => {
        render(<SessionIcon label="" testId="deco" />);
        const node = screen.getByTestId('deco');
        expect(node).toHaveAttribute('aria-hidden', 'true');
        expect(node).not.toHaveAttribute('aria-label');
    });
});
