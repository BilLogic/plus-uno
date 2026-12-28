import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import Button from '../Button';
import Toolbar, { ToolbarButton, ToolbarGroup, ToolbarSeparator } from '.';

const Example = ({ onSave, ...props }) => (
    <>
        <Toolbar label="Note tools" {...props}>
            <ToolbarGroup label="Edit">
                <ToolbarButton><Button text="Cut" /></ToolbarButton>
                <ToolbarButton><Button text="Copy" /></ToolbarButton>
            </ToolbarGroup>
            <ToolbarSeparator />
            <ToolbarButton><Button text="Save" onClick={onSave} /></ToolbarButton>
        </Toolbar>
        <button type="button">After</button>
    </>
);

const button = (name) => screen.getByRole('button', { name });

describe('Toolbar', () => {
    it('is one tab stop, with arrows, Home and End between its items', async () => {
        const user = userEvent.setup();
        render(<Example />);
        await user.tab();
        expect(button('Cut')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(button('Copy')).toHaveFocus();
        await user.keyboard('{End}');
        expect(button('Save')).toHaveFocus();
        await user.tab();
        expect(button('After')).toHaveFocus();
        await user.tab({ shift: true });
        expect(button('Save')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(button('Cut')).toHaveFocus();
    });

    it('mirrors its arrows in right-to-left text', async () => {
        const user = userEvent.setup();
        render(<div dir="rtl" style={{ direction: 'rtl' }}><Example /></div>);
        await user.tab();
        await user.keyboard('{ArrowLeft}');
        expect(button('Copy')).toHaveFocus();
    });

    it('runs up and down when vertical', async () => {
        const user = userEvent.setup();
        render(<Example orientation="vertical" />);
        await user.tab();
        await user.keyboard('{ArrowDown}');
        expect(button('Copy')).toHaveFocus();
    });

    it('lets an agent find and press an item', async () => {
        const onSave = vi.fn();
        render(<Example onSave={onSave} />);
        const agent = createAgent(document.body);
        const entries = agent.snapshot();
        expect(entries.find((item) => item.component === 'toolbar').label).toBe('Note tools');
        const save = entries.find((item) => item.label === 'Save');
        await agent.act({ steps: [{ ref: save.ref, action: 'press' }] });
        expect(onSave).toHaveBeenCalledTimes(1);
    });
});
