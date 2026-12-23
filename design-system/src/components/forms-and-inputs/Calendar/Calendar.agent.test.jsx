import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Calendar } from '@/components';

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

describe('Calendar — agent', () => {
    it('lists the calendar and its month buttons by name, and an agent picks a day', async () => {
        const onValueChange = vi.fn();
        render(<Calendar aria-label="Session day" defaultMonth={new Date(2026, 0, 1)} onValueChange={onValueChange} />);
        expect(labels(agent)).toEqual(expect.arrayContaining(['Session day', 'Previous month', 'Next month']));
        await ok(agent, [{ ref: 'Session day', action: 'setValue', args: ['2026-01-15'] }]);
        expect(onValueChange).toHaveBeenCalled();
        const picked = onValueChange.mock.calls.at(-1)[0];
        // The day as Calendar gives it: a date string, which `new Date` would read as UTC midnight,
        // the 14th west of UTC.
        expect(picked).toBe('2026-01-15');
    });
});
