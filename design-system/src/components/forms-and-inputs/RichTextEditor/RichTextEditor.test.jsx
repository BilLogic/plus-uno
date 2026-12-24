import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Fieldset from '../Fieldset';
import RichTextEditor from './RichTextEditor';

describe('RichTextEditor spacing', () => {
    it('marks compact spacing and leaves default unmarked', () => {
        const compact = render(<RichTextEditor label="Notes" spacing="compact" />);
        expect(compact.container.querySelector('.plus-rich-text-editor--compact')).not.toBeNull();
        const base = render(<RichTextEditor label="Notes" />);
        expect(base.container.querySelector('.plus-rich-text-editor--compact')).toBeNull();
    });

    it('no longer draws a size class', () => {
        const { container } = render(<RichTextEditor label="Notes" />);
        expect(container.querySelector('[class*="plus-rich-text-editor-medium"]')).toBeNull();
    });
});

describe('RichTextEditor in a Fieldset', () => {
    it('is disabled with the group around it, and takes typing again when the group is on', () => {
        const group = (disabled) => <Fieldset legend="Session" disabled={disabled}><RichTextEditor label="Notes" /></Fieldset>;
        const { container, rerender } = render(group(true));
        const area = screen.getByRole('textbox', { name: 'Notes' });
        expect(area).toHaveAttribute('contenteditable', 'false');
        expect(area).toHaveAttribute('aria-disabled', 'true');
        expect(container.querySelector('.plus-rich-text-editor')).toHaveClass('plus-rich-text-editor-disabled');

        rerender(group(false));
        expect(area).toHaveAttribute('contenteditable', 'true');
        expect(area).not.toHaveAttribute('aria-disabled');
    });
});
