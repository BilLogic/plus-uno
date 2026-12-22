import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Avatar, AvatarGroup } from '@/components';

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

describe('AvatarGroup — agent', () => {
    it('lists the overflow by how many people it hides, and opening it shows them', async () => {
        render(
            <AvatarGroup label="Tutors" max={2}>
                <Avatar name="Ada Lovelace" />
                <Avatar name="Ben Ng" />
                <Avatar name="Cy Ho" />
            </AvatarGroup>,
        );
        const overflow = listed(agent).find((e) => /more people/.test(e.label));
        expect(overflow, 'the overflow is listed').toBeDefined();
        await ok(agent, [{ ref: overflow.ref, action: 'setOpen', args: [true] }]);
        await waitFor(() => expect(screen.getAllByText('Cy Ho').length).toBeGreaterThan(0));
    });
});
