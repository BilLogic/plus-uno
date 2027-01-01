import React from 'react';
import { expectHovered, expectPressed, expectFocusRing } from '@/storybook-docs/lib/button-states.js';
import { DoDontPair } from '@/storybook-docs/ds-docs-layout.jsx';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import InlineMessage, { INLINE_MESSAGE_APPEARANCES } from './InlineMessage';
import {
    OnePerFieldDo,
    OnePerFieldDont,
    ShortLineDo,
    ShortLineDont,
    TintMeaningDo,
    TintMeaningDont,
} from '@/storybook-docs/lib/inline-message-cases';
import { groupArgTypes } from '@/lib/propGroups.js';
/** The popup is a portal; `within(canvasElement)` cannot see it. */
const documentOf = (canvasElement) => within(canvasElement.ownerDocument.body);

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-xl) var(--inline-xl)', alignItems: 'center' };
const title = (name) => name.charAt(0).toUpperCase() + name.slice(1);

export default {
    title: 'Components/Messaging/Inline message',
    component: InlineMessage,
    /** Hide CSF stories from the sidebar; docs live on InlineMessage.mdx (Canvas still embeds them). */
    tags: ['!dev', '!autodocs', 'new'],
    parameters: {
        docs: { toc: { title: 'On this page' } },
    },
    argTypes: groupArgTypes(InlineMessage, {
        appearance: {
            control: 'select',
            options: INLINE_MESSAGE_APPEARANCES,
            description: "The trigger's icon and tint.",
            table: { category: 'Design', defaultValue: { summary: "'info'" } },
        },
        label: {
            control: 'text',
            description: "The trigger icon's accessible name and tooltip. Required: it is the only visible part before the popup opens.",
            table: { category: 'Content' },
        },
        title: {
            control: 'text',
            description: 'Bolded first line of the popup.',
            table: { category: 'Content' },
        },
        secondaryText: {
            control: 'text',
            description: 'A second line, when the title alone does not say enough.',
            table: { category: 'Content' },
        },
        placement: {
            control: 'select',
            options: ['auto', 'top', 'bottom', 'left', 'right', 'top-start', 'top-end', 'bottom-start', 'bottom-end', 'right-start', 'right-end', 'left-start', 'left-end'],
            description: 'Where the popup opens relative to the trigger.',
            table: { category: 'Layout', defaultValue: { summary: "'bottom-start'" } },
        },
        defaultOpen: {
            control: 'boolean',
            description: 'Whether the message popup starts open.',
            table: { category: 'Behavior', defaultValue: { summary: 'false' } },
        },
        children: {
            control: 'text',
            description: "The popup's body content.",
            table: { category: 'Content' },
        },
    }),
    args: {
        appearance: 'info',
        label: 'More information',
        title: 'Why this matters',
        defaultOpen: false,
        children: 'Sessions are scored on the rubric agreed at intake.',
    },
};

export const Overview = {
    render: (args) => <InlineMessage {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const trigger = canvas.getByRole('button', { name: 'More information' });
        const doc = documentOf(canvasElement);
        await userEvent.click(trigger);
        await waitFor(() => expect(doc.getByText('Why this matters')).toBeTruthy());
        await expect(doc.getByText('Sessions are scored on the rubric agreed at intake.')).toBeTruthy();
    },
};

export const Appearances = {
    render: () => (
        <div style={row}>
            {INLINE_MESSAGE_APPEARANCES.map((appearance) => (
                <InlineMessage
                    key={appearance}
                    appearance={appearance}
                    label={`${title(appearance)} info`}
                    title={`${title(appearance)} message`}
                >
                    An example {appearance} message.
                </InlineMessage>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getAllByRole('button')).toHaveLength(INLINE_MESSAGE_APPEARANCES.length);
        for (const appearance of INLINE_MESSAGE_APPEARANCES) {
            const icon = canvas.getByRole('button', { name: `${title(appearance)} info` }).querySelector('i');
            await expect(getComputedStyle(icon).fontWeight, `${appearance}: icon is a filled shape`).toBe('900');
        }
    },
};

/** One appearance per story, for the docs page's Appearance section. */
const appearanceStory = (appearance, label, heading, message) => ({
    render: () => <InlineMessage appearance={appearance} label={label} title={heading}>{message}</InlineMessage>,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: label })).toBeVisible();
    },
});

export const Info = appearanceStory('info', 'What this score means', 'Why this matters', 'Sessions are scored on the rubric agreed at intake.');
export const Warning = appearanceStory('warning', 'Before you leave this page', 'Changes are not saved', 'Save your notes before you leave.');
export const Danger = appearanceStory('danger', 'Why this file was rejected', 'File too large', 'The file was larger than 10 MB. Try a smaller one.');
export const Success = appearanceStory('success', 'Upload status', 'Upload complete', 'The file is attached to the session.');

