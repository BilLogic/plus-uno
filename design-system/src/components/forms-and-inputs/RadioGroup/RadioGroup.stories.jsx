import React, { useState } from 'react';
import { inTestRunner, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import CheckboxGroup from '../CheckboxGroup';
import RadioGroup from './RadioGroup';
import { LONG_SENTENCE, LONG_TOPIC, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Radio/Radio group',
    component: RadioGroup,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'One question and its radio answers: a Fieldset of Radios, stacked or inline, with an '
                    + 'optional scale and one group error.',
            },
        },
    },
    argTypes: groupArgTypes(RadioGroup, {
        children: {
            storyOnly: true,
            table: { disable: true },
        },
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
        leadingText: { control: 'text', table: { category: 'Content' } },
        trailingText: { control: 'text', table: { category: 'Content' } },
        error: { control: 'text', table: { category: 'Behavior' } },
        required: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        readOnly: { control: 'boolean', table: { category: 'Behavior' } },
    }),
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '560px' /* token gap: 560px */ };

const subjects = [
    { value: 'math', label: 'Math' },
    { value: 'reading', label: 'Reading' },
    { value: 'science', label: 'Science' },
];

const fivePoint = [1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }));

export const Overview = () => {
    const [value, setValue] = useState(null);
    return (
        <div style={stack}>
            <RadioGroup
                id="rg-overview"
                name="rg-overview"
                legend="Which subject did you tutor?"
                options={subjects}
                value={value}
                onValueChange={setValue}
            />
            <p className="body-default" style={{ margin: 0 }} data-testid="rg-overview-value">
                Answer: {value ?? 'none'}
            </p>
        </div>
    );
};
Overview.parameters = {
    docs: { source: { language: 'jsx', code: webAppSourceSnippets.formRadioGroup } },
};
Overview.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // The question names the answers: a group whose name is the legend, on
    // the real radiogroup nested inside the Fieldset.
    const group = canvas.getByRole('radiogroup', { name: 'Which subject did you tutor?' });
    await expect(group.closest('fieldset')).toBeTruthy();

    // Unanswered until someone answers.
    const radios = within(group).getAllByRole('radio');
    await expect(radios).toHaveLength(3);
    await expect(radios.some((r) => r.nextElementSibling.checked)).toBe(false);

    // One name for the set, one id per option. The accessible role
    // lives on a button; the shared `name` and `checked` state live on the
    // hidden native input rendered right beside it.
    const names = new Set(radios.map((r) => r.nextElementSibling.name));
    await expect(names.size).toBe(1);
    await expect(new Set(radios.map((r) => r.id)).size).toBe(3);

    await userEvent.click(canvas.getByRole('radio', { name: 'Reading' }));
    await expect(canvas.getByRole('radio', { name: 'Reading' }).nextElementSibling.checked).toBe(true);
    await expect(canvas.getByTestId('rg-overview-value').textContent).toBe('Answer: reading');
};

/** Arrow keys move the roving tab stop across options and answer as they go, the radiogroup's own keyboard contract. */
export const Keyboard = () => (
    <RadioGroup id="rg-keyboard" name="rg-keyboard" legend="Keyboard" options={subjects} defaultValue="math" />
);
Keyboard.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const math = canvas.getByRole('radio', { name: 'Math' });
    const reading = canvas.getByRole('radio', { name: 'Reading' });
    const science = canvas.getByRole('radio', { name: 'Science' });

    // Math starts answered, so it is the group's one tab stop.
    await expect(math.getAttribute('tabindex')).toBe('0');
    await expect(reading.getAttribute('tabindex')).toBe('-1');

    math.focus();
    await expect(document.activeElement).toBe(math);
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement).toBe(reading);
    await expect(reading.getAttribute('aria-checked')).toBe('true');
    await expect(math.getAttribute('aria-checked')).toBe('false');

    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement).toBe(science);
    await expect(science.getAttribute('aria-checked')).toBe('true');
};

