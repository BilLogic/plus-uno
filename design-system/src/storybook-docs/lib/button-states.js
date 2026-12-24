/**
 * Shared reads for the Buttons family's hover, pressed and focus stories.
 *
 * Every button in the family is drawn by `Button`, so each one takes the same
 * named tokens: a bold appearance its own bold step, default the neutral step,
 * and subtle the neutral subtle step. A story names the appearance it renders
 * and these helpers read the cascade against the tokens, so a rule that drifts
 * fails in the browser.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { withForcedPseudo } from './force-pseudo.js';
import { computedShadow, px, tokenColor } from './style-probes.js';

/** Hovered and pressed ground per appearance. */
export const STATE_GROUNDS = {
    default: ['--ds-background-neutral-hovered', '--ds-background-neutral-pressed'],
    subtle: ['--ds-background-neutral-subtle-hovered', '--ds-background-neutral-subtle-pressed'],
    primary: ['--ds-background-brand-bold-hovered', '--ds-background-brand-bold-pressed'],
    warning: ['--ds-background-warning-bold-hovered', '--ds-background-warning-bold-pressed'],
    danger: ['--ds-background-danger-bold-hovered', '--ds-background-danger-bold-pressed'],
    discovery: ['--ds-background-discovery-bold-hovered', '--ds-background-discovery-bold-pressed'],
    ai: ['--ds-ai-background-bold-hovered', '--ds-ai-background-bold-pressed'],
};

/**
 * The link appearances draw no fill: hover underlines the label and press
 * darkens it, so their state reads from the label, not the ground.
 */
export const LINK_PRESSED_LABEL = { link: '--ds-link-pressed', 'danger-link': '--ds-text-danger-bolder' };

/** Reads a background with the transition out of the way. */
const readGround = (element, pseudo) => {
    element.style.transition = 'none';
    return pseudo
        ? withForcedPseudo(element, pseudo, () => getComputedStyle(element).backgroundColor)
        : getComputedStyle(element).backgroundColor;
};

/** The ground under a forced `:hover` is the appearance's hovered step. */
export const expectHovered = async (host, element, appearance, name = appearance) => {
    if (LINK_PRESSED_LABEL[appearance]) {
        element.style.transition = 'none';
        // Read inside the callback: a computed style is live and the forced state ends when it returns.
        const line = withForcedPseudo(element, ':hover', () => getComputedStyle(element).textDecorationLine);
        await expect(line, `${name} hovered underline`).toBe('underline');
        return;
    }
    const [hovered] = STATE_GROUNDS[appearance];
    await expect(readGround(element, ':hover'), `${name} hovered`).toBe(tokenColor(host, hovered));
};

/** The ground under a forced `:active` is the appearance's pressed step. */
export const expectPressed = async (host, element, appearance, name = appearance) => {
    if (LINK_PRESSED_LABEL[appearance]) {
        element.style.transition = 'none';
        const color = withForcedPseudo(element, ':active', () => getComputedStyle(element).color);
        await expect(color, `${name} pressed label`).toBe(tokenColor(host, LINK_PRESSED_LABEL[appearance]));
        return;
    }
    const [, pressed] = STATE_GROUNDS[appearance];
    await expect(readGround(element, ':active'), `${name} pressed`).toBe(tokenColor(host, pressed));
};

/** Selected and disabled: the disabled fill and ink, and an edge that an unselected disabled button never draws. */
export const expectSelectedDisabled = async (host, element, name = 'button') => {
    element.style.transition = 'none';
    const style = getComputedStyle(element);
    await expect(style.backgroundColor, `${name} disabled fill`).toBe(tokenColor(host, '--ds-background-disabled'));
    await expect(style.color, `${name} disabled ink`).toBe(tokenColor(host, '--ds-text-disabled'));
    await expect(px(style.borderTopWidth), `${name} edge width`).toBe(1);
    await expect(style.borderTopColor, `${name} edge`).toBe(tokenColor(host, '--ds-border-bold'));
};

/** Disabled and not selected: no edge shows. */
export const expectNoEdge = async (element, name = 'button') => {
    element.style.transition = 'none';
    // docs-literal: how a browser reports `transparent`, which has no token.
    await expect(getComputedStyle(element).borderTopColor, `${name} has no edge`).toBe('rgba(0, 0, 0, 0)');
};

/** The element, already in keyboard focus, draws the PLUS ring: 2px solid in the focus color, `offset` from its edge. */
export const expectRingDrawn = async (host, element, name, offset = 2) => {
    await expect(element.matches(':focus-visible'), `${name} is keyboard-focused`).toBe(true);
    const style = getComputedStyle(element);
    await waitFor(() => expect(style.outlineStyle, `${name}: the ring is ours, not the browser's`).toBe('solid'));
    await expect(px(style.outlineWidth), `${name} ring width`).toBe(2);
    await expect(px(style.outlineOffset), `${name} ring gap`).toBe(offset);
    await expect(style.outlineColor, `${name} ring color`).toBe(tokenColor(host, '--ds-border-focused'));
};

/** Keyboard focus draws the 2px ring 2px off the edge (`offset` -2 for a ring inside it) and leaves the fill alone. */
export const expectFocusRing = async (host, element, name = 'button', offset = 2) => {
    element.style.transition = 'none';
    const rest = getComputedStyle(element).backgroundColor;
    element.focus({ focusVisible: true });
    await expectRingDrawn(host, element, name, offset);
    await expect(getComputedStyle(element).backgroundColor, `${name} no focus fill`).toBe(rest);
    element.blur();
};

/**
 * Opens an overlay that holds only text from its trigger, by keyboard and then
 * by a press. Both times the overlay itself takes focus, so a screen reader
 * starts there, and draws no ring; its shadow stays. `find` returns the open
 * overlay, or null, and `close` closes it (Escape unless given).
 */
export const expectOverlayFocusWithoutRing = async (trigger, find, name, close = () => userEvent.keyboard('{Escape}')) => {
    const openers = {
        keyboard: async () => {
            trigger.focus({ focusVisible: true });
            await userEvent.keyboard('{Enter}');
        },
        pointer: () => userEvent.click(trigger),
    };
    for (const [how, open] of Object.entries(openers)) {
        await open();
        await waitFor(() => expect(find(), `${name} takes focus, ${how}`).toHaveFocus());
        const overlay = find();
        if (how === 'keyboard') await expect(overlay.matches(':focus-visible'), `${name} is keyboard-focused`).toBe(true);
        const style = getComputedStyle(overlay);
        await expect(style.outlineStyle, `${name} draws no ring, ${how}`).toBe('none');
        await expect(style.boxShadow, `${name} keeps its shadow, ${how}`).toBe(computedShadow(overlay, 'var(--ds-shadow-overlay)'));
        await close();
        await waitFor(() => expect(find()).toBeNull());
    }
};
