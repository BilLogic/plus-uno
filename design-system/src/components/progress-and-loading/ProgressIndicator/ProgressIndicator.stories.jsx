import React, { useEffect, useState } from 'react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { expectGroundUnder } from '@/storybook-docs/lib/label-states.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { progressContrast, TRACK_ON_PAGE } from '@/storybook-docs/lib/contrast.js';
import { reduceMotionFor, restoreMotionRules } from '@/storybook-docs/lib/reduced-motion.js';
import { coveredShare, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';

import ProgressIndicator, {
    PROGRESS_INDICATOR_APPEARANCES,
    PROGRESS_INDICATOR_SIZES,
    PROGRESS_INDICATOR_SPACINGS,
} from './ProgressIndicator';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `ProgressIndicator` — dots showing where you are along the steps of a
 * journey. The test seam is this file: `play:` runs in a real browser.
 */

export default {
    title: 'Components/Progress and loading/Progress indicator',
    component: ProgressIndicator,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Shows the user where they are along the steps of a journey.',
            },
        },
    },
    argTypes: groupArgTypes(ProgressIndicator, {
        appearance: { control: 'select', options: PROGRESS_INDICATOR_APPEARANCES },
        size: { control: 'select', options: PROGRESS_INDICATOR_SIZES },
        spacing: { control: 'select', options: PROGRESS_INDICATOR_SPACINGS },
        onSelect: { table: { disable: true } },
        progress: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    }),
};

const VALUES = ['Session setup', 'Warm-up', 'Practice', 'Reflection'];

export const Default = () => <ProgressIndicator values={VALUES} selectedIndex={1} />;
Default.play = async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.plus-progress-indicator__dot')).toHaveLength(4);
    await expect(
        canvasElement.querySelector('.plus-progress-indicator__dot--selected'),
    ).toBe(canvasElement.querySelectorAll('.plus-progress-indicator__dot')[1]);
};

export const Interactive = (args) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    return (
        <>
            <ProgressIndicator
                {...args}
                values={VALUES}
                selectedIndex={selectedIndex}
                onSelect={({ index }) => setSelectedIndex(index)}
                ariaControls="progress-indicator-panel"
            />
            <div id="progress-indicator-panel" role="tabpanel">{VALUES[selectedIndex]}</div>
        </>
    );
};
Interactive.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole('button');
    await expect(buttons).toHaveLength(4);
    await expect(buttons[0]).toHaveAttribute('aria-current', 'step');

    await fireEvent.click(buttons[2]);
    await expect(buttons[2]).toHaveAttribute('aria-current', 'step');
    await expect(buttons[0]).not.toHaveAttribute('aria-current');
};

export const Appearances = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
        <ProgressIndicator values={VALUES} selectedIndex={1} appearance="default" />
        <ProgressIndicator values={VALUES} selectedIndex={1} appearance="primary" />
        <ProgressIndicator values={VALUES} selectedIndex={1} appearance="help" />
        <div style={{ background: 'var(--ds-background-brand-bold)', padding: 'var(--stack-xl)', borderRadius: 'var(--radius-lg)' }}>
            <ProgressIndicator values={VALUES} selectedIndex={1} appearance="inverted" />
        </div>
    </div>
);

export const Sizes = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
        <ProgressIndicator values={VALUES} selectedIndex={1} size={8} />
        <ProgressIndicator values={VALUES} selectedIndex={1} size={12} />
    </div>
);

export const Spacing = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
        <ProgressIndicator values={VALUES} selectedIndex={1} spacing="spacious" />
        <ProgressIndicator values={VALUES} selectedIndex={1} spacing="default" />
        <ProgressIndicator values={VALUES} selectedIndex={1} spacing="compact" />
    </div>
);

/** Dots that move to the one pressed, starting on the second. */
const Steps = () => {
    const [selectedIndex, setSelectedIndex] = useState(1);
    return <ProgressIndicator values={VALUES} selectedIndex={selectedIndex} onSelect={({ index }) => setSelectedIndex(index)} />;
};

const dots = (canvasElement) => [...canvasElement.querySelectorAll('.plus-progress-indicator__dot')];

