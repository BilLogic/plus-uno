import React, { useState } from 'react';
import { expectHovered, expectPressed, expectFocusRing } from '@/storybook-docs/lib/button-states.js';
import { expectNoStateChange } from '@/storybook-docs/lib/label-states.js';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';
import { px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { contrastRatio, paintedOver } from '@/storybook-docs/lib/contrast.js';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { Button, Icon } from '@/components';
import SectionMessage, { SECTION_MESSAGE_ICONS, SECTION_MESSAGE_APPEARANCES } from './SectionMessage';
import { iconClass } from '../../../lib/icon';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { LONG_TUTOR, LONG_TOPIC, LONG_SENTENCE, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { groupArgTypes } from '@/lib/propGroups.js';

const ICON_TOKEN = {
    primary: '--ds-icon-brand',
    secondary: '--ds-icon-subtle',
    success: '--ds-icon-success',
    danger: '--ds-icon-danger',
    warning: '--ds-icon-warning',
    info: '--ds-icon-information',
};

export default {
    title: 'Components/Messaging/Section message',
    component: SectionMessage,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component: `
A message that belongs to the page and stays there until it is resolved or
dismissed. Six styles, an optional title, and a leading icon that each style
picks by default.

\`\`\`jsx
<SectionMessage appearance="warning">Warning message here</SectionMessage>
<SectionMessage appearance="info" title="Info">This is an info message.</SectionMessage>
\`\`\`
                `,
            },
        },
    },
    argTypes: groupArgTypes(SectionMessage, {
        children: { table: { disable: true } },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        appearance: { table: { disable: true } },
        title: {
            control: 'text',
            table: { category: 'Content' },
        },
        icon: {
            // The prop takes a boolean, any glyph name or a node; the options are examples.
            optionsUnchecked: true,
            control: 'select',
            options: [true, false, 'bell', 'circle-question'],
            table: { category: 'Content', defaultValue: { summary: 'true' } },
        },
        dismissible: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        id: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
        className: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
        onDismiss: {
            table: { disable: true, category: 'Development' },
        },
    }),
};

const GROUND_TOKEN = {
    primary: '--ds-background-brand-subtlest',
    secondary: '--ds-background-neutral',
    success: '--ds-background-success',
    danger: '--ds-background-danger',
    warning: '--ds-background-warning',
    info: '--ds-background-information',
};

const sectionMessageCol = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' };
const contentVariantCol = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' };

function SectionMessageContentDemos() {
    return (
        <div style={contentVariantCol}>
            <DemoLabel>CONTENT VARIANTS (PRIMARY STYLE)</DemoLabel>
            <section>
                <DemoLabel>WITH TITLE</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Use when the message benefits from a short heading.
                </p>
                <SectionMessage appearance="primary" title="Session notes saved" dismissible>
                    Your notes for Maya K. are ready to share with her family.
                </SectionMessage>
            </section>
            <section>
                <DemoLabel>BODY ONLY</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Use when concise copy does not require a heading.
                </p>
                <SectionMessage appearance="primary" dismissible>
                    Session start times appear in Eastern Time. Update your profile if you travel.
                </SectionMessage>
            </section>
            <section>
                <DemoLabel>NON-DISMISSIBLE</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Use for critical information that must remain visible.
                </p>
                <SectionMessage appearance="primary" title="Schedule locked for Friday" dismissible={false}>
                    Sessions within 24 hours cannot be moved here. Contact your lead tutor.
                </SectionMessage>
            </section>
            <section>
                <DemoLabel>RICH CONTENT</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Supports inline emphasis and links inside the body.
                </p>
                <SectionMessage appearance="info" title="New math curriculum">
                    <strong>Note:</strong> Grade 7 linear equations now include <em>updated exit tickets</em> on the{' '}
                    <a href="#">lesson plan page</a>.
                </SectionMessage>
            </section>
            <section>
                <DemoLabel>ACTIONS</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-lg)', color: 'var(--ds-text-subtle)' }}>
                    Up to two link-button actions after the body.
                </p>
                <SectionMessage
                    appearance="warning"
                    title="This term's schedule is provisional"
                    dismissible={false}
                    actions={[
                        { text: 'Reschedule', onClick: () => {} },
                        { text: 'Learn more', href: '#' },
                    ]}
                >
                    Dates may still change before the term starts.
                </SectionMessage>
            </section>
        </div>
    );
}

