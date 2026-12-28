import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button, FilterButton, Icon } from '@/components';
import { ButtonItem, CheckboxItem, LinkItem, RadioItem, Section } from '@/lib/menu';
import MenubarRow from './Menubar';
import { DoDontPair } from '@/storybook-docs/ds-docs-layout.jsx';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { computedShadow, px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { expectFocusRing } from '@/storybook-docs/lib/button-states.js';
import DropdownMenu from './DropdownMenu';
import ContextMenuArea from './ContextMenu';
import { expectMenuFade } from '@/storybook-docs/lib/overlay-motion-plays';
import {
    OrderDo,
    OrderDont,
    ShortLabelsDo,
    ShortLabelsDont,
    VerbCaseDo,
    VerbCaseDont,
} from '@/storybook-docs/lib/dropdown-menu-cases';
import { LONG_SCHOOL, expectNoSilentClip, expectFullTextReachable } from '../../_internal/overflowPlays';
import { centerOf, inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';

export default {
    title: 'Components/Buttons/Dropdown menu',
    component: DropdownMenu,
    tags: ['!dev', '!autodocs', 'new'],
    parameters: {
        docs: {
            description: {
                component: 'A trigger that opens a menu of actions or navigation items.',
            },
        },
    },
};

/* token gap: demo canvas size, no role token */
const DEMO_SIZE = { top: '80px', side: '48px' };

const onRetry = fn();

const basicMenu = (
    <>
        <ButtonItem onClick={() => {}}>Edit note</ButtonItem>
        <ButtonItem onClick={() => {}}>Share summary</ButtonItem>
        <ButtonItem onClick={() => {}}>Archive session</ButtonItem>
    </>
);

export const Overview = () => (
    <div style={{ padding: `${DEMO_SIZE.top} var(--inline-2xl) 160px` /* demo frame */ }}>
        <DropdownMenu trigger={<Button text="Session actions" iconAfter={<Icon name="angle-down" size={12} />} />}>
            {basicMenu}
        </DropdownMenu>
    </div>
);

Overview.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: 'Session actions' });

    // The default pattern (Button + chevron) shows selected while open.
    await expect(px(getComputedStyle(toggle.querySelector('.plus-btn-visual i')).fontSize), 'trigger chevron is --icon-sm').toBe(tokenLength(canvasElement, '--icon-sm'));
    await expect(toggle).not.toHaveClass('plus-btn--selected');
    await userEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveClass('plus-btn--selected'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(toggle).not.toHaveClass('plus-btn--selected'));
};

export const Placements = () => (
    <div style={{ display: 'flex', gap: DEMO_SIZE.side, padding: `${DEMO_SIZE.top} var(--inline-2xl) 240px` /* demo frame */ }}>
        <DropdownMenu trigger={<Button>Bottom start</Button>} placement="bottom-start">
            {basicMenu}
        </DropdownMenu>
        <DropdownMenu trigger={<Button>Bottom end</Button>} placement="bottom-end">
            {basicMenu}
        </DropdownMenu>
        <DropdownMenu trigger={<Button>Top start</Button>} placement="top-start">
            {basicMenu}
        </DropdownMenu>
    </div>
);

export const Spacing = () => (
    <div style={{ display: 'flex', gap: DEMO_SIZE.side, padding: 'var(--stack-2xl) var(--inline-2xl) 240px' /* demo frame */ }}>
        <DropdownMenu trigger={<Button>Default</Button>} spacing="default">
            {basicMenu}
        </DropdownMenu>
        <DropdownMenu trigger={<Button>Compact</Button>} spacing="compact">
            {basicMenu}
        </DropdownMenu>
    </div>
);

Spacing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(canvas.getByRole('button', { name: 'Default' }));
    const defaultRow = await body.findByRole('menuitem', { name: 'Edit note' });
    await expect(Math.round(defaultRow.getBoundingClientRect().height), 'default rows are 32').toBe(32);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body.queryByRole('menuitem')).toBeNull());

    await userEvent.click(canvas.getByRole('button', { name: 'Compact' }));
    const compactRow = await body.findByRole('menuitem', { name: 'Edit note' });
    await expect(Math.round(compactRow.getBoundingClientRect().height), 'compact rows are 24').toBe(24);
};

