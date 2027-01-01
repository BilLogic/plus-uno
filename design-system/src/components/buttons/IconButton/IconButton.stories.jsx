import React from 'react';
import { expect, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { iconFonts } from '@/storybook-docs/lib/drawn-glyph.js';
import { inkInBox } from '@/storybook-docs/lib/drawn-ink.js';
import IconButton, { ICON_BUTTON_APPEARANCES } from './IconButton';
import { expectFocusRing, expectHovered, expectNoEdge, expectPressed, expectSelectedDisabled } from '@/storybook-docs/lib/button-states.js';
import { groupArgTypes } from '@/lib/propGroups.js';

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-xl) var(--inline-xl)', alignItems: 'center' };
const title = (name) => name.charAt(0).toUpperCase() + name.slice(1);

export default {
    title: 'Components/Buttons/Icon button',
    component: IconButton,
    /** Hide CSF stories from the sidebar; docs live on IconButton.mdx (Canvas still embeds them). */
    tags: ['!dev', '!autodocs', 'new'],
    parameters: {
        docs: { toc: { title: 'On this page' } },
    },
    argTypes: groupArgTypes(IconButton, {
        icon: { control: 'text', table: { category: 'Content' } },
        label: { control: 'text', table: { category: 'Content' } },
        appearance: { control: 'select', options: ICON_BUTTON_APPEARANCES, table: { category: 'Design' } },
        spacing: { control: 'inline-radio', options: ['default', 'compact'], table: { category: 'Design' } },
        shape: { control: 'inline-radio', options: ['default', 'circle'], table: { category: 'Design' } },
        trailingMetric: { control: 'number', table: { category: 'Content' } },
        isSelected: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        isLoading: { control: 'boolean', table: { category: 'Behavior' } },
        onClick: { table: { disable: true } },
    }),
    args: { icon: 'pen', label: 'Edit page', appearance: 'default', spacing: 'default', shape: 'default' },
};

export const Overview = {
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.iconButton } } },
    render: (args) => <IconButton {...args} />,
    play: async ({ canvasElement }) => {
        const button = within(canvasElement).getByRole('button', { name: 'Edit page' });
        await expect(button).toHaveAttribute('title', 'Edit page');
        await expect(button.getBoundingClientRect().width).toBe(32);
        await expect(button.getBoundingClientRect().height).toBe(32);
    },
};

export const Appearances = {
    parameters: { redline: { gallery: true } },
    render: () => (
        <div style={row}>
            {ICON_BUTTON_APPEARANCES.map((appearance) => (
                <IconButton key={appearance} icon="pen" label={`${title(appearance)} icon button`} appearance={appearance} />
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getAllByRole('button')).toHaveLength(ICON_BUTTON_APPEARANCES.length);
        await expect(canvas.getByRole('button', { name: 'Primary icon button' })).toHaveClass('plus-btn--primary');
    },
};

export const Spacing = {
    parameters: { redline: { gallery: true } },
    render: () => (
        <div style={row}>
            <IconButton icon="trash" label="Delete default" />
            <IconButton icon="trash" label="Delete compact" spacing="compact" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const rest = canvas.getByRole('button', { name: 'Delete default' });
        const compact = canvas.getByRole('button', { name: 'Delete compact' });
        await expect(rest.getBoundingClientRect().height).toBe(32);
        await expect(compact.getBoundingClientRect().height).toBe(24);
        await expect(compact.getBoundingClientRect().width).toBe(24);
        await expect(px(getComputedStyle(compact).borderTopLeftRadius)).toBe(tokenLength(canvasElement, '--radius-md'));
    },
};

export const Shapes = {
    render: () => (
        <div style={row}>
            <IconButton icon="bars" label="Square menu" />
            <IconButton icon="bars" label="Circle menu" shape="circle" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const circle = within(canvasElement).getByRole('button', { name: 'Circle menu' });
        await expect(px(getComputedStyle(circle).borderTopLeftRadius)).toBe(tokenLength(canvasElement, '--radius-full'));
    },
};

export const States = {
    render: () => (
        <div style={row}>
            <IconButton icon="list-ul" label="List view" appearance="subtle" isSelected />
            <IconButton icon="list-ul" label="Grid view" appearance="subtle" />
            <IconButton icon="trash" label="Delete disabled" disabled />
            <IconButton icon="pen" label="Saving" isLoading />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas.getByRole('button', { name: 'Delete disabled' })).toBeDisabled();
        await expect(canvas.getByRole('button', { name: 'Saving' })).toHaveAttribute('aria-busy', 'true');
    },
};

/** One story per appearance, state and size, for the Examples tab. */
export const Default = {
    render: () => <IconButton icon="pen" label="Edit page" />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Edit page' })).toBeEnabled();
    },
};