/** One appearance per story, for the docs page's Appearance section. */
const appearanceStory = (appearance, title, message) => {
    const story = () => <SectionMessage appearance={appearance} title={title}>{message}</SectionMessage>;
    story.play = async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('alert')).toHaveClass(appearance);
    };
    return story;
};

export const Primary = appearanceStory('primary', 'New rubric this term', 'Sessions are scored on the rubric agreed at intake.');
export const Secondary = appearanceStory('secondary', 'Read-only view', 'You can view this plan but not edit it.');
export const Success = appearanceStory('success', 'Goal reached', 'This student met their attendance goal for the term.');
export const Danger = appearanceStory('danger', 'Session could not be booked', 'The tutor is no longer available at this time.');
export const Warning = appearanceStory('warning', 'Schedule is provisional', 'Dates may still change before the term starts.');
export const Info = appearanceStory('info', 'Times are in your time zone', 'Tutors confirm times by Friday.');

export const Content = () => (
    <div style={sectionMessageCol}>
        <SectionMessageContentDemos />
    </div>
);

export const Overview = () => (
    <SectionMessage appearance="primary" title="Session notes saved" dismissible>
        Your notes for Maya K. are ready to share with her family.
    </SectionMessage>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.sectionMessage }
    }
};

/**
 * Interactive Section message
 * Interactive playground for testing message variations.
 */
export const Interactive = (args) => (
    <SectionMessage {...args}>
        Maya K. joins at 4:00 PM ET for Grade 7 math at Lincoln Middle.
    </SectionMessage>
);
Interactive.args = {
    title: 'Session reminder',
    appearance: 'info',
    icon: true,
    dismissible: true,
};


/**
 * Where the × sits. It is centered on the FIRST line of text — the title line
 * when there is a title, otherwise the first body line — and it stays there
 * when the text wraps. It is the shared `CloseButton`, so it is 24×24 with a
 * 16px icon whatever the text size beside it.
 */
export const DismissPlacement = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '400px' /* demo frame */ }}>
        <SectionMessage appearance="primary" title="With a title" data-testid="placement-title">
            The × centers on the title line, not on the message.
        </SectionMessage>
        <SectionMessage appearance="warning" data-testid="placement-body">
            Without a title the × centers on the first body line, even when the message runs on
            long enough to wrap onto a second and a third line inside a narrow message.
        </SectionMessage>
        <SectionMessage appearance="info" title="A title long enough to wrap onto a second line" data-testid="placement-wrap">
            Short body.
        </SectionMessage>
    </div>
);

/** The first line box of `element`: its content-box top plus one line height. */
function firstLine(element) {
    const style = getComputedStyle(element);
    const top = element.getBoundingClientRect().top + parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth);
    const height = parseFloat(style.lineHeight);
    return { top, bottom: top + height, center: top + height / 2 };
}

DismissPlacement.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cases = [
        ['placement-title', '.plus-section-message-title'],
        ['placement-body', '.plus-section-message-text'],
        ['placement-wrap', '.plus-section-message-title'],
    ];
    for (const [id, lineOwner] of cases) {
        const message = canvas.getByTestId(id);
        const button = within(message).getByRole('button', { name: 'Dismiss message' });
        const rect = button.getBoundingClientRect();
        await expect(Math.round(rect.width), `${id}: width`).toBe(32);
        await expect(Math.round(rect.height), `${id}: height`).toBe(32);
        await expect(getComputedStyle(button.querySelector('i')).fontSize, `${id}: icon`).toBe('16px');

        const line = firstLine(message.querySelector(lineOwner));
        const center = rect.top + rect.height / 2;
        await expect(center, `${id}: × center is inside the first line box`).toBeGreaterThanOrEqual(line.top);
        await expect(center, `${id}: × center is inside the first line box`).toBeLessThanOrEqual(line.bottom);
        await expect(Math.abs(center - line.center), `${id}: × is centered on the first line`).toBeLessThanOrEqual(1);
    }

    // Dismissal is unchanged: the button removes its message after the exit finishes.
    const body = canvas.getByTestId('placement-body');
    await userEvent.click(within(body).getByRole('button', { name: 'Dismiss message' }));
    await waitFor(() => expect(canvas.queryByTestId('placement-body')).toBeNull());
};