/** Rest: a dot is the bold border ground; the current step is a brand pill. */
export const Rest = () => <Steps />;
Rest.play = async ({ canvasElement }) => {
    const all = dots(canvasElement);
    const pill = tokenLength(canvasElement, '--control-md');
    await expect(getComputedStyle(all[0]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-border-bold'));
    await expect(getComputedStyle(all[1]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-brand-bold'));
    await waitFor(() => expect(all[1].getBoundingClientRect().width, 'current pill').toBe(pill));
};

/** Hovered: an unselected dot steps to the subtle icon ground; the current dot keeps its ground. */
export const Hovered = () => <Steps />;
Hovered.play = async ({ canvasElement }) => {
    const all = dots(canvasElement);
    await expectGroundUnder(canvasElement, all[0], ':hover', '--ds-icon-subtle', 'dot');
    await expectGroundUnder(canvasElement, all[1], ':hover', '--ds-background-brand-bold', 'current dot');
};

/** Pressed: an unselected dot steps to the default icon ground. */
export const Pressed = () => <Steps />;
Pressed.play = async ({ canvasElement }) => {
    await expectGroundUnder(canvasElement, dots(canvasElement)[0], ':active', '--ds-icon', 'dot');
};

/** Focused: Tab reaches each dot and draws the 2px ring. */
export const Focused = () => <Steps />;
Focused.play = async ({ canvasElement }) => {
    const first = dots(canvasElement)[0];
    first.focus({ focusVisible: true });
    await expect(first.matches(':focus-visible')).toBe(true);
    const style = getComputedStyle(first);
    await expect(style.outlineStyle).toBe('solid');
    await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
    first.blur();
};

/** Decorative: without `onSelect` the dots are decorative: not buttons, not in the tab order. */
export const Decorative = () => <ProgressIndicator values={VALUES} selectedIndex={1} />;
Decorative.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).queryAllByRole('button')).toHaveLength(0);
    await userEvent.tab();
    await expect(dots(canvasElement).some((dot) => dot === canvasElement.ownerDocument.activeElement)).toBe(false);
};

/** Size 12 reads `--progress-indicator-dot-size-12`, size 8 reads `--progress-indicator-dot-size-8`; no pixel value is set inline. */
export const SizeTokens = () => (
    <>
        <ProgressIndicator values={VALUES} selectedIndex={1} size={8} label="Small" />
        <ProgressIndicator values={VALUES} selectedIndex={1} size={12} label="Large" />
    </>
);
SizeTokens.play = async ({ canvasElement }) => {
    const small = canvasElement.querySelector('[aria-label="Small"] .plus-progress-indicator__dot');
    const large = canvasElement.querySelector('[aria-label="Large"] .plus-progress-indicator__dot');
    await expect(parseFloat(getComputedStyle(large).width)).toBeGreaterThan(parseFloat(getComputedStyle(small).width));
    await expect(canvasElement.querySelector('.plus-progress-indicator').getAttribute('style')).toBeNull();
};

/* ------------------------------------------------------------------ timed */

const fillOf = (dot) => dot.querySelector('.plus-progress-indicator__fill');
const filled = (dot) => coveredShare(dot, fillOf(dot));

const TimedBars = ({ dir }) => (
    <div dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
        <ProgressIndicator values={VALUES} selectedIndex={1} progress={0} label="Start" />
        <ProgressIndicator values={VALUES} selectedIndex={1} progress={0.5} label="Half" />
        <ProgressIndicator values={VALUES} selectedIndex={1} progress={1} label="Full" />
    </div>
);
const timedPill = (canvasElement, name) => canvasElement.querySelector(`[aria-label="${name}"] .plus-progress-indicator__dot--selected`);

// Part way through, the fill is as long as the bar and moved along it. Stretched instead, its round end would flatten.
const expectRoundEnd = async (pill) => {
    await expect(fillOf(pill).getBoundingClientRect().width, 'the fill keeps its shape').toBeCloseTo(pill.getBoundingClientRect().width, 1);
};

/** With `progress`, the current pill draws a bar filled to that fraction; the other dots stay dots. */
export const Timed = () => <TimedBars />;
Timed.play = async ({ canvasElement }) => {
    const current = (name) => timedPill(canvasElement, name);
    const other = canvasElement.querySelector('[aria-label="Half"] .plus-progress-indicator__dot');
    // Probes are read outside waitFor: a probe adds an element, which would wake waitFor again.
    const bar = tokenLength(canvasElement, '--control-md');
    await waitFor(() => expect(current('Half').getBoundingClientRect().width).toBe(bar));
    await expect(other.getBoundingClientRect().width).toBe(tokenLength(canvasElement, '--progress-indicator-dot-size-8'));
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        const { trackOnPage, fillOnTrack } = progressContrast(current('Half'), getComputedStyle(current('Half')).backgroundColor, getComputedStyle(fillOf(current('Half'))).backgroundColor);
        await expect(trackOnPage, `track against page, ${mode}`).toBeGreaterThanOrEqual(TRACK_ON_PAGE);
        await expect(fillOnTrack, `fill against track, ${mode}`).toBeGreaterThanOrEqual(3);
        await expect(getComputedStyle(current('Half')).backgroundColor, `track, ${mode}`).toBe(token('--ds-background-neutral-hovered'));
        await expect(getComputedStyle(fillOf(current('Half'))).backgroundColor, `fill, ${mode}`).toBe(token('--ds-background-brand-bold'));
    });
    await expect(filled(current('Start'))).toBe(0);
    await expect(filled(current('Half'))).toBeCloseTo(0.5);
    await expect(filled(current('Full'))).toBe(1);
    await expectRoundEnd(current('Half'));
};