export const WithSections = () => (
    <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 304px' /* demo frame */ }}>
        <DropdownMenu trigger={<Button>Views</Button>}>
            <Section title="Manage">
                <ButtonItem onClick={() => {}}>Rename</ButtonItem>
                <ButtonItem onClick={() => {}} disabled>Archive</ButtonItem>
            </Section>
            <Section title="Go to" hasSeparator>
                <LinkItem href="#report">Open report</LinkItem>
            </Section>
        </DropdownMenu>
    </div>
);

export const Loading = () => (
    <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
        <DropdownMenu trigger={<Button>Assignees</Button>} isLoading open onOpenChange={() => {}} />
    </div>
);

Loading.play = async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText('Loading options')).toBeInTheDocument();
    await expect(body.getByRole('menu', { hidden: true })).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(body.queryAllByRole('menuitem')).toHaveLength(0));
    await expect(within(canvasElement).getByRole('button', { name: 'Assignees' })).toHaveAttribute('aria-expanded', 'true');
};

/** After a failed load the menu says so and offers Retry, which leaves the menu open. */
export const LoadFailed = () => (
    <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
        <DropdownMenu trigger={<Button>Assignees</Button>} hasError onRetry={onRetry} open onOpenChange={() => {}} />
    </div>
);

LoadFailed.play = async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(await body.findByText("Options didn't load")).toBeInTheDocument();
    await userEvent.click(body.getByRole('menuitem', { name: 'Retry' }));
    await expect(onRetry).toHaveBeenCalledTimes(1);
};

/* ------------------------------------------------------------------ escape */

/** Open with the keyboard, move into the menu, then Escape: closed, focus on the trigger. */
export const EscapeCloses = () => (
    <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 160px' /* demo frame */ }}>
        <DropdownMenu trigger={<Button>Actions</Button>}>
            <ButtonItem onClick={() => {}}>Rename</ButtonItem>
            <ButtonItem onClick={() => {}}>Archive</ButtonItem>
        </DropdownMenu>
    </div>
);

EscapeCloses.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Rename' })).toBeVisible());

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body.queryByRole('menuitem', { name: 'Rename' }), 'the menu is gone').toBeNull());
    await expect(trigger, 'focus is back on the trigger').toHaveFocus();
};

/* --------------------------------------------------------- keyboard nav */

/**
 * ArrowDown/ArrowUp move the roving cursor between rows; Enter picks the row
 * at the cursor.
 */
export const MenuKeyboardNavigation = () => {
    const [picked, setPicked] = React.useState('');
    return (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
            <p data-testid="picked">{picked}</p>
            <DropdownMenu trigger={<Button>Actions</Button>}>
                <ButtonItem onClick={() => setPicked('Rename')}>Rename</ButtonItem>
                <ButtonItem onClick={() => setPicked('Duplicate')}>Duplicate</ButtonItem>
                <ButtonItem onClick={() => setPicked('Archive')}>Archive</ButtonItem>
            </DropdownMenu>
        </div>
    );
};

MenuKeyboardNavigation.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');

    const rename = await body.findByRole('menuitem', { name: 'Rename' });
    rename.focus();
    await expect(rename).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    await expect(body.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    await expect(body.getByRole('menuitem', { name: 'Archive' })).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    await expect(body.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByTestId('picked')).toHaveTextContent('Duplicate');
};

export const Interactive = {
    args: {
        placement: 'bottom-start',
        spacing: 'default',
        shouldFlip: true,
    },
    render: (args) => (
        <div style={{ padding: `${DEMO_SIZE.top} ${DEMO_SIZE.side}` }}>
            <DropdownMenu trigger={<Button>Session actions</Button>} {...args}>
                {basicMenu}
            </DropdownMenu>
        </div>
    ),
};

/** One story per state, for the Examples tab. */
const body = (canvasElement) => within(canvasElement.ownerDocument.body);
const noop = () => {};

