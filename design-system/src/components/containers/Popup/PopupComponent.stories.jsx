import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { expectFocusRing, expectOverlayFocusWithoutRing } from '@/storybook-docs/lib/button-states.js';
import { expectNoStateChange } from '@/storybook-docs/lib/label-states.js';
import { px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { stubReducedMotionQuery } from '@/storybook-docs/lib/reduced-motion.js';
import Popup from './Popup';
import { expectMenuFade } from '@/storybook-docs/lib/overlay-motion-plays';
import { Button } from '@/components';
import { DocsOverlayBoundary } from '@/storybook-docs/lib/docs-overlay-boundary.jsx';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Containers/Popup/Popup component',
    component: Popup,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'A small panel of secondary content anchored to a trigger, built on ui-sdk.'
            }
        }
    },
    argTypes: groupArgTypes(Popup, {
        children: { table: { disable: true } },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        style: {
            storyOnly: true,
            table: { disable: true },
        },
        triggerLabel: {
            storyOnly: true,
            control: 'text',
            description: 'Button label used as the popup trigger',
            table: { category: 'Content' }
        },
        title: {
            control: 'text',
            description: 'Popup title',
            table: { category: 'Content' }
        },
        placement: {
            control: 'select',
            options: ['auto', 'top', 'top-start', 'top-end', 'bottom', 'bottom-start', 'bottom-end', 'left', 'left-start', 'left-end', 'right', 'right-start', 'right-end'],
            description: 'Popup placement',
            table: { category: 'Layout' }
        },
        triggerType: {
            // The prop also takes an array of triggers; the options add one example pair.
            optionsUnchecked: true,
            control: 'select',
            options: ['click', 'hover', 'focus', ['hover', 'focus']],
            description: 'Trigger behavior',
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
        trigger: {
            table: { disable: true, category: 'Development' }
        }
    })
};

const col = { display: 'flex', flexDirection: 'column', gap: 'calc(var(--stack-xl) * 4)', padding: 'var(--popup-clip-reach)', alignItems: 'center' }; /* 64px fixed demo gap */

