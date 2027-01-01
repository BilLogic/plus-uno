import React from 'react';
import { expectNoStateChange, expectNotAControl } from '@/storybook-docs/lib/label-states.js';
import { expect, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import ProgressBar, { PROGRESS_BAR_APPEARANCES, PROGRESS_BAR_TYPES } from './ProgressBar';
import { Ground } from '@/storybook-docs/lib/ground.jsx';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { contrastRatio, paintedOver, progressContrast, TRACK_ON_PAGE } from '@/storybook-docs/lib/contrast.js';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Progress and loading/Progress bar',
    component: ProgressBar,
    tags: ['!dev', '!autodocs'],
    argTypes: groupArgTypes(ProgressBar, {
        value: { control: { type: 'range', min: 0, max: 100 }, description: 'Value within min to max', table: { category: 'Content' } },
        min: { control: 'number', description: 'Lower bound of the range', table: { category: 'Content' } },
        max: { control: 'number', description: 'Upper bound of the range', table: { category: 'Content' } },
        type: {
            control: 'select',
            options: PROGRESS_BAR_TYPES,
            description: 'progress tracks a task toward completion; measurement shows a reading in a known range',
            table: { category: 'Behavior' },
        },
        appearance: {
            control: 'select',
            options: PROGRESS_BAR_APPEARANCES,
            description: 'success marks completion; inverse reads on a bold background',
            table: { category: 'Design' },
        },
        isIndeterminate: { control: 'boolean', description: 'The duration is unknown', table: { category: 'Behavior' } },
        segments: { control: 'number', description: 'Countable equal pieces (2 or more)', table: { category: 'Behavior' } },
        ariaLabel: { table: { disable: true, category: 'Development' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
    }),
};

const col = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' };

export const Overview = () => (
    <div style={{ width: '100%', minWidth: '200px' /* token gap: 200px */, maxWidth: '100%' }}>
        <ProgressBar value={50} />
    </div>
);
Overview.parameters = {
    docs: { source: { language: 'jsx', code: webAppSourceSnippets.progressBar } },
};

export const Appearances = () => (
    <div style={col}>
        <ProgressBar value={60} appearance="default" />
        <ProgressBar value={100} appearance="success" />
        <div style={{ alignSelf: 'stretch', padding: 'var(--pad-x-lg)', background: 'var(--ds-background-brand-bold)', borderRadius: 'var(--radius-md)' }}>
            <ProgressBar value={60} appearance="inverse" />
        </div>
    </div>
);

/** One story per `appearance` value. */
export const Default = () => <ProgressBar value={60} appearance="default" />;
Default.play = async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole('progressbar');
    const fill = bar.querySelector('.plus-progressbar-fill');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const { trackOnPage, fillOnTrack } = progressContrast(bar, getComputedStyle(bar).backgroundColor, getComputedStyle(fill).backgroundColor);
        await expect(trackOnPage, `track against page, ${mode}`).toBeGreaterThanOrEqual(TRACK_ON_PAGE);
        await expect(fillOnTrack, `fill against track, ${mode}`).toBeGreaterThanOrEqual(3);
        await expect(getComputedStyle(bar).backgroundColor, `track, ${mode}`).toBe(token('--ds-background-neutral-hovered'));
    });
};

export const Success = () => <ProgressBar value={100} appearance="success" />;

export const Inverse = () => (
    <Ground background="--ds-background-brand-bold">
        <ProgressBar value={60} appearance="inverse" />
    </Ground>
);
Inverse.play = async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole('progressbar');
    const fill = bar.querySelector('.plus-progressbar-fill');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const track = paintedOver(getComputedStyle(bar).backgroundColor, token('--ds-background-brand-bold'));
        await expect(contrastRatio(getComputedStyle(fill).backgroundColor, track), `fill against track, ${mode}`).toBeGreaterThanOrEqual(3);
    });
};

/** For a visible percent or description, put the text beside the bar — the bar's own 8px height has no room for it. */
export const WithACaption = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', width: '240px' /* demo frame */ }}>
        <ProgressBar value={68} ariaLabel="68% of goals met" />
        <span className="body-sm">68% of goals met</span>
    </div>
);

export const Indeterminate = () => <ProgressBar isIndeterminate ariaLabel="Loading" />;
Indeterminate.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole('progressbar', { name: 'Loading' });
    await expect(bar.getAttribute('aria-valuenow')).toBeNull();
    await expect(bar.getAttribute('aria-valuemin')).toBe('0');
    await expect(bar.getAttribute('aria-valuemax')).toBe('100');
};