export const Default = {
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) var(--stack-2xl)' }}>
            <DropdownMenu trigger={<Button text="Actions" iconAfter={<Icon name="angle-down" size={12} />} />}>
                {basicMenu}
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const trigger = within(canvasElement).getByRole('button', { name: 'Actions' });
        await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    },
};

export const Open = {
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
            <DropdownMenu trigger={<Button text="Actions" />} open onOpenChange={noop}>
                {basicMenu}
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const item = await body(canvasElement).findByRole('menuitem', { name: 'Edit note' });
        await waitFor(() => expect(item).toBeVisible());
        await expect(within(canvasElement).getByRole('button', { name: 'Actions' })).toHaveAttribute('aria-expanded', 'true');
    },
};

/** It opens and closes with a plain fade on appearance.fast: no clip, scale or travel. */
export const OpensWithAFade = {
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
            <DropdownMenu trigger={<Button text="Actions" />}>{basicMenu}</DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions' }));
        const item = await body(canvasElement).findByRole('menuitem', { name: 'Edit note' });
        const menu = item.closest('.plus-dropdown-menu');
        await expectMenuFade(menu, 'enter');
        await userEvent.keyboard('{Escape}');
        await expectMenuFade(menu, 'exit');
        await waitFor(() => expect(menu.isConnected).toBe(false));
    },
};

export const CompactRows = {
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
            <DropdownMenu trigger={<Button text="Compact" />} spacing="compact" open onOpenChange={noop}>
                {basicMenu}
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const row = await body(canvasElement).findByRole('menuitem', { name: 'Edit note' });
        await expect(Math.round(row.getBoundingClientRect().height)).toBe(24);
    },
};

/** A Filter button keeps its selected look while its menu is closed, and says only that it opens a menu. */
export const FilterTrigger = {
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--inline-md)', padding: 'var(--stack-2xl) var(--inline-2xl)' }}>
            <DropdownMenu trigger={<FilterButton label="School" text="Lincoln Middle" isSelected />}>
                <ButtonItem onClick={noop}>All</ButtonItem>
                <ButtonItem onClick={noop}>Lincoln Middle</ButtonItem>
            </DropdownMenu>
            <DropdownMenu trigger={<FilterButton label="Grade" text="All" />}>
                <ButtonItem onClick={noop}>All</ButtonItem>
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const on = canvas.getByRole('button', { name: 'School: Lincoln Middle' });
        const off = canvas.getByRole('button', { name: 'Grade: All' });
        await expect(on, 'a filter that is on keeps the selected look').toHaveClass('plus-btn--selected');
        await expect(off, 'a filter that is off does not').not.toHaveClass('plus-btn--selected');
        for (const trigger of [on, off]) {
            await expect(trigger).toHaveAttribute('aria-expanded', 'false');
            await expect(trigger, 'a menu trigger is not a toggle').not.toHaveAttribute('aria-pressed');
        }
    },
};

export const DisabledRow = {
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
            <DropdownMenu trigger={<Button text="Manage" />} open onOpenChange={noop}>
                <ButtonItem onClick={noop}>Rename</ButtonItem>
                <ButtonItem onClick={noop} disabled>Archive</ButtonItem>
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const row = await body(canvasElement).findByRole('menuitem', { name: 'Archive' });
        await expect(row).toHaveAttribute('aria-disabled', 'true');
        await expect(getComputedStyle(row).color).toBe(tokenColor(canvasElement, '--ds-text-disabled'));
    },
};

/** A row disabled for a prerequisite the person can fix here; its description says what to do. */
export const DisabledRowWithReason = {
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
            <DropdownMenu trigger={<Button text="Manage" />} open onOpenChange={noop}>
                <ButtonItem onClick={noop}>Rename</ButtonItem>
                <ButtonItem onClick={noop} disabled description="End the open session first">Archive</ButtonItem>
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const page = body(canvasElement);
        const row = await page.findByRole('menuitem', { name: /Archive/ });
        await expect(row).toHaveAttribute('aria-disabled', 'true');
        await waitFor(() => expect(page.getByText('End the open session first')).toBeVisible());
    },
};

