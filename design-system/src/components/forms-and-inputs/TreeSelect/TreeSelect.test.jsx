import React, { useState } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import TreeSelect from './TreeSelect';

const SUBJECTS = [
    {
        label: 'Middle schools',
        value: 'middle-schools',
        children: [
            { label: 'Lincoln Middle', value: 'lincoln-middle' },
            { label: 'Roosevelt K-8', value: 'roosevelt-k8' },
        ],
    },
    { label: 'High schools', value: 'high-schools' },
];

const Harness = ({ initial, multiple = false }) => {
    const [value, setValue] = useState(initial);
    return (
        <TreeSelect id="ts" label="Site" options={SUBJECTS} value={value} onValueChange={setValue} multiple={multiple} />
    );
};

const open = async (user) => {
    await user.click(screen.getByRole('combobox', { name: 'Site' }));
    return screen.getByRole('tree');
};

describe('TreeSelect', () => {
    it('draws its trigger in the shared field', () => {
        render(<Harness initial="" />);
        const trigger = screen.getByRole('combobox', { name: 'Site' });
        expect(trigger.closest('.plus-field')).not.toBeNull();
    });

    it('opens a flat list of option rows, each a treeitem', async () => {
        const user = userEvent.setup();
        render(<Harness initial="lincoln-middle" />);
        const tree = await open(user);

        const items = within(tree).getAllByRole('treeitem');
        expect(items.map((item) => item.textContent)).toEqual(['Middle schools', 'Lincoln Middle', 'Roosevelt K-8', 'High schools']);
        items.forEach((item) => {
            expect(item).toHaveClass('plus-option-row');
            // Flat: no treeitem nests inside another.
            expect(item.closest('[role="tree"]')).toBe(tree);
            expect(item.parentElement.closest('[role="treeitem"]')).toBeNull();
        });
        expect(items[1]).toHaveAttribute('aria-level', '2');
    });

    it('puts the indent, then the toggle, in the row\'s Leading slot', async () => {
        const user = userEvent.setup();
        render(<Harness initial="lincoln-middle" />);
        const tree = await open(user);
        const [maths, algebra] = within(tree).getAllByRole('treeitem');

        const mathsLeading = maths.querySelector('.plus-option-row-leading').children;
        expect(mathsLeading[0]).toHaveClass('plus-option-row-indent');
        expect(mathsLeading[0].style.getPropertyValue('--plus-option-row-level')).toBe('0');
        expect(mathsLeading[1]).toHaveClass('plus-option-row-toggle--expanded');

        const algebraLeading = algebra.querySelector('.plus-option-row-leading').children;
        expect(algebraLeading[0].style.getPropertyValue('--plus-option-row-level')).toBe('1');
        expect(algebraLeading[1]).toHaveClass('plus-option-row-toggle--leaf');
    });

    it('marks the chosen node selected in single mode', async () => {
        const user = userEvent.setup();
        render(<Harness initial="high-schools" />);
        const tree = await open(user);
        const science = within(tree).getByRole('treeitem', { name: 'High schools' });
        expect(science).toHaveAttribute('aria-selected', 'true');
        expect(science).toHaveClass('is-selected');
    });

    it('draws a checkbox after the toggle, partly checked on a parent with some children picked', async () => {
        const user = userEvent.setup();
        render(<Harness initial={['lincoln-middle']} multiple />);
        const tree = await open(user);
        const [maths, algebra] = within(tree).getAllByRole('treeitem');

        const mathsLeading = maths.querySelector('.plus-option-row-leading').children;
        expect(mathsLeading[2]).toHaveClass('plus-option-row-check--checkbox', 'is-indeterminate');
        expect(maths).toHaveAttribute('aria-checked', 'mixed');
        expect(maths).not.toHaveAttribute('aria-selected');
        expect(algebra.querySelector('.plus-option-row-check')).toHaveClass('is-checked');
        expect(algebra).toHaveAttribute('aria-checked', 'true');
        expect(algebra).not.toHaveAttribute('aria-selected');
        // A multi-select row shows the checkbox, not the trailing check.
        expect(algebra.querySelector('.plus-option-row-selected-mark')).toBeNull();
        // No real input inside a treeitem.
        expect(tree.querySelector('input')).toBeNull();
    });

    it('expands with the toggle without choosing the row', async () => {
        const user = userEvent.setup();
        render(<Harness initial="" />);
        const tree = await open(user);
        const maths = within(tree).getByRole('treeitem', { name: 'Middle schools' });
        await user.click(maths.querySelector('.plus-option-row-toggle'));
        expect(maths).toHaveAttribute('aria-expanded', 'true');
        expect(within(tree).getAllByRole('treeitem')).toHaveLength(4);
        expect(screen.getByRole('combobox', { name: 'Site' })).toHaveValue('');
    });

    it('draws the error border and announces errorMessage when invalid', () => {
        render(
            <TreeSelect id="ts2" label="Site" options={SUBJECTS} invalid errorMessage="Pick a site" />
        );
        const trigger = screen.getByRole('combobox', { name: 'Site' });
        expect(trigger.closest('.plus-field')).toHaveClass('plus-field--invalid');
        expect(screen.getByRole('alert')).toHaveTextContent('Pick a site');
    });

    it('draws rows at 32 with spacing="compact"', async () => {
        const user = userEvent.setup();
        render(<TreeSelect id="ts3" label="Site" options={SUBJECTS} spacing="compact" />);
        const tree = await open(user);
        expect(within(tree).getAllByRole('treeitem')[0]).toHaveClass('plus-option-row--compact');
    });

    it('keeps numeric option values as numbers', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <TreeSelect
                id="ts-num"
                label="Site"
                options={[
                    { value: 6, label: 'Grade 6', children: [{ value: 7, label: 'Grade 7' }] },
                    { value: 8, label: 'Grade 8' },
                ]}
                onValueChange={onValueChange}
            />,
        );
        await open(user);
        await user.click(screen.getByRole('treeitem', { name: 'Grade 8' }));
        expect(onValueChange).toHaveBeenCalledWith(8, expect.objectContaining({ reason: expect.any(String) }));
    });

    it('skips disabled children when checking a parent in multi mode', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const options = [
            {
                label: 'Middle schools',
                value: 'middle-schools',
                children: [
                    { label: 'Lincoln Middle', value: 'lincoln-middle' },
                    { label: 'Roosevelt K-8', value: 'roosevelt-k8', disabled: true },
                ],
            },
        ];
        render(<TreeSelect id="ts-dis-child" label="Site" options={options} value={[]} multiple onValueChange={onValueChange} />);
        const tree = await open(user);
        await user.click(within(tree).getByRole('treeitem', { name: 'Middle schools' }));
        const next = onValueChange.mock.calls[0][0];
        // The parent is only partly checked, so it is not in the value either.
        expect(next).toEqual(['lincoln-middle']);
    });

    it('closes when pressing the already-picked row', async () => {
        const user = userEvent.setup();
        render(<Harness initial="high-schools" />);
        const trigger = screen.getByRole('combobox', { name: 'Site' });
        await open(user);
        await user.click(screen.getByRole('treeitem', { name: 'High schools' }));
        expect(screen.queryByRole('tree')).toBeNull();
        expect(trigger).toHaveValue('High schools');
        expect(trigger).toHaveFocus();
    });

    it('disables the field when disabled is passed', () => {
        render(<TreeSelect id="ts-dis" label="Site" options={SUBJECTS} disabled />);
        const trigger = screen.getByRole('combobox', { name: 'Site' });
        expect(trigger).toBeDisabled();
        expect(trigger.closest('.plus-field')).toHaveClass('plus-field--disabled');
    });

    // Keyboard behavior comes from ui-sdk's tree (`@ui-sdk/react/tree`).
    describe('keyboard', () => {
        const active = (trigger) => document.getElementById(trigger.getAttribute('aria-activedescendant'))
            ?? document.activeElement;
        const activeName = (trigger) => active(trigger)?.textContent;

        it('opens on ArrowDown and walks the visible rows with Up, Down, Home and End', async () => {
            const user = userEvent.setup();
            render(<Harness initial="" />);
            const trigger = screen.getByRole('combobox', { name: 'Site' });
            trigger.focus();
            await user.keyboard('{ArrowDown}');
            expect(screen.getByRole('tree')).toBeInTheDocument();
            await user.keyboard('{ArrowDown}');
            expect(activeName(trigger)).toBe('High schools');
            await user.keyboard('{Home}');
            expect(activeName(trigger)).toBe('Middle schools');
            await user.keyboard('{End}');
            expect(activeName(trigger)).toBe('High schools');
            await user.keyboard('{ArrowUp}');
            expect(activeName(trigger)).toBe('Middle schools');
        });

        it('ArrowRight opens a branch then steps in; ArrowLeft closes it then steps out', async () => {
            const user = userEvent.setup();
            render(<Harness initial="" />);
            const trigger = screen.getByRole('combobox', { name: 'Site' });
            await user.click(trigger);
            const branch = screen.getByRole('treeitem', { name: /Middle schools/ });
            branch.focus();
            await user.keyboard('{ArrowRight}');
            expect(branch).toHaveAttribute('aria-expanded', 'true');
            await user.keyboard('{ArrowRight}');
            expect(activeName(trigger)).toBe('Lincoln Middle');
            await user.keyboard('{ArrowLeft}');
            expect(activeName(trigger)).toBe('Middle schools');
            await user.keyboard('{ArrowLeft}');
            expect(branch).toHaveAttribute('aria-expanded', 'false');
        });

        it('Enter picks the row, and Escape closes and returns focus to the field', async () => {
            const user = userEvent.setup();
            render(<Harness initial="" />);
            const trigger = screen.getByRole('combobox', { name: 'Site' });
            await user.click(trigger);
            screen.getByRole('treeitem', { name: /High schools/ }).focus();
            await user.keyboard('{Enter}');
            expect(trigger).toHaveValue('High schools');
            await user.click(trigger);
            await user.keyboard('{Escape}');
            expect(screen.queryByRole('tree')).toBeNull();
            expect(trigger).toHaveFocus();
        });

        it('typing a letter jumps to the row that starts with it', async () => {
            const user = userEvent.setup();
            render(<Harness initial="" />);
            const trigger = screen.getByRole('combobox', { name: 'Site' });
            await user.click(trigger);
            await user.keyboard('h');
            expect(screen.getByRole('treeitem', { name: 'High schools' })).toHaveFocus();
        });

        it('Space picks the row and closes', async () => {
            const user = userEvent.setup();
            render(<Harness initial="" />);
            const trigger = screen.getByRole('combobox', { name: 'Site' });
            await user.click(trigger);
            await user.keyboard('{End} ');
            expect(screen.queryByRole('tree')).toBeNull();
            expect(trigger).toHaveValue('High schools');
            expect(trigger).toHaveFocus();
        });
    });
});

