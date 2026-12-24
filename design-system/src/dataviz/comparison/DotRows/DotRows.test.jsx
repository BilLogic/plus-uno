import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import { describe, expect, it } from 'vitest';

import DotRows from './DotRows.jsx';
import * as stories from './DotRows.stories.jsx';

const rows = [
    { name: 'Bram Lindqvist', marks: [true, true] },
    { name: 'Tamsin Oduya', marks: [false, true, false, false] },
];
const marksOf = (row) => [...row.querySelectorAll('.plus-dot-rows__dot')].map((dot) => dot.classList.contains('plus-dot-rows__dot--on'));

describe('DotRows', () => {
    it('draws one dot per session in the order given, filled where the mark is on', () => {
        render(<DotRows rows={rows} />);
        const items = screen.getAllByRole('listitem');
        expect(items.map(marksOf)).toEqual(rows.map((row) => row.marks));
        expect(items.map((item) => within(item).getByText(/\w/).textContent)).toEqual(['Bram Lindqvist', 'Tamsin Oduya']);
    });

    it('reads each row as its name and count, one keyboard stop per row', () => {
        render(<DotRows rows={rows} />);
        const labels = screen.getAllByRole('img').map((row) => [row.getAttribute('aria-label'), row.tabIndex]);
        expect(labels).toEqual([['Bram Lindqvist, 2 of 2 sessions', 0], ['Tamsin Oduya, 1 of 4 sessions', 0]]);
    });

    it('counts one session in the singular', () => {
        render(<DotRows rows={[{ name: 'Tamsin Oduya', marks: [true] }]} />);
        expect(screen.getByRole('img', { name: 'Tamsin Oduya, 1 of 1 session' })).toBeInTheDocument();
    });

    it('reads the note before the rows', () => {
        render(<DotRows rows={rows} note="Everyone else: on track or ahead." />);
        const note = screen.getByText('Everyone else: on track or ahead.');
        expect(note.compareDocumentPosition(screen.getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
});

describe('Dot rows stories', () => {
    for (const [key, Story] of Object.entries(composeStories(stories))) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