/**
 * The leading icon. Every style has a default icon on the first line of text,
 * like the ×: success circle-check, danger circle-exclamation, warning
 * triangle-exclamation, and circle-info for primary, secondary and info. A
 * passed `icon` replaces it and `false` removes it. The icon is
 * decorative: the message's role and its text already say what it is.
 */
export const LeadingIcon = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)', maxWidth: '400px' /* demo frame */ }}>
        {SECTION_MESSAGE_APPEARANCES.map((appearance) => (
            <SectionMessage key={appearance} appearance={appearance} title="Session update" data-testid={`icon-${appearance}`}>
                Thursday&apos;s math session starts at 4:00 PM ET.
            </SectionMessage>
        ))}
        <SectionMessage appearance="warning" data-testid="icon-body">
            Without a title the icon centers on the first body line, even when the message runs on
            long enough to wrap onto a second and a third line inside a narrow message.
        </SectionMessage>
        <SectionMessage appearance="success" title="A title long enough to wrap onto a second line" data-testid="icon-wrap">
            Short body.
        </SectionMessage>
        <SectionMessage appearance="info" title="Replaced by name" icon="bell" data-testid="icon-named">
            A Font Awesome Free name replaces the default icon.
        </SectionMessage>
        <SectionMessage appearance="info" icon={<Icon name="star" />} data-testid="icon-node">
            A node replaces it too.
        </SectionMessage>
        <SectionMessage appearance="warning" icon={false} data-testid="icon-none">
            Sign-in didn&apos;t complete. Please try again.
        </SectionMessage>
    </div>
);

/** The glyph a Font Awesome solid class draws, read through a probe icon. */
const glyphOf = (host, iconClass) => {
    const probe = document.createElement('i');
    probe.className = `fa-solid ${iconClass}`;
    host.appendChild(probe);
    const glyph = getComputedStyle(probe, '::before').content;
    probe.remove();
    return glyph;
};

/** The leading icon of a message: its one icon that is not inside the × button. */
const leadingIconOf = (message) => [...message.querySelectorAll('i')].find((i) => !i.closest('button')) ?? null;