export const Orientation = () => (
    <div style={stack}>
        <RadioGroup name="rg-stacked" legend="Stacked" options={subjects} />
        <RadioGroup name="rg-inline" legend="Inline" orientation="inline" options={subjects} />
    </div>
);
Orientation.play = async ({ canvasElement }) => {
    const inline = within(canvasElement).getByRole('radiogroup', { name: 'Inline' });
    const options = inline.querySelector('.plus-radio-group-options');
    const gap = px(getComputedStyle(options).columnGap);
    await expect(gap).toBe(tokenLength(canvasElement, '--radio-group-inline-gap'));
    await expect(gap).toBe(tokenLength(canvasElement, '--inline-xl'));
    await expect(gap).toBe(tokenLength(canvasElement, '--inline-md') * 2);
    // A row that is not a scale still wraps.
    await expect(getComputedStyle(options).flexWrap).toBe('wrap');
};

/** An inline Radio group with end labels — the reflection form's five-point scale. */
export const LinearScale = () => (
    <div style={stack}>
        <RadioGroup
            name="rg-scale"
            legend="How did this session go for you?"
            orientation="inline"
            leadingText="I struggled"
            trailingText="I nailed it"
            options={fivePoint}
        />
    </div>
);
LinearScale.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('radiogroup', { name: 'How did this session go for you?' });

    // The ends of the scale describe the whole group, not one option.
    const describedBy = group.getAttribute('aria-describedby').split(' ');
    const ends = describedBy.map((id) => canvasElement.ownerDocument.getElementById(id).textContent);
    await expect(ends).toEqual(['I struggled', 'I nailed it']);
    await expect(within(group).getAllByRole('radio')).toHaveLength(5);

    // A number answer comes back as the number it was given.
    await userEvent.click(canvas.getByRole('radio', { name: '4' }));
    await expect(canvas.getByRole('radio', { name: '4' }).nextElementSibling.checked).toBe(true);

    const options = group.querySelector('.plus-radio-group-options');
    const scale = group.querySelector('.plus-radio-group-scale');
    const gap = px(getComputedStyle(scale).columnGap);
    await expect(gap, 'an end word sits by its end answer').toBe(tokenLength(canvasElement, '--inline-md'));
    await expect(px(getComputedStyle(options).columnGap)).toBe(tokenLength(canvasElement, '--inline-xl'));
    await expect(getComputedStyle(options).flexWrap).toBe('nowrap');
    for (const end of scale.querySelectorAll('.plus-radio-group-scale-end')) {
        const style = getComputedStyle(end);
        await expect(px(style.minWidth)).toBe(0);
        await expect(style.overflowWrap).toBe('break-word');
    }

    // On a 375 phone, less the page's padding: one row, nothing cut off and no word split.
    // Only the test runner can resize the page.
    if (navigator.userAgent.includes('jsdom') || !inTestRunner()) return;
    await withTestViewport(375, 812, async () => {
        const frame = group.closest('fieldset').parentElement;
        frame.style.width = '343px';
        // Read once, outside: it adds an element to the page, and `waitFor` looks again after every change to it.
        const drawnIn = tokenLength(canvasElement, '--inline-lg');
        await waitFor(() => expect(px(getComputedStyle(options).columnGap)).toBe(drawnIn));
        const tops = within(group).getAllByRole('radio').map((radio) => Math.round(radio.getBoundingClientRect().top));
        await expect(new Set(tops).size).toBe(1);
        await expect(scale.scrollWidth, 'both end words are inside').toBeLessThanOrEqual(scale.clientWidth);
        for (const end of scale.querySelectorAll('.plus-radio-group-scale-end')) {
            const lines = end.getBoundingClientRect().height / px(getComputedStyle(end).lineHeight);
            await expect(Math.round(lines), `${end.textContent} takes two lines at most`).toBeLessThanOrEqual(2);
        }
    });

    // Narrower, the words drop under the answers, each whole.
    for (const width of [320, 360]) {
        await withTestViewport(width, 812, async () => {
            group.closest('fieldset').parentElement.style.width = `${width - 32}px`;
            const answers = () => options.getBoundingClientRect();
            const [first, last] = scale.querySelectorAll('.plus-radio-group-scale-end');
            await waitFor(() => expect(first.getBoundingClientRect().top).toBeGreaterThanOrEqual(answers().bottom));
            for (const end of [first, last]) {
                const lines = end.getBoundingClientRect().height / px(getComputedStyle(end).lineHeight);
                await expect(Math.round(lines), `${end.textContent} is one line at ${width}`).toBe(1);
            }
            await expect(Math.abs(first.getBoundingClientRect().left - answers().left)).toBeLessThanOrEqual(1);
            await expect(Math.abs(last.getBoundingClientRect().right - answers().right)).toBeLessThanOrEqual(1);
            await expect(scale.scrollWidth).toBeLessThanOrEqual(scale.clientWidth);
        });
    }
};

