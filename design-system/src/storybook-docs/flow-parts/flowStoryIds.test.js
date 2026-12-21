import { describe, expect, it } from 'vitest';
import { storyNameFromExport, toId } from 'storybook/internal/csf';

import { ALL_FLOWS } from '@/flows/flowRecords.js';
import { displayScreenName } from './FlowPage.jsx';
import { getScreenStoryId } from './ScreenPage.jsx';
import { storyExportsOf, titleOf } from '../../../../scripts/lib/flow-shelves.mjs';

const storySources = import.meta.glob('../../**/*.stories.jsx', {
    query: '?raw',
    import: 'default',
    eager: true,
});

const flowStoryModules = import.meta.glob(
    '../../flows/{application,onboarding,pre-session,in-session,post-session,program-administration}/*.stories.jsx',
    { eager: true },
);

const collectStoryIds = () => {
    const ids = new Set();
    for (const src of Object.values(storySources)) {
        const title = titleOf(src);
        if (!title) continue;
        for (const exportName of storyExportsOf(src)) {
            ids.add(toId(title, storyNameFromExport(exportName)));
        }
    }
    return ids;
};

const collectStatesPrefixesByFlowId = () => {
    const byId = new Map();
    for (const mod of Object.values(flowStoryModules)) {
        const element = mod.default?.parameters?.docs?.page?.();
        const flow = element?.props?.flow;
        const statesPrefixes = element?.props?.statesPrefixes;
        if (flow?.id && statesPrefixes) {
            byId.set(flow.id, statesPrefixes);
        }
    }
    return byId;
};

const lookupPrefix = (statesPrefixes, screenKey) =>
    statesPrefixes?.[screenKey] ?? statesPrefixes?.[displayScreenName(screenKey)];

describe('Flow step and walk story IDs', () => {
    it('resolves every step and walk in ALL_FLOWS to an existing story', () => {
        const storyIds = collectStoryIds();
        const prefixesByFlowId = collectStatesPrefixesByFlowId();
        const missing = [];

        expect(ALL_FLOWS.length).toBeGreaterThan(0);

        for (const flow of ALL_FLOWS) {
            const statesPrefixes = prefixesByFlowId.get(flow.id);
            if (!statesPrefixes) {
                missing.push(`${flow.name}: missing FlowPage statesPrefixes (${flow.id})`);
                continue;
            }

            for (const [idx, step] of (flow.steps ?? []).entries()) {
                const stepNum = step.number || idx + 1;
                const prefix = lookupPrefix(statesPrefixes, step.screen);
                if (!prefix) {
                    missing.push(`${flow.name}, step ${stepNum}: no statesPrefix for screen "${step.screen}"`);
                    continue;
                }
                const id = getScreenStoryId(prefix, step.state);
                if (!storyIds.has(id)) {
                    missing.push(`${flow.name}, step ${stepNum}: missing story "${id}"`);
                }
            }

            if (flow.walk) {
                const prefix = lookupPrefix(statesPrefixes, flow.walk.screen);
                if (!prefix) {
                    missing.push(`${flow.name}, walk: no statesPrefix for screen "${flow.walk.screen}"`);
                } else {
                    const id = getScreenStoryId(prefix, flow.walk.state);
                    if (!storyIds.has(id)) {
                        missing.push(`${flow.name}, walk: missing story "${id}"`);
                    }
                }
            }
        }

        expect(missing).toEqual([]);
    });
});
