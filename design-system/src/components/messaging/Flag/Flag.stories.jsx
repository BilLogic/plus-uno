import { expectOverlayExit, settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { pressTwice } from '@/storybook-docs/lib/test-viewport.js';
import { useFlagQueue } from '@/lib/flagStackMotion';
import React, { StrictMode, useState } from 'react';
import { expectHovered, expectPressed, expectFocusRing } from '@/storybook-docs/lib/button-states.js';
import { expectNoStateChange } from '@/storybook-docs/lib/label-states.js';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';
import { contrastRatio } from '@/storybook-docs/lib/contrast.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import Flag, { FlagGroup, FLAG_APPEARANCES } from './Flag';
import { Button } from '@/components';
import { SoundProvider, useSound } from '@/sound';
import { Illustration } from '@/storybook-docs/illustrations/Illustration.jsx';
import { Screen, Section } from '@/storybook-docs/illustrations/primitives.jsx';
import { LONG_TUTOR, LONG_TOPIC, LONG_SENTENCE, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { expectOnTextEdge } from '../../_internal/linePlays';
import { groupArgTypes } from '@/lib/propGroups.js';
import { Closable } from '@/storybook-docs/lib/try-it.jsx';

export default {
    title: 'Components/Messaging/Flag',
    component: Flag,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'A message that lands on its own, over the page, and goes away when it is read or resolved.'
            }
        }
    },
    argTypes: groupArgTypes(Flag, {
        children: { table: { disable: true } },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        appearance: {
            control: 'select',
            options: FLAG_APPEARANCES,
            table: { category: 'Design' }
        },
        icon: {
            control: false,
            table: { category: 'Design' }
        },
        position: {
            storyOnly: true,
            control: 'select',
            options: ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-end'],
            table: { category: 'Layout' }
        },
        title: {
            control: 'text',
            table: { category: 'Content' }
        },
        open: {
            control: 'boolean',
            table: { category: 'Behavior' }
        },
        autohide: {
            control: 'boolean',
            table: { category: 'Behavior' }
        },
        delay: {
            control: 'number',
            table: { category: 'Behavior' }
        },
        id: {
            control: false,
            table: { disable: true, category: 'Development' }
        },
        className: {
            control: false,
            table: { disable: true, category: 'Development' }
        },
        onOpenChange: {
            table: { disable: true, category: 'Development' }
        }
    })
};

export const Overview = () => (
    <FlagGroup style={{ padding: 'var(--card-pad)' }} containerPosition="static">
        <Closable>
            {(close) => (
                <Flag title="Notes copied" timestamp="Just now" autohide={false} onOpenChange={(open) => !open && close()}>
                    The session notes are on your clipboard.
                </Flag>
            )}
        </Closable>
    </FlagGroup>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.flag }
    }
};

/** One appearance per story, for the docs page's Appearance section. */
const appearanceStory = (appearance, title, message, props = {}) => {
    const bold = appearance !== 'normal';
    const story = () => (
        <FlagGroup containerPosition="static">
            <Closable>
                {(close) => (
                    <Flag
                        appearance={appearance}
                        title={title}
                        timestamp="Just now"
                        autohide={false}
                        defaultExpanded={bold}
                        onOpenChange={(open) => !open && close()}
                        actions={props.actions?.map((action) => ({ ...action, onClick: close }))}
                    >
                        {message}
                    </Flag>
                )}
            </Closable>
        </FlagGroup>
    );
    story.play = async ({ canvasElement }) => {
        const flag = canvasElement.querySelector('.plus-flag');
        await expect(flag).toHaveClass(`plus-flag--${appearance}`);
        // Appearance decides the controls: × on the default flag only, a chevron on a bold one.
        await expect(!!within(flag).queryByRole('button', { name: 'Dismiss flag' }), 'dismiss × only on normal').toBe(!bold);
        await expect(!!within(flag).queryByRole('button', { name: 'Collapse' }), 'chevron only on bold').toBe(bold);
    };
    return story;
};

export const Normal = appearanceStory('normal', 'Notes copied', 'The session notes are on your clipboard.');
export const Information = appearanceStory('information', 'Schedule updated', 'Your Monday sessions now start at 4:00 PM.');
export const Success = appearanceStory('success', 'Plan saved', 'Your session plan is saved for Monday.');
export const Warning = appearanceStory('warning', 'Connection is slow', 'Some changes may take longer to save.', { actions: [{ text: 'Retry' }] });
/** Named so the export does not shadow the global `Error`. */
export const ErrorAppearance = appearanceStory('error', 'Upload failed', 'The file was larger than 10 MB.', { actions: [{ text: 'Try again' }] });
ErrorAppearance.storyName = 'Error';
/**
 * A failure in the background (a sync that did not finish) is an error Flag with
 * Try again. It sets no `autohide`, because error never closes itself: it stays
 * until its action resolves it.
 */
export const BackgroundFailure = () => (
    <FlagGroup containerPosition="static">
        <Closable>
            {(close) => (
                <Flag appearance="error" defaultExpanded title="Notes didn't sync" timestamp="Just now" actions={[{ text: 'Try again', onClick: close }]}>
                    Your latest changes are saved on this device only.
                </Flag>
            )}
        </Closable>
    </FlagGroup>
);
BackgroundFailure.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const flag = canvasElement.querySelector('.plus-flag');
    await waitFor(() => expect(canvasElement.ownerDocument.querySelector('[aria-live="assertive"]'), 'a failure interrupts').toHaveTextContent("Notes didn't sync"));
    // Read once the enter fade has begun: at its first frame the flag is still at opacity 0.
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Try again' }), 'retry in the flag').toBeVisible());
    await expect(canvas.queryByRole('button', { name: 'Dismiss flag' }), 'a bold flag has no ×').toBeNull();
};

