import React from 'react';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { SearchField, Table } from '@/components';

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

describe('Table — agent', () => {
    it('lists the search, the filter and the table by name, and an agent searches and filters', async () => {
        const onSearch = vi.fn();
        const onFilter = vi.fn();
        render(
            <Table
                title="Students"
                search={<SearchField label="Search students" onValueChange={onSearch} />}
                filters={[{ key: 'grade', label: 'Grade', text: 'Any', onClick: onFilter }]}
                kind="dynamic"
                tableProps={{
                    label: 'Students',
                    head: { cells: [{ key: 'name', content: 'Name', isSortable: true }] },
                    rows: [{ key: 'ava', cells: [{ key: 'Ava', content: 'Ava Thompson' }] }],
                }}
            />,
        );
        expect(labels(agent)).toEqual(expect.arrayContaining(['Search students', 'Grade: Any', 'Students']));
        await ok(agent, [{ ref: 'Search students', action: 'setValue', args: ['Ava'] }]);
        expect(onSearch.mock.calls.at(-1)[0]).toBe('Ava');
        await ok(agent, [{ ref: 'Grade: Any', action: 'press', args: [] }]);
        expect(onFilter).toHaveBeenCalledTimes(1);
    });
});