function PopupLayoutDemos() {
    return (
        <section style={{ display: 'flex', gap: 'var(--inline-2xl)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Popup
                trigger={<Button text="Session note on top" />}
                placement="top"
                title="Session note"
            >
                Maya K. completed three practice sets before Thursday's session.
            </Popup>
            <Popup
                trigger={<Button text="Session note on bottom" />}
                placement="bottom"
                title="Session note"
            >
                Maya K. completed three practice sets before Thursday's session.
            </Popup>
            <Popup
                trigger={<Button text="Session note on left" />}
                placement="left"
                title="Session note"
            >
                Maya K. completed three practice sets before Thursday's session.
            </Popup>
            <Popup
                trigger={<Button text="Session note on right" />}
                placement="right"
                title="Session note"
            >
                Maya K. completed three practice sets before Thursday's session.
            </Popup>
        </section>
    );
}

function PopupContentDemo() {
    return (
        <section>
            <DemoLabel>NO TITLE</DemoLabel>
            <Popup
                trigger={<Button text="Session note" appearance="primary" />}
                placement="right"
            >
                Maya K. joined on time for the 4:00 PM ET math session.
            </Popup>
        </section>
    );
}

function PopupInteractionStatesDemos() {
    return (
        <section>
            <DemoLabel>TRIGGER TYPES</DemoLabel>
            <div style={{ display: 'flex', gap: 'var(--inline-xl)', flexWrap: 'wrap' }}>
                <Popup
                    trigger={<Button text="Click for session details (default)" appearance="primary" />}
                    triggerType="click"
                >
                    Session details opened on click.
                </Popup>
                <Popup
                    trigger={<Button text="Hover for session summary" appearance="primary" />}
                    triggerType="hover"
                >
                    Session summary shown on hover.
                </Popup>
                <Popup
                    trigger={<Button text="Focus for lesson goals" appearance="primary" />}
                    triggerType="focus"
                >
                    Lesson goals shown on keyboard focus.
                </Popup>
            </div>
        </section>
    );
}

export const Layout = () => (
    <div style={col}>
        <PopupLayoutDemos />
    </div>
);

export const Content = () => (
    <div style={col}>
        <PopupContentDemo />
    </div>
);

export const InteractionStates = () => (
    <div style={col}>
        <PopupInteractionStatesDemos />
    </div>
);

export const Overview = {
    render: () => (
        <DocsOverlayBoundary fit={false} containHeight>
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--pad-x-lg)' }}>
                <Popup
                    trigger={<Button type="button" text="Session details" appearance="primary" />}
                    title="Session 12"
                    placement="bottom"
                    defaultOpen
                >
                    Math · Fractions and unit rates with Jordan T. (45 min).
                </Popup>
            </div>
        </DocsOverlayBoundary>
    ),
    play: async ({ canvas, canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        const trigger = canvas.getByRole('button', { name: 'Session details' });
        await waitFor(() => expect(doc.querySelector('.plus-popup')).not.toBeNull());
        await expect(doc.querySelector('.plus-popup')).toHaveTextContent('Math · Fractions and unit rates with Jordan T. (45 min).');
        await userEvent.click(trigger);
        await waitFor(() => expect(doc.querySelector('.plus-popup')).toBeNull());
        await userEvent.click(trigger);
        await waitFor(() => expect(doc.querySelector('.plus-popup')).not.toBeNull());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(doc.querySelector('.plus-popup')).toBeNull());
    },
};

export const Interactive = {
    args: {
        triggerLabel: 'Session details',
        title: 'Session note',
        children: "Maya K. completed two-step equations in Tuesday's session.",
        placement: 'top',
        triggerType: 'click'
    },
    render: (args) => {
        const { triggerLabel, ...popupProps } = args;
        return (
            <div style={{ padding: 'var(--popup-clip-reach)', display: 'flex', justifyContent: 'center' }}>
                <Popup
                    {...popupProps}
                    trigger={<Button text={triggerLabel} appearance="primary" />}
                />
            </div>
        );
    }
};

/**
 * The popup portals out of the canvas, so the state stories read it from the
 * document. Waits for the open popup and for the focus it takes on opening.
 */
const openPopup = async (canvasElement) => {
    const doc = canvasElement.ownerDocument;
    await waitFor(() => expect(doc.querySelector('.plus-popup')).not.toBeNull());
    return doc.querySelector('.plus-popup');
};

const StatePopup = () => (
    <div style={{ padding: 'calc(var(--pad-x-lg) * 4)' /* 64px fixed */, display: 'flex', justifyContent: 'center' }}>
        <Popup trigger={<Button appearance="primary" text="Details" />} title="Session 12" triggerType="manual" open>
            Ran 45 minutes over.
        </Popup>
    </div>
);

/** Rest: one surface on the overlay fill, lifted by the overlay shadow, with no painted border (a transparent one keeps an edge in forced colors). */
export const Rest = {
    render: () => <StatePopup />,
    play: async ({ canvasElement }) => {
        const popup = await openPopup(canvasElement);
        const style = getComputedStyle(popup);
        await expect(style.backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-overlay'));
        await expect(style.boxShadow).not.toBe('none');
        await expect(style.borderTopColor).toBe('rgba(0, 0, 0, 0)');
    },
};

/** Hovered: the popup does not react to a pointer. */
export const Hovered = {
    render: () => <StatePopup />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(await openPopup(canvasElement), ':hover', 'popup');
    },
};

/** Pressed: nothing changes under a press. */
export const Pressed = {
    render: () => <StatePopup />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(await openPopup(canvasElement), ':active', 'popup');
    },
};