export const Bold = appearanceStory('error', 'Upload failed', 'The file was larger than 10 MB.', { actions: [{ text: 'Try again' }] });
/** On the bold fill the chevron takes the inverse icon and sits on the title's line; actions are buttons. */
Bold.play = async ({ canvasElement }) => {
    const flag = canvasElement.querySelector('.plus-flag--bold');
    const ground = getComputedStyle(flag).backgroundColor;
    const title = flag.querySelector('.plus-flag-title').getBoundingClientRect();
    for (const name of ['Collapse']) {
        const button = within(flag).getByRole('button', { name });
        const glyph = getComputedStyle(button.querySelector('i')).color;
        const ratio = contrastRatio(glyph, ground);
        await expect(ratio, `${name} glyph on the bold fill is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
        const box = button.getBoundingClientRect();
        await expect(Math.round(box.height), `${name} is compact`).toBe(24);
        const offset = Math.abs((box.top + box.bottom) / 2 - (title.top + title.bottom) / 2);
        await expect(offset, `${name} is centered on the title line`).toBeLessThanOrEqual(1);
    }
    const action = await waitFor(() => {
        const found = within(flag).getByRole('button', { name: 'Try again' });
        expect(found, 'bold actions are buttons').toBeVisible();
        return found;
    });
    await expect(action.classList.contains('plus-btn'), 'a bold action is the PLUS Button').toBe(true);
    await expect(getComputedStyle(action).textDecorationLine, 'a bold action is not an underlined link').toBe('none');
    await expect(Math.round(action.getBoundingClientRect().height), 'a bold action is compact').toBe(24);
    const label = getComputedStyle(action).color;
    const labelRatio = contrastRatio(label, ground);
    await expect(labelRatio, `action label on the bold fill is ${labelRatio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
};

const FlagInteractiveWrapper = ({ appearance, position, title, children, open, autohide, delay }) => {
    const [isOpen, setIsOpen] = useState(open);

    React.useEffect(() => {
        setIsOpen(open);
    }, [open]);

    return (
        <div className="plus-flag-interactive-demo">
            <FlagGroup position={position} style={{ padding: 'var(--card-pad)' }}>
                <Flag
                    open={isOpen}
                    onOpenChange={(open) => !open && setIsOpen(false)}
                    title={title}
                    appearance={appearance}
                    timestamp="Just now"
                    delay={delay}
                    autohide={autohide}
                >
                    {children}
                </Flag>
            </FlagGroup>
            <div className="plus-flag-interactive-demo__trigger">
                <Button appearance="primary" text="Show flag" onClick={() => setIsOpen(true)} />
            </div>
        </div>
    );
};

export const Interactive = (args) => <FlagInteractiveWrapper {...args} />;
Interactive.args = {
    open: false,
    appearance: 'success',
    position: 'top-end',
    title: 'Plan saved',
    children: 'Your session plan is saved for Monday.',
    autohide: false,
    delay: 3000
};
Interactive.parameters = {
    controls: { exclude: ['position'] },
    docs: {
        description: {
            story:
                'Preview keeps the flag centered. In product code, `position` on `FlagGroup` still controls fixed corner placement.',
        },
    },
};

const FLAG_STYLE_LIST = FLAG_APPEARANCES;

/**
 * One flag per appearance, stacked. `flagProps(appearance)` supplies what
 * differs per story (test id, visibility, body); `children` follows the stack.
 */
const FlagPerStyle = ({ flagProps, children }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'flex-start' }}>
        {FLAG_STYLE_LIST.map((style) => (
            <Flag
                key={style}
                appearance={style}
                title={`${style} flag`}
                timestamp="Just now"
                autohide={false}
                {...flagProps(style)}
            />
        ))}
        {children}
    </div>
);

/**
 * The × is on the default flag only: the shared `CloseButton` in its default tone on the
 * flag's surface. Its size and focus ring are CloseButton's own tests; what is tested here is
 * how the flag uses it: the last thing in the row, one Element/inline-lg gap after the content,
 * its × at least 3:1 on the surface. Pressing it calls `onOpenChange`. A bold flag has none.
 */
export const Dismiss = () => {
    const [closed, setClosed] = useState(false);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'flex-start' }}>
            <Flag
                title="Notes copied"
                timestamp="Just now"
                autohide={false}
                open={!closed}
                onOpenChange={(open) => !open && setClosed(true)}
                data-testid="dismiss-normal"
            >
                Press the × to close it.
            </Flag>
            {FLAG_APPEARANCES.filter((style) => style !== 'normal').map((style) => (
                <Flag key={style} appearance={style} title={`${style} flag`} autohide={false} defaultExpanded data-testid={`dismiss-${style}`}>
                    A bold flag has no ×.
                </Flag>
            ))}
            <span className="body-default" data-testid="dismiss-closed">{closed ? 'normal' : ''}</span>
        </div>
    );
};

