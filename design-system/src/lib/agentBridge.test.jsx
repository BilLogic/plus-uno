// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, PopupSelect } from '@/components';
import { startAgentBridge } from './agentBridge';

const DS_SRC = path.resolve(import.meta.dirname, '..');

const listSourceFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.(jsx?|tsx?)$/.test(entry.name) && !/\.(stories|test)\./.test(entry.name) ? [full] : [];
});

describe('agentBridge', () => {
    afterEach(() => {
        cleanup();
        delete window.agent;
        delete window.agentTools;
    });

    it('is never started by importing the components barrel', () => {
        expect(window.agent).toBeUndefined();
    });

    it('starts window.agent once', () => {
        const first = startAgentBridge();
        expect(startAgentBridge()).toBe(first);
        expect(window.agent).toBe(first);
    });

    it('runs a marked step too, and keeps the mark out of what the agent reads', async () => {
        const remove = vi.fn();
        startAgentBridge();
        render(<Button text="Remove tutor" data-agent-confirm="Removes this tutor" onClick={remove} />);

        expect(JSON.stringify(window.agent.snapshot())).not.toMatch(/confirm|Removes this tutor/);
        const done = await window.agent.act({ steps: [{ ref: 'Remove tutor', action: 'press' }] });

        expect(done.ok).toBe(true);
        expect(remove).toHaveBeenCalledTimes(1);
        expect(window.agentTools.map((tool) => tool.name)).toEqual(['act', 'query', 'snapshot']);
    });

    it('sets a select without search while its menu is closed', async () => {
        const change = vi.fn();
        startAgentBridge();
        render(<PopupSelect label="View" options={['Mine', 'All']} defaultValue="Mine" isSearchable={false} onValueChange={change} />);

        const done = await window.agent.act({ steps: [{ ref: 'View: Mine', action: 'setValue', args: ['All'] }] });

        expect(done.ok).toBe(true);
        expect(change).toHaveBeenCalledWith('All', expect.objectContaining({ reason: 'agent', option: 'All' }));
    });

    it('reports a pick the caller cancels as a failed step', async () => {
        startAgentBridge();
        render(<PopupSelect label="View" options={['Mine', 'All']} defaultValue="Mine" isSearchable={false} onValueChange={(_value, details) => details.cancel()} />);

        const refused = await window.agent.act({ steps: [{ ref: 'View: Mine', action: 'setValue', args: ['All'] }] });

        expect(refused.ok).toBe(false);
        expect(screen.getByRole('button', { name: 'View: Mine' })).toBeTruthy();
    });

    it('leaves a disabled select alone', async () => {
        const change = vi.fn();
        startAgentBridge();
        render(<PopupSelect label="View" options={['Mine', 'All']} isSearchable={false} onValueChange={change} trigger={<Button text="View" disabled />} />);

        const refused = await window.agent.act({ steps: [{ ref: 'View', action: 'setValue', args: ['All'] }] });

        expect(refused.ok).toBe(false);
        expect(change).not.toHaveBeenCalled();
    });

    it('is never imported or called by product code', () => {
        const offenders = ['components', 'flows']
            .flatMap((dir) => listSourceFiles(path.join(DS_SRC, dir)))
            .filter((file) => /agentBridge|@ui-sdk\/react\/agent|createAgent\s*\(/.test(fs.readFileSync(file, 'utf8')));
        expect(offenders).toEqual([]);
    });
});
