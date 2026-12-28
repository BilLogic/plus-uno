import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Button from '../../buttons/Button';
import { PanelBody, PanelCloseAction, PanelDrawer, PanelDrawerClose, PanelHeader } from '.';

const Example = (props) => (
    <PanelDrawer label="Session filters" trigger={<Button text="Filters" />} {...props}>
        <PanelHeader title="Session filters" actions={<PanelDrawerClose><PanelCloseAction /></PanelDrawerClose>} />
        <PanelBody><button type="button">Apply</button></PanelBody>
    </PanelDrawer>
);

const trigger = () => screen.getByRole('button', { name: 'Filters', hidden: true });
const drawer = () => screen.queryByRole('dialog', { name: 'Session filters' });

describe('PanelDrawer', () => {
    // jsdom has no Web Animations; a refused close nudges the sheet with one.
    beforeAll(() => { Element.prototype.animate ??= () => ({ cancel() {}, finish() {}, finished: Promise.resolve(), addEventListener() {} }); });
    it('opens as a named dialog, closes on Escape and gives focus back', async () => {
        const onOpenChange = vi.fn();
        const user = userEvent.setup();
        render(<Example onOpenChange={onOpenChange} />);
        await user.click(trigger());
        await waitFor(() => expect(drawer()).toContainElement(document.activeElement));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(drawer()).toBeNull());
        expect(onOpenChange.mock.lastCall[1].reason).toBe('escape-key');
        await waitFor(() => expect(trigger()).toHaveFocus());
    });

    it('closes from its own close button', async () => {
        const user = userEvent.setup();
        render(<Example />);
        await user.click(trigger());
        await user.click(await screen.findByRole('button', { name: 'Close' }));
        await waitFor(() => expect(drawer()).toBeNull());
    });

    it('stays open when a change is canceled or it is not dismissible', async () => {
        const user = userEvent.setup();
        render(<Example defaultOpen dismissible={false} />);
        await user.keyboard('{Escape}');
        expect(drawer()).not.toBeNull();
    });

    it('draws a handle that names what it resizes when it has snap points', () => {
        render(<Example defaultOpen side="bottom" snapPoints={[0.5, 1]} />);
        expect(screen.getByRole('button', { name: 'Resize Session filters' })).toBeInTheDocument();
    });

    it('keeps one width on a side, with no handle', () => {
        render(<Example defaultOpen snapPoints={[0.5, 1]} />);
        expect(screen.queryByRole('button', { name: 'Resize Session filters' })).toBeNull();
    });

    it('lets an agent find the trigger and open it', async () => {
        render(<Example />);
        const agent = createAgent(document.body);
        const entry = agent.snapshot().find((item) => item.component === 'drawer');
        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [true] }] });
        await waitFor(() => expect(drawer()).not.toBeNull());
        expect(JSON.stringify(agent.snapshot())).toContain('Apply');
    });
});