Dismiss.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ring = tokenColor(canvasElement, '--ds-border-focused');

    for (const style of FLAG_STYLE_LIST.filter((name) => name !== 'normal')) {
        await expect(within(canvas.getByTestId(`dismiss-${style}`)).queryByRole('button', { name: 'Dismiss flag' }), `${style}: no ×`).toBeNull();
    }

    const flag = canvas.getByTestId('dismiss-normal');
    const button = within(flag).getByRole('button', { name: 'Dismiss flag' });
    const ground = getComputedStyle(flag).backgroundColor;

    // The × closes the row, one inline-lg gap after the content.
    const rowGap = px(getComputedStyle(flag).columnGap);
    await expect(rowGap, 'row gap').toBe(12);
    const content = flag.querySelector('.plus-flag-content').getBoundingClientRect();
    await expect(Math.round(button.getBoundingClientRect().left - content.right), 'content → × gap').toBe(rowGap);

    // The × is an icon glyph: WCAG 1.4.11 non-text, 3:1.
    const glyph = button.querySelector('i');
    const glyphRatio = contrastRatio(getComputedStyle(glyph).color, ground);
    await expect(glyphRatio, `× on ${ground} is ${glyphRatio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);

    button.focus({ focusVisible: true });
    await expect(button.matches(':focus-visible'), 'keyboard-focused').toBe(true);
    await expect(getComputedStyle(button).outlineColor, 'default ring').toBe(ring);
    button.blur();

    // Dismissal: the button, found by its name, calls onOpenChange.
    await userEvent.click(button);
    await expect(canvas.getByTestId('dismiss-closed')).toHaveTextContent('normal');
    await waitFor(() => expect(canvas.queryByTestId('dismiss-normal')).toBeNull());
};

/**
 * A timed action: `timer` draws a 4 px bar as the top cap, emptying over `delay`, and steps the
 * corners from 12 to 4. The first action is Undo; the change commits in `onOpenChange`. Hover or
 * keyboard focus pauses the wait and dims the bar.
 */
export const UndoTimer = () => {
    const [state, setState] = useState('timed');
    // The button that starts the example again takes focus only after a press: a timer that runs out leaves focus where it is.
    const [pressed, setPressed] = useState(false);
    if (state === 'committed') {
        return <Button text="Show again" appearance="link" spacing="compact" autoFocus={pressed} onClick={() => { setPressed(false); setState('timed'); }} />;
    }
    return (
        <div onClickCapture={() => setPressed(true)}>
            <FlagGroup containerPosition="static">
                <Flag
                    title={state === 'restored' ? 'Session restored' : 'Session archived'}
                    timer={state === 'timed'}
                    delay={60000}
                    actions={state === 'timed' ? [{ text: 'Undo', onClick: () => setState('restored') }] : undefined}
                    onOpenChange={(open) => !open && setState('committed')}
                    data-testid="undo-flag"
                />
            </FlagGroup>
        </div>
    );
};
UndoTimer.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const flag = canvas.getByTestId('undo-flag');
    const bar = flag.querySelector('.plus-flag-timer');
    await expect(bar, 'the bar is the top cap').toBeInTheDocument();
    await expect(Math.round(bar.getBoundingClientRect().height), 'bar is 4').toBe(4);
    for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius']) {
        await expect(getComputedStyle(flag)[corner], corner).toBe('4px');
    }
    // Hover pauses and dims.
    await userEvent.hover(flag);
    await expect(flag).toHaveAttribute('data-paused');
    const [countdown] = bar.getAnimations({ subtree: true }).filter((animation) => animation.animationName === 'plus-flag-countdown');
    await expect(countdown.playState, 'the bar holds').toBe('paused');
    await waitFor(() => expect(Number(getComputedStyle(bar).opacity), 'the bar dims').toBeLessThan(1));
    await userEvent.unhover(flag);
    await waitFor(() => expect(flag).not.toHaveAttribute('data-paused'));
    await expect(countdown.playState, 'the bar goes on').toBe('running');
    // Undo replaces it with a plain Flag, no timer.
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(canvas.getByText('Session restored')).toBeInTheDocument());
    await expect(canvasElement.querySelector('.plus-flag-timer')).toBeNull();
};

/**
 * The default flag sits on one surface, elevation.surface.overlay, with a subtle icon; a bold
 * flag takes its appearance's bold fill (information is the dark neutral fill) with inverse
 * text, and warning keeps its warning-inverse text.
 */
export const FlagContent = () => (
    <FlagPerStyle
        flagProps={(style) => ({
            open: true,
            defaultExpanded: true,
            'data-testid': `flag-${style}`,
            children: `The ${style} flag's message.`,
        })}
    />
);

const FILL = {
    information: '--ds-background-neutral-bold',
    error: '--ds-background-danger-bold',
    success: '--ds-background-success-bold',
    warning: '--ds-background-warning-bold',
};

FlagContent.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const surface = tokenColor(canvasElement, '--ds-surface-overlay');
    const text = tokenColor(canvasElement, '--ds-text');
    const textSubtle = tokenColor(canvasElement, '--ds-text-subtle');

    for (const style of FLAG_STYLE_LIST) {
        const flag = canvas.getByTestId(`flag-${style}`);
        const icon = flag.querySelector('.plus-flag-icon i');
        await expect(getComputedStyle(icon).fontSize, `${style}: icon 16`).toBe('16px');
        await expect(getComputedStyle(icon).fontWeight, `${style}: icon is a filled shape`).toBe('900');
        if (style === 'normal') {
            await expect(getComputedStyle(flag).backgroundColor, 'normal: overlay surface').toBe(surface);
            await expect(getComputedStyle(flag.querySelector('.plus-flag-title')).color, 'normal: title').toBe(text);
            await expect(getComputedStyle(flag.querySelector('.plus-flag-body')).color, 'normal: message').toBe(textSubtle);
            await expect(getComputedStyle(icon).color, 'normal: icon').toBe(tokenColor(canvasElement, '--ds-icon-subtle'));
        } else {
            await expect(getComputedStyle(flag).backgroundColor, `${style}: bold fill`).toBe(tokenColor(canvasElement, FILL[style]));
            const ink = style === 'warning' ? '--ds-text-warning-inverse' : '--ds-text-inverse';
            await expect(getComputedStyle(flag.querySelector('.plus-flag-title')).color, `${style}: title`).toBe(tokenColor(canvasElement, ink));
        }
    }
};

/**
 * An appearance outside the list renders as the default, normal.
 */
export const UnknownAppearance = () => (
    <Flag appearance="not-an-appearance" title="Unknown appearance" autohide={false} data-testid="unknown-appearance">
        Falls back to normal.
    </Flag>
);