/** Hovered and pressed rows take the neutral subtle steps. */
export const HoveredState = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
            <DropdownMenu trigger={<Button text="Actions" />} open onOpenChange={noop}>
                {basicMenu}
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const row = await body(canvasElement).findByRole('menuitem', { name: 'Share summary' });
        row.style.transition = 'none';
        await expect(withForcedPseudo(row, ':hover', () => getComputedStyle(row).backgroundColor), 'hovered row').toBe(tokenColor(canvasElement, '--ds-background-neutral-subtle-hovered'));
        await expect(withForcedPseudo(row, ':active', () => getComputedStyle(row).backgroundColor), 'pressed row').toBe(tokenColor(canvasElement, '--ds-background-neutral-subtle-pressed'));
    },
};

/** Keyboard focus on the trigger draws the 2px ring, 2px off the edge. */
export const KeyboardFocus = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ padding: 'var(--stack-2xl)' }}>
            <DropdownMenu trigger={<Button text="Actions" />}>{basicMenu}</DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expectFocusRing(canvasElement, within(canvasElement).getByRole('button', { name: 'Actions' }), 'trigger');
    },
};

WithSections.play = async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Views' }));
    const page = within(canvasElement.ownerDocument.body);
    const rename = await page.findByRole('menuitem', { name: 'Rename' });
    await waitFor(() => expect(rename).toBeVisible());
    await expect(page.getByRole('menuitem', { name: 'Archive' })).toHaveAttribute('aria-disabled', 'true');
    await waitFor(() => expect(page.getByRole('menuitem', { name: 'Open report' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
};

/** The open menu has one edge, the shadow's ring: no painted border (a transparent one stays for forced colors). */
export const OpenMenuEdge = {
    parameters: { docs: { disable: true } },
    render: Open.render,
    play: async ({ canvasElement }) => {
        await body(canvasElement).findByRole('menuitem', { name: 'Edit note' });
        const menu = document.querySelector('.plus-dropdown-menu');
        const style = getComputedStyle(menu);
        await expect(style.borderTopColor, 'no painted border').toBe('rgba(0, 0, 0, 0)');
        await expect(style.boxShadow, 'the overlay shadow is the edge').toBe(computedShadow(canvasElement, 'var(--ds-shadow-overlay)'));
    },
};

/** Live DoDontPair menus stay bounded in their wells, carry no inert wrappers, do not steal focus or scroll on load, and open, navigate by keyboard, and dismiss across every pair. */
export const BestPracticesLive = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' }}>
            <DoDontPair
                doExample={<OrderDo />}
                doCaption="Delete sits last, after the common actions."
                dontExample={<OrderDont />}
                dontCaption="Delete first puts a risky action at the top."
            />
            <DoDontPair
                doExample={<VerbCaseDo />}
                doCaption="Verb first, sentence case."
                dontExample={<VerbCaseDont />}
                dontCaption="All caps and noun-only labels."
            />
            <DoDontPair
                doExample={<ShortLabelsDo />}
                doCaption="Short, distinct labels."
                dontExample={<ShortLabelsDont />}
                dontCaption="Long, near-identical labels."
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        const win = doc.defaultView;
        await expect(canvasElement.querySelector('[inert]')).toBeNull();

        const cards = canvasElement.querySelectorAll('figure.sb-ds-dodont-card');
        await expect(cards).toHaveLength(6);

        const pairs = [
            { doIdx: 0, dontIdx: 1, doItems: ['Rename', 'Duplicate', 'Archive', 'Delete'], dontFirst: 'Delete' },
            { doIdx: 2, dontIdx: 3, doItems: ['Rename', 'Duplicate', 'Archive'], dontFirst: 'NAME' },
            { doIdx: 4, dontIdx: 5, doItems: ['Rename', 'Duplicate', 'Archive'], dontFirst: 'Archive this session now' },
        ];

        // All 6 menus start open at rest, bounded in their wells, without stealing focus or scrolling.
        for (const { doIdx, dontIdx, doItems, dontFirst } of pairs) {
            await waitFor(() => expect(within(cards[doIdx]).getByRole('menuitem', { name: doItems[0] })).toBeVisible());
            await waitFor(() => expect(within(cards[dontIdx]).getByRole('menuitem', { name: dontFirst })).toBeVisible());
        }
        await expect(canvasElement.contains(doc.activeElement)).toBe(false);
        await expect(win.scrollY).toBe(0);

        for (const card of cards) {
            const cardRect = card.getBoundingClientRect();
            const well = card.querySelector('.sb-ds-dodont-card__well');
            const menu = card.querySelector('.plus-dropdown-menu');
            await waitFor(() => expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(well.getBoundingClientRect().bottom + 1));
            await expect(well.scrollWidth).toBeLessThanOrEqual(well.clientWidth + 1);
            for (const el of [well, ...well.querySelectorAll('*')]) {
                await expect(['1', 'normal']).toContain(win.getComputedStyle(el).zoom);
                const rect = el.getBoundingClientRect();
                if (rect.width > 0) {
                    await expect(rect.left).toBeGreaterThanOrEqual(cardRect.left - 1);
                    await expect(rect.right).toBeLessThanOrEqual(cardRect.right + 1);
                }
            }
        }

        for (const { doIdx, dontIdx, doItems, dontFirst } of pairs) {
            const doCard = cards[doIdx];
            const dontCard = cards[dontIdx];

            const firstItem = within(doCard).getByRole('menuitem', { name: doItems[0] });
            firstItem.focus();
            await expect(firstItem).toHaveFocus();

            // Dismiss with Escape, verify Don't card stayed open, then reopen Do card and navigate by keyboard.
            await userEvent.keyboard('{Escape}');
            const doTrigger = within(doCard).getByRole('button', { name: 'Session actions' });
            await waitFor(() => expect(within(doCard).queryByRole('menuitem', { name: doItems[0] })).toBeNull());
            await expect(doTrigger).toHaveFocus();
            await waitFor(() => expect(within(dontCard).getByRole('menuitem', { name: dontFirst })).toBeVisible());

            await userEvent.click(doTrigger);
            // A mouse press puts focus on the menu; the first arrow key takes it to the first row.
            await waitFor(() => expect(within(doCard).getByRole('menu')).toHaveFocus());
            await userEvent.keyboard('{ArrowDown}');
            await waitFor(() => expect(within(doCard).getByRole('menuitem', { name: doItems[0] })).toHaveFocus());
            await userEvent.keyboard('{ArrowDown}');
            await waitFor(() => expect(within(doCard).getByRole('menuitem', { name: doItems[1] })).toHaveFocus());

            // Dismiss Don't card by clicking its first item, then reopen by clicking its trigger.
            await userEvent.click(within(dontCard).getByRole('menuitem', { name: dontFirst }));
            await waitFor(() => expect(within(dontCard).queryByRole('menuitem', { name: dontFirst })).toBeNull());
            await waitFor(() => expect(within(doCard).getByRole('menuitem', { name: doItems[0] })).toBeVisible());
            await userEvent.click(within(dontCard).getByRole('button', { name: 'Session actions' }));
            await waitFor(() => expect(within(dontCard).getByRole('menu')).toHaveFocus());
        }
    },
};

/** Truncate: an item longer than the menu keeps one line and ends in an ellipsis; its full text opens in a Tooltip on focus, and the short items stay as they were. */
export const Overflow = {
    render: () => (
        <div style={{ padding: `${DEMO_SIZE.top} var(--inline-2xl) 160px` /* demo frame */ }}>
            <DropdownMenu trigger={<Button text="Move to site" iconAfter={<Icon name="angle-down" size={12} />} />}>
                <ButtonItem onClick={() => {}}>{LONG_SCHOOL}</ButtonItem>
                <ButtonItem onClick={() => {}}>Lincoln Middle</ButtonItem>
            </DropdownMenu>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const doc = canvasElement.ownerDocument;
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Move to site' }));
        const menu = await waitFor(() => {
            const el = doc.querySelector('[role="menu"]');
            if (!el) throw new Error('the menu has not opened');
            return el;
        });
        const long = within(menu).getByRole('menuitem', { name: LONG_SCHOOL });
        const label = long.querySelector('.plus-menu-item-label');
        await waitFor(() => expect(label.scrollWidth).toBeGreaterThan(label.clientWidth));
        await expectNoSilentClip(menu);
        await expect(menu.scrollWidth).toBeLessThanOrEqual(menu.clientWidth + 1);
        await expect(menu.getBoundingClientRect().right).toBeLessThanOrEqual(doc.documentElement.clientWidth);
        await expect(Math.round(long.getBoundingClientRect().height)).toBe(Math.round(within(menu).getByRole('menuitem', { name: 'Lincoln Middle' }).getBoundingClientRect().height));
        await expectFullTextReachable(canvasElement, long, LONG_SCHOOL);
        await userEvent.keyboard('{Escape}');
    },
};

/** Checkbox and radio rows keep the menu open when chosen; radio rows sit in a Section that holds the chosen value. Callers pass the tick in elemAfter. */
export const CheckboxAndRadioRows = {
    render: () => {
        const Example = () => {
            const [hidden, setHidden] = React.useState(false);
            const [sort, setSort] = React.useState('name');
            const tick = <Icon name="check" size={16} />;
            return (
                <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
                    <DropdownMenu trigger={<Button text="View" iconAfter={<Icon name="angle-down" size={12} />} />}>
                        <Section title="Show">
                            <CheckboxItem checked={hidden} onCheckedChange={setHidden} elemAfter={hidden ? tick : undefined}>
                                Hidden files
                            </CheckboxItem>
                        </Section>
                        <Section title="Sort by" hasSeparator value={sort} onValueChange={setSort}>
                            <RadioItem value="name" elemAfter={sort === 'name' ? tick : undefined}>Name</RadioItem>
                            <RadioItem value="date" elemAfter={sort === 'date' ? tick : undefined}>Date</RadioItem>
                        </Section>
                    </DropdownMenu>
                </div>
            );
        };
        return <Example />;
    },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'View' }));
        const page = body(canvasElement);
        const check = await page.findByRole('menuitemcheckbox', { name: 'Hidden files' });
        await userEvent.click(check);
        await expect(page.getByRole('menuitemcheckbox', { name: 'Hidden files' })).toHaveAttribute('aria-checked', 'true');
        await userEvent.click(page.getByRole('menuitemradio', { name: 'Date' }));
        await expect(page.getByRole('menuitemradio', { name: 'Date' })).toHaveAttribute('aria-checked', 'true');
        await expect(page.getByRole('menuitemradio', { name: 'Name' })).toHaveAttribute('aria-checked', 'false');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(page.queryByRole('menu')).toBeNull());
    },
};