/** Focused: focus back on the trigger shows the 2px ring while the popup stays open. */
export const Focused = {
    render: () => <StatePopup />,
    play: async ({ canvasElement }) => {
        await openPopup(canvasElement);
        const trigger = within(canvasElement).getByRole('button', { name: 'Details' });
        trigger.focus({ focusVisible: true });
        await expect(trigger.matches(':focus-visible')).toBe(true);
        const style = getComputedStyle(trigger);
        await waitFor(() => expect(style.outlineStyle).toBe('solid'));
        await expect(trigger).toHaveFocus();
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        await expect(canvasElement.ownerDocument.querySelector('.plus-popup'), 'the popup stays open').not.toBeNull();
        trigger.blur();
    },
};

/** Holding only text, the popup takes focus itself and draws no ring: it is not a control. */
export const TextOnlyFocus = {
    render: () => <MotionStory id="popup-text-focus" />,
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        await expectOverlayFocusWithoutRing(within(canvasElement).getByRole('button', { name: 'Details' }), () => doc.getElementById('popup-text-focus'), 'popup');
    },
};

/** A button inside takes the focus instead, and shows the ring. */
export const ControlFocus = {
    render: () => (
        <MotionStory id="popup-control-focus">
            <Button text="Open session" />
        </MotionStory>
    ),
    play: async ({ canvasElement }) => {
        within(canvasElement).getByRole('button', { name: 'Details' }).focus({ focusVisible: true });
        await userEvent.keyboard('{Enter}');
        const inside = await within(canvasElement.ownerDocument.body).findByRole('button', { name: 'Open session' });
        await waitFor(() => expect(inside).toHaveFocus());
        await expectFocusRing(canvasElement, inside, 'button in the popup');
    },
};

/** Open: the trigger announces the popup it controls. */
export const Open = {
    render: () => <StatePopup />,
    play: async ({ canvasElement }) => {
        await openPopup(canvasElement);
        const trigger = within(canvasElement).getByRole('button', { name: 'Details' });
        await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    },
};

/** Where the popup opens, one story per side. It starts open so the page can show it. */
const OpenPopup = ({ placement = 'top', width, title, children = 'Ran 45 minutes over.' }) => (
    <div style={{ padding: 'calc(var(--pad-x-lg) * 16) calc(var(--pad-x-lg) * 4)', display: 'flex', justifyContent: 'center' }}>
        <Popup
            trigger={<Button appearance="primary" text="Details" />}
            title={title}
            placement={placement}
            width={width}
            defaultOpen
            initialFocus={false}
        >
            {children}
        </Popup>
    </div>
);

export const PlacementTop = { render: () => <OpenPopup placement="top" title="Session 12" /> };
export const PlacementBottom = { render: () => <OpenPopup placement="bottom" title="Session 12" /> };
export const PlacementLeft = { render: () => <OpenPopup placement="left" title="Session 12" /> };
export const PlacementRight = { render: () => <OpenPopup placement="right" title="Session 12" /> };

/** The popup a held-open width story draws, found in the document it portals to. */
const openedPopup = async (canvasElement, id) => waitFor(() => {
    const node = canvasElement.ownerDocument.getElementById(id);
    if (!node) throw new Error(`${id} not open`);
    return node;
});

const longBody = 'Ran 45 minutes over. The tutor stayed on to finish the practice set and wrote up what the student still needs.';

/** Auto, the default: it hugs a short body, never narrower than its trigger or 160. */
export const WidthAuto = {
    render: () => <OpenPopup title="Session 12"><span id="popup-width-auto-body">Ran over.</span></OpenPopup>,
    play: async ({ canvasElement }) => {
        const body = await openedPopup(canvasElement, 'popup-width-auto-body');
        const popup = body.closest('.plus-popup');
        const trigger = within(canvasElement).getByRole('button', { name: 'Details' });
        const width = popup.getBoundingClientRect().width;
        await expect(width, 'at least --popup-min-width').toBeGreaterThanOrEqual(tokenLength(canvasElement, '--popup-min-width'));
        await expect(width, 'at least the trigger').toBeGreaterThanOrEqual(trigger.getBoundingClientRect().width);
        await expect(width, 'hugs a short body').toBeLessThan(tokenLength(canvasElement, '--popup-max-width'));
    },
};

