import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { px, probe, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { expectChoiceReadOnly } from '@/storybook-docs/lib/field-states.js';
import Toggle from './Toggle';
import { reduceMotionFor, restoreMotionRules } from '@/storybook-docs/lib/reduced-motion.js';
import { LONG_SENTENCE, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';

export const Motion = {
    render: () => <Toggle label="Session reminders" />,
    beforeEach: ({ canvasElement }) => () => restoreMotionRules(canvasElement.ownerDocument),
    play: async ({ canvasElement }) => {
        const toggle = within(canvasElement).getByRole('switch');
        const thumb = toggle.querySelector('.plus-toggle-thumb');
        const style = getComputedStyle(thumb);
        await expect(style.transitionTimingFunction).toBe(
            probe(thumb, 'transitionTimingFunction', 'var(--ds-motion-spatial-fast)'),
        );
        await userEvent.click(toggle);
        await expect(toggle).toHaveAttribute('aria-checked', 'true');
        await reduceMotionFor(thumb);
        await expect(getComputedStyle(thumb).transitionDuration).toBe(
            probe(thumb, 'transitionDuration', 'var(--ds-motion-appearance-fast-duration)'),
        );
        // The thumb stops sliding and fades in place instead.
        await expect(getComputedStyle(thumb).transitionProperty, 'no slide').toBe('none');
        await expect(getComputedStyle(thumb).animationName, 'the fade, checked').toBe('plus-reduced-fade-on');
        await userEvent.click(toggle);
        await expect(toggle).toHaveAttribute('aria-checked', 'false');
        await expect(getComputedStyle(thumb).animationName, 'the fade restarts, unchecked').toBe('plus-reduced-fade-off');
        await waitFor(() => expect(getComputedStyle(thumb).transform).toBe('none'));
    },
};

export default {
    title: 'Components/Forms and inputs/Toggle',
    component: Toggle,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A toggle turns one setting on or off, and the change takes effect at once. It comes in two sizes: 16 for pages with many toggles, 20 to call attention to one setting.',
            },
        },
    },
    argTypes: {
        children: {
            storyOnly: true,
            table: { disable: true },
        },
        onClick: { table: { disable: true } },
        style: { table: { disable: true } },
        label: {
            control: 'text',
            table: { category: 'Content' },
        },
        size: {
            control: 'inline-radio',
            options: [16, 20],
            table: { category: 'Design' },
        },
        disabled: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        isLoading: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        readOnly: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        checked: { table: { disable: true, category: 'Development' } },
        id: { control: false, table: { disable: true, category: 'Development' } },
        name: { table: { disable: true, category: 'Development' } },
        value: { table: { disable: true, category: 'Development' } },
        defaultChecked: { table: { disable: true, category: 'Development' } },
        onChange: { table: { disable: true, category: 'Development' } },
        onCheckedChange: { table: { disable: true, category: 'Development' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
    },
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', maxWidth: '360px' /* token gap: 360px */ };

export const Overview = () => (
    <div style={{ maxWidth: '600px' /* token gap: 600px */ }}>
        <Toggle id="toggle-overview" name="toggle-overview" label="Session reminders" defaultChecked />
    </div>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formToggle }
    }
};

/** 16 is the default; 20 calls attention to one setting. */
export const Sizes = () => (
    <div style={stack}>
        <Toggle id="toggle-16" label="Email reminders" size={16} defaultChecked />
        <Toggle id="toggle-20" label="Session alerts" size={20} defaultChecked />
    </div>
);
Sizes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const small = canvas.getByRole('switch', { name: 'Email reminders' });
    const large = canvas.getByRole('switch', { name: 'Session alerts' });
    await expect(px(getComputedStyle(small).height), 'size 16 track height').toBe(16);
    await expect(px(getComputedStyle(small).width), 'size 16 track width').toBe(32);
    await expect(px(getComputedStyle(large).height), 'size 20 track height').toBe(20);
    await expect(px(getComputedStyle(large).width), 'size 20 track width').toBe(40);
};

/** Off, on, and disabled in each position. */
export const States = () => (
    <div style={stack}>
        <Toggle id="toggle-off" label="Session alerts" />
        <Toggle id="toggle-on" label="Email reminders" defaultChecked />
        <Toggle id="toggle-disabled" label="Auto-assign cover" disabled />
        <Toggle id="toggle-disabled-on" label="Family recap" disabled defaultChecked />
    </div>
);

/** Loading: a change is being saved. A spinner shows, input is ignored and `aria-busy` is set. */
export const Loading = () => (
    <Toggle id="toggle-loading" label="Saving the setting" defaultChecked isLoading />
);
Loading.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('switch', { name: 'Saving the setting' });
    await expect(control.getAttribute('aria-busy')).toBe('true');
    await expect(canvas.getByRole('status')).toBeTruthy();
    await userEvent.click(control);
    await expect(control.getAttribute('aria-checked')).toBe('true');
};

