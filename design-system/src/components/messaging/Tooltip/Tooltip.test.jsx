/**
 * `Tooltip` draws one tooltip: no `size` prop, no size class. It closes when
 * `open` is handed back, and keeps a close its overlay layer cancels.
 */
import { useState } from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { subscribeOverlays } from '@/lib/overlay';
import { IconButton, Modal } from '@/components';
import Popup from '../../containers/Popup/Popup';
import Tooltip from './Tooltip';
import * as stories from './Tooltip.stories.jsx';

const { ShowHandedBack, Toggletip } = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await ShowHandedBack.load();
    document.body.innerHTML = '';
});

describe('Tooltip', () => {
    it('draws one tooltip with no size class or attribute', () => {
        render(
            <Tooltip text="Saved" open>
                <button type="button">Save</button>
            </Tooltip>,
        );
        const tip = screen.getByRole('tooltip');
        expect(tip).toHaveClass('plus-tooltip');
        expect(tip.className).not.toMatch(/plus-tooltip-/);
        expect(tip).not.toHaveAttribute('data-tooltip-size');
    });

    it('closes when open goes back to undefined and nothing hovers or focuses its trigger', async () => {
        await ShowHandedBack.run();
    });

    it('leaves Escape to a Modal opened after it', async () => {
        const user = userEvent.setup();
        const Page = () => {
            const [open, setOpen] = useState(false);
            return (
                <>
                    <Tooltip text="Opens the session notes" delayShow={0}><button type="button">Notes</button></Tooltip>
                    <button type="button" onClick={() => setOpen(true)}>Open</button>
                    <Modal open={open} title="Notes" onOpenChange={setOpen} />
                </>
            );
        };
        render(<Page />);
        await user.hover(screen.getByRole('button', { name: 'Notes' }));
        await screen.findByRole('tooltip');
        fireEvent.click(screen.getByRole('button', { name: 'Open' }));
        await screen.findByRole('dialog', { name: 'Notes' });
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Notes' })).toBeNull());
        expect(screen.queryByRole('tooltip'), 'the Modal hears Escape, not the tooltip').not.toBeNull();
    });

    it('closes on Escape and reports that Escape to the overlay layer', async () => {
        const user = userEvent.setup();
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event));
        try {
            render(
                <Tooltip text="Opens the session notes" delayShow={0}>
                    <button type="button">Notes</button>
                </Tooltip>,
            );
            await user.tab();
            await screen.findByRole('tooltip');
            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
            const reported = events.filter((event) => event.type === 'tooltip-escape');
            expect(reported).toHaveLength(1);
            expect(reported[0].keyEvent.target).toBe(screen.getByRole('button', { name: 'Notes' }));
        } finally {
            unsubscribe();
        }
    });

    it('reports no Escape while `open` holds it open, since that Escape does not close it', async () => {
        const user = userEvent.setup();
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event));
        try {
            render(
                <Tooltip text="Saved" open>
                    <button type="button">Save</button>
                </Tooltip>,
            );
            await user.tab();
            expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
            await user.keyboard('{Escape}');
            await new Promise((resolve) => { setTimeout(resolve, 50); });
            expect(screen.queryByRole('tooltip'), 'still held open').not.toBeNull();
            expect(events.filter((event) => event.type === 'tooltip-escape')).toEqual([]);
        } finally {
            unsubscribe();
        }
    });

    it('declares no size prop', () => {
        expect(Tooltip.propTypes.size).toBeUndefined();
    });
});

