import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import CheckboxGroup from './CheckboxGroup';
import { groupArgTypes } from '@/lib/propGroups.js';
import { LONG_SENTENCE, LONG_TOPIC, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { SKILL_QUESTION, SKILL_TILES } from '@/storybook-docs/lib/tile-art.jsx';

export default {
    title: 'Components/Forms and inputs/Checkbox/Checkbox group',
    component: CheckboxGroup,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'One question and its checkbox answers, any number of which may be chosen: a Fieldset of Checkboxes, stacked, inline or as 224px pictured choice tiles, with one group error.',
            },
        },
    },
    argTypes: groupArgTypes(CheckboxGroup, {
        onValueChange: { table: { disable: true } },
        style: { table: { disable: true } },
        options: { table: { disable: true, category: 'Development' } },
        value: { table: { disable: true, category: 'Development' } },
        defaultValue: { table: { disable: true, category: 'Development' } },
        legend: { control: 'text', table: { category: 'Content' } },
        orientation: {
            control: 'select',
            options: ['stacked', 'inline'],
            table: { category: 'Design' },
        },
        appearance: {
            control: 'select',
            options: ['plain', 'card', 'soft', 'tile'],
            table: { category: 'Design' },
        },
        error: { control: 'text', table: { category: 'Behavior' } },
        required: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        readOnly: { control: 'boolean', table: { category: 'Behavior' } },
        invalid: { control: 'boolean', table: { category: 'State' } },
    }),
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: 'var(--content-max-width-reading)' };

const subjects = [
    { value: 'math', label: 'Math' },
    { value: 'reading', label: 'Reading' },
    { value: 'science', label: 'Science' },
];

const described = [
    { value: 'email', label: 'Email summary', description: 'Sent after each completed session.' },
    { value: 'sms', label: 'Text reminder', description: 'Sent an hour before a session starts.' },
    { value: 'calendar', label: 'Calendar invite', description: 'Added when a session is scheduled.' },
];

const tileChoices = [
    {
        value: 'mastering-content',
        label: 'Mastering content',
        description: 'Build concept fluency step by step.',
    },
    {
        value: 'advocacy',
        label: 'Student advocacy',
        description: 'Coach students to ask for what they need.',
    },
    {
        value: 'technology',
        label: 'Session tools',
        description: 'Practice whiteboards and shared notes.',
    },
];

export const Overview = () => {
    const [picked, setPicked] = useState(['math']);
    return (
        <div style={stack}>
            <CheckboxGroup
                id="cbg-overview"
                name="cbg-overview"
                legend="Which subjects can you tutor?"
                options={subjects}
                value={picked}
                onValueChange={setPicked}
            />
            <p className="body-default" style={{ margin: 0 }} data-testid="cbg-overview-value">
                Picked: {picked.join(', ') || 'none'}
            </p>
        </div>
    );
};
Overview.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: 'Which subjects can you tutor?' });
    await expect(group.tagName).toBe('FIELDSET');

    const boxes = within(group).getAllByRole('checkbox');
    await expect(boxes).toHaveLength(3);
    await expect(canvas.getByRole('checkbox', { name: 'Math' })).toHaveAttribute('aria-checked', 'true');
    await expect(canvas.getByRole('checkbox', { name: 'Reading' })).toHaveAttribute('aria-checked', 'false');

    await userEvent.click(canvas.getByRole('checkbox', { name: 'Reading' }));
    await expect(canvas.getByTestId('cbg-overview-value').textContent).toBe('Picked: math, reading');
};

export const Orientation = () => (
    <div style={stack}>
        <CheckboxGroup name="cbg-stacked" legend="Stacked" options={subjects} defaultValue={['math']} />
        <CheckboxGroup name="cbg-inline" legend="Inline" orientation="inline" options={subjects} defaultValue={['math']} />
    </div>
);
Orientation.play = async ({ canvasElement }) => {
    const inline = within(canvasElement).getByRole('group', { name: 'Inline' });
    const options = inline.querySelector('.plus-checkbox-group-options');
    const gap = px(getComputedStyle(options).columnGap);
    // Side-by-side choices sit twice the gap between a box and its label.
    await expect(gap).toBe(tokenLength(canvasElement, '--inline-xl'));
    await expect(gap).toBe(tokenLength(canvasElement, '--inline-md') * 2);
};