/** Just started: any value above 0 shows at least a full round end; at 0 the bar is empty. */
export const JustStarted = () => (
    <div style={{ ...col, width: '240px' /* demo frame */ }}>
        {[0, 1, 2, 8].map((value) => <ProgressBar key={value} value={value} ariaLabel={`${value}% uploaded`} />)}
    </div>
);
JustStarted.play = async ({ canvasElement }) => {
    const height = tokenLength(canvasElement, '--progress-bar-height');
    const widthAt = (value) => within(canvasElement).getByRole('progressbar', { name: `${value}% uploaded` })
        .querySelector('.plus-progressbar-fill').getBoundingClientRect().width;
    await expect(widthAt(0), 'empty at 0').toBe(0);
    await expect(widthAt(1), 'a full round end at 1%').toBe(height);
    await expect(widthAt(2), 'a full round end at 2%').toBe(height);
    await expect(widthAt(8), 'to scale at 8%').toBeCloseTo(240 * 0.08, 1);
    await expect(within(canvasElement).getByRole('progressbar', { name: '1% uploaded' })).toHaveAttribute('aria-valuenow', '1');
};

/** Measurement: a reading in a known range, such as minutes tutored out of 60. */
export const Measurement = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', width: '240px' /* demo frame */ }}>
        <ProgressBar
            type="measurement"
            value={35}
            min={0}
            max={60}
            ariaLabel="Minutes tutored"
            getValueLabel={(value, details) => `${value} of ${details.max} minutes`}
        />
        <span className="body-sm">35 of 60 minutes tutored</span>
    </div>
);
Measurement.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const meter = canvas.getByRole('meter', { name: 'Minutes tutored' });
    await expect(meter).toHaveAttribute('aria-valuemin', '0');
    await expect(meter).toHaveAttribute('aria-valuemax', '60');
    await expect(meter).toHaveAttribute('aria-valuenow', '35');
    await expect(meter).toHaveAttribute('aria-valuetext', '35 of 60 minutes');
    await expect(meter.querySelector('.plus-progressbar-fill').style.width).toBe('58.3333%');
};

/** Segments: countable steps, such as modules or lessons. */
export const Segments = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', width: '240px' /* demo frame */ }}>
        <ProgressBar
            value={3}
            max={5}
            segments={5}
            ariaLabel="Course modules"
            getValueLabel={(value, details) => `${value} of ${details.max} modules completed`}
        />
        <span className="body-sm">3 of 5 modules completed</span>
    </div>
);
Segments.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole('progressbar', { name: 'Course modules' });
    await expect(bar).toHaveAttribute('aria-valuemin', '0');
    await expect(bar).toHaveAttribute('aria-valuemax', '5');
    await expect(bar).toHaveAttribute('aria-valuenow', '3');
    await expect(bar).toHaveAttribute('aria-valuetext', '3 of 5 modules completed');
    await expect(bar.querySelectorAll('.plus-progressbar-segment')).toHaveLength(5);
    await expect(bar.querySelectorAll('.plus-progressbar-segment--filled')).toHaveLength(3);
};

export const Interactive = {
    args: {
        value: 50,
        min: 0,
        max: 100,
        type: 'progress',
        appearance: 'default',
        isIndeterminate: false,
    },
    render: (args) => (
        <div style={{ width: '100%', minWidth: '200px' /* token gap: 200px */, maxWidth: '480px' /* demo frame */ }}>
            <ProgressBar {...args} />
        </div>
    ),
};

/* ------------------------------------------------------------------- states */


const Subject = (props) => <div style={{ width: '240px' /* demo frame */ }}><ProgressBar value={50} ariaLabel="Goals met" {...props} /></div>;
const root = (canvasElement) => canvasElement.firstElementChild;

/** Rest: progress bar. */
export const Rest = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        const bar = within(canvasElement).getByRole('progressbar', { name: 'Goals met' });
        await expect(bar).toHaveAttribute('aria-valuenow', '50');
        await expect(bar.querySelector('.plus-progressbar-fill').style.width).toBe('50%');
    },
};

/** Hovered: a display component has no hover layer, so nothing moves. */
export const Hovered = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(root(canvasElement), ':hover', 'progress bar');
    },
};

/** Pressed: no pressed layer either. */
export const Pressed = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(root(canvasElement), ':active', 'progress bar');
    },
};

/** Focused: not a control, so Tab skips it. */
export const Focused = {
    render: () => <Subject />,
    play: async ({ canvasElement }) => {
        await expectNotAControl(root(canvasElement), 'progress bar');
    },
};