LeadingIcon.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const expectOnFirstLine = async (id, icon, lineOwner) => {
        const rect = icon.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const line = firstLine(lineOwner);
        await expect(Math.abs(center - line.center), `${id}: icon is centered on the first line`).toBeLessThanOrEqual(1);
    };

    for (const appearance of SECTION_MESSAGE_APPEARANCES) {
        const id = `icon-${appearance}`;
        const message = canvas.getByTestId(id);
        const icon = leadingIconOf(message);
        await expect(icon, `${id} has a leading icon`).not.toBeNull();
        await expect(getComputedStyle(icon, '::before').content, `${id} icon is ${SECTION_MESSAGE_ICONS[appearance]}`)
            .toBe(glyphOf(canvasElement, `fa-${SECTION_MESSAGE_ICONS[appearance]}`));
        await expect(getComputedStyle(icon).color, `${id} icon color`).toBe(tokenColor(canvasElement, ICON_TOKEN[appearance]));
        await expect(px(getComputedStyle(icon).fontSize), `${id} icon size`).toBe(16);
        const box = icon.getBoundingClientRect();
        await expect(Math.round(box.width), `${id} icon box is 16 wide, the column's width`).toBe(16);
        await expect(getComputedStyle(icon).fontWeight, `${id} icon is a filled shape`).toBe('900');
        await expect(Math.round(box.width), `${id} icon fills its column exactly`)
            .toBe(Math.round(icon.parentElement.getBoundingClientRect().width));
        await expect(icon.closest('[aria-hidden="true"]'), `${id} icon is decorative`).not.toBeNull();

        // The icon comes before the message, the × after it.
        const title = within(message).getByText('Session update');
        for (const dir of ['ltr', 'rtl']) {
            message.dir = dir;
            const [start, end] = [icon, title].map((el) => el.getBoundingClientRect()).sort((a, b) => a.left - b.left);
            await expect(Math.round(end.left - start.right), `${id}: icon is 8 from the text, ${dir}`).toBe(8);
        }
        message.removeAttribute('dir');
        await expect(icon.getBoundingClientRect().right, `${id}: icon leads the text`).toBeLessThanOrEqual(title.getBoundingClientRect().left);
        await expectOnFirstLine(id, icon, title);
    }

    // The defaults differ in shape, not only in color.
    await expect(glyphOf(canvasElement, 'fa-circle-check')).not.toBe(glyphOf(canvasElement, 'fa-circle-info'));

    // Without a title it sits on the first body line; with a wrapping title, on the first title line.
    const body = canvas.getByTestId('icon-body');
    await expectOnFirstLine('icon-body', leadingIconOf(body), within(body).getByText(/Without a title/));
    const wrap = canvas.getByTestId('icon-wrap');
    await expectOnFirstLine('icon-wrap', leadingIconOf(wrap), within(wrap).getByText(/A title long enough/));

    // A passed icon replaces the default, by name or as a node, and stays decorative.
    const named = leadingIconOf(canvas.getByTestId('icon-named'));
    await expect(getComputedStyle(named, '::before').content).toBe(glyphOf(canvasElement, 'fa-bell'));
    await expect(named.closest('[aria-hidden="true"]')).not.toBeNull();
    const node = leadingIconOf(canvas.getByTestId('icon-node'));
    await expect(getComputedStyle(node, '::before').content).toBe(glyphOf(canvasElement, 'fa-star'));
    await expect(node.closest('[aria-hidden="true"]')).not.toBeNull();
    await expect(px(getComputedStyle(node).fontSize), 'a passed node is drawn at 16px').toBe(16);
    await expect(Math.round(node.getBoundingClientRect().width), 'a passed node is a 16-wide box').toBe(16);
    await expect(canvas.getByTestId('icon-node').querySelectorAll('i:not(button i)').length, 'the node is the only leading icon').toBe(1);

    // `false` removes it: the text starts at the message's padding edge.
    const none = canvas.getByTestId('icon-none');
    await expect(leadingIconOf(none)).toBeNull();
    const text = within(none).getByText(/Sign-in didn/);
    const s = getComputedStyle(none);
    const contentLeft = none.getBoundingClientRect().left + px(s.paddingLeft);
    await expect(Math.round(text.getBoundingClientRect().left), 'text starts at the padding edge').toBe(Math.round(contentLeft));

    // The × is unchanged beside the icon: it still dismisses its message.
    await userEvent.click(within(none).getByRole('button', { name: 'Dismiss message' }));
    await waitFor(() => expect(canvas.queryByTestId('icon-none')).toBeNull());
};

/**
 * The ground and the text. Each style's ground is its named background
 * token and the corners are 4px. No side stripe: meaning is carried by the
 * fill and the icon alone. The title, the body and any link in it are
 * on-surface, whatever the style. Shown on the darkest surface step.
 */
export const GroundAndText = () => (
    <div
        data-testid="ground"
        style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--stack-2xl)',
            padding: 'var(--pad-x-lg)',
            background: 'var(--ds-surface-sunken)',
        }}
    >
        {SECTION_MESSAGE_APPEARANCES.map((appearance) => (
            <SectionMessage key={appearance} appearance={appearance} title="Session update" data-testid={`ground-${appearance}`}>
                Maya K.&apos;s session moved to Thursday, with <a href="#">updated details</a> on the calendar.
            </SectionMessage>
        ))}
    </div>
);