export const Descriptions = () => (
    <div style={stack}>
        <CheckboxGroup name="cbg-desc-plain" legend="Notifications (plain)" options={described} />
        <CheckboxGroup
            name="cbg-desc-card"
            legend="Notifications (card)"
            appearance="card"
            options={described}
            defaultValue={['sms']}
        />
    </div>
);
Descriptions.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const plain = canvas.getByRole('group', { name: 'Notifications (plain)' });
    const email = within(plain).getByRole('checkbox', { name: 'Email summary' });
    await expect(email).toHaveAccessibleDescription('Sent after each completed session.');

    const card = canvas.getByRole('group', { name: 'Notifications (card)' });
    await expect(card.querySelectorAll('.plus-choice-card')).toHaveLength(3);
};

const tipped = [
    { value: 'behavior', label: 'Behavioral concern', tooltip: 'A concern about the student\'s behavior' },
    { value: 'wellbeing', label: 'Well-being concern', tooltip: 'A concern about the student\'s well-being' },
    { value: 'none', label: 'No' },
];

/** An option's `tooltip` belongs to its checkbox: focus opens it and describes the checkbox, and it opens over the label, which hovering also opens. */
export const OptionTooltip = () => (
    <CheckboxGroup name="cbg-tooltip" legend="Anything your supervisor should know?" orientation="inline" options={tipped} />
);
OptionTooltip.play = async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const box = within(canvasElement).getByRole('checkbox', { name: 'Behavioral concern' });
    await userEvent.tab();
    await expect(box).toHaveFocus();
    await waitFor(() => expect(doc.querySelector('[role="tooltip"]')).toHaveTextContent('A concern about the student\'s behavior'));
    await expect(box).toHaveAccessibleDescription('A concern about the student\'s behavior');
    const tip = doc.querySelector('[role="tooltip"]').getBoundingClientRect();
    const label = within(canvasElement).getByText('Behavioral concern', { selector: 'label' }).getBoundingClientRect();
    // It opens at the label, as it did when the tip wrapped the label's text: across the label's
    // middle (the screen's edge may shift it along), above it or, with no room there, below.
    const middle = (label.left + label.right) / 2;
    await expect(tip.left).toBeLessThanOrEqual(middle);
    await expect(tip.right).toBeGreaterThanOrEqual(middle);
    await expect(tip.bottom <= label.top || tip.top >= label.bottom, 'the tip leaves the label readable').toBe(true);
    await userEvent.tab({ shift: true });
};

export const Reveal = () => (
    <div style={stack}>
        <CheckboxGroup
            name="cbg-reveal"
            legend="What changed about the session?"
            options={[
                { value: 'late', label: 'Started late' },
                {
                    value: 'other',
                    label: 'Something else',
                    reveal: <p className="body-default" style={{ margin: 0 }} data-testid="cbg-reveal-content">Add a short note below.</p>,
                },
            ]}
        />
    </div>
);
Reveal.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByTestId('cbg-reveal-content')).toBeNull();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Something else' }));
    await expect(canvas.getByTestId('cbg-reveal-content')).toBeTruthy();
};

