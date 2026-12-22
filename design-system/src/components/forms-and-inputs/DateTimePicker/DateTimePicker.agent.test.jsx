import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { DateTimePicker } from '@/components';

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

describe('DateTimePicker — agent', () => {
    it('lists the date and the time under the field label, and an agent sets the time', async () => {
        const onValueChange = vi.fn();
        render(<DateTimePicker label="Starts" onValueChange={onValueChange} />);
        expect(labels(agent)).toEqual(expect.arrayContaining(['Starts Date', 'Starts Time']));
        await ok(agent, [{ ref: 'Starts Time', action: 'setValue', args: ['9:00 AM'] }]);
        expect(onValueChange).toHaveBeenCalled();
    });
});
