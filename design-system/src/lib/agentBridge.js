import { createAgent } from '@ui-sdk/react/agent';
import { assistantName, nameAssistant } from './assistantName';
import { PLAN_ENTRY } from './agentReview';

/** Nobody can answer in a tab that is not on screen, or in a browser a program drives. */
const someoneIsThere = () => document.visibilityState === 'visible' && !navigator.webdriver;

/**
 * Starts the ui-sdk agent bridge on `window.agent` once, before the page
 * renders. An action marked `data-agent-confirm` asks the person through `ask`,
 * and is refused with no `ask`, nobody there or no answer in time. A plan of
 * several changes (`useAgentReview`) opens without that question, since the
 * person answers each change in the review; it is still refused with nobody
 * there. Call this from Storybook and prototypes only — never from the components barrel or product code.
 *
 * @param {{ ask?: (step: object, signal: AbortSignal) => Promise<boolean>, isPersonThere?: () => boolean, assistant?: string, timeout?: number }} [options]
 *   `ask` puts the question: pass `askPerson` from `@/components`;
 *   `isPersonThere` replaces the check for someone to ask; `assistant` is
 *   the name the question uses, "Claude" where the browser says so and "the AI
 *   assistant" otherwise; `timeout` is how long
 *   the question waits, in milliseconds, 5 minutes unless set
 * @returns {ReturnType<typeof createAgent> | undefined}
 */
export const startAgentBridge = ({ ask, isPersonThere = someoneIsThere, assistant, timeout } = {}) => {
    if (typeof window === 'undefined') return undefined;
    if (assistant) nameAssistant(assistant);
    window.agent ??= createAgent({
        timeout,
        allow: (step, { signal }) => {
            if (!step.confirm) return true;
            if (!ask || !isPersonThere()) {
                throw new Error(`Needs a person: "${step.confirm.replace('\n', '. ')}". Nobody is there to answer, so it did not run. Ask them to do it themselves.`);
            }
            if (step.component === PLAN_ENTRY) return true;
            return ask({ ...step, assistant: assistantName() }, signal);
        },
    });
    return window.agent;
};
