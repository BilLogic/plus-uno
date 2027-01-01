import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Avatar, Link, Card } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import Timeline from './Timeline';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `Timeline` -- dated events in order, such as what happened with one student.
 *
 * THE TEST SEAM IS THIS FILE. The plays assert what a person sees and how the
 * keyboard moves through events: 10px dots in the right color for every mode,
 * hollow upcoming dot, no connector after the last event, dot centered on the
 * title line, date under the title, focus ring on the text column only with no
 * layout shift, arrow navigation, and no overflow on long text.
 */
export default {
    title: 'Components/Text and data display/Timeline',
    component: Timeline,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Dated events in order, such as what happened with one student.',
            },
        },
    },
    argTypes: groupArgTypes(Timeline, {
        items: { control: false },
        label: { control: 'text' },
        feed: { control: 'boolean' },
        isLoading: { control: 'boolean' },
        loadingLabel: { control: 'text' },
        className: { control: false },
    }),
};

const px = (value) => Number.parseFloat(value);

const irisItems = [
    {
        id: 'goal-check-in',
        title: 'Goal check-in',
        date: 'Wed, Nov 25, coming up',
        dateTime: '2026-11-25',
        status: 'upcoming',
    },
    {
        id: 'reflection-submitted',
        title: 'Reflection submitted',
        date: 'Wed, Nov 18, by Jordan Diaz',
        dateTime: '2026-11-18',
        description: (
            <>
                Solved two fraction problems without help.{' '}
                <Link href="#reflection">Open reflection</Link>
            </>
        ),
        status: 'current',
    },
    {
        id: 'goals-updated',
        title: 'Goals updated',
        date: 'Wed, Nov 18, by Jordan Diaz',
        dateTime: '2026-11-18',
        description: '25 minutes and 2 skills a week.',
    },
    {
        id: 'missed-session',
        title: 'Missed the session',
        date: 'Mon, Nov 16',
        dateTime: '2026-11-16',
    },
    {
        id: 'first-goals',
        title: 'First goals set',
        date: 'Wed, Nov 4, by Jordan Diaz',
        dateTime: '2026-11-04',
    },
];

async function expectCenteredOnTitle(item) {
    const marker = item.querySelector('.plus-timeline__marker');
    const title = item.querySelector('.plus-timeline__title');
    const markerBox = marker.getBoundingClientRect();
    const titleBox = title.getBoundingClientRect();
    const lineHeight = px(getComputedStyle(title).lineHeight);
    const markerCenter = markerBox.top + markerBox.height / 2;
    const titleFirstLineCenter = titleBox.top + lineHeight / 2;
    await expect(markerCenter, 'dot is centered on the title line').toBeCloseTo(
        titleFirstLineCenter,
        1,
    );
}

/* ------------------------------------------------------------------- in use */

export const InUse = () => (
    <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                <Avatar name="Iris Calloway" size={32} />
                <span
                    style={{
                        ...typeStyle('body-default'),
                        fontWeight: 'var(--type-weight-medium)',
                        color: 'var(--ds-text)',
                    }}
                >
                    Iris Calloway
                </span>
            </div>
            <Timeline items={irisItems} label="What happened with Iris Calloway" />
        </div>
    </Card>
);

/**
 * Dots are 10px in the right colors across all color modes, centered on each
 * title, with no connector after the last event, and arrows move focus.
 */
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const items = canvas.getAllByRole('listitem');
    await expect(items).toHaveLength(5);

    const upcomingMarker = items[0].querySelector('.plus-timeline__marker');
    const currentMarker = items[1].querySelector('.plus-timeline__marker');
    const pastMarker = items[2].querySelector('.plus-timeline__marker');

    for (const marker of [upcomingMarker, currentMarker, pastMarker]) {
        const box = marker.getBoundingClientRect();
        await expect(box.width, 'dot is 10px wide').toBeCloseTo(10, 1);
        await expect(box.height, 'dot is 10px tall').toBeCloseTo(10, 1);
    }

    await expectCenteredOnTitle(items[0]);
    await expectCenteredOnTitle(items[1]);

    const titleBox = items[1].querySelector('.plus-timeline__title').getBoundingClientRect();
    const timeBox = items[1].querySelector('.plus-timeline__time').getBoundingClientRect();
    await expect(timeBox.top, 'the date sits under the title').toBeGreaterThanOrEqual(
        titleBox.bottom,
    );

    const firstConnector = items[0].querySelector('.plus-timeline__connector');
    const lastConnector = items[4].querySelector('.plus-timeline__connector');
    await expect(firstConnector.getBoundingClientRect().height, 'connector crosses the gap').toBeGreaterThan(20);
    await expect(getComputedStyle(lastConnector).display, 'no connector after the last event').toBe('none');

    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(upcomingMarker).backgroundColor, `upcoming fill, ${mode}`).toBe(
            'rgba(0, 0, 0, 0)',
        );
        await expect(getComputedStyle(upcomingMarker).borderTopColor, `upcoming border, ${mode}`).toBe(
            token('--ds-icon-subtle'),
        );
        await expect(getComputedStyle(currentMarker).backgroundColor, `latest fill, ${mode}`).toBe(
            token('--ds-icon-brand'),
        );
        await expect(getComputedStyle(currentMarker).borderTopColor, `latest border, ${mode}`).toBe(
            token('--ds-icon-brand'),
        );
        await expect(getComputedStyle(pastMarker).backgroundColor, `past fill, ${mode}`).toBe(
            token('--ds-icon-subtle'),
        );
        await expect(getComputedStyle(pastMarker).borderTopColor, `past border, ${mode}`).toBe(
            token('--ds-icon-subtle'),
        );
    });

    await userEvent.tab();
    await expect(items[1], 'Tab lands on the current event').toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(items[2], 'Down arrow moves to the next event').toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(items[1], 'Up arrow moves back').toHaveFocus();
};

