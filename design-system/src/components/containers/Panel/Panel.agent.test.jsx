import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Panel, PanelBody, PanelCloseAction, PanelHeader, PanelOverlay } from '@/components';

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

describe('Panel — agent', () => {
    it('lists a floating Panel by its title and its Close button, and an agent presses Close', async () => {
        const onClose = vi.fn();
        render(
            <PanelOverlay open label="Session details">
                <Panel>
                    <PanelHeader title="Session details" actions={<PanelCloseAction onClick={onClose} />} />
                    <PanelBody>Ben Okafor, Thursday</PanelBody>
                </Panel>
            </PanelOverlay>,
        );
        expect(labels(agent)).toEqual(expect.arrayContaining(['Session details', 'Close']));
        await ok(agent, [{ ref: 'Close', action: 'press', args: [] }]);
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
