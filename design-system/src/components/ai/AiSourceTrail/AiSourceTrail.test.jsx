import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AiSourceTrail from '.';
import { SAMPLE_SOURCES } from './sampleSources';

describe('AiSourceTrail', () => {
    it('says in words which sources have been read', () => {
        render(<AiSourceTrail sources={SAMPLE_SOURCES} read={1} />);
        const steps = screen.getAllByRole('listitem').slice(0, SAMPLE_SOURCES.length);
        expect(steps[0]).toHaveTextContent('Your notes on Maya, read');
        expect(steps[1]).not.toHaveTextContent(', read');
        expect(steps[1]).toHaveAttribute('aria-current', 'step');
    });

    it('keeps a waiting step readable, not disabled', () => {
        render(<AiSourceTrail sources={SAMPLE_SOURCES} />);
        screen.getAllByRole('listitem').forEach((step) => expect(step).not.toHaveAttribute('aria-disabled'));
    });
});
