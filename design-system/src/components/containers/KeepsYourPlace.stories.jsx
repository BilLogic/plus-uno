import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import HomePage from '@/flows/home/HomePage.jsx';
import StudentsTable from '@/flows/toolkit/students/StudentsTable.jsx';
import { TUTOR } from '@/flows/toolkit/fixtures.js';

/** A person keeps their place when Home tries again or a tablet turns, and while the student list reloads. */
export default {
    title: 'Components/Containers/Keeping a person’s place',
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen' },
};

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export const TabletTurned = {
    render: () => <div data-testid="tablet" style={{ width: 1194 }}><HomePage account={TUTOR} /></div>,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const tablet = canvas.getByTestId('tablet');
        const columns = () => canvas.getByTestId('home-columns');
        const tabs = await canvas.findAllByRole('tab');
        await userEvent.click(tabs[1]);
        const chosen = tabs[1];
        await expect(chosen).toHaveAttribute('aria-selected', 'true');
        // An iPad on its side and upright, then back.
        for (const [width, stacked] of [[834, true], [1194, false]]) {
            tablet.style.width = `${width}px`;
            await waitFor(() => expect(columns().classList.contains('plus-home-columns--stacked')).toBe(stacked));
            await expect(chosen.isConnected, 'the card was not made again').toBe(true);
            await expect(chosen).toHaveAttribute('aria-selected', 'true');
            await expect(chosen).toHaveFocus();
        }
    },
};

const Retrying = () => {
    const [status, setStatus] = useState('error');
    return (
        <HomePage
            account={TUTOR}
            sessionsStatus={status}
            onRetry={() => {
                setStatus('loading');
                setTimeout(() => setStatus('ready'), 400);
            }}
        />
    );
};

export const TriedAgain = {
    render: () => <Retrying />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const card = () => canvas.getByTestId('next-session-card');
        const retry = within(await canvas.findByTestId('next-session-card')).getByRole('button', { name: 'Try again' });
        retry.focus();
        await userEvent.keyboard('{Enter}');
        await wait(100);
        await expect(card().contains(document.activeElement), 'focus stays on the card while it loads').toBe(true);
        await waitFor(() => {
            expect(card().contains(document.activeElement)).toBe(true);
            expect(document.activeElement.tagName).toBe('BUTTON');
        });
    },
};

const Reloading = () => {
    const [isLoading, setLoading] = useState(false);
    return (
        <div onKeyDown={(event) => { if (event.key === 'm') { setLoading(true); setTimeout(() => setLoading(false), 500); } }}>
            <StudentsTable isLoading={isLoading} />
        </div>
    );
};

export const TypingThroughAReload = {
    render: () => <Reloading />,
    play: async ({ canvasElement }) => {
        const search = within(canvasElement).getByRole('searchbox');
        search.focus();
        await userEvent.keyboard('m');
        await wait(100);
        await expect(search).toHaveFocus();
        await userEvent.keyboard('ar');
        await expect(search).toHaveValue('mar');
    },
};