UnknownAppearance.play = async ({ canvasElement }) => {
    const flag = within(canvasElement).getByTestId('unknown-appearance');
    await expect(flag).toHaveClass('plus-flag--normal');
    const icon = flag.querySelector('.plus-flag-icon i');
    await expect(getComputedStyle(icon).color).toBe(tokenColor(canvasElement, '--ds-icon-subtle'));
};

/* ------------------------------------------------------------------- states */

const StateFlag = ({ actions }) => (
    <Closable>
        {(close) => (
            <Flag title="Plan saved" timestamp="Just now" autohide={false} actions={actions} onOpenChange={(open) => !open && close()}>
                Your session plan is saved for Monday.
            </Flag>
        )}
    </Closable>
);
const flagRoot = (canvasElement) => canvasElement.querySelector('.plus-flag');
const dismissOf = (canvasElement) => within(canvasElement).getByRole('button', { name: 'Dismiss flag' });
const actionsList = [{ text: 'View plan', onClick: () => {} }];

/** A normal flag's actions are links; a bold flag's are drawn as buttons, and an `href` one is still a link. */
export const ActionKinds = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'flex-start' }}>
            <Flag title="Plan saved" autohide={false} actions={[{ text: 'View plan', href: '/plan' }]} />
            <Flag appearance="information" defaultExpanded title="Plan updated" autohide={false} actions={[{ text: 'View plan', href: '/plan' }, { text: 'Undo', onClick: () => {} }]} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [normal, bold] = canvasElement.querySelectorAll('.plus-flag');
        const link = await waitFor(() => within(normal).getByRole('link', { name: 'View plan' }));
        await expect(link.classList.contains('plus-btn'), 'a normal action stays a plain link').toBe(false);
        await expect(link.getAttribute('href'), 'a normal link keeps its href').toBe('/plan');
        const actions = [...bold.querySelectorAll('.plus-flag-action')];
        await expect(actions.map((el) => el.textContent), 'bold actions, in order').toEqual(['View plan', 'Undo']);
        await expect(actions.every((el) => el.classList.contains('plus-btn')), 'bold actions are drawn as buttons').toBe(true);
        await expect(within(bold).getByRole('link', { name: 'View plan' }).getAttribute('href'), 'an href action navigates').toBe('/plan');
        await expect(within(bold).getByRole('button', { name: 'Undo' }), 'an action with no href is a button').toBe(actions[1]);
    },
};

/** Rest: the flag on the overlay surface, its title in the default text token. */
export const Rest = {
    render: () => <StateFlag />,
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(within(canvasElement).getByText('Plan saved')).toBeVisible());
        await expect(dismissOf(canvasElement)).toBeVisible();
    },
};

/** Hovered: the flag itself does not react; its Dismiss takes the subtle hovered ground. */
export const Hovered = {
    render: () => <StateFlag />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(flagRoot(canvasElement), ':hover', 'flag');
        await expectHovered(canvasElement, dismissOf(canvasElement), 'subtle', 'flag dismiss');
    },
};

/** Pressed: Dismiss takes the subtle pressed ground. */
export const Pressed = {
    render: () => <StateFlag />,
    play: async ({ canvasElement }) => {
        await expectPressed(canvasElement, dismissOf(canvasElement), 'subtle', 'flag dismiss');
    },
};

/** Focused: Dismiss and each action show the 2px ring. */
export const Focused = {
    render: () => <StateFlag actions={actionsList} />,
    play: async ({ canvasElement }) => {
        await expectFocusRing(canvasElement, dismissOf(canvasElement), 'flag dismiss');
        const action = within(canvasElement).getByRole('button', { name: 'View plan' });
        action.focus({ focusVisible: true });
        await expectWholeRing(canvasElement, action, 'an action', { radius: 4 });
        action.blur();
    },
};

/*
 * The page at rest, drawn behind the real buttons so the canvas reads before anyone presses:
 * a Screen with two Sections on its Page, soft skeleton bars for text. One drawing unit is 2px.
 */
const REST_W = 240;
const REST_H = 120;

const RestingPage = () => (
    <Illustration width={REST_W} height={REST_H} capped={false} title="A page at rest: a window with a Sidebar and two Sections">
        <Screen x={0} y={0} w={REST_W} h={REST_H} header={false}>
            <Section x={52} y={42} w={80} h={60} rows={4} />
            <Section x={144} y={42} w={80} h={60} rows={4} />
        </Screen>
    </Illustration>
);

const LandsWithNotifyStory = () => {
    const [shown, setShown] = useState(false);
    const { enabled, setEnabled } = useSound();
    return (
        <SoundProvider>
            <div data-testid="lands-with-notify-stage" style={{ position: 'relative', aspectRatio: `${REST_W} / ${REST_H}`, overflow: 'hidden' }}>
                <RestingPage />
                <div style={{ position: 'absolute', insetBlockStart: `${(20 / REST_H) * 100}%`, insetInlineStart: `${(52 / REST_W) * 100}%`, display: 'flex', alignItems: 'flex-start', gap: 'var(--inline-md)' }}>
                    <Button appearance="primary" text="Show flag" onClick={() => setShown(true)} />
                    <Button appearance="default" text={enabled ? 'Sound on' : 'Sound off'} onClick={() => setEnabled(!enabled)} />
                </div>
                <FlagGroup position="top-end" containerPosition="absolute">
                    <Flag id="flag-lands-with-notify" open={shown} onOpenChange={(open) => !open && setShown(false)} appearance="success" title="Plan saved">
                        Your session plan is saved for Monday.
                    </Flag>
                </FlagGroup>
            </div>
        </SoundProvider>
    );
};

/**
 * Flag's enter, live: it slides in from the top-right corner on the
 * `spatial.default` spring and fades in on `appearance.default`, and Notify
 * sounds as it lands. The switch beside it is the app's one sound setting.
 */
