import { createAgent } from '@ui-sdk/react/agent';
import { askPerson } from './agentAsk';

/** Nobody can answer in a tab that is not on screen, or in a browser a program drives. */
const someoneIsThere = () => document.visibilityState === 'visible' && !navigator.webdriver;

/**
 * Starts the ui-sdk agent bridge on `window.agent` once, before the page
 * renders. An action marked `data-agent-confirm` asks the person first, and is
 * refused with nobody there or no answer in time. Call this from Storybook and
 * prototypes only — never from the components barrel or product code.
 *
 * @param {{ isPersonThere?: () => boolean, timeout?: number }} [options]
 *   `isPersonThere` replaces the check for someone to ask; `timeout` is how long
 *   the question waits, in milliseconds, 5 minutes unless set
 * @returns {ReturnType<typeof createAgent> | undefined}
 */
export const startAgentBridge = ({ isPersonThere = someoneIsThere, timeout } = {}) => {
    if (typeof window === 'undefined') return undefined;
    window.agent ??= createAgent({
        timeout,
        allow: (step, { signal }) => {
            if (!step.confirm) return true;
            if (!isPersonThere()) {
                throw new Error(`Needs a person: "${step.confirm}". Nobody is there to answer, so it did not run. Ask them to do it themselves.`);
            }
            return askPerson(step, signal);
        },
    });
    return window.agent;
};
