import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { pressKeepsFocus } from './pressKeepsFocus';

describe('pressKeepsFocus', () => {
    it('stops a press on a button from taking focus', () => {
        render(<button type="button" aria-label="Clear" onMouseDown={pressKeepsFocus}><i data-testid="icon" /></button>);
        // `fireEvent` answers false when the browser's own move of focus was stopped.
        expect(fireEvent.mouseDown(screen.getByRole('button'))).toBe(false);
        expect(fireEvent.mouseDown(screen.getByTestId('icon'))).toBe(false);
    });

    it('leaves a press on a field alone, so the caret can go there', () => {
        render(
            <div onMouseDown={pressKeepsFocus}>
                <input />
                <div data-testid="editor" contentEditable suppressContentEditableWarning><b data-testid="word">Note</b></div>
            </div>,
        );
        expect(fireEvent.mouseDown(screen.getByRole('textbox', { name: '' }))).toBe(true);
        expect(fireEvent.mouseDown(screen.getByTestId('word'))).toBe(true);
    });
});