describe('TreeSelect — agent layer', () => {
    it('lets an agent read the closed field and set single and multi values', async () => {
        const agent = createAgent();
        const { rerender } = render(<Harness initial="" />);

        const singleEntry = agent.snapshot().find((e) => e.component === 'tree-select');
        expect(singleEntry).toBeDefined();
        expect(singleEntry.open).toBe(false);
        expect(singleEntry.value).toBeNull();
        expect(singleEntry.multiple).toBe(false);
        expect(singleEntry.options.map((o) => o.value)).toEqual([
            'middle-schools',
            'lincoln-middle',
            'roosevelt-k8',
            'high-schools',
        ]);

        await act(async () => {
            await agent.act({ steps: [{ ref: singleEntry.ref, action: 'setValue', args: ['lincoln-middle'] }] });
        });
        expect(screen.getByRole('combobox', { name: 'Site' })).toHaveValue('Lincoln Middle');

        rerender(<Harness initial={[]} multiple />);
        const multiEntry = agent.snapshot().find((e) => e.component === 'tree-select');
        await act(async () => {
            await agent.act({ steps: [{ ref: multiEntry.ref, action: 'setValue', args: [['middle-schools']] }] });
        });
        expect(screen.getByRole('combobox', { name: 'Site' })).toHaveValue('Middle schools');
    });
});