GroundAndText.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ground = getComputedStyle(canvas.getByTestId('ground')).backgroundColor;
    const onSurface = tokenColor(canvasElement, '--ds-text');

    for (const appearance of SECTION_MESSAGE_APPEARANCES) {
        const id = `ground-${appearance}`;
        const message = canvas.getByTestId(id);
        const s = getComputedStyle(message);

        // No side stripe: nothing drawn on any edge.
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
            await expect(px(s[`border${side}Width`]), `${id}: no ${side.toLowerCase()} border`).toBe(0);
        }

        // --card-radius corners and the role's named background ground.
        const radius = tokenLength(canvasElement, '--card-radius');
        await expect(radius, 'the radius token is 16px').toBe(16);
        for (const corner of ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft']) {
            await expect(px(s[`border${corner}Radius`]), `${id}: ${corner} radius is the section message radius token`).toBe(radius);
        }
        await expect(s.backgroundColor, `${id}: ground is the role's named background token`)
            .toBe(tokenColor(canvasElement, GROUND_TOKEN[appearance]));
        await expect(contrastRatio(onSurface, paintedOver(s.backgroundColor, ground)), `${id}: text holds contrast on its own ground`)
            .toBeGreaterThanOrEqual(4.5);

        // Title, body and link are on-surface.
        const title = within(message).getByText('Session update');
        const body = within(message).getByText(/Maya K\.'s session moved/);
        const link = within(message).getByRole('link', { name: 'updated details' });
        await expect(getComputedStyle(title).color, `${id}: title color`).toBe(onSurface);
        await expect(getComputedStyle(body).color, `${id}: body color`).toBe(onSurface);
        await expect(getComputedStyle(link).color, `${id}: link inherits the text color`).toBe(onSurface);
    }
};

/** Up to two link-button actions after the body, with a divider between them. */
export const Actions = () => (
    <SectionMessage
        appearance="warning"
        title="This term's schedule is provisional"
        dismissible={false}
        actions={[
            { text: 'Reschedule', onClick: () => {} },
            { text: 'Learn more', href: '#' },
        ]}
        data-testid="actions"
    >
        Dates may still change before the term starts.
    </SectionMessage>
);

Actions.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const message = canvas.getByTestId('actions');
    await waitFor(() => expect(within(message).getByRole('button', { name: 'Reschedule' })).toBeVisible());
    await expect(within(message).getByRole('link', { name: 'Learn more' })).toHaveAttribute('href', '#');
};

/* ------------------------------------------------------------------- states */

const StateMessage = ({ actions }) => (
    <SectionMessage appearance="warning" title="Two sessions overlap" actions={actions}>
        Monday at 4:00 PM is booked twice.
    </SectionMessage>
);
const messageRoot = (canvasElement) => within(canvasElement).getByRole('alert');
const dismissOf = (canvasElement) => within(canvasElement).getByRole('button', { name: 'Dismiss message' });

/** Rest: the warning ground, with the leading icon in the warning icon token. */
export const Rest = {
    render: () => <StateMessage />,
    play: async ({ canvasElement }) => {
        await expect(getComputedStyle(messageRoot(canvasElement)).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-warning'));
        await expect(getComputedStyle(canvasElement.querySelector('.plus-section-message-leading')).color).toBe(tokenColor(canvasElement, '--ds-icon-warning'));
    },
};

/** Hovered: the message does not react; Dismiss takes the subtle hovered ground. */
export const Hovered = {
    render: () => <StateMessage />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(messageRoot(canvasElement), ':hover', 'section message');
        await expectHovered(canvasElement, dismissOf(canvasElement), 'subtle', 'section message dismiss');
    },
};

/** Pressed: Dismiss takes the subtle pressed ground. */
export const Pressed = {
    render: () => <StateMessage />,
    play: async ({ canvasElement }) => {
        await expectPressed(canvasElement, dismissOf(canvasElement), 'subtle', 'section message dismiss');
    },
};