export const WithSecondaryText = {
    render: () => (
        <InlineMessage label="More information" title="Name already in use" secondaryText="Try another one.">
            Account names must be unique across the organization.
        </InlineMessage>
    ),
    play: async ({ canvasElement }) => {
        const trigger = within(canvasElement).getByRole('button', { name: 'More information' });
        const doc = documentOf(canvasElement);
        await userEvent.click(trigger);
        await waitFor(() => expect(doc.getByText('Try another one.')).toBeTruthy());
    },
};

export const Interactive = {
    render: (args) => <InlineMessage {...args} />,
};

/* ------------------------------------------------------------------- states */

const StateTrigger = () => <InlineMessage appearance="info" label="More information" title="Why this matters">Sessions are scored on the rubric agreed at intake.</InlineMessage>;
const triggerOf = (canvasElement) => within(canvasElement).getByRole('button', { name: 'More information' });

/** Rest: an icon trigger named by `label`, with its popup closed. */
export const Rest = {
    render: () => <StateTrigger />,
    play: async ({ canvasElement }) => {
        const trigger = triggerOf(canvasElement);
        await expect(trigger).toBeVisible();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    },
};

/** Hovered: the trigger takes the subtle button's hovered ground. */
export const Hovered = {
    render: () => <StateTrigger />,
    play: async ({ canvasElement }) => {
        await expectHovered(canvasElement, triggerOf(canvasElement), 'subtle', 'inline message trigger');
    },
};

/** Pressed: the subtle button's pressed ground. */
export const Pressed = {
    render: () => <StateTrigger />,
    play: async ({ canvasElement }) => {
        await expectPressed(canvasElement, triggerOf(canvasElement), 'subtle', 'inline message trigger');
    },
};

/** Focused: the 2px ring, 2px off the trigger; Enter opens the popup. */
export const Focused = {
    render: () => <StateTrigger />,
    play: async ({ canvasElement }) => {
        const trigger = triggerOf(canvasElement);
        await expectFocusRing(canvasElement, trigger, 'inline message trigger');
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(documentOf(canvasElement).getByText('Why this matters')).toBeTruthy());
    },
};

/** The three live Best practices pairs, as the docs page shows them. */
const BestPracticesPairs = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' }}>
        <DoDontPair
            doExample={<TintMeaningDo />}
            doCaption="Use info for a neutral note."
            dontExample={<TintMeaningDont />}
            dontCaption="Don't use danger for a neutral note."
        />
        <DoDontPair
            doExample={<ShortLineDo />}
            doCaption="Write one short sentence."
            dontExample={<ShortLineDont />}
            dontCaption="Don't put a paragraph beside a field."
        />
        <DoDontPair
            doExample={<OnePerFieldDo />}
            doCaption="Show a single message."
            dontExample={<OnePerFieldDont />}
            dontCaption="Don't pair an info note with a warning."
        />
    </div>
);

/** Live DoDontPair inline messages stay bounded in their wells, have no inert wrappers, do not steal focus or scroll on load, and open, navigate by keyboard, and dismiss across every pair. */
export const BestPracticesLive = {
    parameters: { docs: { disable: true } },
    render: () => <BestPracticesPairs />,
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        const win = doc.defaultView;
        await expect(canvasElement.querySelector('[inert]')).toBeNull();

        const cards = canvasElement.querySelectorAll('figure.sb-ds-dodont-card');
        await expect(cards).toHaveLength(6);

        // Pairs 1 and 2 start open at rest, bounded in their wells, without stealing focus or scrolling.
        for (const idx of [0, 1]) {
            await waitFor(() => expect(within(cards[idx]).getByText('Heads up')).toBeVisible());
        }
        for (const idx of [2, 3]) {
            await waitFor(() => expect(within(cards[idx]).getByText('Limited availability')).toBeVisible());
        }
        await expect(canvasElement.contains(doc.activeElement)).toBe(false);
        await expect(win.scrollY).toBe(0);

        for (const idx of [0, 1, 2, 3]) {
            const well = cards[idx].querySelector('.sb-ds-dodont-card__well');
            const popup = cards[idx].querySelector('.plus-popup');
            await waitFor(() => expect(popup.getBoundingClientRect().bottom).toBeLessThanOrEqual(well.getBoundingClientRect().bottom + 1));
        }

        const assertWellFullSizeAndBounded = async (card) => {
            const cardRect = card.getBoundingClientRect();
            const well = card.querySelector('.sb-ds-dodont-card__well');
            await expect(well.scrollWidth).toBeLessThanOrEqual(well.clientWidth + 1);
            for (const el of [well, ...well.querySelectorAll('*')]) {
                await expect(['1', 'normal']).toContain(win.getComputedStyle(el).zoom);
                const rect = el.getBoundingClientRect();
                if (rect.width > 0) {
                    await expect(rect.left).toBeGreaterThanOrEqual(cardRect.left - 1);
                    await expect(rect.right).toBeLessThanOrEqual(cardRect.right + 1);
                }
            }
        };

        for (const card of cards) {
            await assertWellFullSizeAndBounded(card);
        }

        // Pair 1 (cards 0 and 1): focus trigger, dismiss with Escape, reopen with Enter, while card 1 stays open.
        const pair1DoTrigger = within(cards[0]).getByRole('button', { name: 'About this setting' });
        pair1DoTrigger.focus();
        await expect(pair1DoTrigger).toHaveFocus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(within(cards[0]).queryByText('Heads up')).toBeNull());
        await expect(within(cards[1]).getByText('Heads up')).toBeVisible();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(within(cards[0]).getByText('Heads up')).toBeVisible());

        // Pair 2 (cards 2 and 3): dismiss card 2 by clicking trigger and reopen, while card 3 stays open.
        const pair2DoTrigger = within(cards[2]).getByRole('button', { name: 'About availability' });
        await userEvent.click(pair2DoTrigger);
        await waitFor(() => expect(within(cards[2]).queryByText('Limited availability')).toBeNull());
        await waitFor(() => expect(within(cards[3]).getByText('Limited availability')).toBeVisible());
        await userEvent.click(pair2DoTrigger);
        await waitFor(() => expect(within(cards[2]).getByText('Limited availability')).toBeVisible());

        // Pair 3 (cards 4 and 5): single message vs two messages on one field; open by click, bounded in well, dismiss with Escape.
        await expect(within(cards[4]).getAllByRole('button')).toHaveLength(1);
        await expect(within(cards[5]).getAllByRole('button')).toHaveLength(2);
        const pair3Trigger = within(cards[4]).getByRole('button', { name: 'About session length' });
        await userEvent.click(pair3Trigger);
        await waitFor(() => expect(within(cards[4]).getByText('Heads up')).toBeVisible());
        await waitFor(() => expect(
            cards[4].querySelector('.plus-popup').getBoundingClientRect().bottom,
        ).toBeLessThanOrEqual(cards[4].querySelector('.sb-ds-dodont-card__well').getBoundingClientRect().bottom + 1));
        await assertWellFullSizeAndBounded(cards[4]);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(within(cards[4]).queryByText('Heads up')).toBeNull());
    },
};