const described = [
    { value: 'weekly', label: 'Weekly', description: 'Every week at the same time.' },
    { value: 'biweekly', label: 'Every two weeks', description: 'Alternate weeks, same time.' },
    { value: 'once', label: 'Just once', description: 'A single session.' },
];

export const Descriptions = () => (
    <div style={stack}>
        <RadioGroup name="rg-desc-plain" legend="How often? (plain)" options={described} />
        <RadioGroup
            name="rg-desc-card"
            legend="How often? (card)"
            appearance="card"
            options={described}
            defaultValue="biweekly"
        />
    </div>
);
Descriptions.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const plain = canvas.getByRole('radiogroup', { name: 'How often? (plain)' });

    // The description is the option's description, not part of its name.
    const weekly = within(plain).getByRole('radio', { name: 'Weekly' });
    const descId = weekly.getAttribute('aria-describedby');
    await expect(canvasElement.ownerDocument.getElementById(descId).textContent).toBe('Every week at the same time.');

    // Card appearance reaches every choice.
    const card = canvas.getByRole('radiogroup', { name: 'How often? (card)' });
    const cards = card.querySelectorAll('.plus-choice-card');
    await expect(cards).toHaveLength(3);
};

/** An option's `reveal` opens under it while it is chosen. */
export const Reveal = () => (
    <div style={stack}>
        <RadioGroup
            name="rg-reveal"
            legend="Which sessions?"
            options={[
                { value: 'this', label: 'This session' },
                {
                    value: 'range',
                    label: 'Sessions in a date range',
                    reveal: <p className="body-default" style={{ margin: 0 }} data-testid="rg-reveal-content">Pick the dates.</p>,
                },
            ]}
            defaultValue="this"
        />
    </div>
);
Reveal.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByTestId('rg-reveal-content')).toBeNull();
    await userEvent.click(canvas.getByRole('radio', { name: 'Sessions in a date range' }));
    await expect(canvas.getByTestId('rg-reveal-content')).toBeTruthy();
};

export const States = () => (
    <div style={stack}>
        <RadioGroup name="rg-disabled" legend="Disabled" options={subjects} defaultValue="math" disabled />
        <RadioGroup name="rg-readonly" legend="Read-only" options={subjects} defaultValue="math" readOnly />
    </div>
);
States.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // Read-only: announced, focusable, and the answer does not move.
    const readOnly = canvas.getByRole('radiogroup', { name: 'Read-only' });
    await expect(readOnly.getAttribute('aria-readonly')).toBe('true');
    const science = within(readOnly).getByRole('radio', { name: 'Science' });
    await expect(science.nextElementSibling.disabled).toBe(false);
    await userEvent.click(science);
    await expect(science.nextElementSibling.checked).toBe(false);
    await expect(within(readOnly).getByRole('radio', { name: 'Math' }).nextElementSibling.checked).toBe(true);

    // Disabled: every choice is.
    const disabled = canvas.getByRole('radiogroup', { name: 'Disabled' });
    await expect(within(disabled).getAllByRole('radio').every((r) => r.nextElementSibling.disabled)).toBe(true);
};

