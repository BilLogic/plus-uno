import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { checkDirection } from '@ui-sdk/core/testing';
import SplitView, { SplitViewHandle, SplitViewPane } from '.';

const Example = (props) => (
    <SplitView {...props}>
        <SplitViewPane defaultSize={40} minSize={20}>Recording</SplitViewPane>
        <SplitViewHandle label="Resize transcript" />
        <SplitViewPane minSize={20}>Transcript</SplitViewPane>
    </SplitView>
);

const now = () => Number(screen.getByRole('separator', { name: 'Resize transcript' }).getAttribute('aria-valuenow'));

describe('SplitView', () => {
    it('steps with the arrows, stops at its limits and reports each size', async () => {
        const onValueChange = vi.fn();
        const user = userEvent.setup();
        render(<Example onValueChange={onValueChange} />);
        await user.tab();
        expect(screen.getByRole('separator')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(now()).toBe(41);
        expect(onValueChange.mock.lastCall[0]).toEqual([41, 59]);
        await user.keyboard('{Home}');
        expect(now()).toBe(20);
        await user.keyboard('{End}');
        expect(now()).toBe(80);
    });

    it('mirrors its arrows in right-to-left text', async () => {
        const user = userEvent.setup();
        render(<div dir="rtl" style={{ direction: 'rtl' }}><Example /></div>);
        await waitFor(() => expect(now()).toBe(40));
        screen.getByRole('separator').focus();
        await user.keyboard('{ArrowLeft}');
        expect(now()).toBe(41);
    });

    it('holds a value the page gives it', async () => {
        render(<Example value={[30, 70]} />);
        await waitFor(() => expect(now()).toBe(30));
        fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
        expect(now()).toBe(30);
    });

    it('leaves the tab order when disabled', async () => {
        const user = userEvent.setup();
        render(<><Example disabled /><button type="button">After</button></>);
        await user.tab();
        expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });

    it('lists its handle to an agent', async () => {
        render(<Example />);
        const agent = createAgent(document.body);
        const handle = agent.snapshot().find((item) => item.component === 'resizable');
        expect(handle.label).toBe('Resize transcript');
        await waitFor(() => expect(now()).toBe(40));
        await agent.act({ steps: [{ ref: handle.ref, action: 'setLayout', args: [[70, 30]] }] });
        await waitFor(() => expect(now()).toBe(70));
    });
});
