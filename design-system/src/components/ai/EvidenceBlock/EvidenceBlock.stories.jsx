import React, { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { BarChart, chartPalette } from '@/dataviz';
import { tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { expectOnTextEdge } from '../../_internal/linePlays';
import EvidenceBlock, { EVIDENCE_KINDS } from './EvidenceBlock';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `EvidenceBlock` — what an AI proposal rests on: excerpt lines with the claim
 * highlighted, a way to read the conversation around it, and a link to the
 * recording at the span. A chart can be the evidence instead.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and the vitest file beside it checks the same props.
 * Every assertion is one a person could make: the highlighted line, the
 * button's name and `aria-expanded`, the lines that appear, the link's address.
 */

export default {
    title: 'AI UI/Components/Evidence block',
    component: EvidenceBlock,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'What a proposal rests on, close enough to check without opening another page: excerpt lines with '
                    + 'the claim highlighted, the conversation around it on request, and a link to the recording at the span.',
            },
        },
    },
    argTypes: groupArgTypes(EvidenceBlock, {
        kind: { control: 'inline-radio', options: EVIDENCE_KINDS },
        title: { control: 'text' },
        open: { control: 'boolean' },
        defaultOpen: { control: 'boolean' },
        lines: { control: false },
        before: { control: false },
        after: { control: false },
        recording: { control: false },
        children: { control: false },
        className: { control: false },
    }),
};

const LINES = [
    { speaker: 'Leo', time: '4:08', text: 'Where is Maya?' },
    { speaker: 'Maya', time: '4:09', text: 'Sorry, my link was slow today.', isClaim: true },
];
const BEFORE = [{ speaker: 'Tutor', time: '4:00', text: 'Welcome, everyone. We start with fractions.' }];
const AFTER = [{ speaker: 'Leo', time: '4:10', text: 'No problem, let us start.' }];
const RECORDING = { href: 'https://recordings.example/session-12', start: 549, end: 556, time: '4:09' };

const frame = { maxWidth: 480 }; // docs-literal

/* ----------------------------------------------------------------- stories */

/** The excerpt, with the claim line highlighted. */
export const Excerpt = () => (
    <div style={frame}>
        <EvidenceBlock lines={LINES} recording={RECORDING} />
    </div>
);

/**
 * The block is titled Evidence and shows each line with its speaker and time.
 * Exactly one line is the claim, and it sits on the subtlest yellow accent
 * ground while the others keep the card's own.
 */
Excerpt.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Evidence' })).toBeVisible();
    await expect(canvas.getByText('Leo, 4:08:')).toBeVisible();
    const claim = canvas.getByText('Sorry, my link was slow today.');
    const mark = claim.closest('mark');
    await expect(mark, 'the claim is a highlight').not.toBeNull();
    await expect(getComputedStyle(mark).backgroundColor, 'on the yellow accent ground')
        .toBe(tokenColor(canvasElement, '--ds-background-accent-yellow-subtlest'));
    await expect(canvasElement.querySelectorAll('mark'), 'only the claim is highlighted').toHaveLength(1);
    await expect(getComputedStyle(canvas.getByText('Where is Maya?').closest('li')).backgroundColor)
        .not.toBe(getComputedStyle(mark).backgroundColor);
};

/** "Show conversation around it" opens the lines either side of the excerpt, in order. */
export const AroundIt = {
    args: { onOpenChange: fn() },
    render: ({ onOpenChange }) => (
        <div style={frame}>
            <EvidenceBlock lines={LINES} before={BEFORE} after={AFTER} recording={RECORDING} onOpenChange={onOpenChange} />
        </div>
    ),
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const show = canvas.getByRole('button', { name: 'Show conversation around it' });
        await expect(show).toHaveAttribute('aria-expanded', 'false');
        await expect(canvas.queryByText(/Welcome, everyone/)).toBeNull();

        await userEvent.click(show);
        await expect(args.onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
        const hide = canvas.getByRole('button', { name: 'Hide conversation around it' });
        await expect(hide).toHaveAttribute('aria-expanded', 'true');
        const order = [...canvasElement.querySelectorAll('li')].map((li) => li.textContent);
        await expect(order[0], 'the lines before come first').toContain('Welcome, everyone');
        await expect(order[order.length - 1], 'the lines after come last').toContain('No problem');
        await expect(canvasElement.querySelectorAll('mark'), 'the claim is still the one highlight').toHaveLength(1);

        await userEvent.click(hide);
        await expect(args.onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
        await expect(canvas.queryByText(/Welcome, everyone/)).toBeNull();
        await expect(canvas.getByRole('button', { name: 'Show conversation around it' })).toHaveFocus();
    },
};

/** The page can own the toggle. */
export const Controlled = () => {
    const [open, setOpen] = useState(true);
    return (
        <div style={frame}>
            <EvidenceBlock lines={LINES} before={BEFORE} after={AFTER} recording={RECORDING} open={open} onOpenChange={setOpen} />
        </div>
    );
};

Controlled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/Welcome, everyone/)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Hide conversation around it' }));
    await expect(canvas.queryByText(/Welcome, everyone/)).toBeNull();
};

