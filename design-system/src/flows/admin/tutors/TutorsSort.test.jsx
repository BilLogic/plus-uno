import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from './TutorsFlow.stories.jsx';

const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const HEADINGS = [/^Tutor/, /^Status/, /^Role/, /^Missing/, /^Unexcused/, /^Attendance/, /^Next session/];

const header = (name) => screen.getAllByRole('columnheader').find((cell) => name.test(cell.textContent));
const sortButton = (name) => within(header(name)).getByRole('button');
const rowTexts = () => screen.getAllByRole('row').slice(1).map((row) => row.textContent);

const PRESSES = {
    mouse: (user, button) => user.click(button),
    keyboard: async (user, button) => {
        button.focus();
        await user.keyboard('{Enter}');
    },
    touch: (user, button) => user.pointer({ keys: '[TouchA]', target: button }),
};

describe('Tutors: pressing a column heading sorts the rows', () => {
    it.each(Object.keys(PRESSES))('sorts every sortable column both ways by %s', async (how) => {
        const Story = Object.values(composed)[0];
        const user = userEvent.setup();
        render(<Story />);

        // The list starts by last name, so one heading is already ascending: two presses clear it.
        await PRESSES[how](user, sortButton(/^Tutor/));
        expect(header(/^Tutor/).getAttribute('aria-sort')).toBe('descending');
        await PRESSES[how](user, sortButton(/^Tutor/));
        expect(header(/^Tutor/).getAttribute('aria-sort')).toBe('none');

        for (const name of HEADINGS) {
            const before = header(name).getAttribute('aria-sort');
            await PRESSES[how](user, sortButton(name));
            const first = header(name).getAttribute('aria-sort');
            expect(first, `${name} first press`).toMatch(/^(ascending|descending)$/);
            expect(first).not.toBe(before);
            const firstRows = rowTexts();

            // The one-press guard drops a second press on another control, not on the same one.
            await PRESSES[how](user, sortButton(name));
            const second = header(name).getAttribute('aria-sort');
            expect(second, `${name} second press`).toMatch(/^(ascending|descending)$/);
            expect(second).not.toBe(first);
            expect(rowTexts()).not.toEqual(firstRows);
        }
        // Fourteen presses on a full table take over the default 5 s on a busy CI runner.
    }, 20000);
});

describe('Tutors: Next session sorts by time, not by the weekday’s spelling', () => {
    const sessions = () => rowTexts().map((text) => /(Thu|Fri|Mon) \d{1,2}:\d{2} (AM|PM)|None booked/.exec(text)[0]);
    const days = () => [...new Set(sessions().map((session) => (session === 'None booked' ? session : session.slice(0, 3))))];

    it('runs from the soonest, with none booked at the far end', async () => {
        const Story = Object.values(composed)[0];
        const user = userEvent.setup();
        render(<Story />);

        await user.click(sortButton(/^Next session/));
        expect(header(/^Next session/).getAttribute('aria-sort')).toBe('ascending');
        expect(sessions().slice(0, 3)).toEqual(['Thu 8:10 AM', 'Thu 9:10 AM', 'Thu 9:10 AM']);
        const ascending = days();

        await user.click(sortButton(/^Next session/));
        expect(sessions()[0]).toBe('None booked');
        expect(['Thu', 'Fri', 'Mon', 'None booked'].filter((day) => ascending.includes(day))).toEqual(ascending);
    });
});