export const Validation = () => (
    <div style={stack}>
        <RadioGroup
            name="rg-required"
            legend="Did the session happen?"
            options={['Yes', 'No']}
            required
            error="Choose an answer."
        />
    </div>
);
Validation.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('radiogroup', { name: /Did the session happen\?/ });

    // One error for the group, announced, and pointed at by the group.
    const alert = canvas.getByRole('alert');
    await expect(alert.textContent).toBe('Choose an answer.');
    await expect(group.getAttribute('aria-describedby')).toBe(alert.id);
    await expect(group.getAttribute('aria-required')).toBe('true');
    await expect(within(group).getAllByRole('radio').every((r) => r.nextElementSibling.required)).toBe(true);
};

export const TwoGroupsWithoutIds = () => (
    <div style={stack}>
        <RadioGroup legend="Tuesday session" options={['In person', 'Online']} />
        <RadioGroup legend="Thursday session" options={['In person', 'Online']} />
    </div>
);
TwoGroupsWithoutIds.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = within(canvas.getByRole('radiogroup', { name: 'Tuesday session' })).getAllByRole('radio');
    const second = within(canvas.getByRole('radiogroup', { name: 'Thursday session' })).getAllByRole('radio');

    // No shared radio name and no shared ids, so answering one leaves the other.
    await expect(first[0].nextElementSibling.name).not.toBe(second[0].nextElementSibling.name);
    const ids = [...first, ...second].map((r) => r.id);
    await expect(new Set(ids).size).toBe(4);
    await userEvent.click(first[0]);
    await userEvent.click(second[1]);
    await userEvent.unhover(second[1]);
    await expect(first[0].nextElementSibling.checked).toBe(true);
};

export const Interactive = (args) => {
    const [value, setValue] = useState(null);
    const activeOptions = args.leadingText || args.trailingText
        ? fivePoint
        : (args.appearance === 'tile' ? tileChoices : described);
    return (
        <div style={{ maxWidth: 'var(--content-max-width)' }}>
            <RadioGroup
                {...args}
                name="rg-interactive"
                options={activeOptions}
                value={value}
                onValueChange={setValue}
            />
        </div>
    );
};
Interactive.args = {
    legend: 'How often?',
    orientation: 'stacked',
    appearance: 'plain',
    leadingText: '',
    trailingText: '',
    error: '',
    required: false,
    disabled: false,
    readOnly: false,
};

const tileChoices = [
    {
        value: 'one-on-one',
        label: 'One-on-one',
        description: 'Work with one student on a focused goal.',
    },
    {
        value: 'small-group',
        label: 'Small group',
        description: 'Guide two to four students together.',
    },
    {
        value: 'drop-in',
        label: 'Drop-in help',
        description: 'Answer quick homework questions.',
    },
];

/** Soft option rows without a visible radio dot, for the majority selection type in a choice flow. */
export const Soft = () => {
    const [value, setValue] = useState('one-on-one');
    return (
        <RadioGroup
            name="rg-soft"
            legend="How would you like to tutor?"
            appearance="soft"
            options={tileChoices}
            value={value}
            onValueChange={setValue}
        />
    );
};
Soft.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('radiogroup', { name: 'How would you like to tutor?' });
    const rows = [...group.querySelectorAll('.plus-choice-soft')];
    await expect(rows).toHaveLength(3);

    const firstRadio = within(rows[0]).getByRole('radio', { name: 'One-on-one' });
    const secondRadio = within(rows[1]).getByRole('radio', { name: 'Small group' });
    await expect(getComputedStyle(firstRadio).opacity).toBe('0');
    await expect(getComputedStyle(secondRadio).opacity).toBe('0');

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

    // Focus ring on the soft row and arrow-key navigation parity.
    firstRadio.focus({ focusVisible: true });
    await waitFor(() => expect(getComputedStyle(rows[0]).outlineStyle).toBe('solid'));
    await expect(px(getComputedStyle(rows[0]).outlineWidth)).toBe(2);
    await expect(px(getComputedStyle(rows[0]).outlineOffset)).toBe(2);
    await expect(getComputedStyle(rows[0]).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));

    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement).toBe(secondRadio);
    await expect(secondRadio).toHaveAttribute('aria-checked', 'true');
    secondRadio.blur();
};

