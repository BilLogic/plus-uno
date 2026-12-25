import React from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it, vi } from 'vitest';
import { Fieldset } from '@/components';
import { HeadCell } from '.';

const inHead = (cell) => render(<table><thead><tr>{cell}</tr></thead></table>);

describe('HeadCell', () => {
    it('is a column header with its label', () => {
        inHead(<HeadCell label="Student" />);
        const th = screen.getByRole('columnheader', { name: 'Student' });
        expect(th).toHaveAttribute('scope', 'col');
        expect(th).toHaveClass('plus-table-head-cell');
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('takes align and width', () => {
        inHead(<HeadCell label="Sessions" align="number" width="120px" />);
        const th = screen.getByRole('columnheader');
        expect(th).toHaveClass('plus-table-cell--align-number');
        expect(th).toHaveStyle({ width: '120px' });
    });

    it('stays on one line by default and truncates on request', () => {
        const { rerender } = inHead(<HeadCell label="Long label" />);
        const th = screen.getByRole('columnheader');
        expect(th).not.toHaveClass('plus-table-head-cell--truncate');
        expect(th).not.toHaveClass('plus-table-head-cell--wrap');
        expect(document.querySelector('.plus-table-head-cell-label')).not.toHaveClass('plus-table-head-cell-label--truncate');
        rerender(<table><thead><tr><HeadCell label="Long label" shouldTruncate /></tr></thead></table>);
        expect(screen.getByRole('columnheader')).toHaveClass('plus-table-head-cell--truncate');
        expect(document.querySelector('.plus-table-head-cell-label')).toHaveClass('plus-table-head-cell-label--truncate');
    });

    it('keeps the sort button in a long header', () => {
        inHead(<HeadCell label="A long header that stays on one line" isSortable />);
        expect(screen.getByRole('columnheader')).not.toHaveClass('plus-table-head-cell--truncate');
        expect(screen.getByRole('button')).toBeInTheDocument();
    });

    describe('shortLabel', () => {
        it('draws the short label and keeps the full name as the accessible name', () => {
            inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" />);
            expect(screen.getByRole('columnheader', { name: 'Unexcused this term' })).toBeInTheDocument();
            const drawn = document.querySelector('.plus-table-head-cell-label');
            expect(drawn).toHaveTextContent('Unexcused');
            expect(drawn).toHaveAttribute('aria-hidden', 'true');
            expect(document.querySelector('.visually-hidden')).toHaveTextContent('Unexcused this term');
        });

        it('names a sortable header by its full name', () => {
            inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" isSortable />);
            expect(screen.getByRole('button', { name: /Unexcused this term/ })).toBeInTheDocument();
        });

        it('shows the full name and the action in the tooltip on focus', async () => {
            const user = userEvent.setup();
            inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" isSortable />);
            await user.tab();
            expect(screen.getByRole('button')).toHaveFocus();
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term. Sort ascending');
        });

        it('shows the full name in the tooltip on hover when not sortable', async () => {
            const user = userEvent.setup();
            inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" />);
            await user.hover(document.querySelector('.plus-table-head-cell-inner'));
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term');
        });

        it('makes a header with nothing to press focusable', () => {
            inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" />);
            expect(document.querySelector('.plus-table-head-cell-inner')).toHaveAttribute('tabindex', '0');
        });

        it('is ignored when only the icon shows', () => {
            inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" icon="fa-solid fa-flag" isIconOnlyHeader />);
            expect(screen.getByRole('columnheader', { name: 'Unexcused this term' })).toBeInTheDocument();
            expect(document.querySelector('.plus-table-head-cell-label')).toBeNull();
        });

        it('keeps its full-text toggletip inside a disabled group or when disabled', async () => {
            const user = userEvent.setup();
            const cell = <HeadCell label="Unexcused this term" shortLabel="Unexcused" />;
            const table = <table><thead><tr>{cell}</tr></thead></table>;

            const { unmount } = render(<Fieldset legend="Group" disabled>{table}</Fieldset>);
            const inner = document.querySelector('.plus-table-head-cell-inner');
            expect(inner).toHaveAttribute('tabindex', '0');
            expect(inner).toHaveAttribute('role', 'button');
            await user.hover(inner);
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term');
            unmount();

            const { unmount: unmountPlain } = render(<fieldset disabled>{table}</fieldset>);
            await user.hover(document.querySelector('.plus-table-head-cell-inner'));
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term');
            unmountPlain();

            inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" disabled />);
            await user.hover(document.querySelector('.plus-table-head-cell-inner'));
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term');
        });
    });

    it('keeps the full-text toggletip on a truncated non-sortable header inside a disabled group or when disabled', async () => {
        const user = userEvent.setup();
        vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(240);
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(80);
        try {
            const table = <table><thead><tr><HeadCell label="Unexcused this term" shouldTruncate width="80px" /></tr></thead></table>;
            const { unmount } = render(<Fieldset legend="Group" disabled>{table}</Fieldset>);
            const inner = document.querySelector('.plus-table-head-cell-inner');
            expect(inner).toHaveAttribute('tabindex', '0');
            expect(inner).toHaveAttribute('role', 'button');
            await user.hover(inner);
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term');
            unmount();

            inHead(<HeadCell label="Unexcused this term" shouldTruncate width="80px" disabled />);
            await user.hover(document.querySelector('.plus-table-head-cell-inner'));
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term');
        } finally {
            vi.restoreAllMocks();
        }
    });

    it('draws the type icon, hidden from assistive technology', () => {
        inHead(<HeadCell label="Date" icon="fa-regular fa-calendar" />);
        const icon = document.querySelector('.plus-table-head-cell-type');
        expect(icon).toHaveClass('fa-regular', 'fa-calendar');
        expect(icon).toHaveAttribute('aria-hidden', 'true');
    });

    it('keeps the label for screen readers when only the icon shows', () => {
        inHead(<HeadCell label="Flagged" icon="fa-solid fa-flag" isIconOnlyHeader />);
        expect(screen.getByRole('columnheader', { name: 'Flagged' })).toBeInTheDocument();
        expect(document.querySelector('.visually-hidden')).toHaveTextContent('Flagged');
        expect(document.querySelector('.plus-table-head-cell-label')).toBeNull();
    });
});

describe('HeadCell sorting', () => {
    it('is not sortable by default, so aria-sort is absent', () => {
        inHead(<HeadCell label="Student" />);
        expect(screen.getByRole('columnheader')).not.toHaveAttribute('aria-sort');
    });

    it.each(['none', 'ascending', 'descending'])('aria-sort matches sort=%s', (sort) => {
        inHead(<HeadCell label="Student" isSortable sort={sort} />);
        expect(screen.getByRole('columnheader')).toHaveAttribute('aria-sort', sort);
    });

    it('puts a real button in the header', () => {
        inHead(<HeadCell label="Student" isSortable />);
        const button = screen.getByRole('button');
        expect(button.tagName).toBe('BUTTON');
        expect(button).toHaveAttribute('type', 'button');
        expect(screen.getByRole('columnheader')).toContainElement(button);
    });

    it.each([
        ['none', 'fa-sort'],
        ['ascending', 'fa-sort-up'],
        ['descending', 'fa-sort-down'],
    ])('shows the %s glyph', (sort, glyph) => {
        inHead(<HeadCell label="Student" isSortable sort={sort} />);
        const icon = document.querySelector('.plus-table-head-cell-sort');
        expect(icon).toHaveClass('fa-solid', glyph);
        expect(icon).toHaveAttribute('aria-hidden', 'true');
    });

    it('says the sort state in text a screen reader reads', () => {
        inHead(<HeadCell label="Student" isSortable sort="ascending" />);
        expect(screen.getByRole('button', { name: /Student.*sorted ascending/i })).toBeInTheDocument();
    });

    it('asks for the next direction: ascending, descending, then none', () => {
        const onSort = vi.fn();
        const { rerender } = inHead(<HeadCell label="Student" isSortable sort="none" onSort={onSort} />);
        fireEvent.click(screen.getByRole('button'));
        expect(onSort).toHaveBeenLastCalledWith('ascending');
        rerender(<table><thead><tr><HeadCell label="Student" isSortable sort="ascending" onSort={onSort} /></tr></thead></table>);
        fireEvent.click(screen.getByRole('button'));
        expect(onSort).toHaveBeenLastCalledWith('descending');
        rerender(<table><thead><tr><HeadCell label="Student" isSortable sort="descending" onSort={onSort} /></tr></thead></table>);
        fireEvent.click(screen.getByRole('button'));
        expect(onSort).toHaveBeenLastCalledWith('none');
    });

    it('marks the active sort so its arrow stays visible', () => {
        inHead(<HeadCell label="Student" isSortable sort="descending" />);
        expect(screen.getByRole('button')).toHaveClass('plus-table-head-cell-button--sorted');
    });

    it('drops the sort tooltip and ignores presses when disabled or in a disabled group', () => {
        const agent = createAgent();
        const onSort = vi.fn();
        const table = <table key="t"><thead><tr><HeadCell label="Student" isSortable onSort={onSort} /></tr></thead></table>;
        const { unmount } = render(<Fieldset legend="Group" disabled>{table}</Fieldset>);
        expect(screen.getByRole('button')).toBeDisabled();
        expect(agent.snapshot().filter((entry) => entry.component === 'tooltip')).toEqual([]);
        fireEvent.click(screen.getByRole('button'));
        unmount();

        const { unmount: unmountPlain } = render(<fieldset disabled>{table}</fieldset>);
        expect(screen.getByRole('button')).toBeDisabled();
        expect(agent.snapshot().filter((entry) => entry.component === 'tooltip')).toEqual([]);
        unmountPlain();

        const { unmount: unmountOwn } = inHead(<HeadCell label="Student" isSortable disabled onSort={onSort} />);
        expect(screen.getByRole('button')).toBeDisabled();
        expect(agent.snapshot().filter((entry) => entry.component === 'tooltip')).toEqual([]);
        fireEvent.click(screen.getByRole('button'));
        expect(onSort).not.toHaveBeenCalled();
        unmountOwn();

        inHead(<HeadCell label="Unexcused this term" shortLabel="Unexcused" isSortable disabled />);
        expect(screen.getByRole('button')).toBeDisabled();
        expect(agent.snapshot().filter((entry) => entry.component === 'tooltip')).toEqual([]);
    });

    it('drops and restores the sort tooltip when a plain fieldset toggles disabled, and keeps a legend header on', async () => {
        const agent = createAgent();
        const { container } = render(
            <fieldset>
                <legend><table><thead><tr><HeadCell label="In legend" isSortable /></tr></thead></table></legend>
                <table><thead><tr><HeadCell label="Student" isSortable /></tr></thead></table>
            </fieldset>,
        );
        const fieldset = container.querySelector('fieldset');
        const tooltips = () => agent.snapshot().filter((entry) => entry.component === 'tooltip' && !entry.offPage);
        expect(tooltips()).toHaveLength(2);

        await act(async () => { fieldset.disabled = true; });
        expect(screen.getByRole('button', { name: /Student/ })).toBeDisabled();
        expect(screen.getByRole('button', { name: /In legend/ })).toBeEnabled();
        expect(tooltips()).toHaveLength(1);

        await act(async () => { fieldset.disabled = false; });
        expect(screen.getByRole('button', { name: /Student/ })).toBeEnabled();
        expect(tooltips()).toHaveLength(2);
    });
});