export const Subtle = {
    render: () => <IconButton icon="ellipsis" label="More actions" appearance="subtle" />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'More actions' })).toBeEnabled();
    },
};

export const Primary = {
    render: () => <IconButton icon="paper-plane" label="Send comment" appearance="primary" />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Send comment' })).toBeEnabled();
    },
};

export const Discovery = {
    render: () => <IconButton icon="wand-magic-sparkles" label="Try the new view" appearance="discovery" />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Try the new view' })).toBeEnabled();
    },
};

export const Compact = {
    render: () => <IconButton icon="trash" label="Delete session" spacing="compact" />,
    play: async ({ canvasElement }) => {
        const button = within(canvasElement).getByRole('button', { name: 'Delete session' });
        await expect(button.getBoundingClientRect().height).toBe(24);
        await expect(button.getBoundingClientRect().width).toBe(24);
    },
};

export const Circle = {
    render: () => <IconButton icon="bars" label="Open menu" shape="circle" />,
    play: async ({ canvasElement }) => {
        await expect(px(getComputedStyle(within(canvasElement).getByRole('button', { name: 'Open menu' })).borderTopLeftRadius)).toBe(tokenLength(canvasElement, '--radius-full'));
    },
};

export const Selected = {
    render: () => <IconButton icon="list-ul" label="List view" appearance="subtle" isSelected />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
    },
};

export const Disabled = {
    render: () => <IconButton icon="trash" label="Delete unavailable" disabled />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Delete unavailable' })).toBeDisabled();
    },
};

/** Selected and disabled keeps an edge, so it still shows which one is on. */
export const SelectedDisabled = {
    render: () => (
        <div style={row}>
            <IconButton icon="grip" label="Grid view" isSelected={false} disabled />
            <IconButton icon="list" label="List view" isSelected disabled />
            <IconButton icon="thumbtack" label="Pin" appearance="subtle" isSelected={false} disabled />
            <IconButton icon="star" label="Favorite" appearance="subtle" isSelected disabled />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const name of ['Grid view', 'Pin']) await expectNoEdge(canvas.getByRole('button', { name }), name);
        for (const name of ['List view', 'Favorite']) await expectSelectedDisabled(canvasElement, canvas.getByRole('button', { name }), name);
    },
};

/** A disabled icon button carries no tooltip and no `title`; the reason is text beside it. */
export const DisabledWithReason = {
    render: () => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--stack-md)' }}>
            <IconButton icon="trash" label="Delete session" tooltip="Remove this session" disabled />
            <span>Open sessions cannot be deleted. End the session first.</span>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const button = canvas.getByRole('button', { name: 'Delete session' });
        await expect(button).toBeDisabled();
        await expect(button).not.toHaveAttribute('title');
        await expect(canvas.getByText('Open sessions cannot be deleted. End the session first.')).toBeVisible();
    },
};

export const Loading = {
    render: () => <IconButton icon="pen" label="Saving" isLoading />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Saving' })).toHaveAttribute('aria-busy', 'true');
    },
};

