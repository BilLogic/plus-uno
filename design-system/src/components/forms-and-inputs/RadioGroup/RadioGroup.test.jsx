import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import RadioGroup from './RadioGroup';
import Radio from '../Radio';
import Fieldset from '../Fieldset';

const tileOptions = [
    {
        value: 'one-on-one',
        label: 'One-on-one',
        description: 'Tutor one student through a focused goal.',
        illustration: <svg data-testid="ill-one"><circle cx="10" cy="10" r="8" /></svg>,
    },
    {
        value: 'small-group',
        label: 'Small group',
        description: 'Guide two to four students together.',
        illustration: <svg data-testid="ill-group"><rect width="16" height="16" /></svg>,
    },
    {
        value: 'drop-in',
        label: 'Drop-in help',
        description: 'Answer quick homework questions.',
        illustration: <svg data-testid="ill-drop"><polygon points="0,16 8,0 16,16" /></svg>,
    },
];

describe('RadioGroup', () => {
    it('supports numeric values, null unanswered value, onValueChange, and the deprecated onChange', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        const onLegacyChange = vi.fn();

        render(
            <>
                <RadioGroup
                    legend="Scale"
                    options={[{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]}
                    value={null}
                    onValueChange={onValueChange}
                />
                <RadioGroup
                    legend="Legacy"
                    options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }]}
                    required
                    invalid
                    onValueChange={onLegacyChange}
                />
            </>
        );

        expect(screen.getByRole('radio', { name: 'One' })).toHaveAttribute('aria-checked', 'false');
        await user.click(screen.getByRole('radio', { name: 'Two' }));
        expect(onValueChange).toHaveBeenCalledWith(2, expect.objectContaining({ reason: 'item-press' }));

        expect(screen.getByRole('radio', { name: 'B' })).toHaveAttribute('data-disabled');
        expect(screen.getByRole('radio', { name: 'A' })).toHaveAttribute('aria-invalid', 'true');
        await user.click(screen.getByRole('radio', { name: 'A' }));
        expect(onLegacyChange).toHaveBeenCalledWith('a', expect.anything());
    });

    it('supports form submit, required blocking, reset, readOnly arrow keys, and disabled Fieldset', async () => {
        const user = userEvent.setup();

        const { container } = render(
            <form>
                <RadioGroup
                    name="speed"
                    legend="Speed"
                    options={['standard', 'express']}
                    required
                />
                <RadioGroup
                    name="locked"
                    legend="Locked"
                    options={['free', 'pro']}
                    defaultValue="free"
                    readOnly
                />
                <Fieldset legend="Disabled fieldset" disabled>
                    <RadioGroup
                        name="inFieldset"
                        legend="In fieldset"
                        options={['x', 'y']}
                        defaultValue="x"
                    />
                </Fieldset>
                <button type="reset">Reset</button>
            </form>
        );

        const form = container.querySelector('form');
        expect(form.checkValidity()).toBe(false);

        await user.click(screen.getByRole('radio', { name: 'express' }));
        expect(form.checkValidity()).toBe(true);

        // readOnly: arrow key moves focus without changing checked value
        const free = screen.getByRole('radio', { name: 'free' });
        const pro = screen.getByRole('radio', { name: 'pro' });
        free.focus();
        await user.keyboard('{ArrowDown}');
        expect(document.activeElement).toBe(pro);
        expect(free).toHaveAttribute('aria-checked', 'true');
        expect(pro).toHaveAttribute('aria-checked', 'false');

        const data = new FormData(form);
        expect(data.get('speed')).toBe('express');
        expect(data.get('locked')).toBe('free');
        expect(data.get('inFieldset')).toBeNull();

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(screen.getByRole('radio', { name: 'express' })).toHaveAttribute('aria-checked', 'false');
    });

    it('exposes selection and actions via createAgent, and blocks disabled/readOnly', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();

        render(
            <>
                <RadioGroup
                    legend="Agent format"
                    options={tileOptions}
                    defaultValue="one-on-one"
                    onValueChange={onValueChange}
                />
                <RadioGroup
                    legend="Disabled format"
                    options={tileOptions}
                    defaultValue="one-on-one"
                    disabled
                />
                <RadioGroup
                    legend="ReadOnly format"
                    options={tileOptions}
                    defaultValue="one-on-one"
                    readOnly
                />
            </>
        );

        const snap = agent.snapshot();
        expect(snap.find((c) => c.label === 'Agent format')).toMatchObject({
            component: 'radio',
            label: 'Agent format',
            value: 'one-on-one',
        });

        await agent.act({ steps: [{ ref: 'Agent format', action: 'setValue', args: ['small-group'] }] });
        expect(onValueChange).toHaveBeenCalledWith('small-group', expect.objectContaining({ source: 'agent' }));

        await agent.act({ steps: [{ ref: 'Disabled format', action: 'setValue', args: ['small-group'] }] });
        const disabledGroup = screen.getByRole('radiogroup', { name: 'Disabled format' });
        expect(within(disabledGroup).getByRole('radio', { name: 'One-on-one' })).toHaveAttribute('aria-checked', 'true');

        await agent.act({ steps: [{ ref: 'ReadOnly format', action: 'setValue', args: ['small-group'] }] });
        const readOnlyGroup = screen.getByRole('radiogroup', { name: 'ReadOnly format' });
        expect(within(readOnlyGroup).getByRole('radio', { name: 'One-on-one' })).toHaveAttribute('aria-checked', 'true');
    });
});

