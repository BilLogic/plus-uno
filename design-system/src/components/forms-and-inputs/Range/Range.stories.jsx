import React, { useEffect, useState } from 'react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import Range from './Range';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Range',
    component: Range,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A range lets a person choose an approximate value on a slider, between a minimum and a maximum. The track fills from the start to the thumb.',
            },
        },
    },
    argTypes: groupArgTypes(Range, {
        children: {
            table: { disable: true },
        },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        style: { table: { disable: true } },
        value: {
            control: { type: 'range', min: 0, max: 100, step: 1 },
            table: { category: 'Content' },
        },
        min: {
            control: 'number',
            table: { category: 'Behavior' },
        },
        max: {
            control: 'number',
            table: { category: 'Behavior' },
        },
        step: {
            control: 'number',
            table: { category: 'Behavior' },
        },
        disabled: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        appearance: { control: 'inline-radio', options: ['standard', 'strip'], table: { category: 'Content' } },
        largeStep: { control: 'number', table: { category: 'Behavior' } },
        minStepsBetweenThumbs: { control: 'number', table: { category: 'Behavior' } },
        thumbLabels: { control: 'object', table: { category: 'Content' } },
        id: { control: false, table: { disable: true, category: 'Development' } },
        name: { control: false, table: { disable: true, category: 'Development' } },
        defaultValue: { control: false, table: { disable: true, category: 'Development' } },
        onValueChange: { control: false, table: { disable: true, category: 'Development' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
    }),
};

export const Overview = () => {
    const [value, setValue] = useState(50);

    return (
        <div style={{ maxWidth: 'var(--panel-max-width)' }}>
            <Range
                id="range-overview"
                label="Volume"
                min={0}
                max={100}
                value={value}
                onValueChange={setValue}/>
        </div>
    );
};
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.formRange }
    }
};

/** The label sits directly above the slider, aligned left. A hidden label still names it. */
export const Labels = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', maxWidth: 'var(--panel-max-width)' }}>
        <Range id="range-visible" label="Zoom" defaultValue={30}/>
        <Range id="range-hidden" label="Brightness" showLabel={false} defaultValue={70}/>
    </div>
);

/** The thumb at the start, the middle and the end of the span. */
export const Positions = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)', maxWidth: 'var(--panel-max-width)' }}>
        <Range id="range-start" label="At the start" defaultValue={0}/>
        <Range id="range-middle" label="In the middle" defaultValue={50}/>
        <Range id="range-end" label="At the end" defaultValue={100}/>
    </div>
);

/** Disabled takes the disabled fill on the track and the thumb. */
export const Disabled = () => (
    <div style={{ maxWidth: 'var(--panel-max-width)' }}>
        <Range id="range-disabled" label="Zoom" defaultValue={40} disabled/>
    </div>
);
Disabled.play = async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole('slider', { name: 'Zoom' });
    await expect(slider.disabled).toBe(true);
};

export const Interactive = (args) => {
    const [value, setValue] = useState(args.value);

    useEffect(() => {
        setValue(args.value);
    }, [args.value]);

    return (
        <div style={{ maxWidth: 'var(--panel-max-width)' }}>
            <Range
                id="range-interactive"
                label="Range value"
                value={value}
                onValueChange={setValue}
                min={args.min}
                max={args.max}
                step={args.step}
                disabled={args.disabled}/>
        </div>
    );
};

Interactive.args = {
    value: 50,
    min: 0,
    max: 100,
    step: 1,
    disabled: false,
};

/** `onValueChange` gets the value as a number, then the details with the event. */
export const ReportsNumber = () => {
    const [value, setValue] = useState(50);
    const [seen, setSeen] = useState('none');

    return (
        <div style={{ maxWidth: 'var(--panel-max-width)' }}>
            <Range
                id="range-number"
                label="Reported"
                value={value}
                onValueChange={(next, details) => {
                    setSeen(`${typeof next}:${next}:${details.event.type}`);
                    setValue(next);
                }}/>
            <p data-testid="range-seen">{seen}</p>
        </div>
    );
};
ReportsNumber.parameters = { docs: { disable: true } };
ReportsNumber.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    fireEvent.input(canvas.getByRole('slider', { name: 'Reported' }), { target: { value: '72' } });
    await waitFor(() => expect(canvas.getByTestId('range-seen').textContent).toBe('number:72:input'));
};

/** The thumb reports its span and its value through ARIA, independent of what is on screen. */
export const Aria = () => (
    <div style={{ maxWidth: 'var(--panel-max-width)' }}>
        <Range id="range-aria" label="Volume" min={10} max={90} defaultValue={40} />
    </div>
);
Aria.parameters = { docs: { disable: true } };
Aria.play = async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole('slider', { name: 'Volume' });
    // The real input's own `min`, `max` and value give the browser's
    // accessibility tree the range and where it stands in it.
    await expect(slider).toHaveAttribute('min', '10');
    await expect(slider).toHaveAttribute('max', '90');
    await expect(slider.value).toBe('40');
    await expect(slider).toHaveAttribute('aria-valuetext', '40');
};