/** Short and long labels. */
export const Content = () => (
    <div style={stack}>
        <Toggle id="toggle-short" label="Reminders" defaultChecked />
        <Toggle id="toggle-long" label="Email reminders for all upcoming sessions" />
    </div>
);

export const Interactive = (args) => {
    const [checked, setChecked] = useState(false);

    return (
        <Toggle
            id="toggle-interactive"
            name="toggle-interactive"
            label={args.label}
            checked={checked}
            size={args.size}
            disabled={args.disabled}
            readOnly={args.readOnly}
            onCheckedChange={setChecked}
        />
    );
};

Interactive.args = {
    label: 'Session reminders',
    size: 16,
    disabled: false,
    readOnly: false,
};

/**
 * Read-only: the setting is shown at full contrast and stays in the tab order,
 * and clicking does not change it.
 */
export const ReadOnly = () => (
    <Toggle id="toggle-readonly" label="Auto-assign substitutes" defaultChecked readOnly />
);
ReadOnly.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('switch', { name: 'Auto-assign substitutes' });
    await expect(control.getAttribute('aria-readonly')).toBe('true');
    await userEvent.click(control);
    await expect(control.getAttribute('aria-checked')).toBe('true');
    await expectChoiceReadOnly(canvasElement, control, 'toggle');
};

/** Space switches it, once per press. Enter is left to the form around it. */
export const KeyboardToggle = () => {
    const [changes, setChanges] = useState(0);
    return (
        <>
            <Toggle id="toggle-keys" label="Send reminders" onCheckedChange={() => setChanges((n) => n + 1)} />
            <output data-testid="toggle-changes">{changes}</output>
        </>
    );
};
KeyboardToggle.parameters = { docs: { disable: true } };
KeyboardToggle.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('switch', { name: 'Send reminders' });
    await userEvent.tab();
    await expect(control).toHaveFocus();
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await userEvent.keyboard(' ');
    await waitFor(() => expect(control).toHaveAttribute('aria-checked', 'true'));
    await userEvent.keyboard('{Enter}');
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    await waitFor(() => expect(control).toHaveAttribute('aria-checked', 'false'));
    await expect(canvas.getByTestId('toggle-changes')).toHaveTextContent('2');
};

/** Keyboard focus: the focus-ring role, 2px wide and 2px off the track, as on Checkbox and Radio. */
export const KeyboardFocus = () => <Toggle id="toggle-focus" label="Send reminders" defaultChecked />;
KeyboardFocus.parameters = { docs: { disable: true } };
KeyboardFocus.play = async ({ canvasElement }) => {
    const control = within(canvasElement).getByRole('switch', { name: 'Send reminders' });
    control.style.transition = 'none';
    await userEvent.tab();
    await expect(document.activeElement).toBe(control);
    const style = getComputedStyle(control);
    await waitFor(() => expect(style.outlineStyle).toBe('solid'));
    await expect(px(style.outlineWidth), 'ring width').toBe(2);
    await expect(px(style.outlineOffset), 'ring gap').toBe(2);
    await expect(style.boxShadow, 'no second ring').toBe('none');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(style.outlineColor, `${mode}: ring color`).toBe(token('--ds-border-focused'));
    });
};

/**
 * Track colors: neutral bold off and Lagoon on, each stepping to its named
 * hovered step; the thumb is `icon.inverse`, and a disabled toggle takes the
 * disabled fill with an `icon.disabled` thumb in both positions.
 */