describe('RadioGroup tiles', () => {
    it('moves focus and selects across tiles with arrow keys and announces the selected tile', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <RadioGroup
                legend="How would you like to tutor?"
                appearance="tile"
                orientation="inline"
                options={tileOptions}
                defaultValue="one-on-one"
                onValueChange={onValueChange}
            />
        );

        const group = screen.getByRole('radiogroup', { name: 'How would you like to tutor?' });
        const first = within(group).getByRole('radio', { name: 'One-on-one' });
        const second = within(group).getByRole('radio', { name: 'Small group' });
        const third = within(group).getByRole('radio', { name: 'Drop-in help' });

        expect(first).toHaveAttribute('aria-checked', 'true');
        expect(first).toHaveAccessibleDescription('Tutor one student through a focused goal.');
        expect(second).toHaveAttribute('aria-checked', 'false');

        first.focus();
        expect(document.activeElement).toBe(first);

        await user.keyboard('{ArrowRight}');
        expect(document.activeElement).toBe(second);
        expect(second).toHaveAttribute('aria-checked', 'true');
        expect(first).toHaveAttribute('aria-checked', 'false');
        expect(onValueChange).toHaveBeenLastCalledWith('small-group', expect.objectContaining({ reason: 'list-navigation' }));

        await user.keyboard('{ArrowDown}');
        expect(document.activeElement).toBe(third);
        expect(third).toHaveAttribute('aria-checked', 'true');
        expect(onValueChange).toHaveBeenLastCalledWith('drop-in', expect.objectContaining({ reason: 'list-navigation' }));
    });

    it('marks the illustration decorative, orders illustration before label and description, and omits illustration off tile', async () => {
        const user = userEvent.setup();

        const { rerender } = render(
            <RadioGroup
                legend="How would you like to tutor?"
                appearance="tile"
                options={tileOptions}
            />
        );

        const illWrapper = screen.getByTestId('ill-one').parentElement;
        expect(illWrapper).toHaveAttribute('aria-hidden', 'true');

        const label = screen.getByText('One-on-one').closest('label');
        const desc = screen.getByText('Tutor one student through a focused goal.');
        expect(illWrapper.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(label.compareDocumentPosition(desc) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        // Clicking the tile surface selects the radio.
        const secondTile = screen.getByTestId('ill-group').closest('.plus-choice-tile');
        await user.click(secondTile);
        expect(screen.getByRole('radio', { name: 'Small group' })).toHaveAttribute('aria-checked', 'true');

        // Plain and card appearances ignore `illustration`.
        rerender(
            <RadioGroup
                legend="How would you like to tutor?"
                appearance="card"
                options={tileOptions}
            />
        );
        expect(screen.queryByTestId('ill-one')).toBeNull();

        rerender(
            <Radio
                name="solo"
                value="a"
                label="One-on-one"
                appearance="plain"
                illustration={<svg data-testid="solo-radio-ill" />}
            />
        );
        expect(screen.queryByTestId('solo-radio-ill')).toBeNull();
    });

    it('announces a single error on a tile group with descriptions', () => {
        render(
            <RadioGroup
                legend="How would you like to tutor?"
                appearance="tile"
                options={tileOptions}
                required
                error="Choose a tutoring format."
            />
        );

        const alerts = screen.getAllByRole('alert');
        expect(alerts).toHaveLength(1);
        expect(alerts[0]).toHaveTextContent('Choose a tutoring format.');
    });
});