/* ------------------------------------------------------------------- states */

export const ComingUp = () => (
    <Timeline
        label="Coming up event"
        items={[
            {
                id: 'goal-check-in',
                title: 'Goal check-in',
                date: 'Wed, Nov 25, coming up',
                dateTime: '2026-11-25',
                status: 'upcoming',
            },
        ]}
    />
);

/** Upcoming dot is 10px, hollow, and uses the subtle icon color in every mode. */
ComingUp.play = async ({ canvasElement }) => {
    const marker = canvasElement.querySelector('.plus-timeline__marker');
    const box = marker.getBoundingClientRect();
    await expect(box.width).toBeCloseTo(10, 1);
    await expect(box.height).toBeCloseTo(10, 1);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(marker).backgroundColor, `hollow center, ${mode}`).toBe(
            'rgba(0, 0, 0, 0)',
        );
        await expect(getComputedStyle(marker).borderTopColor, `ring color, ${mode}`).toBe(
            token('--ds-icon-subtle'),
        );
    });
};

export const Latest = () => (
    <Timeline
        label="Latest event"
        items={[
            {
                id: 'reflection-submitted',
                title: 'Reflection submitted',
                date: 'Wed, Nov 18, by Jordan Diaz',
                dateTime: '2026-11-18',
                description: 'Solved two fraction problems without help.',
                status: 'current',
            },
        ]}
    />
);

/** Latest dot is 10px and filled with the brand icon color in every mode. */
Latest.play = async ({ canvasElement }) => {
    const marker = canvasElement.querySelector('.plus-timeline__marker');
    const box = marker.getBoundingClientRect();
    await expect(box.width).toBeCloseTo(10, 1);
    await expect(box.height).toBeCloseTo(10, 1);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(marker).backgroundColor, `latest fill, ${mode}`).toBe(
            token('--ds-icon-brand'),
        );
        await expect(getComputedStyle(marker).borderTopColor, `latest border, ${mode}`).toBe(
            token('--ds-icon-brand'),
        );
    });
};

export const Past = () => (
    <Timeline
        label="Past event"
        items={[
            {
                id: 'goals-updated',
                title: 'Goals updated',
                date: 'Wed, Nov 18, by Jordan Diaz',
                dateTime: '2026-11-18',
                description: '25 minutes and 2 skills a week.',
                status: 'complete',
            },
        ]}
    />
);

/** Past dot is 10px and filled with the subtle icon color in every mode. */
Past.play = async ({ canvasElement }) => {
    const marker = canvasElement.querySelector('.plus-timeline__marker');
    const box = marker.getBoundingClientRect();
    await expect(box.width).toBeCloseTo(10, 1);
    await expect(box.height).toBeCloseTo(10, 1);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(marker).backgroundColor, `past fill, ${mode}`).toBe(
            token('--ds-icon-subtle'),
        );
        await expect(getComputedStyle(marker).borderTopColor, `past border, ${mode}`).toBe(
            token('--ds-icon-subtle'),
        );
    });
};

export const Focused = () => (
    <Timeline
        label="Focused event"
        items={[
            {
                id: 'reflection-submitted',
                title: 'Reflection submitted',
                date: 'Wed, Nov 18, by Jordan Diaz',
                dateTime: '2026-11-18',
                description: 'Solved two fraction problems without help.',
                status: 'current',
            },
            {
                id: 'goals-updated',
                title: 'Goals updated',
                date: 'Wed, Nov 18, by Jordan Diaz',
                dateTime: '2026-11-18',
            },
        ]}
    />
);