export const LandsWithNotify = {
    render: () => <LandsWithNotifyStory />,
    parameters: { layout: 'fullscreen' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        // Never blank: before any press the stage already paints the page at rest, buttons on it.
        const stage = canvas.getByTestId('lands-with-notify-stage');
        const painted = [...stage.querySelectorAll('svg rect, svg path')].filter((el) => {
            const fill = el.getAttribute('fill');
            return fill && fill !== 'none';
        });
        await expect(painted.length, 'the resting page paints shapes before any press').toBeGreaterThan(10);
        await expect(canvas.getByRole('button', { name: 'Sound on' })).toBeVisible();
        await expect(canvasElement.ownerDocument.getElementById('flag-lands-with-notify')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Show flag' }));
        const flag = await waitFor(() => {
            const el = canvasElement.ownerDocument.getElementById('flag-lands-with-notify');
            if (!el) throw new Error('the flag has not entered');
            return el;
        });
        const style = getComputedStyle(flag);
        const root = getComputedStyle(canvasElement.ownerDocument.documentElement);
        const raw = root.getPropertyValue('--ds-motion-spatial-default-duration').trim();
        const seconds = parseFloat(raw) / (raw.endsWith('ms') ? 1000 : 1);
        await expect(style.animationName, 'slides in on spatial.default').toContain('plus-flag-slide-in');
        await expect(parseFloat(style.animationDuration)).toBeCloseTo(seconds, 3);
        await waitFor(() => expect(flag).toBeVisible());
    },
};

/*
 * The stack closes up when one flag leaves. Two stacks side by side: three flags where the
 * middle one is closed, and a fresh stack of two. When the middle one goes, the two that stay
 * end where the fresh pair stands. The leaver is out of the flow from the first frame, so the
 * gap closes as it goes, never after it. Both stories pin `reducedMotion` themselves: CI's
 * Chromium reports reduced motion, and the page-wide preference is shared with other files.
 */
const STACK_SLOT = { position: 'relative', width: 420 /* token gap: 420px */, height: 360 /* token gap: 360px */ };

const ClosingStack = ({ reducedMotion }) => {
    const [middleOpen, setMiddleOpen] = useState(true);
    return (
        <div style={{ position: 'relative', display: 'flex', gap: 'var(--inline-2xl)', height: 360 /* token gap: 360px */ }}>
            <div style={STACK_SLOT}>
                <FlagGroup position="top-start" containerPosition="absolute" reducedMotion={reducedMotion} aria-label="Three flags" data-testid="stack-three">
                    <Flag title="First" autohide={false} data-testid="three-first" />
                    <Flag title="Middle" autohide={false} open={middleOpen} onOpenChange={(open) => !open && setMiddleOpen(false)} data-testid="three-middle" />
                    <Flag title="Last" autohide={false} data-testid="three-last" />
                </FlagGroup>
            </div>
            <div style={STACK_SLOT}>
                <FlagGroup position="top-start" containerPosition="absolute" reducedMotion={reducedMotion} aria-label="Two flags" data-testid="stack-two">
                    <Flag title="First" autohide={false} data-testid="two-first" />
                    <Flag title="Last" autohide={false} data-testid="two-last" />
                </FlagGroup>
            </div>
        </div>
    );
};

const topWithin = (el, group) => Math.round(el.getBoundingClientRect().top - group.getBoundingClientRect().top);

const playClosesUp = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const groupThree = canvas.getByTestId('stack-three');
    const groupTwo = canvas.getByTestId('stack-two');
    const last = canvas.getByTestId('three-last');
    // Flags slide in as they enter; measure the stacks once every enter has landed.
    await Promise.all(canvasElement.getAnimations({ subtree: true }).map((animation) => animation.finished));
    const freshLastTop = topWithin(canvas.getByTestId('two-last'), groupTwo);

    await userEvent.click(within(canvas.getByTestId('three-middle')).getByRole('button', { name: 'Dismiss flag' }));

    // The leaver is out of the flow at once, so the last flag's layout place is already the fresh stack's.
    await expect(last.offsetTop - groupThree.offsetTop - parseFloat(getComputedStyle(groupThree).paddingTop), 'layout place')
        .toBe(canvas.getByTestId('two-last').offsetTop - groupTwo.offsetTop - parseFloat(getComputedStyle(groupTwo).paddingTop));

    // At rest: the middle one gone, the two that stay where a fresh stack of two has them, no transform left.
    await waitFor(() => expect(canvas.queryByTestId('three-middle')).toBeNull());
    await waitFor(() => {
        expect(topWithin(canvas.getByTestId('three-first'), groupThree)).toBe(topWithin(canvas.getByTestId('two-first'), groupTwo));
        expect(topWithin(last, groupThree)).toBe(freshLastTop);
    });
    await waitFor(() => expect(getComputedStyle(last).opacity).toBe('1'));
};

export const StackClosesUp = {
    name: 'Stack closes up on spatial.default',
    render: () => <ClosingStack reducedMotion={false} />,
    play: playClosesUp,
};

export const StackClosesUpReduced = {
    name: 'Stack closes up: reduced motion',
    render: () => <ClosingStack reducedMotion />,
    play: playClosesUp,
};

const radiusOf = (root, selector) => getComputedStyle(root.querySelector(selector)).borderTopLeftRadius;
Overview.play = async ({ canvasElement }) => {
    await expect(radiusOf(canvasElement, '.plus-flag'), 'Flag radius is 12').toBe('12px');
};