describe('RadioGroup soft appearance', () => {
    it('matches a plain RadioGroup in role, aria-checked, keyboard navigation, and form submission', async () => {
        const user = userEvent.setup();
        const onPlainChange = vi.fn();
        const onSoftChange = vi.fn();

        const { container } = render(
            <form>
                <RadioGroup
                    name="plainFormat"
                    legend="Plain format"
                    appearance="plain"
                    options={tileOptions}
                    defaultValue="one-on-one"
                    onValueChange={onPlainChange}
                />
                <RadioGroup
                    name="softFormat"
                    legend="Soft format"
                    appearance="soft"
                    options={tileOptions}
                    defaultValue="one-on-one"
                    onValueChange={onSoftChange}
                />
            </form>
        );

        const plainGroup = screen.getByRole('radiogroup', { name: 'Plain format' });
        const softGroup = screen.getByRole('radiogroup', { name: 'Soft format' });
        const snapshot = (group) =>
            within(group)
                .getAllByRole('radio')
                .map((r) => ({ role: r.getAttribute('role'), checked: r.getAttribute('aria-checked') }));

        expect(snapshot(softGroup)).toEqual(snapshot(plainGroup));
        expect(screen.queryByTestId('ill-one')).toBeNull();

        // Arrow keys move focus and selection identically across plain and soft groups.
        within(plainGroup).getByRole('radio', { name: 'One-on-one' }).focus();
        await user.keyboard('{ArrowDown}');
        within(softGroup).getByRole('radio', { name: 'One-on-one' }).focus();
        await user.keyboard('{ArrowDown}');

        expect(snapshot(softGroup)).toEqual(snapshot(plainGroup));
        expect(onSoftChange).toHaveBeenLastCalledWith('small-group', expect.anything());
        expect(onSoftChange.mock.calls.map(([next]) => next)).toEqual(onPlainChange.mock.calls.map(([next]) => next));

        // Clicking a soft row's description activates its radio, matching clicking the plain option.
        await user.click(within(plainGroup).getByRole('radio', { name: 'Drop-in help' }));
        await user.click(within(softGroup).getByText('Answer quick homework questions.'));

        expect(snapshot(softGroup)).toEqual(snapshot(plainGroup));
        expect(onSoftChange).toHaveBeenLastCalledWith('drop-in', expect.anything());

        const formData = new FormData(container.querySelector('form'));
        expect(formData.get('softFormat')).toBe(formData.get('plainFormat'));
    });

    it('ignores row surface clicks when disabled or read-only', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <>
                <RadioGroup
                    name="disabledFormat"
                    legend="Disabled format"
                    appearance="soft"
                    options={tileOptions}
                    defaultValue="one-on-one"
                    disabled
                    onValueChange={onValueChange}
                />
                <RadioGroup
                    name="readOnlyFormat"
                    legend="Read-only format"
                    appearance="soft"
                    options={tileOptions}
                    defaultValue="one-on-one"
                    readOnly
                    onValueChange={onValueChange}
                />
            </>
        );

        const disabledGroup = screen.getByRole('radiogroup', { name: 'Disabled format' });
        const readOnlyGroup = screen.getByRole('radiogroup', { name: 'Read-only format' });

        await user.click(within(disabledGroup).getByText('Guide two to four students together.'));
        await user.click(within(readOnlyGroup).getByText('Guide two to four students together.'));

        expect(within(disabledGroup).getByRole('radio', { name: 'One-on-one' })).toHaveAttribute('aria-checked', 'true');
        expect(within(disabledGroup).getByRole('radio', { name: 'Small group' })).toHaveAttribute('aria-checked', 'false');
        expect(within(readOnlyGroup).getByRole('radio', { name: 'One-on-one' })).toHaveAttribute('aria-checked', 'true');
        expect(within(readOnlyGroup).getByRole('radio', { name: 'Small group' })).toHaveAttribute('aria-checked', 'false');
        expect(onValueChange).not.toHaveBeenCalled();
    });
});

describe('RadioGroup reveal', () => {
    it('follows the answer, a form reset included', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <form>
                <RadioGroup
                    name="pick"
                    legend="Pick"
                    defaultValue={'a'}
                    options={[
                        { value: 'a', label: 'Option A', reveal: <p>More on A</p> },
                        { value: 'b', label: 'Option B', reveal: <p>More on B</p> },
                    ]}
                />
            </form>,
        );
        await user.click(screen.getByRole('radio', { name: 'Option B' }));
        expect(screen.getByText('More on B')).toBeInTheDocument();
        act(() => container.querySelector('form').reset());
        await waitFor(() => expect(screen.queryByText('More on B')).toBeNull());
        expect(screen.getByText('More on A')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Option A' })).toHaveAttribute('aria-checked', 'true');
    });
});