describe('Tooltip description, trigger types, nested triggers, and agent layer', () => {
    it('describes the trigger only while open when text differs, and skips when text matches accessible name', async () => {
        const user = userEvent.setup();
        render(
            <>
                <span id="hint">Existing hint</span>
                <Tooltip text="Opens the session notes" delayShow={0}>
                    <button type="button" aria-describedby="hint">Notes</button>
                </Tooltip>
                <Tooltip text="Save" delayShow={0}>
                    <IconButton icon="check" label="Save" />
                </Tooltip>
            </>,
        );
        const notesBtn = screen.getByRole('button', { name: 'Notes' });
        const saveBtn = screen.getByRole('button', { name: 'Save' });
        expect(notesBtn).toHaveAttribute('aria-describedby', 'hint');

        notesBtn.focus();
        const tip = await screen.findByRole('tooltip');
        expect(notesBtn.getAttribute('aria-describedby')).toContain('hint');
        expect(notesBtn.getAttribute('aria-describedby')).toContain(tip.id);

        saveBtn.focus();
        await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Save'));
        expect(saveBtn).not.toHaveAttribute('aria-describedby');
    });

    it('does not put type="button" on span, div, or link triggers', () => {
        render(
            <>
                <Tooltip text="Info" open><span data-testid="s">Text</span></Tooltip>
                <Tooltip text="Info" open><div data-testid="d">Block</div></Tooltip>
                <Tooltip text="Info" open><a data-testid="a" href="#x">Link</a></Tooltip>
            </>,
        );
        expect(screen.getByTestId('s')).not.toHaveAttribute('type');
        expect(screen.getByTestId('d')).not.toHaveAttribute('type');
        expect(screen.getByTestId('a')).not.toHaveAttribute('type');
    });

    it('works when nested with a Popup trigger without altering aria-expanded or data-open', async () => {
        const user = userEvent.setup();
        render(
            <Popup
                title="Notes"
                trigger={(
                    <Tooltip text="Opens notes" delayShow={0}>
                        <IconButton icon="note-sticky" label="Notes" />
                    </Tooltip>
                )}
            >
                Body
            </Popup>,
        );
        const trigger = screen.getByRole('button', { name: 'Notes' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await user.hover(trigger);
        await screen.findByRole('tooltip');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).not.toHaveAttribute('data-open');

        await user.click(trigger);
        await screen.findByRole('dialog', { name: 'Notes' });
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('supports open, ignores the removed show prop, and does not leak it onto the trigger element', () => {
        expect(Tooltip.propTypes.show).toBeUndefined();
        const { rerender } = render(
            <Tooltip text="Tip" open={false} show={true}>
                <button type="button">Btn</button>
            </Tooltip>,
        );
        expect(screen.queryByRole('tooltip')).toBeNull();

        rerender(
            <Tooltip text="Tip" open={true} show={false}>
                <button type="button">Btn</button>
            </Tooltip>,
        );
        expect(screen.getByRole('tooltip')).toBeInTheDocument();

        render(
            <Tooltip text="Hidden" show={true}>
                <button type="button">Alone</button>
            </Tooltip>,
        );
        expect(screen.queryByRole('tooltip', { name: 'Hidden' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Alone' })).not.toHaveAttribute('show');
    });

    it('exposes name, open, and setOpen to a ui-sdk agent', async () => {
        const agent = createAgent();
        render(
            <Tooltip text="Opens the session notes">
                <button type="button">Notes</button>
            </Tooltip>,
        );
        const entry = agent.snapshot().find((item) => item.component === 'tooltip');
        expect(entry).toBeDefined();
        expect(entry.open).toBe(false);
        expect(entry.actions).toContain('setOpen');

        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [true] }] });
        await screen.findByRole('tooltip');
        expect(agent.snapshot().find((item) => item.ref === entry.ref)?.open).toBe(true);
    });
});

describe('Tooltip, toggleable', () => {
    it('draws a named button around its content, which a press opens and closes', async () => {
        await Toggletip.run();
    });

    it('keeps its press from the row or card around it', async () => {
        const onRow = vi.fn();
        render(
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
            <div onClick={onRow}><Tooltip text="The school is closed." toggleable>Closed</Tooltip></div>,
        );
        await userEvent.click(screen.getByRole('button', { name: 'Closed' }));
        expect(await screen.findByRole('tooltip')).toHaveTextContent('The school is closed.');
        expect(onRow).not.toHaveBeenCalled();
    });
});

describe('Tooltip, toggleable in place', () => {
    const InRow = ({ onRow }) => (
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
        <div onClick={onRow}>
            <Tooltip text="Lincoln Middle after-school program" toggleable="in-place">
                <span className="clipped">Lincoln Middle…</span>
            </Tooltip>
        </div>
    );

    it('makes the element itself the button: no wrapper, named by its own text', () => {
        const { container } = render(<InRow onRow={() => {}} />);
        const trigger = screen.getByRole('button', { name: 'Lincoln Middle…' });
        expect(trigger.tagName).toBe('SPAN');
        expect(trigger).toHaveAttribute('tabindex', '0');
        expect(trigger).toHaveClass('clipped');
        expect(container.querySelector('button')).toBeNull();
    });

    it('lets a mouse press reach the row, and does not toggle the tip', async () => {
        const onRow = vi.fn();
        render(<InRow onRow={onRow} />);
        fireEvent.click(screen.getByRole('button', { name: 'Lincoln Middle…' }), { detail: 1 });
        expect(onRow).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('tooltip')).toBeNull();
    });

    it('opens the tip on Enter or Space, and keeps that press from the row', async () => {
        const onRow = vi.fn();
        render(<InRow onRow={onRow} />);
        const trigger = screen.getByRole('button', { name: 'Lincoln Middle…' });
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        expect(await screen.findByRole('tooltip')).toHaveTextContent('Lincoln Middle after-school program');
        await userEvent.keyboard(' ');
        await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
        expect(onRow).not.toHaveBeenCalled();
    });
});