export const TrackColors = () => (
    <div style={stack}>
        <Toggle id="toggle-c-off" label="Session alerts" />
        <Toggle id="toggle-c-on" label="Email reminders" defaultChecked />
        <Toggle id="toggle-c-dis" label="Auto-assign cover" disabled />
        <Toggle id="toggle-c-dis-on" label="Family recap" disabled defaultChecked />
    </div>
);
TrackColors.parameters = { docs: { disable: true } };
TrackColors.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const control = (name) => canvas.getByRole('switch', { name });
    const fill = (el) => getComputedStyle(el).backgroundColor;
    const hovered = (el) => withForcedPseudo(el, ':hover', () => getComputedStyle(el).backgroundColor);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(fill(control('Session alerts')), `${mode}: off track`).toBe(token('--ds-background-neutral-bold'));
        await expect(fill(control('Email reminders')), `${mode}: on track`).toBe(token('--ds-background-selected-bold'));
        await expect(hovered(control('Session alerts')), `${mode}: off hovered`).toBe(token('--ds-background-neutral-bold-hovered'));
        await expect(hovered(control('Email reminders')), `${mode}: on hovered`).toBe(token('--ds-background-selected-bold-hovered'));
        const thumb = (el) => el.querySelector('.plus-toggle-thumb');
        await expect(getComputedStyle(thumb(control('Email reminders'))).backgroundColor, `${mode}: thumb`).toBe(token('--ds-icon-inverse'));
        for (const name of ['Auto-assign cover', 'Family recap']) {
            await expect(fill(control(name)), `${mode}: ${name} track`).toBe(token('--ds-background-disabled'));
            await expect(getComputedStyle(thumb(control(name))).backgroundColor, `${mode}: ${name} thumb`).toBe(token('--ds-icon-disabled'));
            // The label changes color; it does not fade.
            const label = canvas.getByText(name).closest('.plus-toggle-label');
            await expect(getComputedStyle(label).color, `${mode}: ${name} label`).toBe(token('--ds-text-disabled'));
            await expect(getComputedStyle(label).opacity, `${mode}: ${name} label does not fade`).toBe('1');
        }
    });
};

/** One story per state, for the Examples tab. */
const switchOf = (canvasElement, name) => within(canvasElement).getByRole('switch', { name });

export const Unchecked = {
    render: () => <Toggle id="toggle-ex-off" label="Send reminders" />,
    play: async ({ canvasElement }) => {
        const el = switchOf(canvasElement, 'Send reminders');
        await expect(el).toHaveAttribute('aria-checked', 'false');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral-bold'));
    },
};

export const Checked = {
    render: () => <Toggle id="toggle-ex-on" label="Send reminders" defaultChecked />,
    play: async ({ canvasElement }) => {
        const el = switchOf(canvasElement, 'Send reminders');
        await expect(el).toHaveAttribute('aria-checked', 'true');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-bold'));
    },
};

export const Hovered = {
    render: () => <Toggle id="toggle-ex-hover" label="Send reminders" />,
    play: async ({ canvasElement }) => {
        const el = switchOf(canvasElement, 'Send reminders');
        el.style.transition = 'none';
        const fill = withForcedPseudo(el, ':hover', () => getComputedStyle(el).backgroundColor);
        await expect(fill).toBe(tokenColor(canvasElement, '--ds-background-neutral-bold-hovered'));
    },
};

export const HoveredOn = {
    render: () => <Toggle id="toggle-ex-hover-on" label="Send reminders" defaultChecked />,
    play: async ({ canvasElement }) => {
        const el = switchOf(canvasElement, 'Send reminders');
        el.style.transition = 'none';
        const fill = withForcedPseudo(el, ':hover', () => getComputedStyle(el).backgroundColor);
        await expect(fill).toBe(tokenColor(canvasElement, '--ds-background-selected-bold-hovered'));
    },
};

export const Focused = {
    render: () => <Toggle id="toggle-ex-focus" label="Send reminders" defaultChecked />,
    play: async ({ canvasElement }) => {
        const el = switchOf(canvasElement, 'Send reminders');
        el.style.transition = 'none';
        el.focus({ focusVisible: true });
        const style = getComputedStyle(el);
        await waitFor(() => expect(style.outlineStyle).toBe('solid'));
        await expect(px(style.outlineWidth)).toBe(2);
        await expect(px(style.outlineOffset)).toBe(2);
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        el.blur();
    },
};

export const Disabled = {
    render: () => <Toggle id="toggle-ex-disabled" label="Not available" disabled defaultChecked />,
    play: async ({ canvasElement }) => {
        const el = switchOf(canvasElement, 'Not available');
        await expect(el).toHaveAttribute('data-disabled');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-disabled'));
    },
};

/** A toggle disabled for a prerequisite the person can fix here; the reason is visible text beside it. */
export const DisabledWithReason = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
            <Toggle id="toggle-ex-reason" label="Share notes" disabled />
            <span>Add a co-tutor to share notes.</span>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(switchOf(canvasElement, 'Share notes')).toHaveAttribute('data-disabled');
        await expect(canvas.getByText('Add a co-tutor to share notes.')).toBeVisible();
    },
};

/** Wrap: a label longer than its line takes more lines beside the switch, which keeps its size. */
export const Overflow = {
    render: () => (
        <div style={{ width: '260px' /* demo frame */ }}>
            <Toggle id="toggle-overflow" label={LONG_SENTENCE} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const toggle = within(canvasElement).getByRole('switch');
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(toggle, canvasElement.firstElementChild);
        await expect(canvasElement).toHaveTextContent(LONG_SENTENCE);
        await expect(toggle.getBoundingClientRect().width).toBeGreaterThan(0);
    },
};
