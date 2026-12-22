import React, { useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Cascader from './Cascader';

const REGIONS = [
    {
        label: 'Scotland',
        value: 'scotland',
        children: [
            { label: 'Edinburgh', value: 'edinburgh' },
            { label: 'Glasgow', value: 'glasgow' },
        ],
    },
    { label: 'Wales', value: 'wales' },
];

const DISTRICTS = [
    {
        label: 'North District',
        value: 'north',
        children: [
            {
                label: 'Lincoln Middle',
                value: 'lincoln',
                children: [
                    { label: 'Grade 6', value: 'grade-6' },
                    { label: 'Grade 7', value: 'grade-7' },
                ],
            },
            {
                label: 'Roosevelt Elementary',
                value: 'roosevelt',
                children: [
                    { label: 'Grade 4', value: 'grade-4' },
                    { label: 'Grade 5', value: 'grade-5' },
                ],
            },
        ],
    },
    {
        label: 'South District',
        value: 'south',
        children: [
            {
                label: 'Jefferson Middle',
                value: 'jefferson',
                children: [
                    { label: 'Grade 7', value: 'grade-7' },
                    { label: 'Grade 8', value: 'grade-8' },
                ],
            },
        ],
    },
];

const Harness = ({ initial = [], options = REGIONS, onValueChange, onChange, ...props }) => {
    const [path, setPath] = useState(initial);
    return (
        <Cascader
            id="cc"
            label="Region"
            options={options}
            value={path}
            onValueChange={(next, details) => {
                onValueChange?.(next, details);
                if (!details?.canceled) setPath(next);
            }}
            onChange={onChange}
            {...props}
        />
    );
};

describe('Cascader', () => {
    it('draws its trigger in the shared field', () => {
        render(<Harness />);
        const trigger = screen.getByRole('combobox', { name: 'Region' });
        expect(trigger.closest('.plus-field')).not.toBeNull();
    });

    it('opens columns of option rows, with a chevron in Trailing on a row that has children', async () => {
        const user = userEvent.setup();
        render(<Harness initial={['scotland', 'glasgow']} />);
        await user.click(screen.getByRole('combobox', { name: 'Region' }));

        const [first, second] = screen.getAllByRole('listbox');
        const [scotland, wales] = within(first).getAllByRole('option');
        expect(scotland).toHaveClass('plus-option-row');
        expect(scotland.querySelector('.plus-option-row-elem-after .plus-option-row-chevron')).not.toBeNull();
        expect(wales.querySelector('.plus-option-row-chevron')).toBeNull();

        // The path so far is selected in each column, without a trailing check.
        expect(scotland).toHaveAttribute('aria-selected', 'true');
        const glasgow = within(second).getByRole('option', { name: 'Glasgow' });
        expect(glasgow).toHaveClass('is-selected');
        expect(glasgow.querySelector('.plus-option-row-selected-mark')).toBeNull();
    });

    it('names the first column after the field and the second after its parent option', async () => {
        const user = userEvent.setup();
        render(<Harness initial={['scotland', 'glasgow']} />);
        await user.click(screen.getByRole('combobox', { name: 'Region' }));

        expect(screen.getByRole('listbox', { name: 'Region' })).toBeInTheDocument();
        expect(screen.getByRole('listbox', { name: 'Options under Scotland' })).toBeInTheDocument();
    });

    it('commits a leaf on click', async () => {
        const user = userEvent.setup();
        render(<Harness />);
        const trigger = screen.getByRole('combobox', { name: 'Region' });
        await user.click(trigger);
        await user.click(screen.getByRole('option', { name: 'Scotland' }));
        await user.click(screen.getByRole('option', { name: 'Edinburgh' }));
        expect(trigger).toHaveValue('Scotland / Edinburgh');
        expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('keeps focus on a branch when pressed with a mouse and opens the next column', async () => {
        const user = userEvent.setup();
        render(<Harness options={DISTRICTS} label="Location" />);
        await user.click(screen.getByRole('combobox', { name: 'Location' }));

        const north = screen.getByRole('option', { name: 'North District' });
        await user.click(north);

        expect(screen.getByRole('listbox', { name: 'Options under North District' })).toBeInTheDocument();
        expect(north).toHaveFocus();
    });

    it('previews on hover without changing the field, clears selection in the previewed column, and picks from the hovered branch', async () => {
        const user = userEvent.setup();
        const committed = [];
        render(
            <Harness
                options={DISTRICTS}
                label="Location"
                initial={['south', 'jefferson', 'grade-7']}
                onValueChange={(next) => committed.push(next)}
            />
        );
        const trigger = screen.getByRole('combobox', { name: 'Location' });
        expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7');

        await user.click(trigger);
        await user.hover(screen.getByRole('option', { name: 'North District' }));

        expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7');
        const previewed = screen.getByRole('listbox', { name: 'Options under North District' });
        within(previewed).getAllByRole('option').forEach((row) => {
            expect(row).toHaveAttribute('aria-selected', 'false');
        });

        await user.click(within(previewed).getByRole('option', { name: 'Roosevelt Elementary' }));
        await user.click(screen.getByRole('option', { name: 'Grade 4' }));

        expect(committed).toEqual([['north', 'roosevelt', 'grade-4']]);
        expect(trigger).toHaveValue('North District / Roosevelt Elementary / Grade 4');
    });

    it('closes and returns focus when pressing the leaf already chosen', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Harness initial={['scotland', 'glasgow']} onValueChange={onValueChange} />);
        const trigger = screen.getByRole('combobox', { name: 'Region' });

        await user.click(trigger);
        await user.click(screen.getByRole('option', { name: 'Glasgow' }));

        expect(onValueChange).toHaveBeenCalledWith(['scotland', 'glasgow'], expect.objectContaining({ reason: 'item-press' }));
        expect(screen.queryByRole('listbox')).toBeNull();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('calls onValueChange with path and details, and onChange with path', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onChange = vi.fn();
        render(<Harness onValueChange={onValueChange} onChange={onChange} />);

        await user.click(screen.getByRole('combobox', { name: 'Region' }));
        await user.click(screen.getByRole('option', { name: 'Wales' }));

        expect(onValueChange).toHaveBeenCalledWith(['wales'], expect.objectContaining({ reason: expect.any(String) }));
        expect(onChange).toHaveBeenCalledWith(['wales']);
    });

    it('leaves the list open and keeps the old path when details.cancel() is called in onValueChange', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(
            <Harness
                initial={['scotland', 'glasgow']}
                onValueChange={(_next, details) => details.cancel()}
                onChange={onChange}
            />
        );
        const trigger = screen.getByRole('combobox', { name: 'Region' });
        await user.click(trigger);
        await user.click(screen.getByRole('option', { name: 'Wales' }));

        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getAllByRole('listbox').length).toBeGreaterThan(0);
        expect(trigger).toHaveValue('Scotland / Glasgow');
    });

    it('moves the columns when value changes from the parent while open', async () => {
        const user = userEvent.setup();
        const { rerender } = render(
            <Cascader
                id="cc"
                label="Location"
                options={DISTRICTS}
                value={['north', 'lincoln', 'grade-6']}
                onValueChange={() => {}}
            />
        );
        await user.click(screen.getByRole('combobox', { name: 'Location' }));
        expect(screen.getByRole('listbox', { name: 'Options under North District' })).toBeInTheDocument();

        rerender(
            <Cascader
                id="cc"
                label="Location"
                options={DISTRICTS}
                value={['south', 'jefferson', 'grade-7']}
                onValueChange={() => {}}
            />
        );

        await waitFor(() => {
            expect(screen.getByRole('listbox', { name: 'Options under South District' })).toBeInTheDocument();
            expect(screen.getByRole('listbox', { name: 'Options under Jefferson Middle' })).toBeInTheDocument();
        });
    });

    it('preserves numeric 0 option values when selecting and displaying a path', async () => {
        const user = userEvent.setup();
        const zeroOptions = [
            {
                label: 'Tier 0',
                value: 0,
                children: [
                    { label: 'Zero', value: 0 },
                    { label: 'One', value: 1 },
                ],
            },
        ];
        const committed = [];
        render(
            <Harness
                options={zeroOptions}
                initial={[0, 1]}
                onValueChange={(next) => committed.push(next)}
            />
        );
        const trigger = screen.getByRole('combobox', { name: 'Region' });
        expect(trigger).toHaveValue('Tier 0 / One');

        await user.click(trigger);
        const [first, second] = screen.getAllByRole('listbox');
        expect(within(first).getByRole('option', { name: 'Tier 0' })).toHaveAttribute('aria-selected', 'true');
        expect(within(second).getByRole('option', { name: 'One' })).toHaveAttribute('aria-selected', 'true');

        await user.click(within(second).getByRole('option', { name: 'Zero' }));
        expect(committed).toEqual([[0, 0]]);
    });

    it('draws the error border and announces errorMessage when invalid', () => {
        render(<Harness invalid errorMessage="Pick a region" />);
        const trigger = screen.getByRole('combobox', { name: 'Region' });
        expect(trigger.closest('.plus-field')).toHaveClass('plus-field--invalid');
        expect(screen.getByRole('alert')).toHaveTextContent('Pick a region');
    });

    it('sets aria-required when required and disables the trigger when disabled', () => {
        const { rerender } = render(<Harness required />);
        const trigger = screen.getByRole('combobox', { name: 'Region' });
        expect(trigger).toHaveAttribute('aria-required', 'true');

        rerender(<Harness disabled />);
        expect(trigger).toBeDisabled();
    });

    it('draws rows at 32 with spacing="compact"', async () => {
        const user = userEvent.setup();
        render(<Harness spacing="compact" />);
        await user.click(screen.getByRole('combobox', { name: 'Region' }));
        expect(screen.getAllByRole('option')[0]).toHaveClass('plus-option-row--compact');
    });

    // Up, Down, Home, End, typing, Enter and Space are ui-sdk's; Left and Right between columns are ours.
    describe('keyboard', () => {
        const focusedName = () => document.activeElement?.textContent;

        it('opens on ArrowDown and walks a column with Up, Down, Home and End', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            screen.getByRole('combobox', { name: 'Region' }).focus();
            await user.keyboard('{ArrowDown}');
            expect(screen.getAllByRole('listbox')).toHaveLength(1);
            await waitFor(() => expect(focusedName()).toContain('Scotland'));
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('Wales'));
            await user.keyboard('{ArrowUp}');
            await waitFor(() => expect(focusedName()).toContain('Scotland'));
            await user.keyboard('{End}');
            await waitFor(() => expect(focusedName()).toContain('Wales'));
            await user.keyboard('{Home}');
            await waitFor(() => expect(focusedName()).toContain('Scotland'));
        });

        it('focuses the chosen row in the first column when opening with a path', async () => {
            const user = userEvent.setup();
            render(<Harness options={DISTRICTS} label="Location" initial={['south', 'jefferson', 'grade-7']} />);
            screen.getByRole('combobox', { name: 'Location' }).focus();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(screen.getByRole('option', { name: 'South District' })).toHaveFocus());
        });

        it('ArrowRight opens the next column and ArrowLeft steps back out', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            await user.click(screen.getByRole('combobox', { name: 'Region' }));
            await waitFor(() => expect(screen.getByRole('option', { name: 'Scotland' })).toHaveFocus());
            await user.keyboard('{ArrowRight}');
            await waitFor(() => {
                expect(screen.getAllByRole('listbox')).toHaveLength(2);
                expect(focusedName()).toContain('Edinburgh');
            });
            await user.keyboard('{ArrowLeft}');
            await waitFor(() => expect(focusedName()).toContain('Scotland'));
        });

        it('Enter on a branch opens the next column and steps in', async () => {
            const user = userEvent.setup();
            render(<Harness options={DISTRICTS} label="Location" />);
            screen.getByRole('combobox', { name: 'Location' }).focus();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(screen.getByRole('option', { name: 'North District' })).toHaveFocus());
            await user.keyboard('{Enter}');
            await waitFor(() => {
                expect(screen.getByRole('listbox', { name: 'Options under North District' })).toBeInTheDocument();
                expect(focusedName()).toContain('Lincoln Middle');
            });
        });

        it('Enter on a branch already in the path steps in too', async () => {
            const user = userEvent.setup();
            render(<Harness options={DISTRICTS} label="Location" initial={['north', 'lincoln', 'grade-6']} />);
            screen.getByRole('combobox', { name: 'Location' }).focus();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(screen.getByRole('option', { name: 'North District' })).toHaveFocus());
            await user.keyboard('{Enter}');
            await waitFor(() => expect(focusedName()).toContain('Lincoln Middle'));
        });

        it('Right on a row with no children does nothing', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const trigger = screen.getByRole('combobox', { name: 'Region' });
            trigger.focus();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('Scotland'));
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('Wales'));
            await user.keyboard('{ArrowRight}');
            expect(screen.getAllByRole('listbox')).toHaveLength(1);
            expect(focusedName()).toContain('Wales');
            expect(trigger).toHaveValue('');
        });

        it('skips disabled rows during keyboard navigation', async () => {
            const user = userEvent.setup();
            const schoolOptions = [
                { label: 'Lincoln Middle', value: 'lincoln' },
                { label: 'Roosevelt Elementary', value: 'roosevelt', disabled: true },
                { label: 'Jefferson Middle', value: 'jefferson' },
            ];
            render(<Harness options={schoolOptions} label="School" />);
            screen.getByRole('combobox', { name: 'School' }).focus();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('Lincoln Middle'));
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('Jefferson Middle'));
        });

        it('jumps to a matching option when typing a letter', async () => {
            const user = userEvent.setup();
            render(<Harness options={DISTRICTS} label="Location" />);
            screen.getByRole('combobox', { name: 'Location' }).focus();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('North District'));
            await user.keyboard('s');
            await waitFor(() => expect(focusedName()).toContain('South District'));
        });

        it('picks a leaf with Space', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const trigger = screen.getByRole('combobox', { name: 'Region' });
            trigger.focus();
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('Scotland'));
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(focusedName()).toContain('Wales'));
            await user.keyboard(' ');
            expect(trigger).toHaveValue('Wales');
            expect(screen.queryByRole('listbox')).toBeNull();
            await waitFor(() => expect(trigger).toHaveFocus());
        });

        it('Enter on a leaf commits the path, closes and returns focus to the field', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const trigger = screen.getByRole('combobox', { name: 'Region' });
            await user.click(trigger);
            await waitFor(() => expect(screen.getByRole('option', { name: 'Scotland' })).toHaveFocus());
            await user.keyboard('{ArrowRight}');
            await waitFor(() => expect(focusedName()).toContain('Edinburgh'));
            await user.keyboard('{ArrowDown}{Enter}');
            expect(trigger).toHaveValue('Scotland / Glasgow');
            expect(screen.queryByRole('listbox')).toBeNull();
            await waitFor(() => expect(trigger).toHaveFocus());
        });

        it('ArrowDown on the field goes back to the first column of an open menu', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const trigger = screen.getByRole('combobox', { name: 'Region' });
            await user.click(trigger);
            await waitFor(() => expect(screen.getByRole('option', { name: 'Scotland' })).toHaveFocus());
            await user.keyboard('{ArrowRight}');
            await waitFor(() => expect(screen.getByRole('option', { name: 'Edinburgh' })).toHaveFocus());
            act(() => trigger.focus());
            await user.keyboard('{ArrowDown}');
            await waitFor(() => expect(screen.getByRole('option', { name: 'Scotland' })).toHaveFocus());
        });

        it('keeps focus on the field when there is nothing to choose', async () => {
            const user = userEvent.setup();
            render(<Harness options={[]} />);
            const trigger = screen.getByRole('combobox', { name: 'Region' });
            await user.click(trigger);
            await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
            expect(trigger).toHaveFocus();
        });

        it('Escape closes and returns focus to the field', async () => {
            const user = userEvent.setup();
            render(<Harness />);
            const trigger = screen.getByRole('combobox', { name: 'Region' });
            await user.click(trigger);
            await waitFor(() => expect(screen.getByRole('option', { name: 'Scotland' })).toHaveFocus());
            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).toBeNull();
            await waitFor(() => expect(trigger).toHaveFocus());
        });
    });

    describe('agent', () => {
        it('reads value, options and open state while closed', () => {
            const agent = createAgent();
            const options = [
                {
                    label: 'North District',
                    value: 'north',
                    children: [
                        { label: 'Lincoln Middle', value: 'lincoln' },
                        { label: 'Roosevelt Elementary', value: 'roosevelt', disabled: true },
                    ],
                },
            ];
            render(<Harness options={options} label="Location" initial={['north', 'lincoln']} />);

            const entry = agent.snapshot().find((item) => item.component === 'cascader');
            expect(entry).toBeDefined();
            expect(entry.value).toEqual(['north', 'lincoln']);
            expect(entry.open).toBe(false);
            expect(entry.options).toEqual([
                { path: ['north'], label: 'North District', hasOptions: true, disabled: false },
                { path: ['north', 'lincoln'], label: 'Lincoln Middle', hasOptions: false, disabled: false },
                { path: ['north', 'roosevelt'], label: 'Roosevelt Elementary', hasOptions: false, disabled: true },
            ]);
        });

        it('sets a valid path with setValue', async () => {
            const agent = createAgent();
            render(<Harness initial={[]} />);
            const trigger = screen.getByRole('combobox', { name: 'Region' });
            const entry = agent.snapshot().find((item) => item.component === 'cascader');

            await act(async () => {
                await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: [['scotland', 'glasgow']] }] });
            });

            expect(trigger).toHaveValue('Scotland / Glasgow');
            expect(trigger).not.toHaveFocus();
        });

        it('ignores a half path, an unknown value, and a disabled option in setValue', async () => {
            const agent = createAgent();
            const onValueChange = vi.fn();
            const options = [
                {
                    label: 'North District',
                    value: 'north',
                    children: [
                        { label: 'Lincoln Middle', value: 'lincoln' },
                        { label: 'Roosevelt Elementary', value: 'roosevelt', disabled: true },
                    ],
                },
                {
                    label: 'South District',
                    value: 'south',
                    disabled: true,
                    children: [{ label: 'Jefferson Middle', value: 'jefferson' }],
                },
            ];
            render(<Harness options={options} label="Location" onValueChange={onValueChange} />);
            const entry = agent.snapshot().find((item) => item.component === 'cascader');

            await act(async () => {
                await agent.act({
                    steps: [
                        { ref: entry.ref, action: 'setValue', args: [['north']] },
                        { ref: entry.ref, action: 'setValue', args: [['north', 'unknown']] },
                        { ref: entry.ref, action: 'setValue', args: [['north', 'roosevelt']] },
                        { ref: entry.ref, action: 'setValue', args: [['south', 'jefferson']] },
                    ],
                });
            });

            expect(onValueChange).not.toHaveBeenCalled();
            expect(screen.getByRole('combobox', { name: 'Location' })).toHaveValue('');
        });

        it('opens and closes with setOpen', async () => {
            const agent = createAgent();
            render(<Harness initial={['scotland', 'glasgow']} invalid required />);
            const entry = () => agent.snapshot().find((item) => item.component === 'cascader');
            expect(entry()).toMatchObject({ label: 'Region', open: false, disabled: false, invalid: true, required: true });
            const run = async (step) => {
                let result;
                // Not in act(), which would hold back the render the agent waits to see.
                agent.act({ steps: [{ ref: entry().ref, ...step }] }).then((done) => { result = done; });
                await waitFor(() => expect(result).toBeDefined());
                expect(result.error).toBeUndefined();
            };

            await run({ action: 'setOpen', args: [true] });
            expect(screen.getByRole('listbox', { name: 'Region' })).toBeInTheDocument();
            expect(entry().open).toBe(true);
            await run({ action: 'setOpen', args: [false] });
            expect(entry().open).toBe(false);
        });

        it('restores agentState value and trigger display when setOpen(false) closes an incomplete half-path', async () => {
            const agent = createAgent();
            const user = userEvent.setup();
            render(<Harness options={DISTRICTS} label="Location" initial={['south', 'jefferson', 'grade-7']} />);
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            const entry = () => agent.snapshot().find((item) => item.component === 'cascader');

            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            expect(trigger).toHaveValue('North District');
            expect(entry().value).toEqual(['north']);

            let result;
            agent.act({ steps: [{ ref: entry().ref, action: 'setOpen', args: [false] }] }).then((done) => { result = done; });
            await waitFor(() => expect(result).toBeDefined());
            expect(result.error).toBeUndefined();

            expect(entry().open).toBe(false);
            expect(entry().value).toEqual(['south', 'jefferson', 'grade-7']);
            expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7');
        });
    });

    describe('half-path cancellation', () => {
        it('restores previous full choice and fires neither onChange nor onValueChange when closing by Escape with a half path', async () => {
            const user = userEvent.setup();
            const onChange = vi.fn();
            const onValueChange = vi.fn();
            render(
                <Harness
                    options={DISTRICTS}
                    label="Location"
                    initial={['south', 'jefferson', 'grade-7']}
                    onChange={onChange}
                    onValueChange={onValueChange}
                />
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7');

            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            expect(trigger).toHaveValue('North District');
            expect(onChange).not.toHaveBeenCalled();
            expect(onValueChange).not.toHaveBeenCalled();

            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7');
            expect(onChange).not.toHaveBeenCalled();
            expect(onValueChange).not.toHaveBeenCalled();

            // Opening again starts from the restored choice
            await user.click(trigger);
            expect(screen.getByRole('listbox', { name: 'Options under South District' })).toBeInTheDocument();
            expect(screen.getByRole('listbox', { name: 'Options under Jefferson Middle' })).toBeInTheDocument();
            expect(screen.getByRole('option', { name: 'South District' })).toHaveAttribute('aria-selected', 'true');
        });

        it('restores placeholder when closing by Escape with no earlier choice', async () => {
            const user = userEvent.setup();
            const onChange = vi.fn();
            const onValueChange = vi.fn();
            render(
                <Harness
                    options={DISTRICTS}
                    label="Location"
                    initial={[]}
                    onChange={onChange}
                    onValueChange={onValueChange}
                />
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            expect(trigger).toHaveValue('');

            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            expect(trigger).toHaveValue('North District');

            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(trigger).toHaveValue('');
            expect(onChange).not.toHaveBeenCalled();
            expect(onValueChange).not.toHaveBeenCalled();

            // Opening again starts from empty choice
            await user.click(trigger);
            expect(screen.getAllByRole('listbox')).toHaveLength(1);
            expect(screen.getByRole('listbox', { name: 'Location' })).toBeInTheDocument();
            expect(screen.getByRole('option', { name: 'North District' })).toHaveAttribute('aria-selected', 'false');
        });

        it('restores previous full choice when closing by press outside', async () => {
            const user = userEvent.setup();
            const onChange = vi.fn();
            const onValueChange = vi.fn();
            render(
                <>
                    <Harness
                        options={DISTRICTS}
                        label="Location"
                        initial={['south', 'jefferson', 'grade-7']}
                        onChange={onChange}
                        onValueChange={onValueChange}
                    />
                    <button type="button">Outside element</button>
                </>
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });

            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            expect(trigger).toHaveValue('North District');

            await user.click(screen.getByRole('button', { name: 'Outside element' }));
            await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
            expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7');
            expect(onChange).not.toHaveBeenCalled();
            expect(onValueChange).not.toHaveBeenCalled();
        });

        it('restores previous full choice when closing by Tab', async () => {
            const user = userEvent.setup();
            render(
                <>
                    <Harness
                        options={DISTRICTS}
                        label="Location"
                        initial={['south', 'jefferson', 'grade-7']}
                    />
                    <button type="button">Next field</button>
                </>
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });

            await user.click(trigger);
            const north = screen.getByRole('option', { name: 'North District' });
            await user.click(north);
            expect(trigger).toHaveValue('North District');

            // Tab runs through the open columns, then out of the popup to the next field.
            const next = screen.getByRole('button', { name: 'Next field' });
            for (let i = 0; i < 8 && document.activeElement !== next; i++) await user.tab();
            expect(next).toHaveFocus();
            await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
            expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7');
        });

        it('restores last full choice for uncontrolled Cascaders', async () => {
            const user = userEvent.setup();
            const onChange = vi.fn();
            const onValueChange = vi.fn();
            render(
                <Cascader
                    id="cc-uncontrolled"
                    label="Location"
                    options={DISTRICTS}
                    onChange={onChange}
                    onValueChange={onValueChange}
                />
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });

            // Finishing a choice commits and becomes the choice to restore
            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            await user.click(screen.getByRole('option', { name: 'Lincoln Middle' }));
            await user.click(screen.getByRole('option', { name: 'Grade 6' }));
            expect(trigger).toHaveValue('North District / Lincoln Middle / Grade 6');
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onValueChange).toHaveBeenCalledTimes(1);

            // Open again, click South District (half path), then Escape
            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'South District' }));
            expect(trigger).toHaveValue('South District');

            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(trigger).toHaveValue('North District / Lincoln Middle / Grade 6');
            expect(onChange).toHaveBeenCalledTimes(1);
            expect(onValueChange).toHaveBeenCalledTimes(1);
        });

        it('restores placeholder for uncontrolled Cascaders with no initial choice', async () => {
            const user = userEvent.setup();
            render(
                <Cascader
                    id="cc-uncontrolled-empty"
                    label="Location"
                    options={DISTRICTS}
                    placeholder="Choose district"
                />
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            expect(trigger).toHaveValue('');

            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            expect(trigger).toHaveValue('North District');

            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(trigger).toHaveValue('');
        });

        it('restores when Escape is pressed on the trigger or the field is clicked', async () => {
            const user = userEvent.setup();
            render(<Harness options={DISTRICTS} label="Location" initial={['south', 'jefferson', 'grade-7']} />);
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            const full = 'South District / Jefferson Middle / Grade 7';

            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            expect(trigger).toHaveValue('North District');
            act(() => trigger.focus());
            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(trigger).toHaveValue(full);

            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            expect(trigger).toHaveValue('North District');
            await user.click(trigger);
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(trigger).toHaveValue(full);
        });

        it('shows a value changed by the page while open, and restores to it', async () => {
            const user = userEvent.setup();
            const { rerender } = render(
                <Cascader label="Location" options={DISTRICTS} value={['south', 'jefferson', 'grade-7']} />
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            rerender(<Cascader label="Location" options={DISTRICTS} value={['north', 'lincoln', 'grade-6']} />);
            expect(trigger).toHaveValue('North District / Lincoln Middle / Grade 6');
            await user.click(screen.getByRole('option', { name: 'South District' }));
            await user.keyboard('{Escape}');
            expect(trigger).toHaveValue('North District / Lincoln Middle / Grade 6');
        });

        it('restores the old choice when onValueChange cancels the last pick', async () => {
            const user = userEvent.setup();
            const onChange = vi.fn();
            render(
                <Cascader
                    label="Location"
                    options={DISTRICTS}
                    onChange={onChange}
                    onValueChange={(_next, details) => details.cancel()}
                />
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            await user.click(screen.getByRole('option', { name: 'Lincoln Middle' }));
            await user.click(screen.getByRole('option', { name: 'Grade 6' }));
            expect(onChange).not.toHaveBeenCalled();
            expect(screen.getByRole('listbox', { name: 'Location' })).toBeInTheDocument();
            await user.keyboard('{Escape}');
            expect(screen.queryByRole('listbox')).toBeNull();
            expect(trigger).toHaveValue('');
        });

        it('restores when disabled turns on while open', async () => {
            const user = userEvent.setup();
            const FULL = ['south', 'jefferson', 'grade-7'];
            const { rerender } = render(
                <Cascader label="Location" options={DISTRICTS} value={FULL} />
            );
            const trigger = screen.getByRole('combobox', { name: 'Location' });
            await user.click(trigger);
            await user.click(screen.getByRole('option', { name: 'North District' }));
            rerender(<Cascader label="Location" options={DISTRICTS} value={FULL} disabled />);
            await waitFor(() => expect(trigger).toHaveValue('South District / Jefferson Middle / Grade 7'));
        });
    });
});

describe('Cascader, invalid icon', () => {
    it('draws one decorative danger icon in the box when invalid, and none when valid', () => {
        const { container, rerender } = render(<Harness />);
        expect(container.querySelector('.plus-field__invalid-icon')).toBeNull();
        rerender(<Harness invalid errorMessage="Pick a region" />);
        const icons = container.querySelectorAll('.plus-field__invalid-icon');
        expect(icons).toHaveLength(1);
        expect(icons[0]).toHaveClass('fa-circle-exclamation');
        expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
        expect(icons[0].closest('.plus-field__trailing')).not.toBeNull();
    });
});
