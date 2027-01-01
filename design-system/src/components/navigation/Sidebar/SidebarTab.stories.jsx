import React, { useState } from 'react';
import { expect, within } from 'storybook/test';

import { Button, CountTag, IconButton } from '@/components';
import { groupArgTypes } from '@/lib/propGroups.js';
import SidebarTab from './SidebarTab';

/**
 * `SidebarTab` — one row of the Sidebar: a 32 row with a 16 icon
 * and a label that truncates, plus a description, a trailing slot and
 * controls on hover.
 *
 * THE TEST SEAM IS THIS FILE. Each play reads what a screen reader meets: the
 * row's role, its name and whether it is the current page.
 */

export default {
    title: 'Components/Navigation/Sidebar/Sidebar tab',
    component: SidebarTab,
    tags: ['!dev', '!autodocs'],
    decorators: [(Story) => <div style={{ width: 'var(--frame-sidebar-width)' }}><Story /></div>],
    argTypes: groupArgTypes(SidebarTab, {
        text: { description: "The label. It truncates with an ellipsis past the row's width.", control: 'text', table: { category: 'Content' } },
        iconBefore: { description: 'Font Awesome Free name for the 16 icon before the label, drawn outlined, selected or not.', control: 'text', table: { category: 'Content' } },
        description: { description: 'A second line under the label, in Body/small.', control: 'text', table: { category: 'Content' } },
        state: { description: 'Set `enabled`, `selected` or `disabled`.', control: 'select', options: ['enabled', 'selected', 'disabled'], table: { category: 'Design' } },
        href: { description: 'Makes the row a link.', control: 'text', table: { category: 'Development' } },
        external: { description: 'With `href`: open in a new tab, announced as "(opens in a new tab)".', control: 'boolean', table: { category: 'Development' } },
        elemAfter: { table: { disable: true } },
        actionsOnHover: { table: { disable: true } },
        onClick: { table: { disable: true } },
        id: { table: { disable: true } },
        className: { table: { disable: true } },
        style: { table: { disable: true } },
    }),
    args: { text: 'Sessions', iconBefore: 'calendar', state: 'enabled' },
};

/** A row with its icon and label. */
export const Overview = {
    args: { onClick: () => {} },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Sessions' })).toBeTruthy();
    },
};

/** The selected row says so with `aria-current="page"`, not with its fill alone. */
export const Selected = {
    args: { state: 'selected', onClick: () => {} },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Sessions' }).getAttribute('aria-current')).toBe('page');
    },
};

/** A disabled row takes no tab stop. */
export const Disabled = { args: { state: 'disabled', onClick: () => {} } };

/** A second line in Body/small; the row grows past 32 to hold it. */
export const WithDescription = { args: { text: 'Lin Chen', iconBefore: 'user', description: 'Grade 7 · Math', onClick: () => {} } };

/** A count in the trailing slot. */
export const WithCount = {
    args: { text: 'Compliance', iconBefore: 'flag', onClick: () => {} },
    render: (args) => <SidebarTab {...args} elemAfter={<CountTag value={3} label="3 open flags" />} />,
    play: async ({ canvasElement }) => {
        const row = canvasElement.querySelector('.plus-sidebar-tab');
        const count = row.querySelector('.plus-count');
        const rowRect = row.getBoundingClientRect();
        const countRect = count.getBoundingClientRect();
        await expect(Math.round(rowRect.height), 'sidebar row is 32 tall').toBe(32);
        await expect(countRect.height, 'count in sidebar row is 16 tall').toBe(16);
        await expect(
            Math.abs((countRect.top + countRect.bottom) / 2 - (rowRect.top + rowRect.bottom) / 2),
            'count is vertically centered in row',
        ).toBeLessThanOrEqual(0.5);
    },
};

/** A tab that its "Close tab" control closes, with a button that brings it back. */
const ClosingTab = (args) => {
    const [open, setOpen] = useState(true);
    if (!open) return <Button appearance="link" spacing="compact" text="Reopen tab" onClick={() => setOpen(true)} />;
    return <SidebarTab {...args} actionsOnHover={<IconButton appearance="subtle" spacing="compact" icon="xmark" label="Close tab" onClick={() => setOpen(false)} />} />;
};

/** Controls shown on hover and focus, beside the row rather than inside it. */
export const WithActions = {
    args: { text: 'Mon 4:00 PM · Lin', iconBefore: 'calendar', onClick: () => {} },
    render: (args) => <ClosingTab {...args} />,
};

/** `href` makes the row a link; `external` opens it in a new tab and says so. */
export const ExternalLink = {
    args: { text: 'Slack', iconBefore: 'fa-brands fa-slack', href: 'https://slack.com/', external: true },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('link', { name: /Slack.*opens in a new tab/ })).toBeTruthy();
    },
};

/** The playground. */
export const Interactive = { args: { onClick: () => {} } };
