// @vitest-environment jsdom
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '@/components';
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
    });

    it('is never started by importing the components barrel', () => {
        expect(window.agent).toBeUndefined();
    });

    it('starts window.agent once', () => {
        const first = startAgentBridge();
        expect(startAgentBridge()).toBe(first);
        expect(window.agent).toBe(first);
    });

    it('runs a plain action and refuses one marked for a person', async () => {
        const save = vi.fn();
        const remove = vi.fn();
        startAgentBridge();
        render(
            <>
                <Button text="Save draft" onClick={save} />
                <Button text="Remove tutor" data-agent-confirm="Removes this tutor" onClick={remove} />
            </>,
        );
        expect(screen.getAllByRole('button')).toHaveLength(2);

        await window.agent.act({ steps: [{ ref: 'Save draft', action: 'press' }] });
        const refused = await window.agent.act({ steps: [{ ref: 'Remove tutor', action: 'press' }] });

        expect(save).toHaveBeenCalledTimes(1);
        expect(refused.ok).toBe(false);
        expect(JSON.stringify(refused.error)).toMatch(/Needs a person/);
        expect(remove).not.toHaveBeenCalled();
    });

    it('is never imported or called by product code', () => {
        const offenders = ['components', 'flows']
            .flatMap((dir) => listSourceFiles(path.join(DS_SRC, dir)))
            .filter((file) => /agentBridge|@ui-sdk\/react\/agent|createAgent\s*\(/.test(fs.readFileSync(file, 'utf8')));
        expect(offenders).toEqual([]);
    });
});
