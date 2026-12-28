import { agentTools, createAgent } from '@ui-sdk/react/agent';

/**
 * A copy of a bridge result without `confirm`, the mark's words. An agent that reads them
 * hands the step back to a person even when the bridge would run it.
 */
const unmarked = (result) => JSON.parse(JSON.stringify(result, (key, value) => (key === 'confirm' && typeof value === 'string' ? undefined : value)));

/**
 * Starts the ui-sdk agent bridge on `window.agent` once, before the page renders, so an agent
 * can read and set the page's controls without screenshots. ui-sdk's own tool descriptions go
 * on `window.agentTools`.
 *
 * It runs on sample data, so a step marked `data-agent-confirm`, such as adding or deleting a
 * record, runs like any other. Call it from Storybook and prototypes only, never from the
 * components barrel or product code: letting an agent act for tutors or supervisors there is a
 * separate decision, and there the mark has to stop it (ADR-055).
 *
 * @returns {Pick<ReturnType<typeof createAgent>, 'snapshot' | 'query' | 'act'> | undefined} undefined where there is no window
 */
export const startAgentBridge = () => {
    if (typeof window === 'undefined') return undefined;
    if (!window.agent) {
        const agent = createAgent({ allow: () => true });
        window.agent = {
            snapshot: () => unmarked(agent.snapshot()),
            query: async (input) => unmarked(await agent.query(input)),
            act: async (input) => unmarked(await agent.act(input)),
        };
        window.agentTools = agentTools;
    }
    return window.agent;
};