const MotionFlag = () => {
    const [open, setOpen] = useState(false);
    return <><Button text="Show flag" onClick={() => setOpen(true)} /><Flag open={open} title="Session saved" autohide={false} sound={false} onOpenChange={(open) => !open && setOpen(false)} /></>;
};
const flagMotionPlay = (reduced = false) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Show flag' }));
    const flag = await canvas.findByRole('listitem', { name: 'Session saved' });
    await expectOverlayExit(flag, () => canvas.getByRole('button', { name: 'Dismiss flag' }).click(), reduced);
};
export const MotionOpenClose = { render: MotionFlag, play: flagMotionPlay() };
export const MotionReduced = { ...MotionOpenClose, decorators: [withReducedMotion], play: flagMotionPlay(true) };

/** A paused exit outlives the old timer, and removal follows completion. */
export const MotionExitCompletes = {
    render: MotionFlag,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Show flag' }));
        const flag = await canvas.findByRole('listitem', { name: 'Session saved' });
        canvas.getByRole('button', { name: 'Dismiss flag' }).click();
        await waitFor(() => expect(flag).toHaveAttribute('data-leaving', 'hand'));
        const exits = flag.getAnimations();
        await expect(exits.length).toBeGreaterThan(0);
        // Nothing may cut the exit short: taking the flag away early cancels its animations, and `finished` rejects.
        await Promise.all(exits.map((animation) => animation.finished));
        await waitFor(() => expect(flag.isConnected).toBe(false));
    },
};

const QueueStackDemo = ({ reducedMotion }) => {
    const queue = useFlagQueue([
        { id: 'f-note', title: 'Note saved', children: 'Maya can read it now.', autohide: false, sound: false },
        { id: 'f-sched', title: 'Schedule updated', children: 'Thursday moved to 4:30 PM.', autohide: false, sound: false },
    ], { maxVisible: 3 });

    return (
        <div style={{ position: 'relative', minBlockSize: 340, padding: 'var(--page-pad)' }}>
            <div style={{ display: 'flex', gap: 'var(--inline-md)', alignItems: 'center' }}>
                <Button
                    text="Queue two notices"
                    appearance="primary"
                    spacing="compact"
                    onClick={() => queue.pushBurst([
                        { id: 'f-session', title: 'Session logged', children: 'Supervisor notified.', autohide: false, sound: false },
                        { id: 'f-roster', title: 'Roster synced', children: 'Lincoln Middle.', autohide: false, sound: false },
                    ])}
                />
                <span data-testid="queued-count">{queue.queued.length} queued</span>
            </div>
            <FlagGroup
                position="top-end"
                containerPosition="absolute"
                reducedMotion={reducedMotion}
                flags={queue.visible}
                onDismiss={queue.dismiss}
                data-testid="flag-queue-group"
            />
        </div>
    );
};

const playQueueStack = (reduced = false) => async ({ canvasElement }) => {
    await settleAnimations(canvasElement);
    const canvas = within(canvasElement);
    const group = canvas.getByTestId('flag-queue-group');

    // Initial two flags: newest ('Schedule updated') sits above 'Note saved'.
    const initialTitles = () => Array.from(group.querySelectorAll('.plus-flag:not([data-leaving]) .plus-flag-title')).map((el) => el.textContent);
    await expect(initialTitles()).toEqual(['Schedule updated', 'Note saved']);
    await expect(canvas.getByTestId('queued-count')).toHaveTextContent('0 queued');

    // Push a burst of two notices onto a cap-3 stack: both show, and the oldest, 'Note saved', steps out to wait.
    await userEvent.click(canvas.getByRole('button', { name: 'Queue two notices' }));
    await expect(canvas.getByTestId('queued-count')).toHaveTextContent('1 queued');
    await expect(initialTitles()).toEqual(['Roster synced', 'Session logged', 'Schedule updated']);

    await settleAnimations(canvasElement);

    // Dismiss 'Schedule updated' in the middle: it stays mounted for its exit while 'Note saved' comes back from the queue.
    const schedFlag = canvas.getByText('Schedule updated').closest('.plus-flag');
    // Pressed and read in the same moment: `userEvent` hands the browser time, and on a slow machine the short exit is over by then.
    within(schedFlag).getByRole('button', { name: 'Dismiss flag' }).click();
    if (!reduced) {
        await expect(schedFlag.isConnected, 'dismissed flag stays mounted during its exit').toBe(true);
        await expect(schedFlag).toHaveAttribute('data-leaving', 'hand');
    }
    await expect(canvas.getByTestId('queued-count')).toHaveTextContent('0 queued');
    await expect(initialTitles()).toEqual(['Roster synced', 'Session logged', 'Note saved']);

    await waitFor(() => expect(schedFlag.isConnected).toBe(false), { timeout: 4000 });
    await settleAnimations(canvasElement);
    const settledFlags = Array.from(group.querySelectorAll('.plus-flag'));
    await expect(settledFlags).toHaveLength(3);
    for (const flagEl of settledFlags) {
        await expect(getComputedStyle(flagEl).opacity).toBe('1');
    }
};

export const MotionQueueStack = {
    name: 'Motion: Notifications stacking and queue',
    render: () => <QueueStackDemo reducedMotion={false} />,
    play: playQueueStack(false),
};

export const MotionQueueStackReduced = {
    name: 'Motion: Notifications stacking and queue (reduced)',
    render: () => <QueueStackDemo reducedMotion />,
    play: playQueueStack(true),
};