/** Menubar: several menus in one row with one tab stop. Right moves to the next trigger, Down opens, and Right while open opens the next menu. */
export const Menubar = {
    render: () => (
        <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 160px' /* demo frame */ }}>
            <MenubarRow label="Session menus">
                <DropdownMenu trigger={<Button text="File" appearance="subtle" />}>
                    <ButtonItem onClick={noop}>New session</ButtonItem>
                    <ButtonItem onClick={noop}>Open</ButtonItem>
                </DropdownMenu>
                <DropdownMenu trigger={<Button text="Edit" appearance="subtle" />}>
                    <ButtonItem onClick={noop}>Rename</ButtonItem>
                    <ButtonItem onClick={noop}>Duplicate</ButtonItem>
                </DropdownMenu>
                <DropdownMenu trigger={<Button text="View" appearance="subtle" />}>
                    <ButtonItem onClick={noop}>Zoom in</ButtonItem>
                    <ButtonItem onClick={noop}>Zoom out</ButtonItem>
                </DropdownMenu>
            </MenubarRow>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const bar = within(canvasElement).getByRole('menubar', { name: 'Session menus' });
        const file = within(bar).getByRole('menuitem', { name: 'File' });
        file.focus();
        await userEvent.keyboard('{ArrowRight}');
        const edit = within(bar).getByRole('menuitem', { name: 'Edit' });
        await expect(edit).toHaveFocus();
        await userEvent.keyboard('{ArrowDown}');
        const page = body(canvasElement);
        await page.findByRole('menuitem', { name: 'Rename' });
        await userEvent.keyboard('{ArrowRight}');
        await page.findByRole('menuitem', { name: 'Zoom in' });
        await waitFor(() => expect(page.queryByRole('menuitem', { name: 'Rename' })).toBeNull());
        await userEvent.keyboard('{Escape}');
    },
};

