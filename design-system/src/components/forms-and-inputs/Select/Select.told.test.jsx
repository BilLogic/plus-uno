import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import DropdownMenu from '@/components/buttons/DropdownMenu/DropdownMenu';
import { Button } from '@/components/buttons/Button/Button';
import ListboxMessage from '../_internal/ListboxMessage';
import { heard } from '@/lib/heard';
import Select from './Select';

describe('what a screen reader is told', () => {
    it('says Delete clears a field that holds a pick', () => {
        render(<Select label="Site" options={['Oakwood']} value="Oakwood" onValueChange={() => {}} />);
        expect(screen.getByRole('combobox', { name: 'Site' })).toHaveAccessibleDescription(/Press Delete to clear\./);
    });

    it('says nothing about Delete with nothing to clear', () => {
        render(<Select label="Site" options={['Oakwood']} />);
        expect(screen.getByRole('combobox', { name: 'Site' })).not.toHaveAccessibleDescription(/Delete/);
    });

    it('announces a menu whose options are loading', async () => {
        render(<DropdownMenu trigger={<Button>Assignees</Button>} isLoading defaultOpen />);
        await waitFor(() => expect(heard()).toBe('Loading options'));
    });

    it('announces a list that is loading more', async () => {
        render(<ListboxMessage kind="loading">Loading more…</ListboxMessage>);
        await waitFor(() => expect(heard()).toBe('Loading more…'));
    });
});