/** Pictured 224px tiles laid out inline and wrapping; selection uses the 2px border and fill with no visible dot. */
export const Tiles = () => {
    const [value, setValue] = useState('one-on-one');
    return (
        <RadioGroup
            name="rg-tiles"
            legend="How would you like to tutor?"
            appearance="tile"
            orientation="inline"
            options={tileChoices}
            value={value}
            onValueChange={setValue}
        />
    );
};
Tiles.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('radiogroup', { name: 'How would you like to tutor?' });
    const tiles = [...group.querySelectorAll('.plus-choice-tile')];
    await expect(tiles).toHaveLength(3);
    await expect(px(getComputedStyle(tiles[0]).width)).toBe(224);

    // Pick one: selected border (2px) and selected fill, no visible dot.
    const firstRadio = within(tiles[0]).getByRole('radio', { name: 'One-on-one' });
    await expect(getComputedStyle(firstRadio).opacity).toBe('0');
    await expect(px(getComputedStyle(tiles[0]).borderTopWidth)).toBe(2);
    await expect(getComputedStyle(tiles[0]).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
    await expect(getComputedStyle(tiles[0]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    await expect(firstRadio).toHaveAccessibleDescription('Work with one student on a focused goal.');

    // Arrow keys move focus and selection across tiles.
    firstRadio.focus();
    await userEvent.keyboard('{ArrowRight}');
    const secondRadio = within(tiles[1]).getByRole('radio', { name: 'Small group' });
    await expect(document.activeElement).toBe(secondRadio);
    await expect(secondRadio).toHaveAttribute('aria-checked', 'true');
    secondRadio.blur();
};

/** `shouldFitContainer`: the tiles share one row at equal widths and fill the group. */
export const TilesFitContainer = {
    render: () => (
        <div style={{ inlineSize: 'calc(var(--choice-tile-width) * 2)', maxInlineSize: '100%' }}>
            <RadioGroup
                name="rg-tiles-fit"
                legend="How would you like to tutor?"
                appearance="tile"
                orientation="inline"
                shouldFitContainer
                options={tileChoices.slice(0, 2)}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = await canvas.findByRole('radiogroup', { name: 'How would you like to tutor?' });
        const tiles = [...group.querySelectorAll('.plus-choice-tile')];
        await expect(tiles).toHaveLength(2);
        const [first, second] = tiles.map((tile) => tile.getBoundingClientRect());
        await expect(Math.round(first.width)).toBe(Math.round(second.width));
        await expect(Math.round(first.top)).toBe(Math.round(second.top));
        const row = group.querySelector('.plus-radio-group-options').getBoundingClientRect();
        await expect(Math.round(second.right)).toBe(Math.round(row.right));
    },
};

export const TileRest = {
    render: () => <RadioGroup name="rg-tile-rest" legend="Tutoring format" appearance="tile" options={tileChoices.slice(0, 2)} />,
    play: async ({ canvasElement }) => {
        const tile = canvasElement.querySelector('.plus-choice-tile');
        await expect(px(getComputedStyle(tile).width)).toBe(224);
        await expect(getComputedStyle(tile).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface'));
        await expect(getComputedStyle(tile).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border'));
    },
};

export const TileHovered = {
    render: () => <RadioGroup name="rg-tile-hover" legend="Tutoring format" appearance="tile" options={tileChoices.slice(0, 2)} />,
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
        <RadioGroup
            name="rg-tile-selected"
            legend="Tutoring format"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue="one-on-one"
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
        <RadioGroup
            name="rg-tile-focus"
            legend="Tutoring format"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue="one-on-one"
        />
    ),
    play: async ({ canvasElement }) => {
        const radio = within(canvasElement).getByRole('radio', { name: 'One-on-one' });
        const tile = radio.closest('.plus-choice-tile');
        tile.style.transition = 'none';
        radio.focus({ focusVisible: true });
        await waitFor(() => expect(getComputedStyle(tile).outlineStyle).toBe('solid'));
        await expect(px(getComputedStyle(tile).outlineWidth)).toBe(2);
        await expect(px(getComputedStyle(tile).outlineOffset)).toBe(2);
        await expect(getComputedStyle(tile).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        radio.blur();
    },
};

export const TileInvalid = {
    render: () => (
        <RadioGroup
            name="rg-tile-invalid"
            legend="Tutoring format"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            required
            error="Choose a tutoring format."
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('alert').textContent).toBe('Choose a tutoring format.');
        const tile = canvasElement.querySelector('.plus-choice-tile');
        await expect(getComputedStyle(tile).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-danger'));
    },
};

export const TileReadOnly = {
    render: () => (
        <RadioGroup
            name="rg-tile-readonly"
            legend="Tutoring format"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue="one-on-one"
            readOnly
        />
    ),
    play: async ({ canvasElement }) => {
        const tiles = canvasElement.querySelectorAll('.plus-choice-tile');
        await expect(getComputedStyle(tiles[1]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        await userEvent.click(tiles[1]);
        await expect(within(tiles[0]).getByRole('radio', { name: 'One-on-one' })).toHaveAttribute('aria-checked', 'true');
    },
};

export const TileDisabled = {
    render: () => (
        <RadioGroup
            name="rg-tile-disabled"
            legend="Tutoring format"
            appearance="tile"
            options={tileChoices.slice(0, 2)}
            defaultValue="one-on-one"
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
const softOptions = tileChoices.slice(0, 2).map(({ value, label }) => ({ value, label }));
const softRows = (canvasElement) => [...canvasElement.querySelectorAll('.plus-choice-soft')].map((row) => {
    row.style.transition = 'none';
    return row;
});
const softCheck = (row) => row.querySelector('.plus-choice-soft-check');

export const SoftRest = {
    render: () => <RadioGroup name="rg-soft-rest" legend="Tutoring format" appearance="soft" options={softOptions} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        await expect(getComputedStyle(row).borderTopColor).toBe('rgba(0, 0, 0, 0)');
        await expect(getComputedStyle(softCheck(row)).opacity).toBe('0');
    },
};

export const SoftHovered = {
    render: () => <RadioGroup name="rg-soft-hover" legend="Tutoring format" appearance="soft" options={softOptions} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        const hovered = withForcedPseudo(row, ':hover', () => getComputedStyle(row).backgroundColor);
        await expect(hovered).toBe(tokenColor(canvasElement, '--ds-background-neutral-hovered'));
    },
};

export const SoftPressed = {
    render: () => <RadioGroup name="rg-soft-pressed" legend="Tutoring format" appearance="soft" options={softOptions} />,
    play: async ({ canvasElement }) => {
        const [row] = softRows(canvasElement);
        const pressed = withForcedPseudo(row, ':active', () => getComputedStyle(row).backgroundColor);
        await expect(pressed).toBe(tokenColor(canvasElement, '--ds-background-neutral-pressed'));
    },
};

export const SoftSelected = {
    render: () => <RadioGroup name="rg-soft-selected" legend="Tutoring format" appearance="soft" options={softOptions} defaultValue="one-on-one" />,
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
    render: () => <RadioGroup name="rg-soft-selected-hover" legend="Tutoring format" appearance="soft" options={softOptions} defaultValue="one-on-one" />,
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
    render: () => <RadioGroup name="rg-soft-focus" legend="Tutoring format" appearance="soft" options={softOptions} defaultValue="one-on-one" />,
    play: async ({ canvasElement }) => {
        const radio = within(canvasElement).getByRole('radio', { name: 'One-on-one' });
        const [row] = softRows(canvasElement);
        radio.focus({ focusVisible: true });
        await waitFor(() => expect(getComputedStyle(row).outlineStyle).toBe('solid'));
        await expect(px(getComputedStyle(row).outlineWidth)).toBe(2);
        await expect(px(getComputedStyle(row).outlineOffset)).toBe(2);
        await expect(getComputedStyle(row).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        radio.blur();
    },
};

export const SoftInvalid = {
    render: () => (
        <RadioGroup
            name="rg-soft-invalid"
            legend="Tutoring format"
            appearance="soft"
            options={softOptions}
            required
            error="Choose a tutoring format."
        />
    ),
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('alert').textContent).toBe('Choose a tutoring format.');
        const [row] = softRows(canvasElement);
        await expect(getComputedStyle(row).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-danger'));
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
    },
};

export const SoftInvalidSelected = {
    render: () => (
        <RadioGroup
            name="rg-soft-invalid-selected"
            legend="Tutoring format"
            appearance="soft"
            options={softOptions}
            defaultValue="one-on-one"
            error="Choose a tutoring format."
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
    render: () => <RadioGroup name="rg-soft-readonly" legend="Tutoring format" appearance="soft" options={softOptions} defaultValue="one-on-one" readOnly />,
    play: async ({ canvasElement }) => {
        const [selected, other] = softRows(canvasElement);
        const radio = within(selected).getByRole('radio', { name: 'One-on-one' });
        await expect(getComputedStyle(selected).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(getComputedStyle(softCheck(selected)).opacity).toBe('1');
        await expect(getComputedStyle(other).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        // No hover or pressed step on either row, and the answer stays put.
        await expect(withForcedPseudo(other, ':hover', () => getComputedStyle(other).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        await expect(withForcedPseudo(selected, ':hover', () => getComputedStyle(selected).backgroundColor)).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(getComputedStyle(other).cursor).toBe('default');
        await userEvent.click(other);
        await expect(radio).toHaveAttribute('aria-checked', 'true');
        // Still focusable, with the ring around the row.
        radio.focus({ focusVisible: true });
        await expect(document.activeElement).toBe(radio);
        await waitFor(() => expect(getComputedStyle(selected).outlineStyle).toBe('solid'));
        radio.blur();
    },
};

export const SoftDisabled = {
    render: () => <RadioGroup name="rg-soft-disabled" legend="Tutoring format" appearance="soft" options={softOptions} defaultValue="one-on-one" disabled />,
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
        const radio = within(selected).getByRole('radio', { name: 'One-on-one' });
        await expect(radio).toHaveAttribute('data-disabled');
        await userEvent.tab();
        await expect(canvasElement.contains(document.activeElement) && canvasElement.querySelector('.plus-radio-group').contains(document.activeElement)).toBe(false);
    },
};

/** A choice flow: soft single-select questions in the majority, one multi-select question that keeps its visible checkboxes. */
export const SoftMixedFlow = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: 'var(--content-max-width-reading)' }}>
            <RadioGroup name="rg-flow-1" legend="Session format" appearance="soft" defaultValue="one-on-one" options={softOptions} />
            <RadioGroup
                name="rg-flow-2"
                legend="First goal for this session"
                appearance="soft"
                options={[{ value: 'fluency', label: 'Concept fluency' }, { value: 'homework', label: 'Homework completion' }]}
            />
            {/* The minority type keeps a visible control, so people notice the question takes several answers. */}
            <CheckboxGroup
                name="cbg-flow-3"
                legend="Subjects you can tutor"
                appearance="card"
                defaultValue={['math']}
                options={[{ value: 'math', label: 'Math' }, { value: 'reading', label: 'Reading' }]}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const radioRows = canvasElement.querySelectorAll('.plus-radio-group-soft .plus-choice-soft');
        await expect(radioRows).toHaveLength(4);
        for (const radio of canvasElement.querySelectorAll('.plus-radio-group-soft [role="radio"]')) {
            await expect(getComputedStyle(radio).opacity).toBe('0');
        }
        await expect(canvasElement.querySelectorAll('.plus-choice-soft-check')).toHaveLength(4);
        const boxes = within(canvasElement).getAllByRole('checkbox');
        await expect(boxes).toHaveLength(2);
        for (const box of boxes) {
            await expect(box.closest('.plus-choice-soft')).toBeNull();
            await expect(getComputedStyle(box).opacity).toBe('1');
            await expect(px(getComputedStyle(box).width)).toBeGreaterThan(1);
        }
    },
};

/** One story per state, for the Examples tab. */
const groupRadio = (canvasElement, name) => within(canvasElement).getByRole('radio', { name });

export const Unanswered = {
    render: () => <RadioGroup name="rg-ex-unanswered" legend="Subject" options={subjects} />,
    play: async ({ canvasElement }) => {
        const radios = within(canvasElement).getAllByRole('radio');
        await expect(radios.every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    },
};

export const Selected = {
    render: () => <RadioGroup name="rg-ex-selected" legend="Subject" options={subjects} defaultValue="math" />,
    play: async ({ canvasElement }) => {
        const el = groupRadio(canvasElement, 'Math');
        await expect(el).toHaveAttribute('aria-checked', 'true');
        await expect(getComputedStyle(el).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-selected'));
    },
};

export const Hovered = {
    render: () => <RadioGroup name="rg-ex-hover" legend="Subject" options={subjects} />,
    play: async ({ canvasElement }) => {
        const el = groupRadio(canvasElement, 'Reading');
        el.style.transition = 'none';
        const border = withForcedPseudo(el, ':hover', () => getComputedStyle(el).borderTopColor);
        await expect(border).toBe(tokenColor(canvasElement, '--ds-border-brand'));
    },
};

export const Focused = {
    render: () => <RadioGroup name="rg-ex-focus" legend="Subject" options={subjects} defaultValue="math" />,
    play: async ({ canvasElement }) => {
        await userEvent.tab();
        const el = groupRadio(canvasElement, 'Math');
        await expect(document.activeElement).toBe(el);
        const style = getComputedStyle(el);
        await waitFor(() => expect(style.outlineStyle).toBe('solid'));
        await expect(px(style.outlineWidth)).toBe(2);
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        el.blur();
    },
};

export const Required = {
    render: () => <RadioGroup name="rg-ex-required" legend="Did the session happen?" options={['Yes', 'No']} required labelMarker="required" />,
    play: async ({ canvasElement }) => {
        const group = within(canvasElement).getByRole('radiogroup', { name: 'Did the session happen? (required)' });
        await expect(group.getAttribute('aria-required')).toBe('true');
    },
};

export const Invalid = {
    render: () => <RadioGroup name="rg-ex-invalid" legend="Did the session happen?" options={['Yes', 'No']} required error="Choose an answer." />,
    play: async ({ canvasElement }) => {
        const radios = within(canvasElement).getAllByRole('radio');
        await expect(radios.every((r) => r.getAttribute('aria-invalid') === 'true')).toBe(true);
        await expect(getComputedStyle(radios[0]).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border-danger'));
    },
};

export const ReadOnly = {
    render: () => <RadioGroup name="rg-ex-readonly" legend="Subject" options={subjects} defaultValue="math" readOnly />,
    play: async ({ canvasElement }) => {
        const group = within(canvasElement).getByRole('radiogroup', { name: 'Subject' });
        await expect(group.getAttribute('aria-readonly')).toBe('true');
        await userEvent.click(groupRadio(canvasElement, 'Science'));
        await expect(groupRadio(canvasElement, 'Math')).toHaveAttribute('aria-checked', 'true');
    },
};

export const Disabled = {
    render: () => <RadioGroup name="rg-ex-disabled" legend="Subject" options={subjects} defaultValue="math" disabled />,
    play: async ({ canvasElement }) => {
        const radios = within(canvasElement).getAllByRole('radio');
        await expect(radios.every((r) => r.hasAttribute('data-disabled'))).toBe(true);
        await expect(getComputedStyle(radios[1]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-disabled'));
    },
};

/** Wrap: a legend and options longer than their line take more lines; the group stays inside its well. */
export const Overflow = {
    render: () => (
        <div style={{ width: '280px' /* demo frame */ }}>
            <RadioGroup
                name="rg-overflow"
                legend={LONG_SENTENCE}
                options={[{ value: 'long', label: LONG_TOPIC }, { value: 'short', label: 'Fractions' }]}
                value={null}
                onValueChange={() => {}}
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