/** Pictured 224px tiles laid out inline and wrapping, with a Checkbox at each tile's top end. */
export const Soft = () => {
    const [picked, setPicked] = useState(['email']);
    return (
        <div style={stack}>
            <CheckboxGroup
                id="cbg-soft"
                name="cbg-soft"
                legend="Which reminders would you like?"
                appearance="soft"
                options={described}
                value={picked}
                onValueChange={setPicked}
            />
        </div>
    );
};
Soft.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: 'Which reminders would you like?' });
    const rows = [...group.querySelectorAll('.plus-choice-soft')];
    await expect(rows).toHaveLength(3);

    const firstBox = within(rows[0]).getByRole('checkbox', { name: 'Email summary' });
    const secondBox = within(rows[1]).getByRole('checkbox', { name: 'Text reminder' });
    await expect(getComputedStyle(firstBox).opacity).toBe('0');
    await expect(getComputedStyle(secondBox).opacity).toBe('0');

    // Rest state on unselected row.
    rows[0].style.transition = 'none';
    rows[1].style.transition = 'none';
    await expect(withForcedPseudo(canvasElement, ':hover', () => getComputedStyle(rows[1]).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
    await expect(getComputedStyle(rows[1]).borderTopColor).toBe('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(rows[1].querySelector('.plus-choice-soft-check')).opacity).toBe('0');

    // Unselected hover and pressed states.
    const restHover = withForcedPseudo(rows[1], ':hover', () => getComputedStyle(rows[1]).backgroundColor);
    await expect(restHover).toBe(tokenColor(canvasElement, '--ds-background-neutral-hovered'));
    const restPressed = withForcedPseudo(rows[1], ':active', () => getComputedStyle(rows[1]).backgroundColor);
    await expect(restPressed).toBe(tokenColor(canvasElement, '--ds-background-neutral-pressed'));

    // Selected state: fill, 1px border, trailing check.
    await expect(withForcedPseudo(canvasElement, ':hover', () => getComputedStyle(rows[0]).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    await expect(px(getComputedStyle(rows[0]).borderTopWidth)).toBe(1);
    await expect(getComputedStyle(rows[0]).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
    const check = rows[0].querySelector('.plus-choice-soft-check');
    await expect(check).toHaveAttribute('aria-hidden', 'true');
    await expect(getComputedStyle(check).opacity).toBe('1');
    await expect(px(getComputedStyle(check).fontSize)).toBe(16);
    await expect(getComputedStyle(check).color).toBe(tokenColor(canvasElement, '--ds-icon-selected'));

    // Selected hover and pressed states.
    const selectedHover = withForcedPseudo(rows[0], ':hover', () => ({
        backgroundColor: getComputedStyle(rows[0]).backgroundColor,
        borderTopColor: getComputedStyle(rows[0]).borderTopColor,
    }));
    await expect(selectedHover.backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-hovered'));
    await expect(selectedHover.borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));

    const selectedPressed = withForcedPseudo(rows[0], ':active', () => getComputedStyle(rows[0]).backgroundColor);
    await expect(selectedPressed).toBe(tokenColor(canvasElement, '--ds-background-selected-pressed'));

    // Focus ring on the soft row and Space toggle parity.
    secondBox.focus({ focusVisible: true });
    await waitFor(() => expect(getComputedStyle(rows[1]).outlineStyle).toBe('solid'));
    await expect(px(getComputedStyle(rows[1]).outlineWidth)).toBe(2);
    await expect(px(getComputedStyle(rows[1]).outlineOffset)).toBe(2);
    await expect(getComputedStyle(rows[1]).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));

    await userEvent.keyboard(' ');
    await expect(secondBox).toHaveAttribute('aria-checked', 'true');
    secondBox.blur();
};

export const Tiles = () => {
    const [picked, setPicked] = useState(['trust']);
    return (
        <CheckboxGroup
            name="cbg-tiles"
            legend={SKILL_QUESTION}
            appearance="tile"
            orientation="inline"
            options={SKILL_TILES}
            value={picked}
            onValueChange={setPicked}
        />
    );
};
Tiles.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: SKILL_QUESTION });
    const tiles = [...group.querySelectorAll('.plus-choice-tile')];
    await expect(tiles).toHaveLength(3);
    await expect(px(getComputedStyle(tiles[0]).width)).toBe(224);

    // Pick many: visible checkbox at the top end of the tile.
    const firstBox = within(tiles[0]).getByRole('checkbox', { name: 'Building trust' });
    const tileRect = tiles[0].getBoundingClientRect();
    const boxRect = firstBox.getBoundingClientRect();
    await expect(boxRect.width).toBeGreaterThan(0);
    await expect(boxRect.right).toBeGreaterThan(tileRect.left + tileRect.width / 2);
    await expect(boxRect.top - tileRect.top).toBeLessThan(32);

    // Clicking a second tile adds it to the selection.
    await userEvent.click(tiles[1]);
    await expect(within(tiles[1]).getByRole('checkbox', { name: 'Growth mindset' })).toHaveAttribute('aria-checked', 'true');
};

export const Unselected = {
    render: () => <CheckboxGroup name="cbg-ex-off" legend="Subjects" options={subjects} />,
    play: async ({ canvasElement }) => {
        const boxes = within(canvasElement).getAllByRole('checkbox');
        await expect(boxes.every((b) => b.getAttribute('aria-checked') === 'false')).toBe(true);
    },
};

export const Selected = {
    render: () => <CheckboxGroup name="cbg-ex-on" legend="Subjects" options={subjects} defaultValue={['math', 'science']} />,
    play: async ({ canvasElement }) => {
        const math = within(canvasElement).getByRole('checkbox', { name: 'Math' });
        await expect(math).toHaveAttribute('aria-checked', 'true');
        await expect(getComputedStyle(math).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-bold'));
    },
};

export const Required = {
    render: () => <CheckboxGroup name="cbg-ex-req" legend="Subjects" options={subjects} required labelMarker="required" />,
    play: async ({ canvasElement }) => {
        const group = within(canvasElement).getByRole('group', { name: 'Subjects (required)' });
        await expect(group.tagName).toBe('FIELDSET');
    },
};

export const Invalid = {
    render: () => (
        <CheckboxGroup
            name="cbg-ex-invalid"
            legend="Subjects"
            options={subjects}
            required
            error="Select at least one subject."
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const alert = canvas.getByRole('alert');
        await expect(alert.textContent).toBe('Select at least one subject.');
        const boxes = canvas.getAllByRole('checkbox');
        await expect(boxes.every((b) => b.getAttribute('aria-invalid') === 'true')).toBe(true);
    },
};

export const ReadOnly = {
    render: () => <CheckboxGroup name="cbg-ex-ro" legend="Subjects" options={subjects} defaultValue={['math']} readOnly />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const reading = canvas.getByRole('checkbox', { name: 'Reading' });
        await expect(reading).toHaveAttribute('aria-readonly', 'true');
        await userEvent.click(reading);
        await expect(reading).toHaveAttribute('aria-checked', 'false');
    },
};

export const Disabled = {
    render: () => <CheckboxGroup name="cbg-ex-dis" legend="Subjects" options={subjects} defaultValue={['math']} disabled />,
    play: async ({ canvasElement }) => {
        const boxes = within(canvasElement).getAllByRole('checkbox');
        await expect(boxes.every((b) => b.hasAttribute('data-disabled'))).toBe(true);
    },
};

/** Tile state matrix: rest, hovered, selected, focused (ring outside), disabled, invalid, read-only. */
export const TileRest = {
    render: () => <CheckboxGroup name="cbg-tile-rest" legend="Focus areas" appearance="tile" options={tileChoices.slice(0, 2)} />,
    play: async ({ canvasElement }) => {
        const tile = canvasElement.querySelector('.plus-choice-tile');
        await expect(px(getComputedStyle(tile).width)).toBe(224);
        await expect(getComputedStyle(tile).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface'));
        await expect(getComputedStyle(tile).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border'));
    },
};

export const TileHovered = {
    render: () => <CheckboxGroup name="cbg-tile-hover" legend="Focus areas" appearance="tile" options={tileChoices.slice(0, 2)} />,
    play: async ({ canvasElement }) => {
        const tile = canvasElement.querySelector('.plus-choice-tile');
        tile.style.transition = 'none';
        const hovered = withForcedPseudo(tile, ':hover', () => ({
            backgroundColor: getComputedStyle(tile).backgroundColor,
            borderTopColor: getComputedStyle(tile).borderTopColor,
        }));
        await expect(hovered.backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-hovered'));
        await expect(hovered.borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-brand'));
    },
};

export const TileSelected = {
    render: () => (
        <CheckboxGroup
            name="cbg-tile-selected"
            legend="Focus areas"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue={['mastering-content']}
        />
    ),
    play: async ({ canvasElement }) => {
        const tile = canvasElement.querySelector('.plus-choice-tile');
        await expect(px(getComputedStyle(tile).borderTopWidth)).toBe(2);
        await expect(getComputedStyle(tile).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
        await expect(getComputedStyle(tile).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    },
};

export const TileFocused = {
    render: () => (
        <CheckboxGroup
            name="cbg-tile-focus"
            legend="Focus areas"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue={['mastering-content']}
        />
    ),
    play: async ({ canvasElement }) => {
        const box = within(canvasElement).getByRole('checkbox', { name: 'Mastering content' });
        const tile = box.closest('.plus-choice-tile');
        tile.style.transition = 'none';
        box.focus({ focusVisible: true });
        await waitFor(() => expect(getComputedStyle(tile).outlineStyle).toBe('solid'));
        await expect(px(getComputedStyle(tile).outlineWidth)).toBe(2);
        await expect(px(getComputedStyle(tile).outlineOffset)).toBe(2);
        await expect(getComputedStyle(tile).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        box.blur();
    },
};

export const TileInvalid = {
    render: () => (
        <CheckboxGroup
            name="cbg-tile-invalid"
            legend="Focus areas"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            required
            error="Select at least one focus area."
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('alert').textContent).toBe('Select at least one focus area.');
        const tile = canvasElement.querySelector('.plus-choice-tile');
        await expect(getComputedStyle(tile).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-danger'));
    },
};

export const TileReadOnly = {
    render: () => (
        <CheckboxGroup
            name="cbg-tile-readonly"
            legend="Focus areas"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue={['mastering-content']}
            readOnly
        />
    ),
    play: async ({ canvasElement }) => {
        const tiles = canvasElement.querySelectorAll('.plus-choice-tile');
        await expect(getComputedStyle(tiles[1]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        await userEvent.click(tiles[1]);
        await expect(within(tiles[1]).getByRole('checkbox', { name: 'Student advocacy' })).toHaveAttribute('aria-checked', 'false');
    },
};

export const TileDisabled = {
    render: () => (
        <CheckboxGroup
            name="cbg-tile-disabled"
            legend="Focus areas"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue={['mastering-content']}
            disabled
        />
    ),
    play: async ({ canvasElement }) => {
        const tile = canvasElement.querySelector('.plus-choice-tile');
        await expect(getComputedStyle(tile).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-disabled'));
        await expect(getComputedStyle(tile).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-disabled'));
    },
};

/** Soft state matrix: rest, hovered, pressed, selected, selected-hovered, focused, invalid, read-only, disabled. */
const softOptions = [{ value: 'email', label: 'Email summary' }, { value: 'sms', label: 'Text reminder' }];
const softRows = (canvasElement) => [...canvasElement.querySelectorAll('.plus-choice-soft')].map((row) => {
    row.style.transition = 'none';
    return row;
});
const softCheck = (row) => row.querySelector('.plus-choice-soft-check');

export const SoftRest = {
    render: () => <CheckboxGroup name="cbg-soft-rest" legend="Reminders" appearance="soft" options={softOptions} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        await expect(getComputedStyle(row).borderTopColor).toBe('rgba(0, 0, 0, 0)');
        await expect(getComputedStyle(softCheck(row)).opacity).toBe('0');
    },
};

export const SoftHovered = {
    render: () => <CheckboxGroup name="cbg-soft-hover" legend="Reminders" appearance="soft" options={softOptions} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        const hovered = withForcedPseudo(row, ':hover', () => getComputedStyle(row).backgroundColor);
        await expect(hovered).toBe(tokenColor(canvasElement, '--ds-background-neutral-hovered'));
    },
};

export const SoftPressed = {
    render: () => <CheckboxGroup name="cbg-soft-pressed" legend="Reminders" appearance="soft" options={softOptions} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        const pressed = withForcedPseudo(row, ':active', () => getComputedStyle(row).backgroundColor);
        await expect(pressed).toBe(tokenColor(canvasElement, '--ds-background-neutral-pressed'));
    },
};

export const SoftSelected = {
    render: () => <CheckboxGroup name="cbg-soft-selected" legend="Reminders" appearance="soft" options={softOptions} defaultValue={['email']} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(px(getComputedStyle(row).borderTopWidth)).toBe(1);
        await expect(getComputedStyle(row).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
        await expect(getComputedStyle(softCheck(row)).opacity).toBe('1');
        await expect(getComputedStyle(softCheck(row)).color).toBe(tokenColor(canvasElement, '--ds-icon-selected'));
    },
};

export const SoftSelectedHovered = {
    render: () => <CheckboxGroup name="cbg-soft-selected-hover" legend="Reminders" appearance="soft" options={softOptions} defaultValue={['email']} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        const hovered = withForcedPseudo(row, ':hover', () => ({
            backgroundColor: getComputedStyle(row).backgroundColor,
            borderTopColor: getComputedStyle(row).borderTopColor,
        }));
        await expect(hovered.backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-hovered'));
        await expect(hovered.borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
        await expect(getComputedStyle(softCheck(row)).opacity).toBe('1');
    },
};

export const SoftFocused = {
    render: () => <CheckboxGroup name="cbg-soft-focus" legend="Reminders" appearance="soft" options={softOptions} defaultValue={['email']} />,
    play: async ({ canvasElement }) => {
        const box = within(canvasElement).getByRole('checkbox', { name: 'Email summary' });
        const [row] = softRows(canvasElement);
        box.focus({ focusVisible: true });
        await waitFor(() => expect(getComputedStyle(row).outlineStyle).toBe('solid'));
        await expect(px(getComputedStyle(row).outlineWidth)).toBe(2);
        await expect(px(getComputedStyle(row).outlineOffset)).toBe(2);
        await expect(getComputedStyle(row).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        box.blur();
    },
};

export const SoftInvalid = {
    render: () => (
        <CheckboxGroup
            name="cbg-soft-invalid"
            legend="Reminders"
            appearance="soft"
            options={softOptions}
            required
            error="Pick at least one reminder."
        />
    ),
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('alert').textContent).toBe('Pick at least one reminder.');
        const [row] = softRows(canvasElement);
        await expect(getComputedStyle(row).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-danger'));
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
    },
};

export const SoftInvalidSelected = {
    render: () => (
        <CheckboxGroup
            name="cbg-soft-invalid-selected"
            legend="Reminders"
            appearance="soft"
            options={softOptions}
            defaultValue={['email']}
            error="Pick at least one reminder."
        />
    ),
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(getComputedStyle(row).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-danger'));
        await expect(getComputedStyle(softCheck(row)).opacity).toBe('1');
    },
};

export const SoftReadOnly = {
    render: () => <CheckboxGroup name="cbg-soft-readonly" legend="Reminders" appearance="soft" options={softOptions} defaultValue={['email']} readOnly />,
    play: async ({ canvasElement }) => {
        const [selected, other] = softRows(canvasElement);
        const box = within(selected).getByRole('checkbox', { name: 'Email summary' });
        await expect(getComputedStyle(selected).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(getComputedStyle(softCheck(selected)).opacity).toBe('1');
        await expect(getComputedStyle(other).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        // No hover or pressed step on either row, and the answers stay put.
        await expect(withForcedPseudo(other, ':hover', () => getComputedStyle(other).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        await expect(withForcedPseudo(selected, ':hover', () => getComputedStyle(selected).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(getComputedStyle(other).cursor).toBe('default');
        await userEvent.click(other);
        await expect(within(other).getByRole('checkbox', { name: 'Text reminder' })).toHaveAttribute('aria-checked', 'false');
        await expect(box).toHaveAttribute('aria-checked', 'true');
        // Still focusable, with the ring around the row.
        box.focus({ focusVisible: true });
        await expect(document.activeElement).toBe(box);
        await waitFor(() => expect(getComputedStyle(selected).outlineStyle).toBe('solid'));
        box.blur();
    },
};

export const SoftDisabled = {
    render: () => <CheckboxGroup name="cbg-soft-disabled" legend="Reminders" appearance="soft" options={softOptions} defaultValue={['email']} disabled />,
    play: async ({ canvasElement }) => {
        const [selected, other] = softRows(canvasElement);
        for (const row of [selected, other]) {
            await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-disabled'));
            await expect(getComputedStyle(row).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-disabled'));
        }
        await expect(getComputedStyle(softCheck(selected)).opacity).toBe('1');
        await expect(getComputedStyle(softCheck(selected)).color).toBe(tokenColor(canvasElement, '--ds-icon-disabled'));
        await expect(getComputedStyle(softCheck(other)).opacity).toBe('0');
        await expect(withForcedPseudo(other, ':hover', () => getComputedStyle(other).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-disabled'));
        const box = within(selected).getByRole('checkbox', { name: 'Email summary' });
        await expect(box).toHaveAttribute('data-disabled');
        await userEvent.tab();
        await expect(canvasElement.querySelector('fieldset').contains(document.activeElement)).toBe(false);
        await expect(box).toBeDisabled();
    },
};

export const Interactive = (args) => {
    const [picked, setPicked] = useState([]);
    const activeOptions = args.appearance === 'tile' ? tileChoices : described;
    return (
        <div style={{ maxWidth: 'var(--content-max-width)' }}>
            <CheckboxGroup
                {...args}
                name="cbg-interactive"
                options={activeOptions}
                value={picked}
                onValueChange={setPicked}
            />
        </div>
    );
};
Interactive.args = {
    legend: 'Which reminders would you like?',
    orientation: 'stacked',
    appearance: 'plain',
    error: '',
    required: false,
    disabled: false,
    readOnly: false,
};

/** Wrap: a legend and options longer than their line take more lines; the group stays inside its well. */
export const Overflow = {
    render: () => (
        <div style={{ width: '280px' /* demo frame */ }}>
            <CheckboxGroup
                name="cbg-overflow"
                legend={LONG_SENTENCE}
                options={[{ value: 'long', label: LONG_TOPIC }, { value: 'short', label: 'Fractions' }]}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector('fieldset');
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(group, canvasElement.firstElementChild);
        await expect(canvasElement).toHaveTextContent(LONG_SENTENCE);
        await expect(canvasElement).toHaveTextContent(LONG_TOPIC);
    },
};