/** A filter trigger with filters on: the count follows the icon on the selected fill. */
export const FilterCount = {
    parameters: { redline: { gallery: true } },
    render: () => (
        <div style={{ ...row, justifyContent: 'flex-end' }}>
            <IconButton icon="filter" label="Filters" />
            <IconButton icon="filter" label="Filters" trailingMetric={2} />
            <IconButton icon="filter" label="Filters" trailingMetric={2} spacing="compact" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const [plain, counted, compact] = canvas.getAllByRole('button');
        await expect(plain).toHaveAccessibleName('Filters');
        await expect(counted).toHaveAccessibleName('Filters, 2 applied');
        await expect(counted).toHaveAttribute('aria-pressed', 'true');
        await expect(compact).toHaveAccessibleName('Filters, 2 applied');
        // Same height as the square; wider by the count, with the icon where the square puts it.
        await expect(counted.getBoundingClientRect().height).toBe(32);
        await expect(counted.getBoundingClientRect().width).toBeGreaterThan(32);
        await expect(compact.getBoundingClientRect().height).toBe(24);
        await expect(compact.getBoundingClientRect().width).toBeGreaterThan(24);
        const iconInset = (button) => button.querySelector('.plus-btn-visual').getBoundingClientRect().left - button.getBoundingClientRect().left;
        await expect(iconInset(counted)).toBeCloseTo(iconInset(plain), 0);
        // The count takes the selected color, as the icon does.
        const metric = counted.querySelector('.plus-icon-btn__metric');
        await expect(getComputedStyle(metric).color).toBe(getComputedStyle(counted).color);
    },
};

/** Hovered takes the appearance's hovered step, laid straight on the container. */
export const HoveredState = {
    parameters: { docs: { disable: true }, redline: { gallery: true } },
    render: () => (
        <div style={row}>
            {ICON_BUTTON_APPEARANCES.map((appearance) => (
                <IconButton key={appearance} icon="plus" label={`${appearance} hover`} appearance={appearance} />
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const appearance of ICON_BUTTON_APPEARANCES) {
            await expectHovered(canvasElement, canvas.getByRole('button', { name: `${appearance} hover` }), appearance);
        }
    },
};

/** Pressed takes the appearance's pressed step. */
export const PressedState = {
    parameters: { docs: { disable: true }, redline: { gallery: true } },
    render: () => (
        <div style={row}>
            {ICON_BUTTON_APPEARANCES.map((appearance) => (
                <IconButton key={appearance} icon="plus" label={`${appearance} press`} appearance={appearance} />
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const appearance of ICON_BUTTON_APPEARANCES) {
            await expectPressed(canvasElement, canvas.getByRole('button', { name: `${appearance} press` }), appearance);
        }
    },
};

/** Tabbing onto it draws the 2px focus ring 2px off the edge, and no fill. */
export const KeyboardFocus = {
    parameters: { docs: { disable: true } },
    render: () => <IconButton icon="plus" label="Add student" />,
    play: async ({ canvasElement }) => {
        await expectFocusRing(canvasElement, within(canvasElement).getByRole('button', { name: 'Add student' }));
    },
};

export const Interactive = {
    render: (args) => <IconButton {...args} />,
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.iconButton } } },
};

// Half a pixel is what rounding can add; before the nudges these were 0.75 to 1 off.
const LEVEL = 0.6;
const LOPSIDED = ['chevron-up', 'chevron-down', 'chevron-left', 'filter', 'robot', 'star'];

/** Test walk: a glyph Font Awesome draws off its own middle still sits in the middle of the button. */
export const TestGlyphsSitInTheMiddle = {
    name: 'Test: glyphs sit in the middle of the button',
    tags: ['!dev', '!autodocs'],
    render: () => (
        <div style={row}>
            {['default', 'compact'].flatMap((spacing) => LOPSIDED.map((icon) => (
                <IconButton key={`${icon}-${spacing}`} icon={icon} label={`${icon} ${spacing}`} spacing={spacing} appearance="subtle" />
            )))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        // jsdom draws nothing. Without the icon fonts there is no drawing to measure.
        if (navigator.userAgent.includes('jsdom') || !(await iconFonts(canvasElement.ownerDocument))) return;
        for (const button of within(canvasElement).getAllByRole('button')) {
            const { x, y } = inkInBox(button.querySelector('i'), button);
            const name = button.getAttribute('aria-label');
            await expect(Math.abs(x), `${name}: ${x.toFixed(2)}px off across`).toBeLessThanOrEqual(LEVEL);
            await expect(Math.abs(y), `${name}: ${y.toFixed(2)}px off down`).toBeLessThanOrEqual(LEVEL);
        }
    },
};