/** Auto with a long body: it grows with its content and stops at 320, then wraps. */
export const WidthAutoCaps = {
    render: () => <OpenPopup title="Session 12"><span id="popup-width-auto-long">{longBody}</span></OpenPopup>,
    play: async ({ canvasElement }) => {
        const popup = (await openedPopup(canvasElement, 'popup-width-auto-long')).closest('.plus-popup');
        await expect(popup.getBoundingClientRect().width, 'stops at --popup-max-width')
            .toBeCloseTo(tokenLength(canvasElement, '--popup-max-width'), 0);
    },
};

/**
 * The column steps, for a menu of several categories: 3 and 4 screen-grid
 * columns plus the popup pad, worked out by the same rule as Modal's widths.
 * One more column adds one column and one gutter, whatever the screen.
 */
export const WidthColumns = {
    parameters: { redline: { gallery: true } },
    render: () => (
        <div style={{ padding: 'calc(var(--pad-x-lg) * 16) calc(var(--pad-x-lg) * 4)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'calc(var(--inline-xl) * 8)' /* room for the open popup under each trigger */ }}>
            {['3-col', '4-col'].map((width) => (
                <Popup
                    key={width}
                    id={`popup-width-${width}`}
                    trigger={<Button appearance="primary" text={width} />}
                    title="Filters"
                    placement="bottom"
                    width={width}
                    defaultOpen
                    initialFocus={false}
                >
                    Subject, grade and tutor.
                </Popup>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const three = (await openedPopup(canvasElement, 'popup-width-3-col')).getBoundingClientRect().width;
        const four = (await openedPopup(canvasElement, 'popup-width-4-col')).getBoundingClientRect().width;
        const gutter = tokenLength(canvasElement, '--grid-gutter');
        const pad = px(getComputedStyle(canvasElement.ownerDocument.getElementById('popup-width-3-col')).paddingLeft);
        const column = (three - 2 * gutter - 2 * pad) / 3;
        await expect(four - three, 'one more column and its gutter').toBeCloseTo(column + gutter, 0);
    },
};

/** Opened by a pointer, it fades in place on appearance.fast: no clip, scale or travel, and the width never animates. */
export const OpensWithAFade = {
    render: () => (
        <div style={{ padding: 'calc(var(--pad-x-lg) * 16) calc(var(--pad-x-lg) * 4)', display: 'flex', justifyContent: 'center' }}>
            <Popup id="popup-motion-pointer" trigger={<Button appearance="primary" text="Details" />} title="Session 12" placement="bottom-start">
                Ran 45 minutes over.
            </Popup>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Details' }));
        const popup = await openedPopup(canvasElement, 'popup-motion-pointer');
        await expectMenuFade(popup, 'enter');
        const style = getComputedStyle(popup);
        // The width never animates: no transition that covers it runs for any time.
        const properties = style.transitionProperty.split(',').map((p) => p.trim());
        const durations = style.transitionDuration.split(',').map((d) => parseFloat(d));
        const widthMoves = properties.some((p, i) => /^(all|width|min-width|max-width)$/.test(p) && durations[i % durations.length] > 0);
        await expect(widthMoves, 'the width never animates').toBe(false);
        await userEvent.keyboard('{Escape}');
        await expectMenuFade(popup, 'exit');
        await waitFor(() => expect(canvasElement.ownerDocument.getElementById('popup-motion-pointer')).toBeNull());
    },
};

/** Opened from the keyboard, it appears at once. */
export const KeyboardOpenIsInstant = {
    render: () => (
        <div style={{ padding: 'calc(var(--pad-x-lg) * 16) calc(var(--pad-x-lg) * 4)', display: 'flex', justifyContent: 'center' }}>
            <Popup id="popup-motion-keyboard" trigger={<Button appearance="primary" text="Details" />} title="Session 12" placement="bottom-start">
                Ran 45 minutes over.
            </Popup>
        </div>
    ),
    play: async ({ canvasElement }) => {
        within(canvasElement).getByRole('button', { name: 'Details' }).focus();
        await userEvent.keyboard('{Enter}');
        const popup = await openedPopup(canvasElement, 'popup-motion-keyboard');
        await expect(popup).toHaveAttribute('data-instant', 'click');
        await expect(getComputedStyle(popup).animationName, 'no animation from the keyboard').toBe('none');
        await userEvent.keyboard('{Escape}');
    },
};

const MotionStory = ({ id, children = 'Ran 45 minutes over.' }) => (
    <div style={{ padding: 'calc(var(--pad-x-lg) * 16) calc(var(--pad-x-lg) * 4)', display: 'flex', justifyContent: 'center' }}>
        <Popup id={id} trigger={<Button appearance="primary" text="Details" />} title="Session 12" placement="bottom-start">
            {children}
        </Popup>
    </div>
);

/**
 * The motion's end states: after a click it is open and focus is inside it;
 * after Escape it is gone. Only the settled state is read, never a frame between.
 */
export const OpensAndCloses = {
    render: () => <MotionStory id="popup-motion-ends" />,
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Details' }));
        const popup = await openedPopup(canvasElement, 'popup-motion-ends');
        await waitFor(() => expect(popup.contains(doc.activeElement)).toBe(true));
        await waitFor(() => expect(popup).toBeVisible());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(doc.getElementById('popup-motion-ends')).toBeNull());
    },
};

/**
 * Under reduced motion it still opens and closes as the same fade, in place.
 * Popup reads the OS setting in script (`useMotionReduced`) and marks the
 * surface `data-reduced`, which carries the fade; the story answers that query
 * as reduced in its own document, before it renders.
 */
export const ReducedMotion = {
    render: () => <MotionStory id="popup-motion-reduced" />,
    beforeEach: ({ canvasElement }) => stubReducedMotionQuery(canvasElement.ownerDocument),
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Details' }));
        const popup = await openedPopup(canvasElement, 'popup-motion-reduced');
        await expect(popup).toHaveAttribute('data-reduced', 'true');
        await expectMenuFade(popup, 'enter');
        await waitFor(() => expect(popup.contains(doc.activeElement)).toBe(true));
        await waitFor(() => expect(popup).toBeVisible());
        await userEvent.keyboard('{Escape}');
        await expectMenuFade(popup, 'exit');
        await waitFor(() => expect(doc.getElementById('popup-motion-reduced')).toBeNull());
    },
};

/** Without a title the body stands alone. */
export const BodyOnly = { render: () => <OpenPopup>Ran 45 minutes over.</OpenPopup> };

const TriggerStory = ({ triggerType, text }) => (
    <div style={{ padding: 'calc(var(--pad-x-lg) * 4)' /* 64px fixed */, display: 'flex', justifyContent: 'center' }}>
        <Popup trigger={<Button appearance="primary" text={text} />} title="Session 12" triggerType={triggerType}>
            Ran 45 minutes over.
        </Popup>
    </div>
);

export const TriggerClick = { render: () => <TriggerStory triggerType="click" text="Click me" /> };
export const TriggerHover = { render: () => <TriggerStory triggerType="hover" text="Hover me" /> };
export const TriggerFocus = { render: () => <TriggerStory triggerType="focus" text="Tab to me" /> };
export const TriggerHoverAndClick = { render: () => <TriggerStory triggerType={['hover', 'click']} text="Hover or click me" /> };

// Side-by-side examples, not one view: the one-per-view redline rules skip them.
InteractionStates.parameters = { redline: { gallery: true } };