describe('TreeSelect — agent layer, open state', () => {
    it.each([
        ['one value', false, 'lincoln-middle'],
        ['several values', true, ['lincoln-middle']],
    ])('opens and closes with setOpen when it holds %s', async (_, multiple, initial) => {
        const agent = createAgent();
        render(<Harness initial={initial} multiple={multiple} />);
        const entry = () => agent.snapshot().find((e) => e.component === 'tree-select');
        const run = async (next) => {
            let result;
            // Not in act(), which would hold back the render the agent waits to see.
            agent.act({ steps: [{ ref: entry().ref, action: 'setOpen', args: [next] }] }).then((done) => { result = done; });
            await waitFor(() => expect(result).toBeDefined());
            expect(result.error).toBeUndefined();
        };

        await run(true);
        expect(screen.getByRole('tree')).toBeInTheDocument();
        expect(entry().open).toBe(true);
        await run(false);
        expect(entry().open).toBe(false);
    });
});

describe('TreeSelect — agent layer, disabled child', () => {
    it('keeps the checks when an agent names a parent and its child together', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        const options = [{
            label: 'Middle schools',
            value: 'middle-schools',
            children: [
                { label: 'Lincoln Middle', value: 'lincoln-middle' },
                { label: 'Roosevelt K-8', value: 'roosevelt-k8', disabled: true },
            ],
        }];
        render(<TreeSelect id="ts-agent-dis" label="Site" options={options} value={[]} multiple onValueChange={onValueChange} />);
        const entry = agent.snapshot().find((e) => e.component === 'tree-select');
        await act(async () => {
            await agent.act({ steps: [{ ref: entry.ref, action: 'setValue', args: [['lincoln-middle', 'middle-schools']] }] });
        });
        expect(onValueChange).toHaveBeenCalledWith(['lincoln-middle'], expect.any(Object));
    });
});

