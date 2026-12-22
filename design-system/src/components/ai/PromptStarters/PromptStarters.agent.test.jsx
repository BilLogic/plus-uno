import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { PromptStarters } from '@/components';

// One bridge per file: it remembers components earlier tests removed. Using a
// starter needs a person, so the bridge's answer can be flipped.
let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });
afterEach(cleanup);

/** Every control the agent lists on the page has a name a person would recognize. */
const listed = (agent) => {
    const entries = agent.snapshot().filter((e) => !e.offPage && e.component !== 'more' && e.component !== 'closed');
    for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    return entries;
};
const labels = (agent) => listed(agent).map((e) => e.label);
const ok = async (agent, steps) => {
    const result = await agent.act({ steps });
    expect(result.ok, result.error?.message).toBe(true);
};

describe('PromptStarters — agent', () => {
    it('lists each starter by its label, and an agent may use one only once a person allows it', async () => {
        const onSelect = vi.fn();
        const starters = [{ id: 'week', label: 'Summarize the week', text: 'Summarize my week' }, { id: 'note', label: 'Draft a note' }];
        render(<PromptStarters label="Suggested prompts" starters={starters} onSelect={onSelect} />);
        const entry = listed(agent).find((e) => e.label.startsWith('Summarize the week'));
        expect(entry, 'the starter is listed by its label').toBeDefined();
        expect(labels(agent).some((l) => l.startsWith('Draft a note'))).toBe(true);
        const accept = { steps: [{ ref: entry.ref, action: 'accept', args: [] }] };
        expect((await agent.act(accept)).ok).toBe(false);
        expect(onSelect).not.toHaveBeenCalled();
        approve = true;
        await ok(agent, accept.steps);
        expect(onSelect).toHaveBeenCalledWith(starters[0]);
    });
});
