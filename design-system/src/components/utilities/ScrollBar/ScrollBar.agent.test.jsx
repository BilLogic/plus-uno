import React from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Button, ScrollBar } from '@/components';

describe('ScrollBar - agent layer', () => {
    it('is listed by its name with nothing to do, and an agent presses what is inside it', async () => {
        const onClick = vi.fn();
        render(
            <ScrollBar maxHeight="100px" aria-label="Session notes">
                <Button text="Add a note" onClick={onClick} />
            </ScrollBar>,
        );
        const agent = createAgent();
        const entries = agent.snapshot();
        expect(entries.map(({ component, label, actions }) => [component, label, actions])).toEqual([
            ['scroll-area', 'Session notes', []],
            ['button', 'Add a note', ['press']],
        ]);

        const result = await act(() => agent.act({ steps: [{ ref: entries[1].ref, action: 'press' }] }));
        expect(result.ok, result.error?.message).toBe(true);
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
