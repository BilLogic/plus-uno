import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { heard } from '@/lib/heard';
import Pagination from './Pagination';

const Pages = ({ start = 1, onPageChange, ...props }) => {
    const [page, setPage] = useState(start);
    return (
        <Pagination
            {...props}
            page={page}
            onPageChange={(next, details) => { onPageChange?.(next, details); setPage(next); }}
        />
    );
};

/** The row as a person reads it: page numbers, and `…` for a gap. */
const row = () => within(screen.getByRole('navigation')).getAllByRole('listitem', { hidden: true })
    .slice(1, -1)
    .map((item) => item.textContent);

const button = (name) => screen.getByRole('button', { name });

describe('Pagination', () => {
    it.each([
        [1, ['1', '2', '3', '4', '5', '…', '10']],
        [5, ['1', '…', '4', '5', '6', '…', '10']],
        [10, ['1', '…', '6', '7', '8', '9', '10']],
    ])('on page %i of 10 shows one page either side, the ends and the gaps', (page, expected) => {
        render(<Pagination page={page} pageCount={10} />);
        expect(row()).toEqual(expected);
    });

    it('keeps the row the same length from the first page to the last', async () => {
        const user = userEvent.setup();
        render(<Pages pageCount={12} />);
        const lengths = [row().length];
        for (let page = 2; page <= 12; page += 1) {
            await user.click(button('Next'));
            expect(button(`Page ${page}`)).toHaveAttribute('aria-current', 'page');
            lengths.push(row().length);
        }
        expect(new Set(lengths)).toEqual(new Set([7]));
    });

    it('shows a single skipped page instead of a gap, and every page of a short list', () => {
        const { rerender } = render(<Pagination page={4} pageCount={8} />);
        expect(row()).toEqual(['1', '2', '3', '4', '5', '…', '8']);
        rerender(<Pagination page={1} pageCount={3} />);
        expect(row()).toEqual(['1', '2', '3']);
    });

    it.each(['{Enter}', ' '])('opens a page with %j and keeps focus on it', async (key) => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();
        render(<Pages start={5} pageCount={10} onPageChange={onPageChange} />);
        button('Page 6').focus();
        await user.keyboard(key);
        expect(onPageChange).toHaveBeenCalledTimes(1);
        expect(onPageChange).toHaveBeenCalledWith(6, expect.objectContaining({ reason: 'item-press' }));
        expect(button('Page 6')).toHaveFocus();
        expect(button('Page 6')).toHaveAttribute('aria-current', 'page');
    });

    it.each([
        ['Previous', 2, 1],
        ['Next', 9, 10],
    ])('%s keeps focus on the last step, then says it is disabled and does nothing', async (name, start, end) => {
        const user = userEvent.setup();
        const onPageChange = vi.fn();
        render(<Pages start={start} pageCount={10} onPageChange={onPageChange} />);
        button(name).focus();
        await user.keyboard('{Enter}');
        expect(onPageChange).toHaveBeenLastCalledWith(end, expect.anything());
        expect(button(name)).toHaveFocus();
        expect(button(name)).toHaveAttribute('aria-disabled', 'true');
        await user.keyboard('{Enter} ');
        expect(onPageChange).toHaveBeenCalledTimes(1);
    });

    it('reaches every part with Tab, a disabled Previous included, and skips the gap', async () => {
        const user = userEvent.setup();
        render(<Pagination page={1} pageCount={10} />);
        for (const name of ['Previous', 'Page 1', 'Page 2', 'Page 3', 'Page 4', 'Page 5', 'Page 10', 'Next']) {
            await user.tab();
            expect(button(name)).toHaveFocus();
        }
    });

    it('leaves the gap out of what a screen reader counts', () => {
        render(<Pagination page={5} pageCount={10} />);
        expect(screen.getAllByRole('listitem')).toHaveLength(7);
        expect(row()).toHaveLength(7);
    });

    it('holds its own page from `defaultPage` when the caller holds none', async () => {
        const user = userEvent.setup();
        render(<Pagination defaultPage={3} pageCount={10} />);
        await user.click(button('Next'));
        expect(button('Page 4')).toHaveAttribute('aria-current', 'page');
    });

    it('names the landmark, and shows the step labels as text', () => {
        render(<Pagination page={2} pageCount={4} label="Sessions pages" navigator="text" previousLabel="Back" nextLabel="On" />);
        expect(screen.getByRole('navigation', { name: 'Sessions pages' })).toBeInTheDocument();
        expect(button('Back')).toHaveTextContent('Back');
        expect(button('On')).toHaveTextContent('On');
    });

    it('moves focus to what took its place when the focused page goes away', async () => {
        const { rerender } = render(<Pagination page={10} pageCount={10} />);
        const page10 = button('Page 10');
        page10.focus();
        expect(page10).toHaveFocus();

        await act(async () => {
            rerender(<Pagination page={5} pageCount={5} />);
        });

        expect(button('Page 5')).toHaveFocus();
    });
});

describe('Pagination below 768', () => {
    let widen;

    beforeEach(() => {
        const query = {
            matches: true,
            addEventListener: (type, listener) => { widen = () => act(() => { query.matches = false; listener(); }); },
            removeEventListener: () => {},
        };
        vi.stubGlobal('matchMedia', (media) => (media === '(max-width: 767.98px)' ? query : { ...query, matches: false }));
    });
    afterEach(() => vi.unstubAllGlobals());

    it.each(['icon', 'text'])('shows Previous, the page in words and Next with the %s navigator', (navigator) => {
        render(<Pagination page={3} pageCount={10} navigator={navigator} />);
        expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Previous', 'Page 3 of 10', 'Next']);
        expect(screen.getAllByRole('button')).toHaveLength(2);
    });

    it.each([
        ['Next', 9, 'Page 10 of 10'],
        ['Previous', 2, 'Page 1 of 10'],
    ])('%s keeps focus, says the new page, then is disabled at the end', async (name, start, words) => {
        const user = userEvent.setup();
        render(<Pages start={start} pageCount={10} />);
        button(name).focus();
        await user.keyboard('{Enter}');
        expect(screen.getByText(words)).toBeInTheDocument();
        expect(button(name)).toHaveFocus();
        expect(button(name)).toHaveAttribute('aria-disabled', 'true');
        await waitFor(() => expect(heard()).toBe(words));
    });

    it('says nothing when the caller moves the page, or keeps it', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Pagination page={4} pageCount={10} />);
        const before = heard();
        await user.click(button('Next'));
        rerender(<Pagination page={1} pageCount={3} />);
        expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
        await new Promise((resolve) => { setTimeout(resolve, 150); });
        expect(heard()).toBe(before);
    });

    it('goes back to the numbers at 768', () => {
        render(<Pagination page={5} pageCount={10} />);
        widen();
        expect(row()).toEqual(['1', '…', '4', '5', '6', '…', '10']);
        expect(button('Next')).toHaveTextContent('');
    });
});