const ROOMS = [['Algebra', 'North High'], ['Algebra', 'South High'], ['Biology', 'North High'], ['Chemistry', 'South High']];

/** Every checkbox row is its own, two with the same label too: a press ticks the row under it, and the arrow keys stop on each. */
export const CheckboxRowsAreSeparate = {
    render: () => {
        const Example = () => {
            const [ticked, setTicked] = React.useState([]);
            return (
                <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 224px' /* demo frame */ }}>
                    <DropdownMenu trigger={<Button text="Classes" iconAfter={<Icon name="angle-down" size={12} />} />}>
                        {ROOMS.map(([subject, school], i) => (
                            <CheckboxItem
                                key={school + subject}
                                description={school}
                                checked={ticked.includes(i)}
                                onCheckedChange={(on) => setTicked((all) => (on ? [...all, i] : all.filter((other) => other !== i)))}
                                elemAfter={ticked.includes(i) ? <Icon name="check" size={16} /> : undefined}
                            >
                                {subject}
                            </CheckboxItem>
                        ))}
                    </DropdownMenu>
                </div>
            );
        };
        return <Example />;
    },
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const page = body(canvasElement);
        const trigger = within(canvasElement).getByRole('button', { name: 'Classes' });
        const rows = () => page.getAllByRole('menuitemcheckbox');
        const ticked = (...which) => waitFor(() => expect(rows().map((row) => row.getAttribute('aria-checked') === 'true')).toEqual(ROOMS.map((_, i) => which.includes(i))));

        await pressAt(...centerOf(trigger));
        await page.findByRole('menu');
        await waitFor(() => expect(page.getByRole('menu').getAnimations({ subtree: true })).toHaveLength(0));
        await pressAt(...centerOf(rows()[0]));
        await ticked(0);
        await tapAt(...centerOf(rows()[1]));
        await ticked(0, 1);
        await tapAt(...centerOf(rows()[0]));
        await ticked(1);
        await pressKey('Escape');
        await waitFor(() => expect(page.queryByRole('menu')).toBeNull());

        await waitFor(() => expect(trigger).toHaveFocus());
        await pressKey('Enter');
        await page.findByRole('menu');
        for (let i = 0; i < ROOMS.length; i += 1) {
            await waitFor(() => expect(rows()[i], `row ${i + 1}`).toHaveFocus());
            await pressKey('ArrowDown');
        }
        await waitFor(() => expect(rows()[0], 'and round again').toHaveFocus());
        await pressKey('End');
        await waitFor(() => expect(rows()[3]).toHaveFocus());
        await pressKey('Space');
        await ticked(1, 3);
        await pressKey('Escape');
        await waitFor(() => expect(page.queryByRole('menu')).toBeNull());
    },
};

export const RightClick = () => (
    <ContextMenuArea
        label="Session actions"
        trigger={<div style={{ padding: 'var(--pad-x-md)', border: 'var(--border-width-default) solid var(--ds-border)', borderRadius: 'var(--radius-control-lg)', maxWidth: 320 }}>Algebra, Tuesday 4 PM. Right-click for actions.</div>}
    >
        {basicMenu}
    </ContextMenuArea>
);

RightClick.play = async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const area = within(canvasElement).getByRole('group', { name: 'Session actions' });
    await userEvent.pointer({ keys: '[MouseRight]', target: area });
    await waitFor(() => expect(page.getByRole('menu', { name: 'Session actions' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(page.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(area).toHaveFocus());
    area.blur();
};
