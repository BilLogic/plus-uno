/**
 * `Tooltip` draws one tooltip: no `size` prop, no size class. It closes when
 * `show` is handed back, and keeps a close its overlay layer cancels.
 */
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, it, expect } from 'vitest';
import { openOverlay } from '@/lib/overlay';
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

    it('declares no size prop', () => {
        expect(Tooltip.propTypes.size).toBeUndefined();
    });
});
