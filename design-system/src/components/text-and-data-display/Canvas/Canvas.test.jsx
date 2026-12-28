import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Canvas from './Canvas';

const nodes = [{ id: 'a', label: 'Sign up', x: 0, y: 0 }, { id: 'b', label: 'First session', x: 240, y: 0 }];
const node = (name) => screen.getByRole('group', { name });

const show = (props) => {
    const onNodesChange = vi.fn();
    const onEdgesChange = vi.fn();
    render(<Canvas label="Journey" defaultNodes={nodes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} {...props} />);
    return { onNodesChange, onEdgesChange };
};

describe('Canvas', () => {
    it('moves a node with the arrows', () => {
        const { onNodesChange } = show();
        act(() => node('Sign up').focus());
        fireEvent.keyDown(node('Sign up'), { key: 'ArrowRight', altKey: true });
        expect(onNodesChange.mock.lastCall[0][0]).toMatchObject({ id: 'a', x: 8, y: 0 });
    });

    it('draws a line from the keyboard and lists it for a screen reader', () => {
        const { onEdgesChange } = show();
        // jsdom has no layout: the arrows pick the next node by where it sits.
        [['Sign up', 0], ['First session', 240]].forEach(([name, left]) => {
            node(name).getBoundingClientRect = () => ({ left, top: 0, right: left + 160, bottom: 48, width: 160, height: 48 });
        });
        act(() => node('Sign up').focus());
        fireEvent.keyDown(node('Sign up'), { key: 'c' });
        fireEvent.keyDown(node('Sign up'), { key: 'ArrowRight' });
        fireEvent.keyDown(node('Sign up'), { key: 'Enter' });
        expect(onEdgesChange.mock.lastCall[0]).toEqual([{ from: 'a', to: 'b' }]);
        expect(screen.getByRole('list', { name: 'Lines in Journey' })).toHaveTextContent('Sign up to First session');
    });

    it('changes nothing when read only', () => {
        const { onNodesChange, onEdgesChange } = show({ readOnly: true });
        fireEvent.keyDown(node('Sign up'), { key: 'ArrowRight', altKey: true });
        fireEvent.keyDown(node('Sign up'), { key: 'c' });
        fireEvent.keyDown(node('Sign up'), { key: 'Enter' });
        expect(onNodesChange).not.toHaveBeenCalled();
        expect(onEdgesChange).not.toHaveBeenCalled();
    });

    it('lets an agent read the nodes, place one and join two', async () => {
        const { onNodesChange, onEdgesChange } = show();
        const agent = createAgent();
        const entry = agent.snapshot().find((each) => each.component === 'Canvas');
        expect(JSON.stringify(entry)).toContain('First session');
        const result = await agent.act({ steps: [{ ref: entry.ref, action: 'link', args: ['a', 'b'] }, { ref: entry.ref, action: 'place', args: ['b', 300, 40] }] });
        expect(result).toMatchObject({ ok: true });
        expect(onEdgesChange.mock.lastCall[0]).toEqual([{ from: 'a', to: 'b' }]);
        expect(onNodesChange.mock.lastCall[0][1]).toMatchObject({ x: 300, y: 40 });
    });
});