/** "Open recording at 4:09" is a link whose address carries the span. */
export const RecordingLink = () => (
    <div style={frame}>
        <EvidenceBlock lines={LINES} recording={RECORDING} />
    </div>
);

RecordingLink.play = async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole('link', { name: 'Open recording at 4:09' });
    await expect(link).toHaveAttribute('href', 'https://recordings.example/session-12#t=549,556');
};

/** A chart can be the evidence: it is passed as children, with an optional Open recording link. */
export const Chart = () => (
    <div style={frame}>
        <EvidenceBlock kind="chart" recording={{ href: 'https://recordings.example/session-12' }}>
            <BarChart
                horizontal
                sort={false}
                showLegend={false}
                height={160}
                categories={['Ratios', 'Equations', 'Geometry', 'Fractions']}
                series={[{
                    name: 'Engagement',
                    data: chartPalette.toneByRank([{ y: 82 }, { y: 74 }, { y: 61 }, { y: 38 }], 'blue'),
                }]}
            />
        </EvidenceBlock>
    </div>
);

Chart.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Evidence' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Open recording' })).toHaveAttribute('href', 'https://recordings.example/session-12');
    await expect(canvas.queryByRole('button'), 'a chart has no conversation to open').toBeNull();
    await expect(canvasElement.querySelectorAll('mark')).toHaveLength(0);
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => (
    <div style={frame}>
        <EvidenceBlock {...args} lines={LINES} before={BEFORE} after={AFTER} recording={RECORDING} />
    </div>
);
Interactive.args = { kind: 'excerpt', title: 'Evidence' };

/** The controls drive `title` and the expanded state. */
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { name: 'Evidence' })).toBeVisible();
};

/** At rest: the excerpt and its links. A block of evidence is read, not operated, so its controls are the buttons and link inside it. */
export const Rest = () => (
    <div style={frame}>
        <EvidenceBlock lines={LINES} before={BEFORE} after={AFTER} recording={RECORDING} />
    </div>
);

Rest.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Show conversation around it' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Open recording at 4:09' })).toBeVisible();
};

/** The links start on the lines' edge, on every row they take and right to left. Their focus ring stays inside the block. */
export const TestLinkEdge = {
    name: 'Test: the links start on the lines\' edge',
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', width: 304 /* docs-literal */ }}>
            {['ltr', 'rtl'].map((dir) => (
                <div key={dir} dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    <EvidenceBlock lines={LINES} recording={RECORDING} />
                    <EvidenceBlock lines={LINES} before={BEFORE} after={AFTER} recording={RECORDING} />
                </div>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const block of canvasElement.querySelectorAll('.plus-evidence')) {
            const links = [...block.querySelectorAll('.plus-btn')];
            const { direction } = getComputedStyle(block);
            const edge = block.getBoundingClientRect();
            for (const link of links) {
                await expectOnTextEdge(link, block.querySelector('.plus-evidence__line'), `${direction}, ${link.textContent}`);
                const box = link.getBoundingClientRect();
                const room = direction === 'rtl' ? edge.right - box.right : box.left - edge.left;
                const reach = ['--focus-ring-width', '--focus-ring-offset'].reduce((sum, token) => sum + tokenLength(canvasElement, token), 0);
                await expect(room, `${direction}, ${link.textContent}: the focus ring stays inside the block`).toBeGreaterThanOrEqual(reach);
            }
            if (links.length > 1) await expect(links[1].getBoundingClientRect().top, 'the second link wrapped').toBeGreaterThanOrEqual(links[0].getBoundingClientRect().bottom);
        }
    },
};
