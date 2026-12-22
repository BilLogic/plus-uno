import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import CheckboxGroup from './CheckboxGroup';
import Checkbox from '../Checkbox';
import Fieldset from '../Fieldset';

const tileOptions = [
    {
        value: 'math',
        label: 'Math',
        description: 'Algebra, geometry and number sense.',
        illustration: <svg data-testid="ill-math"><circle cx="10" cy="10" r="8" /></svg>,
    },
    {
        value: 'reading',
        label: 'Reading',
        description: 'Fluency and comprehension.',
        illustration: <svg data-testid="ill-reading"><rect width="16" height="16" /></svg>,
    },
    {
        value: 'science',
        label: 'Science',
        description: 'Inquiry and lab review.',
        illustration: <svg data-testid="ill-science"><polygon points="0,16 8,0 16,16" /></svg>,
    },
];

describe('CheckboxGroup', () => {
    it('renders a fieldset named by legend and passes value array in option order', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        const Controlled = () => {
            const [picked, setPicked] = useState(['math']);
            return (
                <CheckboxGroup
                    legend="Which subjects can you tutor?"
                    name="subjects"
                    options={tileOptions}
                    value={picked}
                    onValueChange={(next, details) => {
                        onValueChange(next, details);
                        setPicked(next);
                    }}
                />
            );
        };

        render(<Controlled />);

        const group = screen.getByRole('group', { name: 'Which subjects can you tutor?' });
        expect(group.tagName).toBe('FIELDSET');

        const math = within(group).getByRole('checkbox', { name: 'Math' });
        const reading = within(group).getByRole('checkbox', { name: 'Reading' });
        expect(math).toHaveAttribute('aria-checked', 'true');
        expect(reading).toHaveAttribute('aria-checked', 'false');

        await user.click(reading);
        expect(onValueChange).toHaveBeenLastCalledWith(['math', 'reading'], expect.objectContaining({ reason: 'item-press' }));
        expect(reading).toHaveAttribute('aria-checked', 'true');

        await user.click(math);
        expect(onValueChange).toHaveBeenLastCalledWith(['reading'], expect.objectContaining({ reason: 'item-press' }));
        expect(math).toHaveAttribute('aria-checked', 'false');
    });

    it('supports uncontrolled defaultValue, string options, and numeric values', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <>
                <CheckboxGroup
                    legend="Days available"
                    options={['Monday', 'Wednesday', 'Friday']}
                    defaultValue={['Wednesday']}
                    onValueChange={(next) => onValueChange(next)}
                />
                <CheckboxGroup
                    legend="Grades"
                    options={[{ value: 1, label: 'Grade 1' }, { value: 2, label: 'Grade 2' }, { value: 3, label: 'Grade 3' }]}
                    defaultValue={[3]}
                    onValueChange={(next) => onValueChange(next)}
                />
            </>
        );

        expect(screen.getByRole('checkbox', { name: 'Wednesday' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('checkbox', { name: 'Monday' })).toHaveAttribute('aria-checked', 'false');

        await user.click(screen.getByRole('checkbox', { name: 'Friday' }));
        expect(onValueChange).toHaveBeenLastCalledWith(['Wednesday', 'Friday']);

        // Clicking Grade 1 when Grade 3 is checked returns option order [1, 3] with numbers
        await user.click(screen.getByRole('checkbox', { name: 'Grade 1' }));
        expect(onValueChange).toHaveBeenLastCalledWith([1, 3]);
    });

    it('supports disabled options, required, invalid and the deprecated onChange', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <CheckboxGroup
                legend="Legacy group"
                options={[
                    { value: 'a', label: 'Alpha' },
                    { value: 'b', label: 'Beta', disabled: true },
                ]}
                required
                invalid
                onValueChange={onChange}
            />
        );

        expect(screen.getByRole('checkbox', { name: 'Beta' })).toHaveAttribute('data-disabled');
        expect(screen.getByRole('checkbox', { name: 'Alpha' })).toHaveAttribute('aria-invalid', 'true');

        await user.click(screen.getByRole('checkbox', { name: 'Alpha' }));
        expect(onChange).toHaveBeenLastCalledWith(['a'], expect.anything());
    });

    it('supports form submit, required blocking, reset, and disabled Fieldset', async () => {
        const user = userEvent.setup();

        const { container } = render(
            <form>
                <CheckboxGroup
                    name="topics"
                    legend="Topics"
                    options={['math', 'reading']}
                    defaultValue={['math']}
                    required
                />
                <Fieldset legend="Locked group" disabled>
                    <CheckboxGroup
                        name="locked"
                        legend="Locked choices"
                        options={['a', 'b']}
                        defaultValue={['a']}
                    />
                </Fieldset>
                <button type="reset">Reset</button>
            </form>
        );

        const form = container.querySelector('form');
        await waitFor(() => expect(form.checkValidity()).toBe(true));

        // Unchecking math makes required group invalid
        await user.click(screen.getByRole('checkbox', { name: 'math' }));
        expect(form.checkValidity()).toBe(false);

        await user.click(screen.getByRole('checkbox', { name: 'reading' }));
        expect(form.checkValidity()).toBe(true);

        const data = new FormData(form);
        expect(data.getAll('topics')).toEqual(['reading']);
        expect(data.getAll('locked')).toEqual([]);

        await user.click(screen.getByRole('button', { name: 'Reset' }));
        expect(screen.getByRole('checkbox', { name: 'math' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('checkbox', { name: 'reading' })).toHaveAttribute('aria-checked', 'false');
    });

    it('exposes group selection and actions via createAgent, and blocks disabled/readOnly', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();

        render(
            <>
                <CheckboxGroup
                    legend="Agent subjects"
                    options={tileOptions}
                    defaultValue={['math']}
                    onValueChange={onValueChange}
                />
                <CheckboxGroup
                    legend="Disabled subjects"
                    options={tileOptions}
                    defaultValue={['math']}
                    disabled
                />
                <CheckboxGroup
                    legend="ReadOnly subjects"
                    options={tileOptions}
                    defaultValue={['math']}
                    readOnly
                />
            </>
        );

        const snap = agent.snapshot();
        const active = snap.find((c) => c.label === 'Agent subjects');
        expect(active).toMatchObject({ component: 'checkbox', label: 'Agent subjects', value: ['math'] });

        await agent.act({ steps: [{ ref: 'Agent subjects', action: 'setValue', args: [['reading', 'science']] }] });
        expect(onValueChange).toHaveBeenCalledWith(['reading', 'science'], expect.objectContaining({ source: 'agent' }));

        await agent.act({ steps: [{ ref: 'Disabled subjects', action: 'setValue', args: [['reading']] }] });
        const disabledGroup = screen.getByRole('group', { name: 'Disabled subjects' });
        expect(within(disabledGroup).getByRole('checkbox', { name: 'Math' })).toHaveAttribute('aria-checked', 'true');

        await agent.act({ steps: [{ ref: 'ReadOnly subjects', action: 'setValue', args: [['reading']] }] });
        const readOnlyGroup = screen.getByRole('group', { name: 'ReadOnly subjects' });
        expect(within(readOnlyGroup).getByRole('checkbox', { name: 'Math' })).toHaveAttribute('aria-checked', 'true');
    });

    it('announces a single group error even when options have descriptions', () => {
        render(
            <CheckboxGroup
                legend="Which subjects can you tutor?"
                appearance="tile"
                options={tileOptions}
                defaultValue={['math']}
                required
                error="Select at least two subjects."
            />
        );

        const group = screen.getByRole('group', { name: /Which subjects can you tutor\?/ });
        const alerts = screen.getAllByRole('alert');
        expect(alerts).toHaveLength(1);
        expect(alerts[0]).toHaveTextContent('Select at least two subjects.');
        expect(group).toHaveAttribute('aria-describedby', alerts[0].id);

        const reading = within(group).getByRole('checkbox', { name: 'Reading' });
        const math = within(group).getByRole('checkbox', { name: 'Math' });
        expect(reading).toHaveAttribute('aria-invalid', 'true');
        expect(reading).toHaveAccessibleDescription('Fluency and comprehension.');
        expect(math).toHaveAccessibleDescription('Algebra, geometry and number sense.');
    });

    it('keeps checkbox semantics, decorative illustration, and top-to-bottom order in tile appearance', async () => {
        const user = userEvent.setup();
        render(
            <CheckboxGroup
                legend="Choose your focus areas"
                appearance="tile"
                options={tileOptions}
            />
        );

        const math = screen.getByRole('checkbox', { name: 'Math' });
        expect(math).toHaveAccessibleDescription('Algebra, geometry and number sense.');

        const illWrapper = screen.getByTestId('ill-math').parentElement;
        expect(illWrapper).toHaveAttribute('aria-hidden', 'true');

        // DOM order inside tile: illustration before label before description.
        const label = screen.getByText('Math').closest('label');
        const desc = screen.getByText('Algebra, geometry and number sense.');
        expect(illWrapper.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(label.compareDocumentPosition(desc) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        // Keyboard Space toggles the tile's checkbox.
        math.focus();
        await user.keyboard(' ');
        expect(math).toHaveAttribute('aria-checked', 'true');

        // Clicking the tile container (outside label/checkbox) also toggles it.
        const readingTile = screen.getByTestId('ill-reading').closest('.plus-choice-tile');
        await user.click(readingTile);
        expect(screen.getByRole('checkbox', { name: 'Reading' })).toHaveAttribute('aria-checked', 'true');
    });

    it('renders illustration only when appearance is tile', () => {
        const { rerender } = render(
            <Checkbox
                name="solo"
                label="Math"
                appearance="plain"
                illustration={<svg data-testid="solo-ill" />}
            />
        );
        expect(screen.queryByTestId('solo-ill')).toBeNull();

        rerender(
            <Checkbox
                name="solo"
                label="Math"
                appearance="card"
                illustration={<svg data-testid="solo-ill" />}
            />
        );
        expect(screen.queryByTestId('solo-ill')).toBeNull();

        rerender(
            <Checkbox
                name="solo"
                label="Math"
                appearance="tile"
                illustration={<svg data-testid="solo-ill" />}
            />
        );
        expect(screen.getByTestId('solo-ill').parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('respects readOnly and disabled across options', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        const { rerender } = render(
            <CheckboxGroup
                legend="Subjects"
                appearance="tile"
                options={tileOptions}
                defaultValue={['math']}
                readOnly
                onValueChange={onValueChange}
            />
        );

        await user.click(screen.getByRole('checkbox', { name: 'Reading' }));
        expect(onValueChange).not.toHaveBeenCalled();
        expect(screen.getByRole('checkbox', { name: 'Reading' })).toHaveAttribute('aria-checked', 'false');

        rerender(
            <CheckboxGroup
                legend="Subjects"
                appearance="tile"
                options={tileOptions}
                defaultValue={['math']}
                disabled
                onValueChange={onValueChange}
            />
        );
        expect(screen.getAllByRole('checkbox').every((cb) => cb.hasAttribute('data-disabled'))).toBe(true);
    });

    it('matches a plain CheckboxGroup in role, aria-checked, Tab/Space keyboard interaction, and form submission', async () => {
        const user = userEvent.setup();
        const onPlainChange = vi.fn();
        const onSoftChange = vi.fn();

        const { container } = render(
            <form>
                <CheckboxGroup
                    name="plainSubjects"
                    legend="Plain subjects"
                    appearance="plain"
                    options={tileOptions}
                    defaultValue={['math']}
                    onValueChange={onPlainChange}
                />
                <CheckboxGroup
                    name="softSubjects"
                    legend="Soft subjects"
                    appearance="soft"
                    options={tileOptions}
                    defaultValue={['math']}
                    onValueChange={onSoftChange}
                />
            </form>
        );

        const plainGroup = screen.getByRole('group', { name: 'Plain subjects' });
        const softGroup = screen.getByRole('group', { name: 'Soft subjects' });
        const snapshot = (group) =>
            within(group)
                .getAllByRole('checkbox')
                .map((cb) => ({ role: cb.getAttribute('role'), checked: cb.getAttribute('aria-checked') }));

        expect(snapshot(softGroup)).toEqual(snapshot(plainGroup));
        expect(screen.queryByTestId('ill-math')).toBeNull();

        // Tab moves between checkboxes and Space toggles selection identically in plain and soft groups.
        within(plainGroup).getByRole('checkbox', { name: 'Math' }).focus();
        await user.tab();
        await user.keyboard(' ');

        within(softGroup).getByRole('checkbox', { name: 'Math' }).focus();
        await user.tab();
        await user.keyboard(' ');

        expect(snapshot(softGroup)).toEqual(snapshot(plainGroup));
        expect(onSoftChange).toHaveBeenLastCalledWith(['math', 'reading'], expect.anything());
        expect(onSoftChange.mock.calls.map(([next]) => next)).toEqual(onPlainChange.mock.calls.map(([next]) => next));

        // Clicking the soft row's description toggles its checkbox, matching clicking the plain option.
        await user.click(within(plainGroup).getByRole('checkbox', { name: 'Science' }));
        await user.click(within(softGroup).getByText('Inquiry and lab review.'));

        expect(snapshot(softGroup)).toEqual(snapshot(plainGroup));
        expect(onSoftChange).toHaveBeenLastCalledWith(['math', 'reading', 'science'], expect.anything());

        const formData = new FormData(container.querySelector('form'));
        expect(formData.getAll('softSubjects')).toEqual(formData.getAll('plainSubjects'));
    });

    it('ignores row surface clicks when disabled or read-only', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();

        render(
            <>
                <CheckboxGroup
                    name="disabledSubjects"
                    legend="Disabled subjects"
                    appearance="soft"
                    options={tileOptions}
                    defaultValue={['math']}
                    disabled
                    onValueChange={onValueChange}
                />
                <CheckboxGroup
                    name="readOnlySubjects"
                    legend="Read-only subjects"
                    appearance="soft"
                    options={tileOptions}
                    defaultValue={['math']}
                    readOnly
                    onValueChange={onValueChange}
                />
            </>
        );

        const disabledGroup = screen.getByRole('group', { name: 'Disabled subjects' });
        const readOnlyGroup = screen.getByRole('group', { name: 'Read-only subjects' });

        await user.click(within(disabledGroup).getByText('Fluency and comprehension.'));
        await user.click(within(readOnlyGroup).getByText('Fluency and comprehension.'));

        expect(within(disabledGroup).getByRole('checkbox', { name: 'Reading' })).toHaveAttribute('aria-checked', 'false');
        expect(within(readOnlyGroup).getByRole('checkbox', { name: 'Reading' })).toHaveAttribute('aria-checked', 'false');
        expect(onValueChange).not.toHaveBeenCalled();
    });
});

describe('CheckboxGroup reveal', () => {
    it('follows the answer, a form reset included', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <form>
                <CheckboxGroup
                    name="pick"
                    legend="Pick"
                    defaultValue={['a']}
                    options={[
                        { value: 'a', label: 'Option A', reveal: <p>More on A</p> },
                        { value: 'b', label: 'Option B', reveal: <p>More on B</p> },
                    ]}
                />
            </form>,
        );
        await user.click(screen.getByRole('checkbox', { name: 'Option B' }));
        expect(screen.getByText('More on B')).toBeInTheDocument();
        act(() => container.querySelector('form').reset());
        await waitFor(() => expect(screen.queryByText('More on B')).toBeNull());
        expect(screen.getByText('More on A')).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: 'Option A' })).toHaveAttribute('aria-checked', 'true');
    });
});
