/**
 * The rendered agent check (`.storybook/agent-names.js`), run in a browser on
 * the one entry it skips: a scroll area ui-sdk lists as `disabled`. That is a
 * scroll area out of reach, inert in a closed panel or behind a full-screen
 * layer, as AiChat's is beside its full-screen copy. Nobody can reach it, so it
 * needs no name. Within reach, ui-sdk lists a scroll area only once it carries
 * something an agent can use, and then it is checked like any other entry.
 *
 * PLUS's own `ScrollRegion` renders no root of its own, so an agent never
 * lists it; the areas listed are ui-sdk scroll areas with a root, such as AiChat's.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/AgentNames.stories.jsx
 */
import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ScrollArea, ScrollAreaViewport } from '@ui-sdk/react/scroll-area';
import { Button } from '@/components';
import { unnamedEntries } from '../../../.storybook/agent-names.js';

export default {
    // A test harness, not a page: `!dev` keeps it out of the sidebar while the Storybook tests still run it.
    title: 'Get started/Agent names',
    tags: ['!dev', '!autodocs'],
};

const LINES = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}`);

const ClosingPanel = () => {
    const [closed, setClosed] = useState(true);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
            <Button onClick={() => setClosed((was) => !was)}>{closed ? 'Open panel' : 'Close panel'}</Button>
            {/* No name on purpose: the check is what this story tests. */}
            <div inert={closed ? true : undefined} data-testid="panel">
                <ScrollArea>
                    <ScrollAreaViewport style={{ blockSize: '160px' /* docs-literal: a demo frame, not a role */, overflowY: 'auto' }}>
                        {LINES.map((line) => <p key={line} className="body-sm">{line}</p>)}
                    </ScrollAreaViewport>
                </ScrollArea>
            </div>
        </div>
    );
};

export const ScrollAreaOutOfReachNeedsNoName = {
    render: () => <ClosingPanel />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const agent = canvasElement.ownerDocument.defaultView.agent;
        const areas = () => agent.snapshot().filter((entry) => entry.component === 'scroll-area' && !entry.offPage);
        const reported = () => unnamedEntries(agent).filter((entry) => entry.startsWith('scroll-area '));

        await waitFor(() => expect(areas().map((entry) => entry.disabled), 'listed while inert').toEqual([true]));
        await expect(reported(), 'out of reach, it needs no name').toEqual([]);

        await userEvent.click(canvas.getByRole('button', { name: 'Open panel' }));
        await waitFor(() => expect(areas().filter((entry) => entry.disabled), 'no longer out of reach').toEqual([]));
        await expect(reported(), 'within reach, a scroll area with nothing to use is not listed').toEqual([]);
    },
};
