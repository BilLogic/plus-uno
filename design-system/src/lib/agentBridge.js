import { createAgent } from '@ui-sdk/react/agent';

/**
 * Starts the ui-sdk agent bridge on `window.agent` once, before the page
 * renders. Call this from Storybook and prototypes only — never from the
 * components barrel or product code.
 *
 * @returns {ReturnType<typeof createAgent> | undefined}
 */
export const startAgentBridge = () => {
    if (typeof window === 'undefined') return undefined;
    window.agent ??= createAgent();
    return window.agent;
};