/** Wrap: a title and a message longer than the flag take more lines and never end in an ellipsis; the dismiss button keeps its place. */
export const Overflow = () => (
    <div style={{ width: '360px' /* demo frame */ }}>
        <FlagGroup containerPosition="static">
            <Closable>
                {(close) => (
                    <Flag title={`${LONG_TUTOR} moved ${LONG_TOPIC}`} timestamp="Just now" autohide={false} onOpenChange={(open) => !open && close()}>
                        {LONG_SENTENCE}
                    </Flag>
                )}
            </Closable>
        </FlagGroup>
    </div>
);
Overflow.play = async ({ canvasElement }) => {
    const flag = canvasElement.querySelector('.plus-flag');
    const title = within(flag).getByText(new RegExp(`^${LONG_TUTOR}`));
    const message = within(flag).getByText(LONG_SENTENCE);
    for (const text of [title, message]) {
        const one = parseFloat(getComputedStyle(text).lineHeight);
        await expect(text.scrollWidth, 'the whole text is shown').toBeLessThanOrEqual(text.clientWidth + 1);
        await expect(text.getBoundingClientRect().height, 'it took more than one line').toBeGreaterThan(one * 1.5);
        await expectInsideWell(text, flag);
    }
    await expectInsideWell(within(flag).getByRole('button', { name: 'Dismiss flag' }), flag);
    await expectNoSilentClip(flag);
};

/** Where focus goes when the group leaves the page with its last flag. `keeps` leaves the group on the page, where ui-sdk alone decides. */
const FocusBack = ({ keeps = false, two = false, isPlaceGone = false, isDeep = false, isPageGone = false, finalFocus, ...props }) => {
    const [open, setOpen] = useState([true, two]);
    const close = (at) => () => setOpen((all) => all.map((each, index) => each && index !== at));
    const isAny = open.some(Boolean);
    if (isPageGone && !isAny) return <main><h2 tabIndex={-1}>The next page</h2></main>;
    return (
        <div>
            {(isAny || !isPlaceGone) && !isDeep && <Button text="Before" />}
            {isDeep && <section><div>{isAny && <p><Button text="Before" /></p>}</div></section>}
            <h2 tabIndex={-1}>The page</h2>
            <Button text="End it" onClick={() => setOpen([false, false])} />
            {(keeps || isAny) && (
                <FlagGroup finalFocus={finalFocus} {...props}>
                    {open[0] && <Flag appearance="warning" title="First" defaultExpanded actions={[{ text: 'Got it', onClick: close(0) }]}>It may not have saved.</Flag>}
                    {open[1] && <Flag appearance="error" title="Second" defaultExpanded actions={[{ text: 'Close second', onClick: close(1) }]}>It did not save.</Flag>}
                </FlagGroup>
            )}
        </div>
    );
};
const at = () => document.activeElement;
/** From `from`, F6 and Tab to a button inside a flag, as a person does. */
const reach = async (page, text, from = 'Before') => {
    const action = await page.findByRole('button', { name: text });
    // The region takes its toasts one render after it draws.
    await waitFor(() => expect(action.closest('.plus-flag')).toHaveAttribute('tabindex', '0'));
    if (!at().closest('.plus-flag')) {
        page.getByRole('button', { name: from }).focus();
        await userEvent.keyboard('{F6}');
    }
    for (let i = 0; i < 6 && at() !== action; i += 1) await userEvent.tab();
    await expect(action).toHaveFocus();
};
const settled = () => new Promise((done) => { setTimeout(done, 500); });
const pageOf = (canvasElement) => within(canvasElement.ownerDocument.body);

/** The group leaves in the same render as its last flag, and focus still goes back to where it was. */
export const FocusBackFromGroup = {
    name: 'Focus goes back when the whole group leaves',
    tags: ['test'],
    render: () => <FocusBack />,
    play: async ({ canvasElement }) => {
        const page = pageOf(canvasElement);
        await reach(page, 'Got it');
        await userEvent.keyboard('{Enter}');
        await expect(page.getByRole('button', { name: 'Before' })).toHaveFocus();
        await settled();
        await expect(page.getByRole('button', { name: 'Before' })).toHaveFocus();
    },
};
export const FocusBackFromGroupStrict = { ...FocusBackFromGroup, name: 'Focus goes back when the whole group leaves, in StrictMode', render: () => <StrictMode><FocusBack /></StrictMode> };
export const FocusBackFromGroupReduced = { ...FocusBackFromGroup, name: 'Focus goes back when the whole group leaves, reduced motion', decorators: [withReducedMotion] };
export const FocusBackInPlace = { ...FocusBackFromGroup, name: 'Focus goes back from a group in the page', render: () => <FocusBack containerPosition="static" /> };
export const FocusBackKeptGroup = { ...FocusBackFromGroup, name: 'Focus goes back the same when the group stays', render: () => <FocusBack keeps /> };

/** By mouse too, and a flag that leaves by itself while focus is elsewhere moves nothing. */
export const FocusBackByMouse = {
    ...FocusBackFromGroup,
    name: 'Focus goes back by mouse, and stays put from elsewhere',
    render: () => <FocusBack two />,
    play: async ({ canvasElement }) => {
        const page = pageOf(canvasElement);
        const first = await page.findByRole('button', { name: 'Got it' });
        await waitFor(() => expect(first.closest('.plus-flag')).toHaveAttribute('tabindex', '0'));
        page.getByRole('button', { name: 'Before' }).focus();
        await userEvent.click(first);
        // To the flag that is left, which is where ui-sdk sends it.
        await waitFor(() => expect(at()).toBe(page.getByText('Second').closest('.plus-flag')));
        const end = page.getByRole('button', { name: 'End it' });
        end.focus();
        end.click();
        await settled();
        await expect(end).toHaveFocus();
    },
};

/** Closing one goes to the other; closing that one goes back. */
export const FocusBackTwoFlags = {
    ...FocusBackFromGroup,
    name: 'Focus goes to the other flag, then back',
    render: () => <FocusBack two />,
    play: async ({ canvasElement }) => {
        const page = pageOf(canvasElement);
        await reach(page, 'Got it');
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(at()).toBe(page.getByText('Second').closest('.plus-flag')));
        await reach(page, 'Close second');
        await userEvent.keyboard('{Enter}');
        await expect(page.getByRole('button', { name: 'Before' })).toHaveFocus();
    },
};

