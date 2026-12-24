import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { SettingRow, Switch } from '@/components';

// One bridge per file: it remembers components earlier tests removed.
const agent = createAgent();
afterEach(cleanup);

describe('SettingRow — agent', () => {
    it('lists the control by the setting it changes, and an agent turns it on', async () => {
        const onCheckedChange = vi.fn();
        render(
            <SettingRow
                label="SMS alerts"
                error="Could not save SMS alerts. Try again."
                control={<Switch checked={false} onCheckedChange={onCheckedChange} />}
            />,
        );
        const entries = agent.snapshot().filter((e) => !e.offPage && e.component !== 'more' && e.component !== 'closed');
        for (const entry of entries) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
        const control = entries.find((e) => e.component === 'switch');
        expect(control?.label).toBe('SMS alerts');

        const result = await agent.act({ steps: [{ ref: control.ref, action: 'toggle', args: [] }] });
        expect(result.ok, result.error?.message).toBe(true);
        expect(onCheckedChange.mock.calls.at(-1)[0]).toBe(true);
    });
});
