import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DescribedText, TipTag } from './describedControls.jsx';

const uiSdkWarnings = (spy) => spy.mock.calls.map(([first]) => String(first)).filter((text) => text.startsWith('[ui-sdk]'));

describe('content with a tip', () => {
    it('is a tab stop with a role and a name, and its tip is its description', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            const user = userEvent.setup();
            render(<p>Before <DescribedText id="tip-a" tip="No need to call off.">Canceled</DescribedText></p>);
            await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
            expect(uiSdkWarnings(warn)).toEqual([]);
            const control = screen.getByRole('button', { name: 'Canceled' });
            expect(control).toHaveAccessibleDescription('No need to call off.');
            await user.tab();
            expect(control).toHaveFocus();
        } finally {
            warn.mockRestore();
        }
    });

    it('never submits the form it sits in', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((event) => event.preventDefault());
        render(<form onSubmit={onSubmit}><TipTag id="tip-b" tip="Flagged today" appearance="discovery">New</TipTag></form>);
        await user.click(screen.getByRole('button', { name: 'New' }));
        expect(onSubmit).not.toHaveBeenCalled();
    });
});

describe('pressing content with a tip', () => {
    it('opens and closes its tip, and never reaches the row or card it sits in', async () => {
        const user = userEvent.setup();
        const onRow = vi.fn();
        render(
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
            <div onClick={onRow}><DescribedText id="tip-c" tip="The school is closed.">Closed</DescribedText></div>,
        );
        const control = screen.getByRole('button', { name: 'Closed' });
        await user.click(control);
        expect(await screen.findByRole('tooltip')).toHaveTextContent('The school is closed.');
        expect(onRow).not.toHaveBeenCalled();
        await user.click(control);
        await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
    });
});
