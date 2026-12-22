import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { TextArea } from '@/components';

// One bridge per file: it remembers components earlier tests removed.
const agent = createAgent();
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

describe('TextArea — agent', () => {
    it('lists the text area by its label, and an agent writes into it', async () => {
        const onValueChange = vi.fn();
        render(<TextArea label="Session notes" onValueChange={onValueChange} />);
        expect(labels(agent)).toContain('Session notes');
        await ok(agent, [{ ref: 'Session notes', action: 'setValue', args: ['Worked on fractions'] }]);
        expect(onValueChange).toHaveBeenLastCalledWith('Worked on fractions', expect.anything());
        expect(screen.getByLabelText('Session notes')).toHaveValue('Worked on fractions');
    });
});