/** Tabbing draws the focus ring around the text column only and shifts nothing. */
Focused.play = async ({ canvasElement }) => {
    const item = within(canvasElement).getAllByRole('listitem')[0];
    const marker = item.querySelector('.plus-timeline__marker');
    const content = item.querySelector('.plus-timeline__content');

    const beforeItem = item.getBoundingClientRect();
    const beforeMarker = marker.getBoundingClientRect();
    const beforeContent = content.getBoundingClientRect();

    await userEvent.tab();
    await expect(item).toHaveFocus();

    const afterItem = item.getBoundingClientRect();
    const afterMarker = marker.getBoundingClientRect();
    const afterContent = content.getBoundingClientRect();

    await expect(afterItem.top).toBeCloseTo(beforeItem.top, 0);
    await expect(afterItem.left).toBeCloseTo(beforeItem.left, 0);
    await expect(afterMarker.top).toBeCloseTo(beforeMarker.top, 0);
    await expect(afterMarker.left).toBeCloseTo(beforeMarker.left, 0);
    await expect(afterContent.top).toBeCloseTo(beforeContent.top, 0);
    await expect(afterContent.left).toBeCloseTo(beforeContent.left, 0);

    const contentStyle = getComputedStyle(content);
    const hasRing =
        contentStyle.boxShadow !== 'none' ||
        (contentStyle.outlineStyle !== 'none' && px(contentStyle.outlineWidth) > 0);
    await expect(hasRing, 'ring is drawn on the text column').toBe(true);
    await expect(getComputedStyle(item).outlineStyle, 'no ring on the item').toBe('none');
    await expect(getComputedStyle(marker).boxShadow, 'no ring on the dot').toBe('none');
};

export const LoadingMore = () => (
    <Timeline
        label="Student history"
        feed
        isLoading
        items={irisItems.slice(0, 3)}
    />
);

/** Loading row sits below the feed with the status role and does not go inside it. */
LoadingMore.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const feed = canvas.getByRole('feed', { name: 'Student history' });
    const status = canvas.getByRole('status');
    await expect(feed).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getAllByRole('article')).toHaveLength(3);
    await expect(status).toHaveTextContent('Loading older events');
    await expect(feed.contains(status)).toBe(false);
};

export const LongText = () => (
    <div style={{ maxInlineSize: 'var(--field-width-md)' }}>
        <Timeline
            label="Long event text"
            items={[
                {
                    id: 'long-event',
                    title: 'Reviewed multi-step fraction equivalence and word problems across two tutoring sessions',
                    date: 'Wed, Nov 18, by Jordan Diaz',
                    dateTime: '2026-11-18',
                    description:
                        'Shared practice packet https://plus.example.edu/students/iris-calloway/sessions/2026-11-18-fraction-equivalence-worksheet-with-extra-examples for next week.',
                    status: 'current',
                },
                {
                    id: 'earlier',
                    title: 'Goals updated',
                    date: 'Mon, Nov 16',
                    dateTime: '2026-11-16',
                },
            ]}
        />
    </div>
);

/** Long titles and unbreakable strings wrap inside the text column without overflowing. */
LongText.play = async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list');
    const firstItem = within(list).getAllByRole('listitem')[0];
    await expect(list.scrollWidth, 'list does not overflow horizontally').toBeLessThanOrEqual(
        list.clientWidth,
    );
    await expectCenteredOnTitle(firstItem);
};

export const TitleLinks = () => (
    <Timeline
        label="Events with title links"
        items={[
            {
                id: '1',
                title: <Link href="#event-1">Goal check-in</Link>,
                date: 'Wed, Nov 25',
            },
            {
                id: '2',
                title: <Link href="#event-2">Reflection submitted</Link>,
                date: 'Wed, Nov 18',
            },
            {
                id: '3',
                title: <Link href="#event-3">First goals set</Link>,
                date: 'Wed, Nov 4',
                status: 'current',
            },
        ]}
    />
);

/** When event titles are links, Tab lands on the first event link. */
TitleLinks.play = async ({ canvasElement }) => {
    const links = within(canvasElement).getAllByRole('link');
    await userEvent.tab();
    await expect(links[0], 'Tab lands on the first link').toHaveFocus();
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => (
    <Timeline {...args} items={irisItems} />
);
Interactive.args = {
    label: 'What happened with Iris Calloway',
    feed: false,
    isLoading: false,
    loadingLabel: 'Loading older events',
};

export const FocusRecovery = () => {
    const [count, setCount] = React.useState(3);
    const items = [1, 2, 3].slice(0, count).map((i) => ({
        id: `e${i}`,
        title: `Step ${i}`,
        date: `Dec ${i}`,
    }));
    return (
        <div>
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="outside-button" onClick={() => setCount(1)}>
                Outside
            </button>
            <Timeline label="Run" items={items} />
            {/* raw-button: a plain control for the focus test */}
            <button type="button" data-testid="remove-button" onClick={() => setCount(2)}>
                Remove Step 3
            </button>
        </div>
    );
};

FocusRecovery.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const outside = canvas.getByTestId('outside-button');
    const removeBtn = canvas.getByTestId('remove-button');
    const step3 = canvas.getByRole('listitem', { name: /Step 3/ });

    step3.focus();
    await expect(step3).toHaveFocus();

    // Keyboard arrow navigation moves between events
    await userEvent.keyboard('{ArrowUp}');
    const step2 = canvas.getByRole('listitem', { name: /Step 2/ });
    await expect(step2).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    await expect(step3).toHaveFocus();

    // Remove the currently focused event
    removeBtn.click();

    // Focus must recover to the remaining event (Step 2)
    await waitFor(async () => {
        await expect(step2).toHaveFocus();
    });

    // Focus outside the timeline must NOT be taken when events are removed
    outside.focus();
    await expect(outside).toHaveFocus();
    await userEvent.click(outside);
    await expect(outside).toHaveFocus();
};

