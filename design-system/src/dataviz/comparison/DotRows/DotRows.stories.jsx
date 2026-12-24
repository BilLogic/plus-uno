import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import DotRows from './DotRows';

export default {
    title: 'Data visualizations/Comparison/Dot rows',
    component: DotRows,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        rows: { control: 'object', description: 'Array of { name, marks }, a mark per session, oldest first' },
        note: { control: 'text', description: 'Words about the whole chart, at the end of every tooltip and read before the rows' },
    },
};

const needsSupport = {
    rows: [
        { name: 'Bram Lindqvist', marks: [true, true, true] },
        { name: 'Tamsin Oduya', marks: [false, true, false] },
    ],
    note: 'Everyone else: on track or ahead.',
};

/** The narrowest card's content width. */
const narrowCard = { inlineSize: 'calc(var(--card-min-width-md) - 2 * var(--card-pad))' };

/** Each row's dots as drawn boxes; empty on jsdom, which has no layout. */
const dotBoxes = (row) => [...row.querySelectorAll('.plus-dot-rows__dot')]
    .map((dot) => dot.getBoundingClientRect())
    .filter((box) => box.width > 0);

export const Overview = {
    render: () => <div style={narrowCard}><DotRows {...needsSupport} /></div>,
    play: async ({ canvasElement }) => {
        const dots = [...canvasElement.querySelectorAll('.plus-dot-rows__dot')];
        const drawn = (on) => getComputedStyle(dots.find((dot) => dot.classList.contains('plus-dot-rows__dot--on') === on));
        if (dots[0].getBoundingClientRect().width) {
            await expect(drawn(false).backgroundColor, 'an empty dot shows the card through it').toBe(getComputedStyle(dots[0].parentElement).backgroundColor);
            await expect(drawn(false).borderTopWidth).toBe('1px');
            await expect(drawn(true).backgroundColor, 'a marked dot is filled').toBe(drawn(true).borderTopColor);
        }
        for (const row of within(canvasElement).getAllByRole('img')) {
            const boxes = dotBoxes(row);
            if (!boxes.length) return;
            await expect(Math.abs(row.getBoundingClientRect().right - boxes.at(-1).right), 'a short row ends at the row end').toBeLessThanOrEqual(1);
        }
    },
};

/** A row's count, then the note, on keyboard focus as on hover. */
export const OnFocus = {
    name: 'On focus',
    render: Overview.render,
    play: async ({ canvasElement }) => {
        await userEvent.tab();
        await expect(within(canvasElement).getByRole('img', { name: 'Bram Lindqvist, 3 of 3 sessions' })).toHaveFocus();
        const tip = await within(document.body).findByRole('tooltip');
        await waitFor(() => expect(tip).toHaveTextContent('3 of 3 sessionsEveryone else: on track or ahead.'));
        // The other charts' tooltip surface, not the Tooltip component's own.
        await expect(tip).toHaveClass('plus-chart-tooltip');
    },
};

/**
 * More dots than fit wrap: the name stays level with the first line, and the
 * second line starts under the first dot. A long name wraps before the dots
 * have less room than five.
 */
export const LongRows = {
    name: 'Long rows',
    render: () => (
        <div style={narrowCard}>
            <DotRows
                rows={[
                    { name: 'Bram Lindqvist', marks: Array.from({ length: 14 }, (_, i) => i % 3 === 1) },
                    { name: 'Tamsin Oduya-Achterberg van der Westhuizen', marks: [true, false, true, true, false] },
                ]}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [long, short] = within(canvasElement).getAllByRole('img');
        const boxes = dotBoxes(long);
        if (!boxes.length) return;
        const lines = [...new Set(boxes.map((box) => box.top))];
        await expect(lines).toHaveLength(2);
        const [first, second] = lines.map((top) => boxes.filter((box) => box.top === top));
        await expect(second[0].left, 'the second line starts under the first dot').toBe(first[0].left);
        await expect(Math.abs(long.getBoundingClientRect().right - first.at(-1).right), 'the first line ends at the row end').toBeLessThanOrEqual(1);
        const name = within(long).getByText('Bram Lindqvist').getBoundingClientRect();
        await expect(Math.abs((name.top + name.bottom - first[0].top - first[0].bottom) / 2), 'the name is level with the first line').toBeLessThanOrEqual(1);
        await expect(new Set(dotBoxes(short).map((box) => box.top)).size, 'five dots stay on one line').toBe(1);
        for (const row of [long, short]) await expect(row.scrollWidth, 'the row fits the card').toBeLessThanOrEqual(row.clientWidth);
    },
};

export const Interactive = {
    args: needsSupport,
};
