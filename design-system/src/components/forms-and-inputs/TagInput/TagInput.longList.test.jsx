import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import TagInput from './TagInput';

const OPTIONS = Array.from({ length: 1000 }, (_, i) => `Skill ${i + 1}`);

afterEach(() => cleanup());

describe('TagInput with 1,000 options', () => {
    it('draws and points at the highlighted option on every Page Down, and Enter picks it', async () => {
        const user = userEvent.setup();
        render(<TagInput label="Skills" options={OPTIONS} />);
        const field = screen.getByRole('combobox', { name: 'Skills' });
        await user.click(field);
        const active = () => document.getElementById(field.getAttribute('aria-activedescendant'));
        await waitFor(() => expect(active()).toHaveTextContent('Skill 1'));
        for (const place of [11, 21, 31]) {
            await user.keyboard('{PageDown}');
            await waitFor(() => expect(active()).toHaveAttribute('data-value', `Skill ${place}`));
            expect(active()).toHaveAttribute('aria-posinset', String(place));
            expect(active()).toHaveAttribute('aria-setsize', '1000');
        }
        await user.keyboard('{Enter}');
        expect(await screen.findByRole('list', { name: 'Selected: Skills' })).toHaveTextContent('Skill 31');
    });
});