/** Arrow keys step the value; Home and End jump to the span's ends. */
export const Keyboard = () => {
    const [value, setValue] = useState(50);
    return (
        <div style={{ maxWidth: 'var(--panel-max-width)' }}>
            <Range id="range-keyboard" label="Keyboard" value={value} onValueChange={setValue} />
        </div>
    );
};
Keyboard.parameters = { docs: { disable: true } };
Keyboard.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByRole('slider', { name: 'Keyboard' });

    slider.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(slider.value).toBe('51'));

    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await waitFor(() => expect(slider.value).toBe('49'));

    await userEvent.keyboard('{End}');
    await waitFor(() => expect(slider.value).toBe('100'));

    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(slider.value).toBe('0'));
};

/** One story per state, for the Examples tab. */
const frame = { maxWidth: 'var(--panel-max-width)' };
const thumbOf = (canvasElement) => canvasElement.querySelector('.plus-form-range-thumb');

export const Rest = {
    render: () => (
        <div style={frame}>
            <Range id="range-ex-rest" label="Zoom" defaultValue={40} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const thumb = thumbOf(canvasElement);
        await expect(getComputedStyle(thumb).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-bold'));
        await expect(within(canvasElement).getByRole('slider', { name: 'Zoom' }).value).toBe('40');
    },
};

export const Hovered = {
    render: () => (
        <div style={frame}>
            <Range id="range-ex-hover" label="Zoom" defaultValue={40} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const thumb = thumbOf(canvasElement);
        thumb.style.transition = 'none';
        const fill = withForcedPseudo(thumb, ':hover', () => getComputedStyle(thumb).backgroundColor);
        await expect(fill).toBe(tokenColor(canvasElement, '--ds-background-selected-bold-hovered'));
    },
};

/** Dragging reads the same as hover: the thumb is being held. */
export const Pressed = {
    render: () => (
        <div style={frame}>
            <Range id="range-ex-pressed" label="Zoom" defaultValue={40} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const thumb = thumbOf(canvasElement);
        thumb.style.transition = 'none';
        thumb.setAttribute('data-dragging', '');
        await expect(getComputedStyle(thumb).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-bold-hovered'));
        thumb.removeAttribute('data-dragging');
    },
};

export const Focused = {
    render: () => (
        <div style={frame}>
            <Range id="range-ex-focus" label="Zoom" defaultValue={40} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const thumb = thumbOf(canvasElement);
        thumb.style.transition = 'none';
        within(canvasElement).getByRole('slider', { name: 'Zoom' }).focus({ focusVisible: true });
        const style = getComputedStyle(thumb);
        await waitFor(() => expect(style.outlineStyle).toBe('solid'));
        await expect(px(style.outlineWidth)).toBe(2);
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        document.activeElement.blur();
    },
};

export const DisabledState = {
    render: () => (
        <div style={frame}>
            <Range id="range-ex-disabled" label="Zoom" defaultValue={40} disabled />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const thumb = thumbOf(canvasElement);
        await expect(within(canvasElement).getByRole('slider', { name: 'Zoom' }).disabled).toBe(true);
        await expect(getComputedStyle(thumb).backgroundColor).toBe(tokenColor(canvasElement, '--ds-icon-disabled'));
    },
};

/** Two numbers draw two handles. They stop at each other, and Tab reaches each. */
export const TwoHandles = () => (
    <div style={{ maxWidth: 'var(--panel-max-width)' }}>
        <Range label="Session minutes" thumbLabels={['Warm-up ends', 'Wrap-up starts']} defaultValue={[10, 50]} max={60} minStepsBetweenThumbs={5} />
    </div>
);

export const TwoHandlesKeys = () => <TwoHandles />;
TwoHandlesKeys.parameters = { docs: { disable: true } };
TwoHandlesKeys.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const start = canvas.getByRole('slider', { name: 'Warm-up ends' });
    start.focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(start.value).toBe('45'));
    await expect(canvas.getByRole('slider', { name: 'Wrap-up starts' }).value).toBe('50');
};

/** `appearance="strip"` draws a tall track with a bar for each handle; `children` draw marks over it. */
export const Strip = () => (
    <div style={{ maxWidth: 'var(--panel-max-width)' }}>
        <Range appearance="strip" label="Clip" thumbLabels={['Clip start', 'Clip end']} min={360} max={600} defaultValue={[420, 570]} largeStep={10}>
            <span aria-hidden="true" style={{ position: 'absolute', insetBlock: 0, insetInlineStart: '54%', inlineSize: 'var(--border-width-selected)', backgroundColor: 'var(--ds-text)', pointerEvents: 'none' }} />
        </Range>
    </div>
);
