import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Section, sectionTitleIn } from '@/components';

describe('sectionTitleIn', () => {
    it('finds the Section’s title and lets it take focus', () => {
        const { container } = render(<Section title="Approvals" actions={<button type="button">Add</button>}>Rows</Section>);
        const title = sectionTitleIn(container);
        title.focus();
        expect(title).toBe(screen.getByRole('heading', { name: 'Approvals' }));
        expect(document.activeElement).toBe(title);
    });

    it('answers null with no host or no Section', () => {
        expect(sectionTitleIn(null)).toBeNull();
        expect(sectionTitleIn(document.createElement('div'))).toBeNull();
    });
});
