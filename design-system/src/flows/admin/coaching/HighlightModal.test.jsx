import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import HighlightModal from './HighlightModal.jsx';

const RECORDING = { tutor: 'Lucas Ferreira', startsAt: '2026-11-18T14:10:00', length: 2480 };

describe('HighlightModal', () => {
    it('asks for the check for students, and never says a face is blurred for them', async () => {
        const onAdd = vi.fn();
        render(<HighlightModal recording={RECORDING} defaultRange={{ from: 1150, to: 1180 }} onAdd={onAdd} onClose={vi.fn()} />);
        expect(screen.queryByText(/faces are blurred/i)).not.toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: /no student’s face or name/ })).not.toBeChecked();
        await userEvent.click(screen.getByRole('button', { name: 'Add to highlights' }));
        expect(screen.getByText('Watch the clip and check this first')).toBeInTheDocument();
        expect(onAdd).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole('checkbox', { name: /no student’s face or name/ }));
        expect(screen.queryByText('Watch the clip and check this first')).not.toBeInTheDocument();
    });
});
