/**
 * Clipped text, run in a browser: while text is clipped it is a toggletip in
 * place (`ClippedTooltip plainText`), a button named by its own text. These
 * stories hold the four things that change must keep:
 * 1. A card or row that opens on a press still opens on a mouse press on its
 *    clipped text; Enter or Space on the text opens the tip and not the card.
 * 2. Clipped text already inside a control adds no button inside it.
 * 3. Text that fits is plain text with no tab stop, and text that stops being
 *    clipped while focused keeps focus until it leaves.
 * 4. A table's column and cell names are still only their text.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/ClippedText.stories.jsx
 */
import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Breadcrumb, Button, Card, HeadCell, StaticTable, StatusTag } from '@/components';

export default {
    // A test harness, not a page: `!dev` keeps it out of the sidebar while the Storybook tests still run it.
    title: 'Get started/Clipped text',
    tags: ['!dev', '!autodocs'],
};

const LONG = 'Lincoln Middle after-school program for grades six through eight';
// Narrow frames, so the long text clips at a known width.
const FRAME = '320px'; /* docs-literal: a test frame narrower than the text, which no layout token is */
const NARROW = '240px'; /* docs-literal: a test frame narrower than the text, which no layout token is */
const COLUMN = '160px'; /* docs-literal: a column narrower than its header, which no layout token is */

const OpeningCard = () => {
    const [opened, setOpened] = useState(0);
    return (
        <div style={{ inlineSize: FRAME }}>
            <Card title="Session 12" onClick={() => setOpened((n) => n + 1)}>
                <StatusTag>{LONG}</StatusTag>
            </Card>
            <p className="body-sm" data-testid="opened">{`Opened ${opened} times`}</p>
        </div>
    );
};

/** 1. A card that opens on a press. */
export const CardStillOpensOnAMousePress = {
    render: () => <OpeningCard />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const opened = () => canvas.getByTestId('opened');
        const text = await canvas.findByRole('button', { name: LONG });

        await userEvent.click(text);
        await expect(opened(), 'a mouse press on clipped text opens the card').toHaveTextContent('Opened 1 times');
        await expect(within(document.body).queryByRole('tooltip'), 'the press opened no tip').toBeNull();

        text.focus();
        await userEvent.keyboard('{Enter}');
        await expect(await within(document.body).findByRole('tooltip'), 'Enter opens the tip').toHaveTextContent(LONG);
        await expect(opened(), 'and does not open the card').toHaveTextContent('Opened 1 times');
        await userEvent.keyboard('{Escape}');
    },
};

/** 2. Clipped text already inside a control: a breadcrumb link, a sortable header, a card that is a button. */
export const NoButtonInsideAControl = {
    render: () => (
        <div style={{ inlineSize: FRAME }}>
            <Breadcrumb items={[{ text: 'Home', href: '#home' }, { text: LONG, href: '#program' }, { text: 'Session 12' }]} />
            <table>
                <thead><tr><HeadCell label={LONG} isSortable sort="none" onSort={() => {}} width={COLUMN} /></tr></thead>
            </table>
            <Card role="button" aria-label={`Open the clip: ${LONG}`} onClick={() => {}}>
                <StatusTag>{LONG}</StatusTag>
            </Card>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const link = await canvas.findByRole('link', { name: LONG });
        await expect(link.querySelector('[role="button"], button'), 'no button inside the link').toBeNull();
        const sort = within(canvas.getByRole('columnheader')).getByRole('button');
        await expect(sort.tagName).toBe('BUTTON');
        await expect(sort.querySelector('[role="button"], button'), 'no button inside the sort header').toBeNull();
        const card = canvas.getByRole('button', { name: /^Open the clip/ });
        const text = card.querySelector('.plus-status__label');
        await waitFor(() => expect(text.scrollWidth, 'the text is clipped').toBeGreaterThan(text.clientWidth));
        await expect(card.querySelector('[role="button"], button, [tabindex]'), 'clipped text inside a card that is a button stays plain, with no tab stop').toBeNull();
    },
};

const Resizable = () => {
    const [wide, setWide] = useState(false);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', alignItems: 'start' }}>
            <Button onClick={() => setWide((was) => !was)}>{wide ? 'Narrow' : 'Widen'}</Button>
            <div style={{ inlineSize: wide ? '100%' : NARROW }}>
                <Breadcrumb items={[{ text: 'Home', href: '#home' }, { text: LONG }]} />
            </div>
        </div>
    );
};

/** 3. Plain text while it fits, and focus kept when it stops being clipped. */
export const FitsThenClippedKeepsFocus = {
    render: () => <Resizable />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const tag = () => canvasElement.querySelector('.plus-breadcrumb-plain .plus-breadcrumb-text');
        await waitFor(() => expect(tag(), 'clipped, it is a button').toHaveAttribute('role', 'button'));
        await expect(tag()).toHaveAttribute('tabindex', '0');

        tag().focus();
        await expect(tag()).toHaveFocus();
        // Widen without moving focus: an agent or a resize, not a press.
        canvas.getByRole('button', { name: 'Widen' }).click();
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Narrow' })).toBeInTheDocument());
        await new Promise((resolve) => { setTimeout(resolve, 100); });
        await expect(tag(), 'focus stays while it fits again').toHaveFocus();

        tag().blur();
        await waitFor(() => expect(tag(), 'once focus leaves, text that fits is plain text').not.toHaveAttribute('role'));
        await expect(tag()).not.toHaveAttribute('tabindex');
    },
};

/** 4. A column's name and a cell's name are their text, clipped or not. */
export const TableNamesAreOnlyTheirText = {
    render: () => (
        <div style={{ inlineSize: FRAME }}>
            <StaticTable headers={[{ text: LONG, width: COLUMN }, 'Sessions']} rows={[[LONG, '54']]} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('columnheader', { name: LONG }), 'the column is named by its text alone').toBeInTheDocument();
        await expect(canvas.getByRole('columnheader', { name: 'Sessions' })).toBeInTheDocument();
        const cell = canvas.getByRole('cell', { name: LONG });
        const text = within(cell).getByRole('button', { name: LONG });
        await expect(text, 'the clipped cell text is a button named by its text').toBeInTheDocument();
        await expect(getComputedStyle(text).cursor, 'a press there does nothing of its own, so no pointer').not.toBe('pointer');
    },
};