/**
 * Closing a live card never reopens it in the same gesture, and the trigger's
 * `aria-expanded` always matches whether the card is open. After a close the
 * check waits for the popup to leave and its animations to finish, then for a
 * few more frames, so a card that comes back after the fade fails here
 * however loaded the run is.
 */
export const ClosingNeverReopens = {
    parameters: { docs: { disable: true } },
    render: () => <BestPracticesPairs />,
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        const win = doc.defaultView;
        const card = (caption) => within(canvasElement).getAllByRole('figure').find((figure) => within(figure).queryByText(caption));
        const popupOf = (figure) => figure.querySelector('.plus-popup');
        const nextFrames = (count) => new Promise((resolve) => {
            const step = (left) => (left ? win.requestAnimationFrame(() => step(left - 1)) : resolve());
            step(count);
        });
        const expectClosedAndStaysClosed = async (figure, trigger) => {
            await waitFor(() => expect(popupOf(figure)).toBeNull());
            await Promise.all(doc.getAnimations().map((animation) => animation.finished.catch(() => {})));
            await nextFrames(6);
            await expect(popupOf(figure)).toBeNull();
            await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        };
        const expectOpen = async (figure, trigger) => {
            await waitFor(() => expect(popupOf(figure)).not.toBeNull());
            await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
        };

        const atRest = card('Use info for a neutral note.');
        const sibling = card("Don't use danger for a neutral note.");
        const byPress = card('Show a single message.');
        const rest = within(atRest).getByRole('button', { name: 'About this setting' });
        const pressed = within(byPress).getByRole('button', { name: 'About session length' });

        // An open-at-rest card: a press on its trigger closes it for good, then it opens and closes again.
        await expectOpen(atRest, rest);
        await userEvent.click(rest);
        await expectClosedAndStaysClosed(atRest, rest);
        await userEvent.click(rest);
        await expectOpen(atRest, rest);
        await userEvent.click(rest);
        await expectClosedAndStaysClosed(atRest, rest);

        // A card the person opened is an ordinary popup: an outside press closes it and it stays closed.
        await userEvent.click(pressed);
        await expectOpen(byPress, pressed);
        await userEvent.click(doc.body);
        await expectClosedAndStaysClosed(byPress, pressed);

        // A card still in its open-at-rest state ignores an outside press: it stays open, and aria-expanded says so.
        const restSibling = within(sibling).getByRole('button', { name: 'About this setting' });
        await expectOpen(sibling, restSibling);
        await userEvent.click(doc.body);
        await nextFrames(6);
        await expectOpen(sibling, restSibling);

        // Once the person has changed it, the same card closes on an outside press like any popup.
        await userEvent.click(restSibling);
        await expectClosedAndStaysClosed(sibling, restSibling);
        await userEvent.click(restSibling);
        await expectOpen(sibling, restSibling);
        await userEvent.click(doc.body);
        await expectClosedAndStaysClosed(sibling, restSibling);
    },
};
