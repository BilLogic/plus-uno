import { createAgent } from '@ui-sdk/react/agent';

/**
 * Starts the ui-sdk agent bridge on `window.agent` once, before the page
 * renders, so an agent can read and set the page's controls without screenshots.
 * An action marked `data-agent-confirm` is refused with "Needs a person", which
 * is ui-sdk's own behavior when the bridge has no `allow` callback.
 *
 * Call this from Storybook and prototypes only, never from the components barrel
 * or product code: letting an agent act for tutors or supervisors there is a
 * separate decision (ADR-055).
 *
 * @returns {ReturnType<typeof createAgent> | undefined} undefined where there is no window
 */
export const startAgentBridge = () => {
    if (typeof window === 'undefined') return undefined;
    window.agent ??= createAgent();
    return window.agent;
};
