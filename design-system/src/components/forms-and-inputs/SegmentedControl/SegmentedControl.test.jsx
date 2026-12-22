import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import SegmentedControl from './SegmentedControl';
import Fieldset from '../Fieldset';

const OPTIONS = [
    { value: 'table', label: 'Table', icon: 'table-list' },
    { value: 'cards', label: 'Cards', icon: 'grip' },
    { value: 'list', label: 'List' },
];
const segment = (name) => screen.getByRole('radio', { name });
const selected = (name) => segment(name).getAttribute('aria-checked');

describe('SegmentedControl', () => {
    it('is a named radio group with one segment selected, not a tablist', () => {
        render(<SegmentedControl label="Format" options={OPTIONS} />);
        expect(screen.getByRole('radiogroup', { name: 'Format' })).toBeInTheDocument();
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(selected('Table')).toBe('true');
        expect(selected('Cards')).toBe('false');
    });

    it('starts from defaultValue and switches on click, reporting the value', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<SegmentedControl label="Format" options={OPTIONS} defaultValue="cards" onValueChange={onValueChange} />);
        expect(selected('Cards')).toBe('true');
        await user.click(screen.getByRole('radio', { name: 'List' }));
        expect(selected('List')).toBe('true');
        expect(selected('Cards')).toBe('false');
        expect(onValueChange).toHaveBeenCalledWith('list', expect.anything());
    });

    it('never empties: pressing the selected segment keeps it and reports nothing', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<SegmentedControl label="Format" options={OPTIONS} onValueChange={onValueChange} />);
        await user.click(screen.getByRole('radio', { name: 'Table' }));
        expect(selected('Table')).toBe('true');
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it('is controlled by value', async () => {
        const user = userEvent.setup();
        const Host = () => {
            const [value, setValue] = useState('table');
            return <SegmentedControl label="Format" options={OPTIONS} value={value} onValueChange={setValue} />;
        };
        render(<Host />);
        await user.click(screen.getByRole('radio', { name: 'Cards' }));
        expect(selected('Cards')).toBe('true');
    });

    it('stays on its value until the host changes it', async () => {
        const user = userEvent.setup();
        render(<SegmentedControl label="Fixed" options={OPTIONS} value="list" onValueChange={() => {}} />);
        await user.click(screen.getByRole('radio', { name: 'Table' }));
        expect(selected('List')).toBe('true');
    });

    it('has one tab stop, and an arrow key selects as it moves and wraps at the ends', async () => {
        const user = userEvent.setup();
        render(
            <>
                <SegmentedControl label="Format" options={OPTIONS} />
                <button type="button">After</button>
            </>,
        );
        await user.tab();
        expect(segment('Table')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(segment('Cards')).toHaveFocus();
        expect(selected('Cards')).toBe('true');
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        expect(segment('List')).toHaveFocus();
        expect(selected('List')).toBe('true');
        await user.tab();
        expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('starts on the first enabled segment, and the arrows skip a disabled one', async () => {
        const user = userEvent.setup();
        render(<SegmentedControl label="Format" options={[{ ...OPTIONS[0], disabled: true }, OPTIONS[1], OPTIONS[2]]} />);
        expect(selected('Cards')).toBe('true');
        await user.tab();
        await user.keyboard('{ArrowLeft}');
        expect(selected('List')).toBe('true');
        await user.keyboard('{ArrowRight}');
        expect(selected('Cards')).toBe('true');
    });

    it('names an icon-only segment by its label, with no drawn text', () => {
        render(<SegmentedControl label="Format" options={OPTIONS.map((o) => ({ ...o, icon: o.icon ?? 'list', isIconOnly: true }))} />);
        const button = screen.getByRole('radio', { name: 'Cards' });
        expect(button.querySelector('.plus-segmented-control__text')).toBeNull();
        expect(button.querySelector('.plus-segmented-control__icon')).not.toBeNull();
    });

    it('ignores input while disabled', async () => {
        const user = userEvent.setup();
        render(<SegmentedControl label="Format" options={OPTIONS} disabled />);
        await user.click(screen.getByRole('radio', { name: 'Cards' }));
        expect(selected('Table')).toBe('true');
    });

    it('fits its container on request', () => {
        render(<SegmentedControl label="Format" options={OPTIONS} shouldFitContainer />);
        expect(screen.getByRole('radiogroup')).toHaveClass('plus-segmented-control--fit-container');
    });

    it('reads disabled on the control and on a segment, and calls onValueChange with the value', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(
            <>
                <SegmentedControl label="Off" options={[{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }]} disabled />
                <SegmentedControl label="Format" options={[OPTIONS[0], { ...OPTIONS[1], disabled: true }, OPTIONS[2]]} onValueChange={onChange} />
            </>,
        );
        await user.click(segment('Y'));
        await user.click(segment('Cards'));
        expect(selected('X')).toBe('true');
        expect(selected('Table')).toBe('true');
        await user.click(segment('List'));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith('list', expect.anything());
    });

    it('is disabled by a disabled Fieldset around it', async () => {
        const user = userEvent.setup();
        render(<Fieldset legend="View" disabled><SegmentedControl label="Format" options={OPTIONS} /></Fieldset>);
        await user.click(segment('Cards'));
        expect(selected('Table')).toBe('true');
    });

    it('is drawn and treated as disabled inside a native disabled fieldset', async () => {
        const user = userEvent.setup();
        render(<fieldset disabled><SegmentedControl label="Format" options={OPTIONS} /></fieldset>);
        await waitFor(() => expect(segment('Cards')).toBeDisabled());
        await user.click(segment('Cards'));
        expect(selected('Table')).toBe('true');
    });

    it('shares its name, value and segments with an agent, which can select one', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(
            <>
                <SegmentedControl label="Format" options={OPTIONS} onValueChange={onValueChange} />
                <SegmentedControl label="Off" options={[{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }]} disabled />
            </>,
        );
        const shared = (label) => agent.snapshot().find((item) => item.label === label);
        const set = (label, next) => agent.act({ steps: [{ ref: label, action: 'setValue', args: [next] }] });

        expect(shared('Format')).toMatchObject({ component: 'segmented-control', value: 'table' });
        expect(shared('Off')).toMatchObject({ value: 'x', disabled: true });
        await set('Format', 'list');
        expect(selected('List')).toBe('true');
        expect(onValueChange).toHaveBeenCalledWith('list', expect.objectContaining({ source: 'agent' }));
        await set('Off', 'y');
        expect(selected('X')).toBe('true');
    });
});
