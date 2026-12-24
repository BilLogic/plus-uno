import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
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

describe('RichTextEditor with a page that stores late', () => {
    // jsdom has no editing commands to ask.
    beforeEach(() => {
        document.queryCommandValue = () => '';
        document.queryCommandState = () => false;
    });
    afterEach(() => {
        delete document.queryCommandValue;
        delete document.queryCommandState;
    });

    it('keeps newer text when the page hands back older text, and still follows a new value', () => {
        const onValueChange = vi.fn();
        const draw = (value) => <RichTextEditor label="Notes" value={value} onValueChange={onValueChange} />;
        const { rerender } = render(draw(''));
        const editor = screen.getByRole('textbox');
        editor.focus();
        for (const text of ['a', 'ab', 'abc']) {
            editor.innerHTML = text;
            fireEvent.input(editor);
        }
        rerender(draw('a'));
        expect(editor.innerHTML).toBe('abc');
        rerender(draw('abc'));
        rerender(draw(null));
        expect(editor.innerHTML).toBe('');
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