/** Focused: Dismiss and each action show the 2px ring. */
export const Focused = {
    render: () => <StateMessage actions={[{ text: 'Reschedule', onClick: () => {} }]} />,
    play: async ({ canvasElement }) => {
        await expectFocusRing(canvasElement, dismissOf(canvasElement), 'section message dismiss');
        const action = within(canvasElement).getByRole('button', { name: 'Reschedule' });
        action.focus({ focusVisible: true });
        await expectWholeRing(canvasElement, action, 'an action', { radius: 4 });
        action.blur();
    },
};

const radiusOf = (root, selector) => getComputedStyle(root.querySelector(selector)).borderTopLeftRadius;
Overview.play = async ({ canvasElement }) => {
    await expect(radiusOf(canvasElement, '.plus-section-message'), 'Section message radius is 16').toBe('16px');
};

function SectionMessageMotionDemo() {
    const [visible, setVisible] = useState(false);
    const [instanceKey, setInstanceKey] = useState(0);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'flex-start' }}>
            <Button
                text={visible ? 'Hide notice' : 'Show notice'}
                onClick={() => {
                    if (!visible) setInstanceKey((k) => k + 1);
                    setVisible((v) => !v);
                }}
            />
            {visible && (
                <SectionMessage
                    key={instanceKey}
                    appearance="info"
                    title="Session reminder"
                    onDismiss={() => setVisible(false)}
                >
                    Maya K. joins at 4:00 PM ET for Grade 7 math at Lincoln Middle.
                </SectionMessage>
            )}
        </div>
    );
}

export const MotionEnterAndExit = {
    render: () => <SectionMessageMotionDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Show notice' }));
        const alert = await canvas.findByRole('alert');
        const slot = alert.closest('[data-presence-slot]');
        await expect(slot).toHaveAttribute('data-presence-phase', 'entering');
        await waitFor(() => expect(alert).toBeVisible());
        await settleAnimations(canvasElement);

        fireEvent.click(canvas.getByRole('button', { name: 'Dismiss message' }));
        await expect(alert.isConnected, 'SectionMessage stays connected while exiting').toBe(true);
        await expect(slot).toHaveAttribute('data-presence-phase', 'exit-fade');
        await waitFor(() => expect(alert.isConnected).toBe(false));
    },
};

export const MotionReduced = {
    decorators: [withReducedMotion],
    render: () => <SectionMessageMotionDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Show notice' }));
        const alert = await canvas.findByRole('alert');
        const slot = alert.closest('[data-presence-slot]');
        await expect(slot).toHaveAttribute('data-presence-phase', 'settled');
        await waitFor(() => expect(alert).toBeVisible());
        await settleAnimations(canvasElement);

        fireEvent.click(canvas.getByRole('button', { name: 'Dismiss message' }));
        await waitFor(() => expect(alert.isConnected).toBe(false));
    },
};

/** Wrap: a title and a message longer than the section message take more lines and never end in an ellipsis; the dismiss button keeps its place. */
export const Overflow = () => (
    <div style={{ width: '360px' /* demo frame */ }}>
        <SectionMessage appearance="warning" title={`${LONG_TUTOR} moved ${LONG_TOPIC}`}>
            {LONG_SENTENCE}
        </SectionMessage>
    </div>
);
Overflow.play = async ({ canvasElement }) => {
    const alert = within(canvasElement).getByRole('alert');
    const title = within(alert).getByText(new RegExp(`^${LONG_TUTOR}`));
    const message = within(alert).getByText(LONG_SENTENCE);
    for (const text of [title, message]) {
        const one = parseFloat(getComputedStyle(text).lineHeight);
        await expect(text.scrollWidth, 'the whole text is shown').toBeLessThanOrEqual(text.clientWidth + 1);
        await expect(text.getBoundingClientRect().height, 'it took more than one line').toBeGreaterThan(one * 1.5);
        await expectInsideWell(text, alert);
    }
    await expectInsideWell(within(alert).getByRole('button', { name: /dismiss|close/i }), alert);
    await expectNoSilentClip(alert);
};
