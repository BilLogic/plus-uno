// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { startAgentBridge } from './agentBridge';
import { assistantName, nameAssistant } from './assistantName';

const DS_SRC = path.resolve(import.meta.dirname, '..');

const listSourceFiles = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...listSourceFiles(full));
        else if (/\.(jsx?|tsx?)$/.test(entry.name) && !/\.(stories|test)\./.test(entry.name)) out.push(full);
    }
    return out;
};

describe('agentBridge', () => {
    afterEach(() => {
        delete window.agent;
    });

    it('starts window.agent once when called explicitly', () => {
        expect(window.agent).toBeUndefined();
        const first = startAgentBridge();
        const second = startAgentBridge();
        expect(first).toBeDefined();
        expect(typeof first.snapshot).toBe('function');
        expect(second).toBe(first);
        expect(window.agent).toBe(first);
    });

    it('keeps the assistant\'s name when it is called again without one', () => {
        startAgentBridge({ assistant: 'Claude' });
        startAgentBridge();
        expect(assistantName()).toBe('Claude');
        nameAssistant(undefined);
    });

    it('is never started by importing the components barrel', async () => {
        delete window.agent;
        await import('@/components');
        expect(window.agent).toBeUndefined();
    });

    it('is never imported or called by product components or containers', () => {
        const files = [
            ...listSourceFiles(path.join(DS_SRC, 'components')),
        ];
        const offenders = files.filter((file) => {
            const text = fs.readFileSync(file, 'utf8');
            return /agentBridge|@ui-sdk\/react\/agent|createAgent\s*\(/.test(text);
        });
        expect(offenders).toEqual([]);
    });
});
