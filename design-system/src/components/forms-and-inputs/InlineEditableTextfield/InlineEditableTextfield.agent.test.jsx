import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { InlineEditableTextfield } from '@/components';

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

describe('InlineEditableTextfield — agent', () => {
    it('lists the field by its label with its value, and an agent edits and confirms it', async () => {
        const onConfirm = vi.fn();
        render(<InlineEditableTextfield label="Name" defaultValue="Ada" onConfirm={onConfirm} />);
        const field = listed(agent).find((e) => e.component === 'inline-edit');
        expect(field?.label).toBe('Name');
        expect(field?.value).toBe('Ada');
        // By its ref: ui-sdk resolves the label "Name" to no component today.
        await ok(agent, [
            { ref: field.ref, action: 'edit', args: [] },
            { ref: field.ref, action: 'change', args: ['Ben'] },
            { ref: field.ref, action: 'confirm', args: [] },
        ]);
        expect(onConfirm.mock.calls.at(-1)[0]).toBe('Ben');
    });
});
