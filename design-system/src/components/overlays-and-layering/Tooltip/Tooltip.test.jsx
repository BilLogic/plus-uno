/**
 * `Tooltip` draws one tooltip: no `size` prop, no size class.
 */
import { composeStories } from '@storybook/react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Tooltip from './Tooltip';
import * as stories from './Tooltip.stories.jsx';

const { ShowHandedBack } = composeStories(stories);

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

    it('declares no size prop', () => {
        expect(Tooltip.propTypes.size).toBeUndefined();
    });
});
