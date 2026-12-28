import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import TableBulkActions from './TableBulkActions';

describe('TableBulkActions refs', () => {
    it('hands an action’s button to its ref, and lets go when the bar leaves', () => {
        const ref = createRef();
        const { unmount } = render(<TableBulkActions count={2} actions={[{ label: 'Remind' }, { label: 'Export', ref }]} />);
        expect(ref.current).toBe(screen.getByRole('button', { name: 'Export' }));
        unmount();
        expect(ref.current).toBeNull();
    });
});