/** Right to left, the fill slides in from the right. */
export const TimedRightToLeft = () => <TimedBars dir="rtl" />;
TimedRightToLeft.play = async ({ canvasElement }) => {
    const half = timedPill(canvasElement, 'Half');
    const size = tokenLength(canvasElement, '--control-md');
    await waitFor(() => expect(half.getBoundingClientRect().width).toBe(size));
    await expect(filled(timedPill(canvasElement, 'Start'))).toBe(0);
    await expect(filled(half)).toBeCloseTo(0.5);
    await expect(filled(timedPill(canvasElement, 'Full'))).toBe(1);
    await expect(fillOf(half).getBoundingClientRect().left, 'the left half is still track').toBeGreaterThan(half.getBoundingClientRect().left);
    await expectRoundEnd(half);
};

/** Under reduced motion the bar never moves: it shows full, in either direction. */
export const TimedReducedMotion = () => (
    <>
        <TimedBars />
        <TimedBars dir="rtl" />
    </>
);
TimedReducedMotion.beforeEach = ({ canvasElement }) => () => restoreMotionRules(canvasElement.ownerDocument);
TimedReducedMotion.play = async ({ canvasElement }) => {
    const pills = [...canvasElement.querySelectorAll('.plus-progress-indicator__dot--selected')];
    await reduceMotionFor(fillOf(pills[0]));
    for (const pill of pills) await expect(filled(pill)).toBe(1);
};

/** A clock drives `progress`: the bar fills over the step's time, then the next dot takes it. Here each step lasts two seconds, once through. */
export const Clock = () => {
    const [step, setStep] = useState({ index: 0, progress: 0 });
    useEffect(() => {
        let frame = 0;
        let start = 0;
        const tick = (now) => {
            if (!start) start = now;
            const elapsed = (now - start) / 2000;
            if (elapsed >= VALUES.length) {
                setStep({ index: VALUES.length - 1, progress: 1 });
                return;
            }
            setStep({ index: Math.floor(elapsed), progress: elapsed % 1 });
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, []);
    return <ProgressIndicator values={VALUES} selectedIndex={step.index} progress={step.progress} label="Slides" />;
};
Clock.play = async ({ canvasElement }) => {
    const current = () => canvasElement.querySelector('.plus-progress-indicator__dot--selected');
    await waitFor(() => expect(filled(current())).toBeGreaterThan(0.1), { timeout: 3000 });
};

/** Interactive and timed together, as in a carousel: every dot is a button with a target of at least 24. */
export const TimedInteractive = () => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    return (
        <ProgressIndicator values={VALUES} selectedIndex={selectedIndex} progress={1} onSelect={({ index }) => setSelectedIndex(index)} label="Slides" />
    );
};
TimedInteractive.play = async ({ canvasElement }) => {
    const buttons = within(canvasElement).getAllByRole('button');
    const target = tokenLength(canvasElement, '--control-sm');
    for (const button of buttons) {
        const area = getComputedStyle(button, '::before');
        await expect(parseFloat(area.height), 'target height').toBeGreaterThanOrEqual(target);
        await expect(button.getBoundingClientRect().width - 2 * parseFloat(area.left), 'target width').toBeGreaterThanOrEqual(target);
    }
    const bar = tokenLength(canvasElement, '--control-md');
    await userEvent.click(buttons[2]);
    await expect(buttons[2]).toHaveAttribute('aria-current', 'step');
    await waitFor(() => expect(buttons[2].getBoundingClientRect().width).toBe(bar));
};
