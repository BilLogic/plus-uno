import React from 'react';
import { expect, waitFor, within } from 'storybook/test';

import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import { inTestRunner, pressAt, pressTwice } from '@/storybook-docs/lib/test-viewport.js';

/**
 * A session picked twice in Switch session opens that session once, and does not
 * press the stage row the closing menu uncovers under the pointer (#4284, #4244).
 */
export default {
    title: 'Components/Containers/Switch session press',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
};

const page = () => within(document.body);
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const center = (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
};
const currentRows = () => [...document.querySelectorAll('[aria-current]')].map((el) => el.textContent);
const stageRow = () => currentRows()[0];

/** Opens the menu and returns the point of a session in it. */
const openMenu = async (session) => {
    await newPress(300);
    await pressAt(...center(await page().findByRole('button', { name: /Switch session/ })));
    const option = await page().findByText(session);
    await wait(400);
    return center(option);
};
const menuClosed = async () => {
    await waitFor(() => expect(page().queryByRole('menu')).toBeNull());
    await wait(800);
};

/**
 * From Ms. Whitaker's Get ready, to Mr. Okafor and back. Her option sits over the
 * Work with students row, so a press that carried through would move her there.
 */
const pickedBack = (press) => ({
    render: () => <div style={{ blockSize: '100vh' }}><SessionFlow initialStage="get-ready" /></div>,
    play: async () => {
        if (!inTestRunner()) return;
        const away = await openMenu('Mr. Okafor · 2:15 PM');
        await newPress(300);
        await pressAt(...away);
        await menuClosed();
        const back = await openMenu('Ms. Whitaker · 3:30 PM');
        await newPress(300);
        await press(back);
        await menuClosed();
        await expect(document.elementFromPoint(...back).closest('a, button'), 'a stage row lies under the pick')
            .toHaveTextContent('Work with students');
        await expect(document.body, 'her session is open again').toHaveTextContent('Ms. Whitaker · 3:30 PM');
        await expect(stageRow(), 'still on the stage she was left on').toContain('Get ready');
    },
});

export const PickedOnce = pickedBack((point) => pressAt(...point));
export const PickedTwiceByMouse = pickedBack((point) => pressTwice('mouse', 150, ...point));
export const PickedTwiceByTouch = pickedBack((point) => pressTwice('tap', 150, ...point));
