import { createAgent } from '@ui-sdk/react/agent';

/** Nobody can answer in a tab that is not on screen, or in a browser a program drives. */
const someoneIsThere = () => document.visibilityState === 'visible' && !navigator.webdriver;

/**
 * Starts the ui-sdk agent bridge on `window.agent` once, before the page
 * renders. An action marked `data-agent-confirm` asks the person through `ask`,
 * and is refused with no `ask`, nobody there or no answer in time. Call this from Storybook and
 * prototypes only — never from the components barrel or product code.
 *
 * @param {{ ask?: (step: object, signal: AbortSignal) => Promise<boolean>, isPersonThere?: () => boolean, timeout?: number }} [options]
 *   `ask` puts the question: pass `askPerson` from `@/components`;
 *   `isPersonThere` replaces the check for someone to ask; `timeout` is how long
 *   the question waits, in milliseconds, 5 minutes unless set
 * @returns {ReturnType<typeof createAgent> | undefined}
 */
export const startAgentBridge = ({ ask, isPersonThere = someoneIsThere, timeout } = {}) => {
    if (typeof window === 'undefined') return undefined;
    window.agent ??= createAgent({
        timeout,
        allow: (step, { signal }) => {
            if (!step.confirm) return true;
            if (!ask || !isPersonThere()) {
                throw new Error(`Needs a person: "${step.confirm}". Nobody is there to answer, so it did not run. Ask them to do it themselves.`);
            }
            return ask(step, signal);
        },
    });
    return window.agent;
};
