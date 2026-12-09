/**
 * `Tooltip` draws one tooltip: no `size` prop, no size class. It closes when
 * `show` is handed back, and keeps a close its overlay layer cancels.
 */
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, it, expect } from 'vitest';
import { openOverlay, subscribeOverlays } from '@/lib/overlay';
import Tooltip from './Tooltip';
import * as stories from './Tooltip.stories.jsx';

const { ShowHandedBack } = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Tooltip', () => {
    it('draws one tooltip with no size class or attribute', () => {
        render(
            <Tooltip text="Saved" show>
                <button type="button">Save</button>
            </Tooltip>,
        );
        const tip = screen.getByRole('tooltip');
        expect(tip).toHaveClass('plus-tooltip');
        expect(tip.className).not.toMatch(/plus-tooltip-/);
        expect(tip).not.toHaveAttribute('data-tooltip-size');
    });

    it('closes when show goes back to undefined and nothing hovers or focuses its trigger', async () => {
        await ShowHandedBack.run();
    });

    it('stays open when Escape is meant for a Modal raised over its trigger', async () => {
        const user = userEvent.setup();
        render(
            <Tooltip text="Opens the session notes" delayShow={0}>
                <button type="button">Notes</button>
            </Tooltip>,
        );
        await user.tab();
        expect(screen.getByRole('button', { name: 'Notes' })).toHaveFocus();
        await screen.findByRole('tooltip');
        const modal = openOverlay();
        try {
            await user.keyboard('{Escape}');
            await new Promise((resolve) => { setTimeout(resolve, 50); });
            expect(screen.queryByRole('tooltip'), 'the Modal hears Escape, not the tooltip').not.toBeNull();
        } finally {
            modal.release();
        }
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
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

    it('reports no Escape while `show` holds it open, since that Escape does not close it', async () => {
        const user = userEvent.setup();
        const events = [];
        const unsubscribe = subscribeOverlays((event) => events.push(event));
        try {
            render(
                <Tooltip text="Saved" show>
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
