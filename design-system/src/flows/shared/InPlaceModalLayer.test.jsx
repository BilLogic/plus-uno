import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button, ButtonItem, DropdownMenu } from '@/components';
import InPlaceModalLayer from './InPlaceModalLayer.jsx';

afterEach(cleanup);

describe('InPlaceModalLayer', () => {
    it('leaves Escape to an open menu inside it, even before focus has moved into the menu', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(
            <InPlaceModalLayer show onClose={onClose}>
                <DropdownMenu trigger={<Button text="More" />}>
                    <ButtonItem>Edit</ButtonItem>
                </DropdownMenu>
            </InPlaceModalLayer>,
        );
        const more = screen.getByRole('button', { name: 'More' });
        await user.click(more);
        const menu = await screen.findByRole('menu');
        await waitFor(() => expect(menu).toContainElement(document.activeElement));

        // Back to where focus still is when Escape comes right after the press that opened the menu.
        more.focus();
        expect(more).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());

        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