describe('TreeSelect, invalid icon', () => {
    it('draws one decorative danger icon in the box when invalid, and none when valid', () => {
        const { container, rerender } = render(<TreeSelect id="ts3" label="Site" options={SUBJECTS} />);
        expect(container.querySelector('.plus-field__invalid-icon')).toBeNull();
        rerender(<TreeSelect id="ts3" label="Site" options={SUBJECTS} invalid errorMessage="Pick a site" />);
        const icons = container.querySelectorAll('.plus-field__invalid-icon');
        expect(icons).toHaveLength(1);
        expect(icons[0]).toHaveClass('fa-circle-exclamation');
        expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
        expect(icons[0].closest('.plus-field__trailing')).not.toBeNull();
    });
});

describe('TreeSelect popup, to an agent', () => {
    const options = [
        { value: 'middle', label: 'Middle schools', children: [{ value: 'lincoln', label: 'Lincoln Middle' }] },
        { value: 'high', label: 'High schools' },
    ];

    const popupOf = (agent) => agent.snapshot().find((entry) => entry.component === 'popover');

    it.each([
        ['a visible label', { label: 'School' }],
        ['a label that is not plain text', { label: <b>School</b> }],
        ['an aria-label', { 'aria-label': 'School' }],
        ['a heading', { 'aria-labelledby': 'school-heading' }],
    ])('opens and closes by the field name with %s, and the popup has a name of its own', async (_, naming) => {
        const agent = createAgent();
        const step = (open) => agent.act({ steps: [{ ref: 'School', action: 'setOpen', args: [open] }] });
        render(<><h2 id="school-heading">School</h2><TreeSelect options={options} {...naming} /></>);

        expect(await step(true)).toMatchObject({ ok: true });
        await screen.findByRole('tree', { name: 'School' });
        const popupName = popupOf(agent)?.label;
        expect(screen.queryByRole('dialog')).toBeNull();

        expect(await step(false)).toMatchObject({ ok: true });
        await waitFor(() => expect(screen.queryByRole('tree')).toBeNull());
        expect(popupName).toBe('Options');
    });
});
