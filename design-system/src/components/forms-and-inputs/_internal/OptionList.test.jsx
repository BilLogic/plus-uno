import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Combobox, ComboboxContent, ComboboxInput } from '@ui-sdk/react/combobox';
import { Listbox } from '@ui-sdk/react/listbox';
import { Select, SelectContent, SelectTrigger } from '@ui-sdk/react/select';
import OptionList, { VIRTUALIZE_ABOVE, comboboxParts, listboxParts, selectParts, toListItems } from './OptionList';

const OPTIONS = [
    { value: 'a', label: 'Alpha', group: 'Greek' },
    { value: 'b', label: 'Beta', group: 'Greek' },
    { value: 'c', label: 'Gamma', disabled: true },
    'Delta',
];

afterEach(() => cleanup());

describe('toListItems', () => {
    it('makes one group of consecutive options that share a group', () => {
        expect(toListItems(OPTIONS)).toEqual([
            {
                type: 'group',
                label: 'Greek',
                items: [{ value: 'a', label: 'Alpha', disabled: false }, { value: 'b', label: 'Beta', disabled: false }],
            },
            { value: 'c', label: 'Gamma', disabled: true },
            { value: 'Delta', label: 'Delta', disabled: false },
        ]);
    });
});

describe('OptionList in a Combobox', () => {
    it('draws groups, rows, a disabled row and a Create row', async () => {
        const user = userEvent.setup();
        const onCreate = vi.fn();
        render(
            <Combobox items={toListItems(OPTIONS)} filter={false} defaultOpen modal={false} itemToValue={String}>
                <ComboboxInput aria-label="Pick" />
                <ComboboxContent>
                    <OptionList parts={comboboxParts} id="list" options={OPTIONS} onCreate={onCreate} />
                </ComboboxContent>
            </Combobox>,
        );
        const list = await screen.findByRole('listbox');
        expect(list).toHaveClass('plus-listbox-options');
        expect(within(list).getByRole('option', { name: 'Gamma' })).toHaveAttribute('aria-disabled', 'true');
        expect(list.querySelector('.plus-option-row--group')).toHaveTextContent('Greek');
        await user.type(screen.getByRole('combobox'), 'Zeta');
        await user.click(await screen.findByRole('option', { name: /Zeta/ }));
        expect(onCreate).toHaveBeenCalledWith('Zeta');
    });

    it('draws Select all as the first row, mixed when some are picked', async () => {
        render(
            <Combobox multiple defaultValue={['a']} items={toListItems(OPTIONS)} filter={false} defaultOpen modal={false} itemToValue={String}>
                <ComboboxInput aria-label="Pick" />
                <ComboboxContent>
                    <OptionList parts={comboboxParts} multi options={OPTIONS} selectAll />
                </ComboboxContent>
            </Combobox>,
        );
        const rows = await screen.findAllByRole('option');
        expect(rows[0]).toHaveTextContent('Select all');
        expect(rows[0]).toHaveClass('plus-select-all');
        expect(rows[0]).toHaveAttribute('aria-checked', 'mixed');
    });

    it('draws only the rows on screen past the limit, each with its place', async () => {
        const many = Array.from({ length: VIRTUALIZE_ABOVE + 50 }, (_, i) => ({ value: `v${i}`, label: `Row ${i}` }));
        render(
            <Combobox items={toListItems(many)} filter={false} defaultOpen modal={false} itemToValue={String}>
                <ComboboxInput aria-label="Pick" />
                <ComboboxContent>
                    <OptionList parts={comboboxParts} options={many} />
                </ComboboxContent>
            </Combobox>,
        );
        const rows = await screen.findAllByRole('option');
        expect(rows.length).toBeLessThan(many.length);
        expect(rows[0]).toHaveAttribute('aria-setsize', String(many.length));
        expect(rows[0]).toHaveAttribute('aria-posinset', '1');
    });

    it('shows a message that is not an option', async () => {
        render(
            <Combobox items={[]} filter={false} defaultOpen modal={false}>
                <ComboboxInput aria-label="Pick" />
                <ComboboxContent>
                    <OptionList parts={comboboxParts} options={[]} emptyMessage="Nothing here" />
                </ComboboxContent>
            </Combobox>,
        );
        expect(await screen.findByText('Nothing here')).toBeInTheDocument();
        expect(screen.queryAllByRole('option')).toHaveLength(0);
    });
});

describe('OptionList in a Select', () => {
    it('draws check marks on the picked row', async () => {
        render(
            <Select items={toListItems(OPTIONS)} defaultValue="b" defaultOpen modal={false} itemToValue={String}>
                <SelectTrigger aria-label="Pick" />
                <SelectContent>
                    <OptionList parts={selectParts} options={OPTIONS} value="b" />
                </SelectContent>
            </Select>,
        );
        const picked = await screen.findByRole('option', { name: 'Beta' });
        expect(picked).toHaveAttribute('aria-selected', 'true');
        expect(picked).toHaveClass('is-selected');
    });
});

describe('OptionList in a Listbox', () => {
    it('draws radio marks and picks with a press', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <Listbox aria-label="Pick" items={toListItems(OPTIONS)} onValueChange={onValueChange} itemToValue={String}>
                <OptionList parts={listboxParts} options={OPTIONS} marker="radio" />
            </Listbox>,
        );
        expect(document.querySelectorAll('.plus-option-row--option .plus-option-row-leading').length).toBeGreaterThan(0);
        await user.click(screen.getByRole('option', { name: 'Delta' }));
        expect(onValueChange).toHaveBeenCalledWith('Delta', expect.anything());
    });
});