/** Where it was has gone, so the page says where. */
export const FocusBackPlaceGone = {
    ...FocusBackFromGroup,
    name: 'Focus goes where the page says when the old place is gone',
    render: () => <FocusBack isPlaceGone finalFocus={(before) => before ?? document.querySelector('h2')} />,
    play: async ({ canvasElement }) => {
        const page = pageOf(canvasElement);
        await reach(page, 'Got it');
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(page.getByRole('heading', { name: 'The page' })).toHaveFocus());
    },
};

/** The same for a place that can't take focus any more, or that goes from deeper in the page. */
const placeCannotTakeFocus = (block, props) => ({
    ...FocusBackPlaceGone,
    render: () => <FocusBack finalFocus={(before) => before ?? document.querySelector('h2')} {...props} />,
    play: async ({ canvasElement }) => {
        const page = pageOf(canvasElement);
        await reach(page, 'Got it');
        block(page.getByRole('button', { name: 'Before' }));
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(page.getByRole('heading', { name: 'The page' })).toHaveFocus());
    },
});
export const FocusBackPlaceDisabled = { ...placeCannotTakeFocus((place) => { place.disabled = true; }), name: 'Focus goes where the page says when the old place is disabled' };
export const FocusBackPlaceHidden = { ...placeCannotTakeFocus((place) => { place.style.display = 'none'; }), name: 'Focus goes where the page says when the old place is hidden' };
export const FocusBackPlaceInert = { ...placeCannotTakeFocus((place) => { place.inert = true; }), name: 'Focus goes where the page says when the old place is inert' };
export const FocusBackPlaceGoneDeep = { ...placeCannotTakeFocus(() => {}, { isDeep: true }), name: 'Focus goes where the page says when the old place goes from deeper in the page' };

/** The whole page leaves with the group, so what comes next keeps its own focus. */
const asked = { count: 0 };
export const FocusBackPageGone = {
    ...FocusBackFromGroup,
    name: 'Focus is left alone when the whole page leaves',
    beforeEach: () => { asked.count = 0; },
    render: () => <FocusBack isPageGone finalFocus={() => { asked.count += 1; return document.querySelector('h2'); }} />,
    play: async ({ canvasElement }) => {
        const page = pageOf(canvasElement);
        await reach(page, 'Got it');
        await userEvent.keyboard('{Enter}');
        await expect(await page.findByRole('heading', { name: 'The next page' })).toBeInTheDocument();
        await settled();
        await expect(document.body).toHaveFocus();
        await expect(asked.count).toBe(0);
    },
};

/** A normal flag opened by a button: pressing Enter twice quickly on Dismiss flag returns focus without running the button again. */
const DoubleEnterDismiss = () => {
    const [open, setOpen] = useState(false);
    const [runs, setRuns] = useState(0);
    return (
        <div>
            <Button text="Remind" onClick={() => { setRuns((count) => count + 1); setOpen(true); }} />
            <span className="body-default" data-testid="remind-runs">{runs}</span>
            {open && (
                <FlagGroup>
                    <Flag title="Reminder set" autohide={false} sound={false} onOpenChange={(next) => !next && setOpen(false)}>
                        We will remind you tomorrow.
                    </Flag>
                </FlagGroup>
            )}
        </div>
    );
};

export const FocusBackDoubleEnter = {
    name: 'Double Enter on Dismiss does not repeat the action behind it',
    tags: ['test'],
    render: () => <DoubleEnterDismiss />,
    play: async ({ canvasElement }) => {
        const page = pageOf(canvasElement);
        const remind = page.getByRole('button', { name: 'Remind' });
        await userEvent.click(remind);
        await expect(page.getByTestId('remind-runs')).toHaveTextContent('1');
        await reach(page, 'Dismiss flag', 'Remind');
        await newPress();
        if (!(await pressTwice('key', 100, 0, 0))) return;
        await waitFor(() => expect(page.queryByRole('button', { name: 'Dismiss flag' })).toBeNull());
        await expect(remind).toHaveFocus();
        await settled();
        await expect(remind).toHaveFocus();
        await expect(page.getByTestId('remind-runs')).toHaveTextContent('1');
    },
};

/** A bold flag's actions start on the message's edge, on every row they take and right to left. Their hover fill hangs outside, still 8 past the words. */
export const TestBoldActionEdge = {
    name: 'Test: a bold flag\'s actions start on the text\'s edge',
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', width: '280px' /* demo frame */ }}>
            {['information', 'success', 'warning', 'error'].map((appearance) => (
                <Flag key={appearance} appearance={appearance} defaultExpanded title="Upload failed" autohide={false} actions={[{ text: 'Try again' }]}>The file was too large.</Flag>
            ))}
            <div dir="rtl">
                <Flag appearance="error" defaultExpanded title="Upload failed" autohide={false} actions={[{ text: 'Try again' }]}>The file was too large.</Flag>
            </div>
            <Flag appearance="error" defaultExpanded title="Upload failed" autohide={false} actions={[{ text: 'Try the upload again now' }, { text: 'Choose a smaller file instead' }]}>The file was too large.</Flag>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await waitFor(() => expect(canvasElement.querySelectorAll('.plus-flag-action')).toHaveLength(7));
        for (const flag of canvasElement.querySelectorAll('.plus-flag')) {
            const text = flag.querySelector('.plus-flag-body');
            const actions = [...flag.querySelectorAll('.plus-flag-action')];
            for (const action of actions) {
                await expectOnTextEdge(action, text, `${flag.className}, ${action.textContent}`);
                await expect(getComputedStyle(action).paddingInlineStart, 'the hover fill keeps its shape').toBe('8px');
            }
            if (actions.length > 1) await expect(actions[1].getBoundingClientRect().top, 'the second action wrapped').toBeGreaterThan(actions[0].getBoundingClientRect().bottom);
        }
    },
};
