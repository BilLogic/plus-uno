import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';

import { Breadcrumb, Button, Frame, IconButton, VisuallyHidden } from '@/components';
import Sidebar, {
    createOpenTabsStore,
    OpenTabsProvider,
    SIDEBAR_SECTIONS_STORAGE_KEY,
} from './index';
import { groupArgTypes } from '@/lib/propGroups.js';
import { computedShadow, onTop, px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { expectShowMoreHeard } from '@/storybook-docs/lib/show-more-play.js';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { contrastRatio } from '@/storybook-docs/lib/contrast.js';
import { inTestRunner, pressKey, tapAt, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { expectNoSilentClip, expectInsideWell, focusByKeyboard } from '../../_internal/overflowPlays';

/**
 * `Sidebar` — the app's navigation.
 *
 * THE TEST SEAM IS THIS FILE. Each story is one state of the signed-off
 * prototype's dial (view, onboarding, sections, tabs, tab state, sidebar
 * state, color mode), and its play reads what a person and a screen reader
 * meet: the grid every part sits on, which row is selected, what shows on
 * hover and focus, and what a press does. Every expected length comes from
 * its token or from the grid: icon center x 32, label x 48, trailing center
 * x 208, thread x 32, section title x 20.
 */

const ACCOUNT = { id: 'story-maya-k', name: 'Maya K.', role: 'Lead' };
const TUTOR = { id: 'story-maya-k-tutor', name: 'Maya K.', role: 'Tutor' };

const groups = (view) => [
    {
        id: 'home',
        items: [
            { id: 'home', text: 'Home', icon: 'house' },
            { id: 'slack', text: 'Slack', icon: 'fa-brands fa-slack', href: 'https://slack.com/', external: true },
        ],
    },
    {
        id: 'training',
        title: 'Training',
        items: [
            { id: 'lessons', text: 'Lessons', icon: 'lightbulb', training: 'lessons' },
            { id: 'onboarding', text: 'Onboarding', icon: 'compass', training: 'modules' },
        ],
    },
    {
        id: 'toolkit',
        title: 'Toolkit',
        lockedDuringOnboarding: true,
        items: [
            { id: 'sessions', text: 'Sessions', icon: 'calendar' },
            { id: 'students', text: 'Students', icon: 'user' },
        ],
    },
    ...(view === 'supervisor' ? [{
        id: 'admin',
        title: 'Admin',
        items: [
            { id: 'compliance', text: 'Compliance', icon: 'flag', count: 3, countLabel: '3 open flags' },
            { id: 'a-reflections', text: 'Reflections', icon: 'comment-dots' },
            { id: 'a-tutors', text: 'Tutors', icon: 'id-badge' },
            { id: 'a-sessions', text: 'Sessions', icon: 'calendar-check' },
            { id: 'a-students', text: 'Students', icon: 'address-book' },
            { id: 'a-groups', text: 'Groups', icon: 'object-group' },
        ],
    }] : []),
];

const SESSION_TABS = [
    { id: 't-s1', label: '4:00 PM · Ms. Ortiz', tooltip: 'Hillside · Ms. Ortiz', live: true },
    { id: 't-s2', label: '5:30 PM · Mr. Patel', tooltip: 'Roosevelt · Mr. Patel' },
    { id: 't-s3', label: 'Tue 3:00 PM · Ms. Ortiz', tooltip: 'Hillside · Ms. Ortiz' },
    { id: 't-s4', label: 'Wed 4:15 PM · Ms. Chen', tooltip: 'Lincoln · Ms. Chen' },
    { id: 't-s5', label: 'Thu 2:30 PM · Mr. Patel-Henderson', tooltip: 'Roosevelt Middle School · Mr. Patel-Henderson' },
    { id: 't-s6', label: 'Fri 1:00 PM · Mr. Adams', tooltip: 'Westview · Mr. Adams' },
    { id: 't-s7', label: 'Fri 3:30 PM · Ms. Chen', tooltip: 'Lincoln · Ms. Chen' },
];
const STUDENT_TABS = [
    { id: 't-st1', label: 'Maya R.', tooltip: 'Grade 8 · Hillside' },
    { id: 't-st2', label: 'Leo T.', tooltip: 'Grade 8 · Roosevelt' },
    { id: 't-st3', label: 'Ana P.', tooltip: 'Grade 7 · Lincoln' },
];
const TAB_SETS = {
    none: {},
    few: { sessions: SESSION_TABS.slice(0, 2), students: STUDENT_TABS.slice(0, 1) },
    many: { sessions: SESSION_TABS, students: STUDENT_TABS },
    // One tab that fits with no longer name, and two that do not.
    clipped: {
        sessions: [
            { id: 't-c1', label: '4:00 PM · Ms. Ortiz' },
            { id: 't-c2', label: 'Thu 2:30 PM · Mr. Patel-Henderson', tooltip: 'Roosevelt Middle School · Mr. Patel-Henderson' },
            { id: 't-c3', label: 'Wed 4:30 PM · Mr. Alexander-Montgomery' },
        ],
    },
};

/** Closes the sidebar in the box around it. */
const CloseBox = React.createContext(undefined);

/** The 240 Sidebar on the sunken fill, full height of its box, as the Frame docks it. "Close sidebar" swaps it for a button that opens it again. */
const Box = ({ children, height = 760 }) => {
    const [open, setOpen] = useState(true);
    return (
        <CloseBox.Provider value={() => setOpen(false)}>
            <div
                className="plus-frame__sidebar plus-frame__sidebar--docked"
                style={{ height }}
            >
                <div style={{ display: open ? 'contents' : 'none' }}>{children}</div>
                {open ? null : <IconButton appearance="subtle" icon="angles-right" label="Open sidebar" autoFocus onClick={() => setOpen(true)} />}
            </div>
        </CloseBox.Provider>
    );
};

/** A Sidebar whose "Close sidebar" closes it, for the examples that stand outside a Frame. */
const ClosableSidebar = ({ onToggle, ...props }) => {
    const close = React.useContext(CloseBox);
    return <Sidebar {...props} onToggle={() => { close?.(); onToggle?.(); }} />;
};

/** A live sidebar: selection, tab close and close all keep their own state. */
const Live = ({ view = 'supervisor', tabSet = 'few', boxHeight, account, ...args }) => {
    const [active, setActive] = useState(args.activeId ?? 'sessions');
    const [tabs, setTabs] = useState(TAB_SETS[tabSet]);
    return (
        <Box height={boxHeight}>
            <ClosableSidebar
                groups={groups(view)}
                account={account ?? (view === 'tutor' ? TUTOR : ACCOUNT)}
                helpHref="https://www.notion.so/"
                inboxCount={3}
                onInbox={() => {}}
                {...args}
                tabs={tabs}
                activeId={active}
                onSelect={(id) => { setActive(id); args.onSelect?.(id); }}
                onSelectTab={(tab) => setActive(tab.id)}
                onCloseTab={(tab, item) => {
                    setTabs((prev) => ({ ...prev, [item.id]: prev[item.id].filter((t) => t.id !== tab.id) }));
                    if (active === tab.id) setActive(item.id);
                    args.onCloseTab?.(tab, item);
                }}
                onCloseAllTabs={(item) => {
                    setTabs((prev) => ({ ...prev, [item.id]: [] }));
                    if ((tabs[item.id] ?? []).some((t) => t.id === active)) setActive(item.id);
                    args.onCloseAllTabs?.(item);
                }}
            />
        </Box>
    );
};

/** These stories read settled layouts, so the Frame's space motion is held off; its own motion stories live in Frame.stories. */
const settledLayout = (Story) => <MotionPreferenceContext.Provider value><Story /></MotionPreferenceContext.Provider>;

export default {
    decorators: [settledLayout],
    title: 'Components/Navigation/Sidebar/Sidebar',
    component: Sidebar,
    tags: ['!dev', '!autodocs'],
    render: (args) => <Live {...args} />,
    args: { view: 'supervisor', tabSet: 'few', activeId: 'sessions', modulesLeft: 0, lessonsLeft: 0, label: 'Main', storageKey: SIDEBAR_SECTIONS_STORAGE_KEY },
    argTypes: groupArgTypes(Sidebar, {
        view: {
            storyOnly: true,
            control: 'inline-radio', options: ['tutor', 'supervisor'], table: { category: 'Story' },
        },
        tabSet: {
            storyOnly: true,
            control: 'inline-radio', options: ['none', 'few', 'many'], table: { category: 'Story' },
        },
        user: { control: 'inline-radio', options: ['tutor', 'supervisor'], table: { category: 'Content' } },
        groups: { control: false, table: { category: 'Content' } },
        tabs: { control: false, table: { category: 'Content' } },
        countTags: { control: false, table: { category: 'Content' } },
        account: { control: 'object', table: { category: 'Content' } },
        modulesLeft: { control: { type: 'number', min: 0 }, table: { category: 'Content' } },
        lessonsLeft: { control: { type: 'number', min: 0 }, table: { category: 'Content' } },
        activeId: { control: 'text', table: { category: 'Behavior' } },
        activeTabId: { control: 'text', table: { category: 'Behavior' } },
        helpHref: { control: 'text', table: { category: 'Content' } },
        inboxCount: { control: 'number', table: { category: 'Content' } },
        inboxOpen: { control: 'boolean', table: { category: 'Behavior' } },
        homeHref: { control: 'text', table: { category: 'Content' } },
        slackUrl: { control: 'text', table: { category: 'Content' } },
        storageKey: { control: 'text', table: { category: 'Behavior' } },
        label: { control: 'text', table: { category: 'Accessibility' } },
        visible: { control: 'boolean', table: { category: 'Behavior' } },
        onSelect: { table: { disable: true } },
        onHomeClick: { table: { disable: true } },
        onTabClick: { table: { disable: true } },
        onOpenTabSelect: { table: { disable: true } },
        onSelectTab: { table: { disable: true } },
        onCloseTab: { table: { disable: true } },
        onCloseAllTabs: { table: { disable: true } },
        onProfile: { table: { disable: true } },
        onSignOut: { table: { disable: true } },
        onHome: { table: { disable: true } },
        onToggle: { table: { disable: true } },
        boxHeight: {
            storyOnly: true,
            table: { disable: true },
        },
        id: { table: { disable: true } },
        className: { table: { disable: true } },
        style: { table: { disable: true } },
    }),
};

/* ------------------------------------------------------------- helpers */

const rect = (el) => el.getBoundingClientRect();

/**
 * Painted gap from the bottom of `above` to the top of `below`.
 *
 * @param {Element} above The box above.
 * @param {Element} below The box below.
 * @returns {number} The gap in px.
 */
const gapBelow = (above, below) => rect(below).top - rect(above).bottom;
const sidebarOf = (canvasElement) => canvasElement.querySelector('.plus-container-sidebar');
/** x of an element's center, from the Sidebar's left edge. */
const centerX = (canvasElement, el) => {
    const r = rect(el);
    return r.left + r.width / 2 - rect(sidebarOf(canvasElement)).left;
};
const leftX = (canvasElement, el) => rect(el).left - rect(sidebarOf(canvasElement)).left;
const nav = (canvasElement) => within(canvasElement).getByRole('navigation', { name: 'Main' });
/** The first row so named: Sessions and Students show in the Toolkit and in Admin. */
const rowNamed = (canvasElement, name) => within(nav(canvasElement)).getAllByRole('button', { name })[0];
const tabNamed = (canvasElement, label) => within(nav(canvasElement)).getAllByRole('button', { name: label })[0];
const selectedRows = (canvasElement) => nav(canvasElement).querySelectorAll('[aria-current="page"]');
const visible = (el) => Boolean(el) && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';

/** Every row's parts sit on the grid: icon center 32, label 48, trailing center 208. */
const expectGrid = async (canvasElement) => {
    const out = {};
    for (const row of nav(canvasElement).querySelectorAll('.plus-container-sidebar__row')) {
        const slot = row.querySelector('.plus-container-sidebar__slot');
        const label = row.querySelector('.plus-container-sidebar__label');
        const end = row.querySelector('.plus-container-sidebar__end');
        await expect(px(getComputedStyle(row).height), 'rows are 32').toBeCloseTo(tokenLength(canvasElement, '--control-md'), 0);
        await expect(centerX(canvasElement, slot), `${label.textContent}: icon center`).toBeCloseTo(32, 0);
        await expect(leftX(canvasElement, label), `${label.textContent}: label`).toBeCloseTo(48, 0);
        if (end && visible(end)) await expect(centerX(canvasElement, end), `${label.textContent}: trailing center`).toBeCloseTo(208, 0);
        out.icon = centerX(canvasElement, slot);
        out.label = leftX(canvasElement, label);
        if (end && visible(end)) out.trailing = centerX(canvasElement, end);
    }
    for (const title of nav(canvasElement).querySelectorAll('.plus-container-sidebar__title-text')) {
        await expect(leftX(canvasElement, title), `${title.textContent}: title`).toBeCloseTo(20, 0);
        out.title = leftX(canvasElement, title);
    }
    return out;
};

/* ------------------------------------------------------------- view */

/** Supervisor, onboarding done, two Sessions tabs and one Students tab, Sessions selected. */
export const Overview = {
    play: async ({ canvasElement }) => {
        const titles = [...nav(canvasElement).querySelectorAll('.plus-container-sidebar__title-text')].map((t) => t.textContent);
        await expect(titles, 'Training, then the Toolkit, then Admin last').toEqual(['Training', 'Toolkit', 'Admin']);
        await expect(selectedRows(canvasElement), 'exactly one selected row').toHaveLength(1);
        await expect(rowNamed(canvasElement, 'Sessions')).toHaveAttribute('aria-current', 'page');
        await expectGrid(canvasElement);
    },
};

/**
 * The grid, measured at 1x: icon center x 32, label x 48, trailing center x
 * 208, thread x 32, section title x 20, logo mark x 20 to 44, toggle center x
 * 208, bell center x 208, the docked edge one 1px `--ds-border`. The logo row is the
 * top band: y 24 to 60, center y 42, the nav from y 72.
 */
export const Geometry = {
    args: { tabSet: 'many' },
    play: async ({ canvasElement }) => {
        const grid = await expectGrid(canvasElement);
        const thread = nav(canvasElement).querySelector('.plus-container-sidebar__tab .plus-container-sidebar__slot');
        const line = getComputedStyle(thread, '::before');
        const threadX = leftX(canvasElement, thread) + px(line.left) + px(line.width) / 2;
        await expect(threadX, 'thread on the icon column').toBeCloseTo(32, 0);
        const turn = getComputedStyle(nav(canvasElement).querySelector('.plus-container-sidebar__tab--last .plus-container-sidebar__slot'), '::after');
        await expect(px(turn.borderBottomLeftRadius), 'the last tab turns at radius 8').toBeCloseTo(tokenLength(canvasElement, '--frame-sidebar-row-radius'), 0);
        const mark = canvasElement.querySelector('.plus-container-sidebar__brand .plus-logo');
        await expect(leftX(canvasElement, mark), 'mark on the slot edge').toBeCloseTo(20, 0);
        await expect(px(getComputedStyle(mark).height), 'lockup height 24').toBeCloseTo(24, 0);
        const toggle = within(canvasElement).getByRole('button', { name: 'Close sidebar' });
        await expect(centerX(canvasElement, toggle), 'toggle on the trailing column').toBeCloseTo(208, 0);
        const bell = within(canvasElement).getByRole('button', { name: /^Inbox/ });
        await expect(centerX(canvasElement, bell), 'the bell on the trailing column').toBeCloseTo(208, 0);
        const avatar = canvasElement.querySelector('.plus-sidebar-account .plus-avatar');
        await expect(centerX(canvasElement, avatar), 'avatar on the icon column').toBeCloseTo(32, 0);
        const edge = getComputedStyle(canvasElement.querySelector('.plus-frame__sidebar'));
        await expect(edge.boxShadow, 'the docked edge: one 1px line in --ds-border, outside the 240')
            .toBe(computedShadow(canvasElement, 'var(--border-width-default) 0 0 0 var(--ds-border)'));
        await expect(px(edge.width), 'the Sidebar keeps 240').toBeCloseTo(tokenLength(canvasElement, '--frame-sidebar-width'), 0);
        // Close all and the collapse angle show on hover and focus: focus the row to reach them.
        rowNamed(canvasElement, 'Sessions').focus();
        const close = within(nav(canvasElement)).getByRole('button', { name: /Close all/ });
        await expect(centerX(canvasElement, close), 'Close all on the trailing column').toBeCloseTo(208, 0);
        const twist = within(nav(canvasElement)).getAllByRole('button', { name: /Hide .* tabs/ })[0];
        await expect(centerX(canvasElement, twist), 'the collapse angle on the icon column').toBeCloseTo(32, 0);
        const logoRow = canvasElement.querySelector('.plus-container-sidebar__logo-row');
        const frameTop = canvasElement.querySelector('.plus-frame__sidebar').getBoundingClientRect().top;
        const rowBox = logoRow.getBoundingClientRect();
        await expect(rowBox.top - frameTop, 'logo row starts at the page pad').toBeCloseTo(tokenLength(canvasElement, '--page-pad'), 0);
        await expect(rowBox.height, 'logo row is the band tall').toBeCloseTo(tokenLength(canvasElement, '--frame-head-band'), 0);
        await expect(rowBox.top + rowBox.height / 2 - frameTop, 'logo row center at y 42').toBeCloseTo(42, 0);
        await expect(nav(canvasElement).getBoundingClientRect().top - frameTop, 'the nav starts at y 72').toBeCloseTo(72, 0);
        // A section title sits on its list like a row, 2 above it. Rows stay 2 apart. Groups sit 20 apart.
        const groups = [...nav(canvasElement).querySelectorAll('.plus-container-sidebar__group')];
        const titled = groups.find((group) => group.querySelector('.plus-container-sidebar__title'));
        const title = titled.querySelector('.plus-container-sidebar__title');
        const list = titled.querySelector('.plus-container-sidebar__list');
        const items = [...list.querySelectorAll(':scope > .plus-container-sidebar__item')];
        const titleGap = tokenLength(canvasElement, '--frame-sidebar-title-gap');
        const rowGap = tokenLength(canvasElement, '--frame-sidebar-row-gap');
        const groupGap = tokenLength(canvasElement, '--frame-sidebar-group-gap');
        const tabs = nav(canvasElement).querySelector('.plus-container-sidebar__tabs');
        const swap = canvasElement.querySelector('.plus-container-sidebar__swap');
        await expect(titleGap, 'the title gap token is 2').toBeCloseTo(2, 0);
        await expect(rowGap, 'the row gap token is 2').toBeCloseTo(2, 0);
        await expect(groupGap, 'the group gap token is 20').toBeCloseTo(20, 0);
        await expect(px(getComputedStyle(titled).rowGap), 'the group uses the title gap').toBeCloseTo(2, 0);
        await expect(px(getComputedStyle(list).rowGap), 'rows keep the row gap').toBeCloseTo(2, 0);
        await expect(px(getComputedStyle(tabs).rowGap), 'tabs keep the row gap').toBeCloseTo(2, 0);
        await expect(gapBelow(title, items[0]), 'the title sits 2 above its list').toBeCloseTo(2, 0);
        await expect(gapBelow(items[0], items[1]), 'rows sit 2 apart').toBeCloseTo(2, 0);
        await expect(px(getComputedStyle(swap).rowGap), 'groups keep the group gap').toBeCloseTo(20, 0);
        await expect(gapBelow(groups[0], groups[1]), 'groups sit 20 apart').toBeCloseTo(20, 0);
        // The nav sits 12 under the logo row, the account row pads 8 over 16 and
        // 12 around, and the two small corners stay 2: none of these may move.
        await expect(px(getComputedStyle(nav(canvasElement)).marginTop), 'nav sits 12 under the logo row').toBeCloseTo(12, 0);
        const account = getComputedStyle(canvasElement.querySelector('.plus-sidebar-account'));
        await expect([px(account.paddingTop), px(account.paddingRight), px(account.paddingBottom), px(account.paddingLeft)], 'account row pad 8 16 12 12').toEqual([8, 16, 12, 12]);
        await expect(px(account.marginTop), 'account row sits 8 under the nav').toBeCloseTo(8, 0);
        const measured = { ...grid, thread: threadX, toggle: centerX(canvasElement, toggle), bell: centerX(canvasElement, bell) };
        // The PR quotes these.
        // eslint-disable-next-line no-console
        console.info('[Sidebar geometry]', JSON.stringify(measured));
    },
};

/**
 * Group titles and the "Show n more" row open and close from the keyboard
 * (Enter and Space) and report it in `aria-expanded`; the account button opens
 * its menu the same way.
 */
export const KeyboardDisclosure = {
    args: { tabSet: 'many' },
    play: async ({ canvasElement }) => {
        const title = within(nav(canvasElement)).getAllByRole('button', { name: 'Toolkit' })[0];
        await expect(title).toHaveAttribute('aria-expanded', 'true');
        const rowsBefore = nav(canvasElement).querySelectorAll('.plus-container-sidebar__row').length;
        title.focus();
        await userEvent.keyboard('{Enter}');
        await expect(title).toHaveAttribute('aria-expanded', 'false');
        await expect(nav(canvasElement).querySelectorAll('.plus-container-sidebar__row').length).toBeLessThan(rowsBefore);
        await userEvent.keyboard(' ');
        await expect(title).toHaveAttribute('aria-expanded', 'true');
        await expect(nav(canvasElement).querySelectorAll('.plus-container-sidebar__row').length).toBe(rowsBefore);

        const more = within(nav(canvasElement)).getByRole('button', { name: /^Show \d+ more$/ });
        await expect(more).toHaveAttribute('aria-expanded', 'false');
        more.focus();
        await userEvent.keyboard('{Enter}');
        const less = within(nav(canvasElement)).getByRole('button', { name: 'Show less' });
        await expect(less).toHaveAttribute('aria-expanded', 'true');
        await userEvent.keyboard(' ');
        await expect(within(nav(canvasElement)).getByRole('button', { name: /^Show \d+ more$/ })).toHaveAttribute('aria-expanded', 'false');

        const account = within(canvasElement).getByRole('button', { name: /account menu/ });
        account.focus();
        await userEvent.keyboard('{Enter}');
        await expect(account).toHaveAttribute('aria-expanded', 'true');
        await waitFor(() => expect(within(document.body).getByRole('menuitem', { name: 'Log out' })).toBeVisible());
        await userEvent.keyboard('{Escape}');
    },
};

/** A tutor: Home and Slack, Training, the Toolkit, and no Admin. */
export const Tutor = {
    args: { view: 'tutor' },
    play: async ({ canvasElement }) => {
        const titles = [...nav(canvasElement).querySelectorAll('.plus-container-sidebar__title-text')].map((t) => t.textContent);
        await expect(titles).toEqual(['Training', 'Toolkit']);
        await expect(within(canvasElement).getByRole('button', { name: /, Tutor: account menu$/ }), 'the row names the person, not the role').not.toHaveTextContent('Tutor');
    },
};

/** Default content: with no `groups` or `user` prop, Sidebar renders the tutor role's groups with Home selected. */
export const DefaultRole = {
    render: () => (
        <Box>
            <ClosableSidebar account={TUTOR} storageKey={null} />
        </Box>
    ),
    play: async ({ canvasElement }) => {
        const titles = [...nav(canvasElement).querySelectorAll('.plus-container-sidebar__title-text')].map((t) => t.textContent);
        await expect(titles).toEqual(['Training', 'Toolkit']);
        await expect(rowNamed(canvasElement, 'Home')).toHaveAttribute('aria-current', 'page');
        await expect(rowNamed(canvasElement, 'Sessions')).toBeVisible();
    },
};

/** A prototype: keeps the role's navigation with its own area added to the Toolkit and selected. */
export const PrototypeAreas = {
    render: () => (
        <Box>
            <Sidebar
                user="tutor"
                groups={[
                    {
                        id: 'toolkit',
                        items: [{ id: 'reviews', text: 'Reviews', icon: 'clipboard-check' }],
                    },
                ]}
                activeTabId="reviews"
                account={TUTOR}
            />
        </Box>
    ),
    play: async ({ canvasElement }) => {
        await expect(rowNamed(canvasElement, 'Home')).toBeVisible();
        await expect(rowNamed(canvasElement, 'Sessions')).toBeVisible();
        const reviews = rowNamed(canvasElement, 'Reviews');
        await expect(reviews).toHaveAttribute('aria-current', 'page');
        await expect(getComputedStyle(reviews).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expectGrid(canvasElement);
    },
};

const LOCK_MESSAGE = 'Complete your assigned training to unlock the Toolkit';
const lockLine = (canvasElement) => within(canvasElement).getByText(LOCK_MESSAGE);

/** The line that says what unlocks the Toolkit shows whole: wrapped inside the Sidebar, on the title's edge, with nothing cut. */
const expectLineFits = async (canvasElement, at) => {
    const line = lockLine(canvasElement);
    const text = document.createRange();
    text.selectNodeContents(line);
    const ink = text.getBoundingClientRect();
    const sidebar = rect(sidebarOf(canvasElement));
    await expect(line, `${at}: the line shows`).toBeVisible();
    await expect(line.scrollWidth, `${at}: no text past its box`).toBeLessThanOrEqual(line.clientWidth);
    await expect(ink.left, `${at}: starts inside the Sidebar`).toBeGreaterThanOrEqual(sidebar.left);
    await expect(ink.right, `${at}: ends inside the Sidebar`).toBeLessThanOrEqual(sidebar.right);
    await expect(ink.bottom, `${at}: its last row is inside its box`).toBeLessThanOrEqual(rect(line).bottom + 0.5);
    await expect(leftX(canvasElement, line) + px(getComputedStyle(line).paddingLeft), `${at}: on the title's edge`).toBeCloseTo(20, 0);
    await expect(rect(line).bottom, `${at}: above the rows it explains`).toBeLessThanOrEqual(rect(rowNamed(canvasElement, 'Sessions')).top);
    return line;
};

/** The line reads at full strength on the Sidebar's own fill: it explains the lock, so it never fades with the rows. */
const expectLineReads = async (canvasElement) => {
    const line = lockLine(canvasElement);
    await expect(getComputedStyle(line).color).toBe(tokenColor(canvasElement, '--ds-text-subtle'));
    await expect(getComputedStyle(line).opacity).toBe('1');
    const fill = getComputedStyle(canvasElement.querySelector('.plus-frame__sidebar')).backgroundColor;
    await expect(contrastRatio(getComputedStyle(line).color, fill), 'the line on the Sidebar').toBeGreaterThanOrEqual(4.5);
};

/** A tutor mid-onboarding: the Toolkit locked, not hidden, with a line that says what unlocks it; its rows dimmed, with no tabs. */
export const OnboardingInProgress = {
    args: { view: 'tutor', modulesLeft: 3, lessonsLeft: 2, activeId: 'onboarding' },
    play: async ({ canvasElement }) => {
        await expectLineFits(canvasElement, 'at 240');
        await expectLineReads(canvasElement);
        // The Sidebar is one width today; a narrower and a wider box wrap the line the same way.
        const box = canvasElement.querySelector('.plus-frame__sidebar');
        for (const width of ['160px', '320px']) {
            box.style.width = width;
            await expectLineFits(canvasElement, `at ${width}`);
        }
        box.style.width = '';

        // Said once: the group carries the reason, so neither the lock nor a row repeats it.
        const group = within(canvasElement).getByRole('group', { name: 'Toolkit' });
        await expect(group).toHaveAccessibleDescription(LOCK_MESSAGE);
        const lock = within(group).getByRole('img', { name: 'Locked' });
        await expect(lock, 'the lock has nothing more to say, so it is no tab stop').not.toHaveAttribute('tabindex');
        for (const row of within(group).getAllByRole('button')) await expect(row).not.toHaveAccessibleDescription();
        await expect(within(canvasElement).queryByRole('button', { name: 'Toolkit' }), 'a locked title does not collapse').toBeNull();
        const lessons = rowNamed(canvasElement, /^Lessons/);
        const onboarding = rowNamed(canvasElement, /^Onboarding/);
        await expect(lessons.querySelector('.plus-count:not(.plus-count--dot)'), 'a Count tag, not a dot').toHaveTextContent('2 assigned lessons left');
        await expect(lessons.querySelector('.plus-count:not(.plus-count--dot)').getBoundingClientRect().height, 'lessons count is 16 tall').toBe(16);
        await expect(onboarding.querySelector('.plus-count:not(.plus-count--dot)')).toHaveTextContent('3 onboarding modules left');
        await expect(onboarding.querySelector('.plus-count:not(.plus-count--dot)').getBoundingClientRect().height, 'onboarding count is 16 tall').toBe(16);
        await expect(lessons.querySelector('.plus-count--dot')).toBeNull();
        const sessions = rowNamed(canvasElement, 'Sessions');
        await expect(sessions).toHaveAttribute('aria-disabled', 'true');
        await expect(getComputedStyle(sessions).color).toBe(tokenColor(canvasElement, '--ds-text-subtlest'));
        const hovered = withForcedPseudo(sessions, ':hover', () => getComputedStyle(sessions).backgroundColor);
        await expect(hovered, 'no hover fill').toBe('rgba(0, 0, 0, 0)');
        await expect(within(nav(canvasElement)).queryByRole('list', { name: 'Open Sessions' }), 'no tabs while locked').toBeNull();

        // No Tooltip says it again, on keyboard focus or on hover, and the rows keep their tab stops.
        const noTooltip = async (from) => {
            await new Promise((resolve) => { setTimeout(resolve, 800); });
            await expect(within(document.body).queryByRole('tooltip'), `no Tooltip on ${from}`).toBeNull();
        };
        if (inTestRunner()) {
            onboarding.focus();
            await pressKey('Tab');
            await expect(sessions, 'Tab goes from the row above to the first locked row').toHaveFocus();
            await noTooltip('the focused row');
            await pressKey('Tab');
            await expect(rowNamed(canvasElement, 'Students')).toHaveFocus();
            document.activeElement.blur();
        }
        await userEvent.hover(sessions);
        await noTooltip('the hovered row');
        await userEvent.unhover(sessions);
        await userEvent.hover(lock);
        await noTooltip('the hovered lock');
        await userEvent.unhover(lock);
    },
};

/** The same, dark: the line keeps its contrast. */
export const OnboardingInProgressDark = {
    args: OnboardingInProgress.args,
    globals: { plusColorMode: 'dark' },
    play: async ({ canvasElement }) => {
        await expectLineFits(canvasElement, 'dark');
        await expectLineReads(canvasElement);
    },
};

/** Closed, the Sidebar shows no rows and no line; a peek and the overlay on a phone show the whole Sidebar, the line with it. */
export const OnboardingInAFrame = {
    parameters: { layout: 'fullscreen' },
    render: () => (
        <Frame contentAs="div" sidebar={<Sidebar groups={groups('tutor')} account={TUTOR} storageKey={null} modulesLeft={3} activeId="onboarding" />}>
            <h1>Onboarding</h1>
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const line = () => canvas.queryByText(LOCK_MESSAGE);
        await withTestViewport(1280, 800, async () => {
            await waitFor(() => expect(line(), 'docked').toBeVisible());
            await expectLineFits(canvasElement, 'docked');
            await userEvent.click(canvas.getByRole('button', { name: 'Close sidebar' }));
            await waitFor(() => expect(line(), 'closed: no Sidebar, no line').toBeNull());
            await userEvent.hover(canvasElement.querySelector('.plus-frame__edge'));
            await waitFor(() => expect(line(), 'peeking').toBeVisible());
            await expectLineFits(canvasElement, 'peeking');
            await userEvent.keyboard('{Escape}');
            await waitFor(() => expect(line()).toBeNull());
        });
        await withTestViewport(375, 812, async () => {
            await waitFor(() => expect(line(), 'closed on a phone').toBeNull());
            const open = canvas.getByRole('button', { name: 'Open sidebar' });
            const at = rect(open);
            if (!await tapAt(at.left + at.width / 2, at.top + at.height / 2)) await userEvent.click(open);
            await waitFor(() => expect(line(), 'one tap opens the Sidebar and the reason is there').toBeVisible());
            await expectLineFits(canvasElement, 'on a phone');
            await expect(rect(lockLine(canvasElement)).right, 'inside the screen').toBeLessThanOrEqual(375);
        });
    },
};

/** Onboarding done: the lock becomes the caret and the Toolkit collapses like the others. */
export const OnboardingDone = {
    args: { view: 'tutor', modulesLeft: 0, lessonsLeft: 1 },
    play: async ({ canvasElement }) => {
        await expect(rowNamed(canvasElement, /^Onboarding/).querySelector('.plus-count'), 'no onboarding count once done').toBeNull();
        await expect(rowNamed(canvasElement, /^Lessons/).querySelector('.plus-count')).toHaveTextContent('1 assigned lesson left');
        await expect(within(canvasElement).queryByRole('img', { name: /Locked/ })).toBeNull();
        await expect(within(canvasElement).queryByText(LOCK_MESSAGE), 'the line goes with the lock').toBeNull();
        await expect(within(canvasElement).getByRole('group', { name: 'Toolkit' })).not.toHaveAccessibleDescription();
        await expect(within(canvasElement).getByRole('button', { name: 'Toolkit' })).toHaveAttribute('aria-expanded', 'true');
    },
};

/* ------------------------------------------------------------- sections */

/** Section titles: full 32 rows; the angle shows after the title on hover and focus. */
export const SectionsOpen = {
    play: async ({ canvasElement }) => {
        const title = within(canvasElement).getByRole('button', { name: 'Training' });
        const caret = title.querySelector('.plus-container-sidebar__caret');
        await expect(px(getComputedStyle(title).height), 'title rows are 32').toBeCloseTo(tokenLength(canvasElement, '--control-md'), 0);
        await expect(getComputedStyle(caret).visibility, 'hidden at rest').toBe('hidden');
        const atHover = withForcedPseudo(title, ':hover', () => ({
            caret: getComputedStyle(caret).visibility,
            fill: getComputedStyle(title).backgroundColor,
            color: getComputedStyle(title).color,
        }));
        await expect(atHover.caret, 'the angle on hover').toBe('visible');
        await expect(atHover.fill, 'the hover fill').toBe(tokenColor(canvasElement, '--ds-background-neutral-subtle-hovered'));
        await expect(atHover.color, 'the title in ink').toBe(tokenColor(canvasElement, '--ds-text'));
        const caretX = rect(caret).left - rect(title.querySelector('.plus-container-sidebar__title-text')).right;
        await expect(caretX, 'the angle 4 after the title').toBeCloseTo(tokenLength(canvasElement, '--inline-sm'), 0);
    },
};

/** Collapsing a section hides its rows, turns the angle right, and is remembered per person. */
export const SectionsCollapsed = {
    render: (args) => {
        const [key, remount] = useState(0);
        return (
            <div>
                <Button data-testid="remount" onClick={() => remount((k) => k + 1)}>Remount</Button>
                <Live key={key} {...args} />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const storage = `${SIDEBAR_SECTIONS_STORAGE_KEY}:${ACCOUNT.id}`;
        window.localStorage.removeItem(storage);
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByTestId('remount'));
        const training = canvas.getByRole('button', { name: 'Training' });
        await userEvent.click(training);
        await expect(training).toHaveAttribute('aria-expanded', 'false');
        await expect(canvas.queryByRole('button', { name: /^Lessons/ })).toBeNull();
        await expect(getComputedStyle(training.querySelector('.plus-container-sidebar__caret i')).transform, 'turned right').not.toBe('none');
        await expect(JSON.parse(window.localStorage.getItem(storage))).toEqual({ training: true });
        await userEvent.click(canvas.getByTestId('remount'));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Training' })).toHaveAttribute('aria-expanded', 'false'));
        await userEvent.click(canvas.getByRole('button', { name: 'Training' }));
        await expect(canvas.getByRole('button', { name: /^Lessons/ })).toBeVisible();
        window.localStorage.removeItem(storage);
    },
};

/* ------------------------------------------------------------- tabs */

/** No tabs: Sessions and Students are plain rows. */
export const TabsNone = {
    args: { tabSet: 'none' },
    play: async ({ canvasElement }) => {
        await expect(within(nav(canvasElement)).queryAllByRole('list', { name: /^Open/ })).toHaveLength(0);
        await expect(within(nav(canvasElement)).queryByRole('button', { name: /Close all/ })).toBeNull();
    },
};

/** A few tabs: each one under its row on the thread; only the last one turns. */
export const TabsFew = {
    args: { tabSet: 'few', activeId: 'home' },
    play: async ({ canvasElement }) => {
        const list = within(nav(canvasElement)).getByRole('list', { name: 'Open Sessions' });
        const items = list.querySelectorAll(':scope > li');
        await expect(items).toHaveLength(2);
        await expect([...items].map((li) => li.classList.contains('plus-container-sidebar__tab--last'))).toEqual([false, true]);
        await expect(within(list).getByRole('button', { name: /4:00 PM · Ms. Ortiz/ }).querySelector('[aria-label="Live"]'), 'the live dot, named').not.toBeNull();
    },
};

/** Many tabs: three show, then "Show n more", which takes the turn. */
export const TabsMany = {
    args: { tabSet: 'many', activeId: 'home' },
    play: async ({ canvasElement }) => {
        const list = within(nav(canvasElement)).getByRole('list', { name: 'Open Sessions' });
        const more = within(list).getByRole('button', { name: 'Show 4 more' });
        await expect(list.querySelectorAll('.plus-container-sidebar__tab:not(.plus-container-sidebar__tab--more)')).toHaveLength(3);
        await expect(more.closest('li')).toHaveClass('plus-container-sidebar__tab--last');
        await userEvent.click(more);
        await expect(list.querySelectorAll('.plus-container-sidebar__tab:not(.plus-container-sidebar__tab--more)')).toHaveLength(7);
        await expect(within(list).getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
        // Students holds exactly three: no "Show more".
        const students = within(nav(canvasElement)).getByRole('list', { name: 'Open Students' });
        await expect(within(students).queryByRole('button', { name: /Show/ })).toBeNull();
    },
};

/**
 * Each tab draws its own piece of the thread, and the line is see-through: two
 * pieces that overlap show as a darker dot, two that miss leave a gap.
 */
export const ThreadOneShade = {
    name: 'Test: The thread is one line, with no dots and no gaps',
    tags: ['!dev'],
    args: { tabSet: 'many', activeId: 't-s1' },
    play: async ({ canvasElement }) => {
        const lists = within(nav(canvasElement)).getAllByRole('list', { name: /^Open/ });
        await expect(lists.length).toBeGreaterThan(1);
        for (const list of lists) {
            const pieces = [...list.querySelectorAll(':scope > li')].map((tab) => {
                const slot = tab.querySelector('.plus-container-sidebar__slot');
                const line = getComputedStyle(slot, tab.matches('.plus-container-sidebar__tab--last') ? '::after' : '::before');
                const top = rect(slot).top + px(line.top);
                return { top, bottom: top + px(line.height) };
            });
            const row = list.parentElement.querySelector('.plus-container-sidebar__row');
            const starts = [rect(row).bottom, ...pieces.slice(0, -1).map((piece) => piece.bottom)];
            for (const [i, piece] of pieces.entries()) {
                await expect(piece.top - starts[i], `piece ${i + 1} starts where the one above ends`).toBeCloseTo(0, 1);
            }
        }
    },
};

/** Test: "Show n more" and "Show less" say how many tabs show, once a press, by keyboard, mouse and touch, and keep focus. */
export const TabsManyHeard = {
    name: 'Test: Show n more says the count',
    tags: ['!dev'],
    args: { tabSet: 'many', activeId: 'home' },
    play: async ({ canvasElement }) => {
        const list = within(nav(canvasElement)).getByRole('list', { name: 'Open Sessions' });
        await expectShowMoreHeard(within(list).getByRole('button', { name: 'Show 4 more' }), {
            open: 'Showing 7 of 7 tabs',
            close: 'Showing 3 of 7 tabs',
        });
    },
};

/**
 * Truncate: a tab whose label is clipped shows the full text in a tooltip, on hover and
 * on focus. The row is already a button, so it takes no second tab stop, and a
 * tab that fits has no tooltip of its own (here, none). No `title` is used.
 */
export const Overflow = {
    args: { tabSet: 'clipped', activeId: 'home' },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        const fits = tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/);
        const clipped = tabNamed(canvasElement, /Wed 4:30 PM/);
        const fullText = 'Wed 4:30 PM · Mr. Alexander-Montgomery';
        const label = clipped.querySelector('.plus-container-sidebar__label');
        await expectNoSilentClip(nav(canvasElement));
        await expectInsideWell(clipped, nav(canvasElement));

        await waitFor(() => expect(label.scrollWidth, 'the label is clipped').toBeGreaterThan(label.clientWidth));
        await expect(clipped, 'no title attribute').not.toHaveAttribute('title');
        await expect(label, 'no title attribute on the label').not.toHaveAttribute('title');

        // Unclipped, no longer name: nothing to show.
        await userEvent.hover(fits);
        await new Promise((resolve) => { setTimeout(resolve, 600); });
        await expect(body.queryByRole('tooltip'), 'a tab that fits shows no tooltip').toBeNull();
        await userEvent.unhover(fits);

        // Pointer.
        await userEvent.hover(clipped);
        await expect(await body.findByRole('tooltip')).toHaveTextContent(fullText);
        await userEvent.unhover(clipped);
        await waitFor(() => expect(body.queryByRole('tooltip')).toBeNull());

        // Keyboard: focus alone shows it.
        focusByKeyboard(clipped);
        await expect(await body.findByRole('tooltip')).toHaveTextContent(fullText);
        clipped.blur();
        await waitFor(() => expect(body.queryByRole('tooltip')).toBeNull());

        // A tab that has a longer name leads with the clipped label, then the name.
        const both = tabNamed(canvasElement, /Thu 2:30 PM/);
        await userEvent.hover(both);
        await expect(await body.findByRole('tooltip')).toHaveTextContent('Thu 2:30 PM · Mr. Patel-Henderson. Roosevelt Middle School · Mr. Patel-Henderson');
        await userEvent.unhover(both);
    },
};

/** Tab at rest: the live dot in the trailing slot, no Close. */
export const TabRest = {
    args: { activeId: 'home' },
    play: async ({ canvasElement }) => {
        const tab = tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/).closest('li');
        await expect(visible(tab.querySelector('.plus-container-sidebar__tab-close')), 'no Close at rest').toBe(false);
        await expect(visible(tab.querySelector('.plus-count--dot')), 'the live dot').toBe(true);
    },
};

/** Tab on hover: the hover fill, and Close in place of the live dot on x 208. */
export const TabHover = {
    args: { activeId: 'home' },
    play: async ({ canvasElement }) => {
        const tab = tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/).closest('li');
        const close = tab.querySelector('.plus-container-sidebar__tab-close');
        const state = withForcedPseudo(tab, ':hover', () => ({ close: visible(close), dot: visible(tab.querySelector('.plus-container-sidebar__end')), x: centerX(canvasElement, close) }));
        await expect(state.close, 'Close on hover').toBe(true);
        await expect(state.dot, 'the dot gives way').toBe(false);
        await expect(state.x, 'Close on the trailing column').toBeCloseTo(208, 0);
        // The small ×: a 12 icon in a 24 button.
        await expect(px(getComputedStyle(close.querySelector('.plus-icon')).fontSize), 'the small icon').toBe(12);
        await expect(px(getComputedStyle(close).width), 'a 24 button').toBe(24);
    },
};

/** Tab on focus: the 2px ring inside the row, and Close shows. */
export const TabFocus = {
    args: { activeId: 'home' },
    play: async ({ canvasElement }) => {
        const row = tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/);
        row.focus();
        const style = getComputedStyle(row);
        await expect(px(style.outlineWidth), 'a 2px ring').toBeCloseTo(tokenLength(canvasElement, '--focus-ring-width'), 0);
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        await expect(visible(row.closest('li').querySelector('.plus-container-sidebar__tab-close')), 'Close on focus').toBe(true);
    },
};

/** Tab selected: it takes the fill, keeps its live dot and no Close at rest, and its row goes to ink without fill. */
export const TabSelected = {
    args: { activeId: 't-s1' },
    play: async ({ canvasElement }) => {
        const tab = tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/);
        await expect(tab).toHaveAttribute('aria-current', 'page');
        await expect(selectedRows(canvasElement), 'exactly one selected row').toHaveLength(1);
        await expect(getComputedStyle(tab).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(visible(tab.closest('li').querySelector('.plus-container-sidebar__tab-close')), 'no Close on the open tab at rest').toBe(false);
        await expect(visible(tab.closest('li').querySelector('.plus-count--dot')), 'the live dot stays').toBe(true);
        const sessions = rowNamed(canvasElement, 'Sessions');
        await expect(getComputedStyle(sessions).color, 'the row in ink').toBe(tokenColor(canvasElement, '--ds-text-selected'));
        await expect(getComputedStyle(sessions).backgroundColor, 'without fill').toBe('rgba(0, 0, 0, 0)');
    },
};

/** Collapsed with its tab selected: the row takes the fill and shows the tab count. */
export const TabsCollapsedWithSelection = {
    args: { activeId: 't-s2' },
    play: async ({ canvasElement }) => {
        // The collapse angle shows on hover and focus: focus the row to reach it.
        rowNamed(canvasElement, 'Sessions').focus();
        const twist = within(nav(canvasElement)).getByRole('button', { name: 'Hide Sessions tabs' });
        await userEvent.click(twist);
        await expect(within(nav(canvasElement)).queryByRole('list', { name: 'Open Sessions' })).toBeNull();
        const sessions = rowNamed(canvasElement, /^Sessions/);
        await expect(sessions).toHaveAttribute('aria-current', 'page');
        await expect(selectedRows(canvasElement)).toHaveLength(1);
        // At rest (focus elsewhere) the count shows; on hover and focus Close all takes its place.
        document.activeElement?.blur();
        const collapsedCount = within(sessions).getByText('2').closest('.plus-count');
        await expect(collapsedCount).toBeVisible();
        await expect(collapsedCount.getBoundingClientRect().height, 'collapsed tabs count is 16 tall').toBe(16);
        sessions.focus();
        await userEvent.click(within(nav(canvasElement)).getByRole('button', { name: 'Show Sessions tabs' }));
        await expect(tabNamed(canvasElement, /5:30 PM · Mr. Patel/)).toHaveAttribute('aria-current', 'page');
    },
};

/** Close, Delete and Close all: a closed selected tab hands the selection to its row. */
export const ClosingTabs = {
    args: { activeId: 't-s1', onCloseTab: fn(), onCloseAllTabs: fn() },
    play: async ({ canvasElement, args }) => {
        // Close shows once the tab has keyboard focus; Tab reaches it.
        focusByKeyboard(tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/));
        await userEvent.tab();
        await expect(within(nav(canvasElement)).getByRole('button', { name: 'Close 4:00 PM · Ms. Ortiz' })).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(args.onCloseTab).toHaveBeenCalledTimes(1);
        await expect(rowNamed(canvasElement, 'Sessions')).toHaveAttribute('aria-current', 'page');
        const next = tabNamed(canvasElement, /5:30 PM · Mr. Patel/);
        await waitFor(() => expect(next, 'focus goes to the next tab').toHaveFocus());
        await userEvent.keyboard('{Delete}');
        await expect(args.onCloseTab).toHaveBeenCalledTimes(2);
        await waitFor(() => expect(within(nav(canvasElement)).queryByRole('list', { name: 'Open Sessions' })).toBeNull());
        await waitFor(() => expect(rowNamed(canvasElement, 'Sessions'), 'with no tab left, focus goes to the row').toHaveFocus());
        rowNamed(canvasElement, 'Students').focus();
        await userEvent.click(within(nav(canvasElement)).getByRole('button', { name: 'Close all 1 students tabs' }));
        await expect(args.onCloseAllTabs).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(rowNamed(canvasElement, 'Students'), 'Close all gives focus to the row').toHaveFocus());
    },
};

/* ------------------------------------------------------------- account row */

/** The account button hugs the avatar and the name: its hover fill ends within 8 of the name; the bell stays on x 208. */
export const AccountHug = {
    args: { account: { id: 'story-hug', name: 'Maria Lopez', role: 'Tutor' } },
    play: async ({ canvasElement }) => {
        const trigger = within(canvasElement).getByRole('button', { name: /Maria Lopez, Tutor: account menu/ });
        const name = trigger.querySelector('.plus-sidebar-account__name');
        await expect(name, 'the row shows the full name').toHaveTextContent(/^Maria Lopez$/);
        const gap = trigger.getBoundingClientRect().right - name.getBoundingClientRect().right;
        const eight = tokenLength(canvasElement, '--stack-md');
        await expect(gap, 'the fill ends 8 after the name').toBeLessThanOrEqual(eight + 1);
        await expect(gap).toBeGreaterThanOrEqual(eight - 1);
        const avatar = trigger.querySelector('.plus-avatar');
        await expect(avatar.getBoundingClientRect().left - trigger.getBoundingClientRect().left, 'the avatar sits 8 in').toBeCloseTo(eight, 0);
        await expect(px(getComputedStyle(trigger).height), 'the button is 32 high').toBeCloseTo(tokenLength(canvasElement, '--size-200'), 0);
        await expect(avatar.getBoundingClientRect().height, 'the avatar is 24').toBeCloseTo(tokenLength(canvasElement, '--size-150'), 0);
        const bell = within(canvasElement).getByRole('button', { name: /^Inbox/ });
        await expect(centerX(canvasElement, bell), 'the bell stays centered on x 208').toBeCloseTo(208, 0);
    },
};

/** Initials avatar and full name, the menu (name and role, Profile, Help Center, Log out) and the Inbox bell with its count. */
export const AccountRow = {
    args: { onProfile: fn(), onSignOut: fn(), onInbox: fn(), inboxCount: 3, account: { id: 'story-long', name: 'Maria-Guadalupe Fernández-Castellanos', role: 'Admin' } },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const trigger = canvas.getByRole('button', { name: /Maria-Guadalupe Fernández-Castellanos, Supervisor: account menu/ });
        await expect(trigger).toHaveTextContent('MF');
        const name = trigger.querySelector('.plus-sidebar-account__name');
        await expect(name, 'the row shows the full name').toHaveTextContent(/^Maria-Guadalupe Fernández-Castellanos$/);
        await expect(trigger, 'the row shows no role').not.toHaveTextContent('Supervisor');
        await expect(name.scrollWidth, 'the name truncates').toBeGreaterThan(name.clientWidth);
        await userEvent.hover(trigger);
        await new Promise((resolve) => { setTimeout(resolve, 600); });
        await expect(within(document.body).queryByRole('tooltip'), 'no tooltip on the account button').toBeNull();
        await userEvent.unhover(trigger);
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
        await expect(getComputedStyle(trigger).backgroundColor, 'menu open: the selected fill').toBe(tokenColor(canvasElement, '--ds-background-selected'));
        const signOut = await within(document.body).findByRole('menuitem', { name: 'Log out' });
        await expect(onTop(signOut), 'the open menu shows over the docked Sidebar').toBe(true);
        const header = within(signOut.closest('.plus-dropdown-menu')).getByText('Maria-Guadalupe Fernández-Castellanos · Supervisor');
        await expect(getComputedStyle(header).textTransform, 'the menu header keeps its sentence case').toBe('none');
        await expect(getComputedStyle(header).color, 'the menu header is subtle text').toBe(tokenColor(canvasElement, '--ds-text-subtle'));
        await expect(px(getComputedStyle(header).fontSize), 'the menu header is small text').toBeCloseTo(12, 0);
        const helpItem = within(document.body).getByRole('menuitem', { name: /Help Center/ });
        await expect(helpItem, 'Help Center is in the account menu').toHaveAttribute('href', 'https://www.notion.so/');
        await expect(helpItem).toHaveAttribute('target', '_blank');
        await userEvent.click(signOut);
        await expect(args.onSignOut).toHaveBeenCalledTimes(1);
        const bell = canvas.getByRole('button', { name: 'Inbox, 3 unread notifications' });
        await expect(bell.querySelector('.plus-count'), 'the count rides the bell').toHaveTextContent('3');
        await expect(canvas.queryByRole('link', { name: /Help Center/ }), 'no Help Center beside the account').toBeNull();
        await expect(bell, 'closed: not pressed').toHaveAttribute('aria-pressed', 'false');
        await userEvent.hover(bell);
        const tip = await within(document.body).findByRole('tooltip', { name: 'Inbox' });
        await waitFor(() => expect(onTop(tip), 'the bell tooltip shows over the docked Sidebar').toBe(true));
        await userEvent.unhover(bell);
        await userEvent.click(bell);
        await expect(args.onInbox).toHaveBeenCalledTimes(1);
        const divider = getComputedStyle(canvasElement.querySelector('.plus-sidebar-account'));
        await expect(px(divider.borderTopWidth), 'the divider above the account row').toBeCloseTo(1, 0);
        await expect(divider.borderTopColor).toBe(tokenColor(canvasElement, '--ds-border'));
    },
};

/**
 * The unread count sits beside the bell, not over it: its left edge is right of the glyph's center line,
 * its bottom edge is about 2 below the glyph's top, and it ends inside the Sidebar, whatever the count.
 * It is bold info, so it reads as something waiting.
 */
export const InboxCount = {
    render: (args) => (
        <div style={{ display: 'flex', gap: 24 }}>
            <Live {...args} inboxCount={4} />
            <Live {...args} label="Second" inboxCount={12} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const sidebars = canvasElement.querySelectorAll('.plus-container-sidebar');
        await expect(sidebars).toHaveLength(2);
        for (const sidebar of sidebars) {
            const glyphs = sidebar.querySelector('.plus-sidebar-account__bell-glyphs');
            const glyph = glyphs.querySelector('i');
            const count = glyphs.querySelector('.plus-count');
            const g = rect(glyph);
            const c = rect(count);
            await expect(c.left, 'the count starts right of the glyph center line').toBeGreaterThan(g.left + g.width / 2);
            await expect(c.bottom - g.top, 'its bottom edge is about 2 below the glyph top').toBeCloseTo(2, 0);
            await expect(c.height, 'the count is 16 high').toBeCloseTo(16, 0);
            await expect(c.right, 'it ends inside the Sidebar').toBeLessThanOrEqual(rect(sidebar).right);
            await expect(getComputedStyle(count).backgroundColor, 'on the bold info ground').toBe(tokenColor(canvasElement, '--ds-background-information-bold'));
            await expect(getComputedStyle(count).backgroundImage, 'nothing painted over it').toBe('none');
        }
    },
};

/* ------------------------------------------------------------- sidebar state */

/** The PLUS sidebar in a Frame, `width` wide, with its own open-tabs store. */
const InFrame = ({ width, sidebarDocked }) => {
    const [store] = useState(() => {
        const s = createOpenTabsStore({ key: 'story-sidebar-tabs', storage: window.sessionStorage });
        s.clear();
        s.open('sessions', { id: 's1', title: '4:00 PM · Ms. Ortiz', tooltip: 'Hillside · Ms. Ortiz', status: 'live' });
        s.select('sessions');
        return s;
    });
    return (
        <OpenTabsProvider store={store}>
            <div style={{ width, height: 760 }}>
                <Frame
                    sidebarDocked={sidebarDocked}
                    header={<Breadcrumb items={[{ text: 'Toolkit', href: '#toolkit' }]} />}
                    sidebar={<Sidebar user="supervisor" activeTabId="sessions" account={ACCOUNT} countTags={{ coaching: { count: 3, countLabel: '3 recordings to review' } }} lessonsLeft={2} />}
                    panelStorageKey={null}
                >
                    <p style={{ margin: 0 }}>Upcoming and past sessions.</p>
                </Frame>
            </div>
        </OpenTabsProvider>
    );
};

/** Docked: in flow beside the Page, the 1px edge, `angles-left` ends the logo row; Ctrl+[ closes it. */
export const SidebarOpen = {
    render: () => <InFrame width={1280} />,
    parameters: { layout: 'fullscreen' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const close = await canvas.findByRole('button', { name: 'Close sidebar' });
        await expect(close).toHaveAttribute('aria-keyshortcuts', 'Control+[ Meta+[');
        const aside = canvasElement.querySelector('.plus-frame__sidebar');
        await expect(aside).toHaveClass('plus-frame__sidebar--docked');
        await expect(getComputedStyle(aside).backgroundColor, 'the sunken fill').toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(getComputedStyle(aside).boxShadow, 'docked: the 1px line, no shadow')
            .toBe(computedShadow(canvasElement, 'var(--border-width-default) 0 0 0 var(--ds-border)'));
        await userEvent.keyboard('{Control>}[[{/Control}');
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Open sidebar' })).toHaveFocus());
        await userEvent.click(canvas.getByRole('button', { name: 'Open sidebar' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Close sidebar' })).toHaveFocus());
    },
};

/** Closed: no rail; `bars` at the Page's top left on x 32, the breadcrumb from x 56 on its center line. */
export const SidebarClosed = {
    render: () => <InFrame width={1280} sidebarDocked={false} />,
    parameters: { layout: 'fullscreen' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const toggle = await canvas.findByRole('button', { name: 'Open sidebar' });
        const frame = rect(canvasElement.querySelector('.plus-frame'));
        const t = rect(toggle);
        await expect(t.left + t.width / 2 - frame.left, 'the toggle on the icon column').toBeCloseTo(32, 0);
        await expect(t.top + t.height / 2 - frame.top, 'on the logo row\'s center line').toBeCloseTo(42, 0);
        const crumb = rect(canvasElement.querySelector('.plus-frame__head .breadcrumb, .plus-frame__head nav'));
        await expect(crumb.left - frame.left, 'the breadcrumb from x 56').toBeCloseTo(56, 0);
        await expect(canvas.queryByRole('navigation', { name: 'Main' }), 'no rail').toBeNull();
    },
};

/** Floating: under 1024 the toggle opens it over the Page with the overlay shadow; Escape closes it. */
export const SidebarFloating = {
    render: () => <InFrame width={900} />,
    parameters: { layout: 'fullscreen' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Open sidebar' }));
        const aside = await waitFor(() => {
            const el = canvasElement.querySelector('.plus-frame__sidebar--raised');
            expect(el).not.toBeNull();
            return el;
        });
        await expect(getComputedStyle(aside).position).toBe('absolute');
        await expect(getComputedStyle(aside).backgroundColor, 'the overlay surface').toBe(tokenColor(canvasElement, '--ds-surface-overlay'));
        await expect(getComputedStyle(aside).boxShadow, 'the overlay shadow').not.toBe('none');
        await expect(canvas.getByRole('button', { name: 'Close sidebar' })).toHaveFocus();
        // The first Escape may close the focused toggle's tooltip; the next closes the Sidebar.
        await waitFor(async () => {
            await userEvent.keyboard('{Escape}');
            expect(canvasElement.querySelector('.plus-frame__sidebar--raised')).toBeNull();
        });
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Open sidebar' })).toHaveFocus());
    },
};

/* ------------------------------------------------------------- inner sidebar */

const SESSION_OPTIONS = [
    { id: 't-s1', text: '4:00 PM · Ms. Ortiz' },
    { id: 't-s2', text: '5:30 PM · Mr. Patel' },
];
const STAGES = [
    { id: 'stage-prep', text: 'Prep' },
    { id: 'stage-session', text: 'Session' },
    { id: 'stage-reflect', text: 'Reflect' },
    { id: 'stage-feedback', text: 'Feedback', dot: true },
];
const TASK_STEPS = [
    { id: 'step-profile', text: 'Your profile' },
    { id: 'step-availability', text: 'Availability' },
    { id: 'step-agreements', text: 'Agreements' },
];

/**
 * A session opens its stages in an inner sidebar; Back returns to the main
 * Sidebar with the session as one open row under Sessions. The page stays put,
 * so the story keeps its own `data-page` element that nothing here changes.
 */
const InnerSession = ({ startInner = true, ...args }) => {
    const [inner, setInner] = useState(startInner);
    const [sessionId, setSessionId] = useState('t-s1');
    const [stage, setStage] = useState('stage-prep');
    const tabs = { sessions: SESSION_TABS.slice(0, 2) };
    return (
        <Box height={520}>
            <div data-page="session" style={{ position: 'absolute', insetBlockStart: 0, insetInlineEnd: 0 }}><VisuallyHidden>Session page</VisuallyHidden></div>
            <ClosableSidebar
                groups={groups('tutor')}
                account={TUTOR}
                storageKey={null}
                tabs={tabs}
                activeId={inner ? stage : sessionId}
                onSelect={(id) => { if (inner) setStage(id); args.onSelect?.(id); }}
                onSelectTab={(tab) => { setSessionId(tab.id); setInner(true); }}
                inner={inner ? {
                    areaLabel: 'Sessions',
                    rows: STAGES,
                    switcher: { label: 'Session', value: sessionId, options: SESSION_OPTIONS, onChange: (id) => { setSessionId(id); setStage('stage-prep'); } },
                } : undefined}
                onBack={() => { setInner(false); args.onBack?.(); }}
            />
        </Box>
    );
};

/** A multi-step task swaps in its steps; Back leaves it as one open row under Home, with its progress. */
const InnerTask = ({ startInner = true, ...args }) => {
    const [inner, setInner] = useState(startInner);
    const [step, setStep] = useState('step-availability');
    return (
        <Box height={520}>
            <ClosableSidebar
                groups={groups('tutor')}
                account={TUTOR}
                storageKey={null}
                tabs={{ home: [{ id: 'task-onboarding', label: 'Finish your profile', progress: '2 of 3' }] }}
                activeId={inner ? step : 'task-onboarding'}
                onSelect={(id) => { if (inner) setStep(id); }}
                onSelectTab={() => setInner(true)}
                inner={inner ? { areaLabel: 'Home', rows: TASK_STEPS, label: 'Steps' } : undefined}
                onBack={() => { setInner(false); args.onBack?.(); }}
            />
        </Box>
    );
};

const innerNav = (canvasElement) => within(canvasElement).getByRole('navigation', { name: 'Main' });
const swapBlock = (canvasElement) => canvasElement.querySelector('.plus-container-sidebar__swap');
const backButton = (canvasElement) => within(innerNav(canvasElement)).getByRole('button', { name: 'Sessions' });
const stageRows = (canvasElement) => within(innerNav(canvasElement)).getByRole('list', { name: 'Sessions steps' }).querySelectorAll('.plus-container-sidebar__row');
const settled = (canvasElement) => waitFor(() => expect(canvasElement.querySelector('.plus-container-sidebar__swap[data-swapping]')).toBeNull(), { timeout: 3000 });

/** Presses something and samples the swapping block on every frame until the swap settles. */
const sampleSwap = async (canvasElement, press, ready) => {
    const samples = [];
    let running = true;
    const read = () => {
        const el = swapBlock(canvasElement);
        if (el) {
            const style = getComputedStyle(el);
            const matrix = style.transform === 'none' ? null : new DOMMatrix(style.transform);
            samples.push({ x: matrix ? matrix.m41 : 0, opacity: Number(style.opacity), motion: el.dataset.swapMotion, from: el.dataset.swapFrom });
        }
        if (running) requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
    await press();
    await waitFor(ready);
    await settled(canvasElement);
    running = false;
    return samples.filter((sample) => sample.motion);
};

/** The inner sidebar: Back with the area name centered, the context dropdown, then text-only rows on the grid. */
export const InnerSidebar = {
    render: (args) => <InnerSession {...args} />,
    play: async ({ canvasElement }) => {
        const back = backButton(canvasElement);
        await expect(px(getComputedStyle(back).height), 'Back is 32 high').toBeCloseTo(tokenLength(canvasElement, '--control-md'), 0);
        await expect(px(getComputedStyle(back).width), 'Back is full width, x 12 to 228').toBeCloseTo(216, 0);
        await expect(getComputedStyle(back).backgroundColor, 'Back has no fill at rest').toBe('rgba(0, 0, 0, 0)');
        const label = back.querySelector('.plus-btn-text');
        await expect(centerX(canvasElement, label), 'the area name is centered').toBeCloseTo(120, 0);
        await expect(back.querySelector('.plus-btn-visual--before'), 'the back arrow sits at the start').not.toBeNull();
        await expect(centerX(canvasElement, back.querySelector('.plus-btn-visual--before')), 'the arrow on the icon column').toBeCloseTo(32, 0);
        const switcher = within(innerNav(canvasElement)).getByRole('button', { name: /Session: 4:00 PM/ });
        await expect(px(getComputedStyle(switcher).width), 'the dropdown is full width').toBeCloseTo(216, 0);
        const rows = [...stageRows(canvasElement)];
        await expect(rows.map((row) => row.textContent)).toEqual(['Prep', 'Session', 'Reflect', 'Feedback']);
        for (const row of rows) {
            await expect(row.querySelector('.plus-container-sidebar__slot'), 'rows are text only').toBeNull();
            await expect(px(getComputedStyle(row).height)).toBeCloseTo(tokenLength(canvasElement, '--control-md'), 0);
            await expect(leftX(canvasElement, row.querySelector('.plus-container-sidebar__label')), 'the label starts on x 20').toBeCloseTo(20, 0);
            await expect(px(getComputedStyle(row).borderTopLeftRadius), 'rows round 8').toBeCloseTo(8, 0);
        }
        await expect(rows[0], 'the current stage is selected').toHaveAttribute('aria-current', 'page');
        await expect(selectedRows(canvasElement)).toHaveLength(1);
        for (const [row, name] of [[back, 'Back'], [switcher, 'the context dropdown']]) {
            row.focus({ focusVisible: true });
            await expectWholeRing(canvasElement, row, name, { offset: -2, radius: 8 });
            row.blur();
        }
    },
};

/** The inner sidebar draws no account row or divider; Back brings the row back, and focus lands on the open row as before. */
export const InnerNoAccountRow = {
    render: (args) => <InnerSession {...args} />,
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.plus-sidebar-account'), 'no account row in the inner sidebar').toBeNull();
        await expect(within(canvasElement).queryByRole('button', { name: /account menu/ }), 'no account menu').toBeNull();
        await expect(within(canvasElement).queryByRole('button', { name: /^Inbox/ }), 'no Inbox bell').toBeNull();
        await userEvent.click(backButton(canvasElement));
        await waitFor(() => expect(canvasElement.querySelector('.plus-sidebar-account'), 'Back restores the account row').not.toBeNull());
        await expect(within(canvasElement).getByRole('button', { name: /account menu/ })).toBeVisible();
        await settled(canvasElement);
        await expect(selectedRows(canvasElement)[0], 'focus returns to the open row').toHaveFocus();
    },
};

/** Rows round 8: a 32 row, height over 4, `--frame-sidebar-row-radius` on `--radius-control-md`. */
export const RowsRoundEight = {
    play: async ({ canvasElement }) => {
        await expect(tokenLength(canvasElement, '--frame-sidebar-row-radius')).toBeCloseTo(8, 0);
        await expect(tokenLength(canvasElement, '--frame-sidebar-row-radius')).toBeCloseTo(tokenLength(canvasElement, '--radius-control-md'), 0);
        await expect(px(getComputedStyle(rowNamed(canvasElement, 'Sessions')).borderTopLeftRadius)).toBeCloseTo(8, 0);
    },
};

/** Swap in and back: Back shows the main Sidebar and the page stays put; the session sits as one open row, selected. */
export const InnerSwapInAndBack = {
    render: (args) => <InnerSession startInner={false} {...args} />,
    args: { onBack: fn() },
    play: async ({ canvasElement, args }) => {
        await expect(within(innerNav(canvasElement)).queryByRole('button', { name: 'Sessions' }), 'the main Sidebar shows first').toBeInTheDocument();
        const page = canvasElement.querySelector('[data-page="session"]');
        const stillPage = () => {
            const look = getComputedStyle(page);
            return { transform: look.transform, transition: look.transitionDuration, opacity: look.opacity };
        };
        const before = stillPage();
        await expect(page, 'the page is on screen').toBeVisible();
        await expect(before.transform, 'the page has no transform at rest').toBe('none');
        await userEvent.click(tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/));
        await expect(stillPage(), 'the page does not animate as the swap starts').toEqual(before);
        await waitFor(() => expect(backButton(canvasElement)).toBeVisible());
        await expect(stillPage().transform, 'the page does not move during the swap').toBe('none');
        await settled(canvasElement);
        await expect(within(canvasElement).queryByRole('list', { name: 'Open Sessions' }), 'the main content has left').toBeNull();
        await expect(backButton(canvasElement), 'focus lands on Back').toHaveFocus();
        await userEvent.click(backButton(canvasElement));
        await expect(args.onBack).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(within(canvasElement).getByRole('list', { name: 'Open Sessions' })).toBeVisible());
        await settled(canvasElement);
        const open = within(canvasElement).getByRole('list', { name: 'Open Sessions' });
        const items = open.querySelectorAll(':scope > li');
        await expect([...items].map((li) => li.classList.contains('plus-container-sidebar__tab--last')), 'the thread comes back, ending at the last open row').toEqual([false, true]);
        await expect(selectedRows(canvasElement), 'one selected row: the session left open').toHaveLength(1);
        await expect(selectedRows(canvasElement)[0].textContent).toMatch(/4:00 PM · Ms. Ortiz/);
        await expect(canvasElement.querySelector('[data-page="session"]'), 'the page stays put').not.toBeNull();
        await expect(selectedRows(canvasElement)[0], 'focus returns to the open row').toHaveFocus();
    },
};

/** A task keeps its progress on its open row under Home. */
export const InnerTaskOpenRow = {
    render: (args) => <InnerTask {...args} />,
    play: async ({ canvasElement }) => {
        const list = within(innerNav(canvasElement)).getByRole('list', { name: 'Steps' });
        await expect([...list.querySelectorAll('.plus-container-sidebar__row')].map((row) => row.textContent)).toEqual(['Your profile', 'Availability', 'Agreements']);
        await userEvent.click(within(innerNav(canvasElement)).getByRole('button', { name: 'Home' }));
        await waitFor(() => expect(within(canvasElement).getByRole('list', { name: 'Open Home' })).toBeVisible());
        await settled(canvasElement);
        const row = within(within(canvasElement).getByRole('list', { name: 'Open Home' })).getByRole('button', { name: /^Finish your profile/ });
        await expect(row).toHaveAttribute('aria-current', 'page');
        // At rest: with keyboard focus Close takes the count's place.
        row.blur();
        await expect(within(row).getByText('2 of 3')).toBeVisible();
    },
};

/** The student's page beside the Sidebar; the selected row follows the reader. */
const StudentPage = () => {
    const [active, setActive] = useState('t-st1');
    return (
        <div style={{ display: 'flex' }}>
            <Box height={520}>
                <ClosableSidebar
                    groups={groups('tutor')}
                    account={TUTOR}
                    storageKey={null}
                    tabs={{ students: STUDENT_TABS.slice(0, 1) }}
                    activeId={active}
                    onSelect={setActive}
                    onSelectTab={(tab) => setActive(tab.id)}
                />
            </Box>
            <div data-page="student" style={{ padding: 'var(--page-pad)' }}>
                <Breadcrumb items={[{ text: 'Students', href: '#students' }]} />
            </div>
        </div>
    );
};

/** A student has no stages, so the Sidebar stays the main one: the student sits as an open row under Students and the page's Breadcrumb names where they are. */
export const StudentBreadcrumb = {
    render: () => <StudentPage />,
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.plus-container-sidebar__inner'), 'no inner sidebar: Back never shows').toBeNull();
        await expect(within(nav(canvasElement)).getByRole('list', { name: 'Open Students' }), 'the main Sidebar lists the open student').toBeVisible();
        await expect(selectedRows(canvasElement), 'one selected row: the student').toHaveLength(1);
        await expect(selectedRows(canvasElement)[0].textContent).toMatch(/Maya R\./);
        const crumbs = within(canvasElement).getByRole('navigation', { name: 'breadcrumb' });
        await expect(within(crumbs).getByRole('link', { name: 'Students' })).toHaveAttribute('href', '#students');
        await expect(within(crumbs).queryByText('Maya R.'), 'the trail lists parents only: the student is the page, not a crumb').toBeNull();
    },
};

/** A task's steps: done ones tick and stay pressable; steps past the answers take the disabled color, explain why, and do nothing. */
export const InnerStepsDoneAndOff = {
    render: () => {
        const [step, setStep] = useState('step-availability');
        const [inner, setInner] = useState(true);
        const order = TASK_STEPS.map((row) => row.id);
        const at = order.indexOf(step);
        const rows = TASK_STEPS.map((row, i) => ({
            ...row,
            done: i < at,
            disabled: i > at,
            disabledText: 'Finish the earlier steps first.',
        }));
        return (
            <Box height={520}>
                <ClosableSidebar
                    groups={groups('tutor')}
                    account={TUTOR}
                    storageKey={null}
                    tabs={{ home: [{ id: 'task-onboarding', label: 'Finish your profile' }] }}
                    activeId={inner ? step : 'task-onboarding'}
                    onSelect={(id) => { if (inner) setStep(id); }}
                    onSelectTab={() => setInner(true)}
                    inner={inner ? { areaLabel: 'Home', rows, label: 'Steps' } : undefined}
                    onBack={() => setInner(false)}
                />
            </Box>
        );
    },
    play: async ({ canvasElement }) => {
        const list = within(innerNav(canvasElement)).getByRole('list', { name: 'Steps' });
        const rowOf = (name) => within(list).getByRole('button', { name: new RegExp(`^${name}`) });
        await expect(within(rowOf('Your profile')).getByText('Done'), 'a done step ticks').toBeInTheDocument();
        await expect(rowOf('Your profile'), 'and stays pressable').not.toHaveAttribute('aria-disabled');
        await expect(rowOf('Availability'), 'the current step is marked').toHaveAttribute('aria-current', 'page');
        await expect(rowOf('Agreements'), 'a step past the answers is off').toHaveAttribute('aria-disabled', 'true');
        const colorOf = (token) => {
            const probe = canvasElement.ownerDocument.createElement('span');
            probe.style.color = `var(${token})`;
            canvasElement.append(probe);
            const { color } = getComputedStyle(probe);
            probe.remove();
            return color;
        };
        await expect(getComputedStyle(rowOf('Agreements')).color, 'in the disabled text color, unlike an open row').toBe(colorOf('--ds-text-disabled'));
        rowOf('Availability').focus();
        await userEvent.tab();
        await expect(rowOf('Agreements'), 'an off step stays in the tab order').toHaveFocus();
        await expect(await within(document.body).findByText('Finish the earlier steps first.'), 'and says why on focus').toBeInTheDocument();
        await userEvent.click(rowOf('Agreements'));
        await expect(rowOf('Availability'), 'pressing an off step does nothing').toHaveAttribute('aria-current', 'page');
        await userEvent.click(rowOf('Your profile'));
        await expect(rowOf('Your profile'), 'a done step goes back').toHaveAttribute('aria-current', 'page');
        await expect(rowOf('Availability'), 'and the later one is off again').toHaveAttribute('aria-disabled', 'true');
        await expect(within(rowOf('Your profile')).queryByText('Done'), 'the current step is not ticked').toBeNull();
    },
};

/** Keyboard: Back first, then the context dropdown, then each row in order; Enter picks a row; the dropdown opens by key and picks by key. */
export const InnerKeyboard = {
    render: (args) => <InnerSession {...args} />,
    play: async ({ canvasElement }) => {
        await settled(canvasElement);
        const back = backButton(canvasElement);
        back.focus();
        await userEvent.tab();
        const trigger = within(innerNav(canvasElement)).getByRole('button', { name: /Session: / });
        await expect(trigger, 'the dropdown follows Back').toHaveFocus();
        await userEvent.tab();
        const rows = [...stageRows(canvasElement)];
        await expect(rows[0], 'then the first row').toHaveFocus();
        await userEvent.tab();
        await expect(rows[1]).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(rows[1], 'Enter picks the row').toHaveAttribute('aria-current', 'page');
        await expect(selectedRows(canvasElement)).toHaveLength(1);
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await userEvent.click(await within(document.body).findByRole('menuitem', { name: /5:30 PM · Mr. Patel/ }));
        await waitFor(() => expect(within(innerNav(canvasElement)).getByRole('button', { name: /Session: 5:30 PM/ })).toBeVisible());
        await expect(stageRows(canvasElement)[0], 'a new session starts at its first stage').toHaveAttribute('aria-current', 'page');
        back.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(within(canvasElement).getByRole('list', { name: 'Open Sessions' })).toBeVisible());
        // The swap back is still fading when the play ends; the scan reads it settled.
        await settled(canvasElement);
    },
};

/**
 * Swap motion: the new content enters as one block, sliding 12 from the end
 * going in and from the start going back on spatial.fast, fading on
 * appearance.fast, and never overshoots.
 */
export const InnerSwapMotion = {
    decorators: [(Story) => <MotionPreferenceContext.Provider value={false}><Story /></MotionPreferenceContext.Provider>],
    render: (args) => <InnerSession startInner={false} {...args} />,
    play: async ({ canvasElement }) => {
        const into = await sampleSwap(
            canvasElement,
            () => userEvent.click(tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/)),
            () => expect(backButton(canvasElement)).toBeVisible(),
        );
        await expect(into.length, 'the swap was sampled').toBeGreaterThan(0);
        await expect(new Set(into.map((s) => s.motion)), 'slide and fade').toEqual(new Set(['slide-fade']));
        await expect(new Set(into.map((s) => s.from))).toEqual(new Set(['end']));
        const travelIn = into.map((s) => s.x);
        await expect(Math.max(...travelIn), 'it slides').toBeGreaterThan(0);
        await expect(Math.max(...travelIn), 'by 12 at most, from the end').toBeLessThanOrEqual(tokenLength(canvasElement, '--inline-lg') + 0.01);
        await expect(Math.min(...travelIn), 'with no overshoot past rest').toBeGreaterThanOrEqual(-0.01);
        await expect(Math.min(...into.map((s) => s.opacity)), 'it fades in').toBeLessThan(1);
        await expect(Math.max(...into.map((s) => s.opacity)), 'with no overshoot').toBeLessThanOrEqual(1);
        const back = await sampleSwap(
            canvasElement,
            () => userEvent.click(backButton(canvasElement)),
            () => expect(within(canvasElement).getByRole('list', { name: 'Open Sessions' })).toBeVisible(),
        );
        await expect(new Set(back.map((s) => s.from)), 'going back it comes from the start').toEqual(new Set(['start']));
        await expect(Math.min(...back.map((s) => s.x))).toBeLessThan(0);
        await expect(Math.max(...back.map((s) => s.x)), 'with no overshoot past rest').toBeLessThanOrEqual(0.01);
        await expect(getComputedStyle(swapBlock(canvasElement)).transform, 'at rest nothing is transformed').toBe('none');
    },
};

/** Reduced motion keeps the fade only: nothing slides. */
export const InnerSwapReducedMotion = {
    render: (args) => <InnerSession startInner={false} {...args} />,
    play: async ({ canvasElement }) => {
        const into = await sampleSwap(
            canvasElement,
            () => userEvent.click(tabNamed(canvasElement, /4:00 PM · Ms. Ortiz/)),
            () => expect(backButton(canvasElement)).toBeVisible(),
        );
        await expect(into.length).toBeGreaterThan(0);
        await expect(new Set(into.map((s) => s.motion))).toEqual(new Set(['fade']));
        await expect(into.every((s) => s.x === 0), 'no frame is translated').toBe(true);
        await expect(Math.min(...into.map((s) => s.opacity)), 'it still fades').toBeLessThan(1);
    },
};

/* ------------------------------------------------------------- docs */

/** The playground: a live Sidebar whose view, open tabs and counts follow the table. */
export const Interactive = {
    args: { view: 'supervisor', tabSet: 'few', activeId: 'sessions', modulesLeft: 0, lessonsLeft: 0 },
};

/* ------------------------------------------------------------- color modes */

/** Light: every part on its light token. */
export const Light = {
    globals: { plusColorMode: 'light' },
    play: async ({ canvasElement }) => {
        const row = rowNamed(canvasElement, 'Sessions');
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    },
};

/** Dark: the same roles, their dark values. */
export const Dark = {
    globals: { plusColorMode: 'dark' },
    play: async ({ canvasElement }) => {
        const row = rowNamed(canvasElement, 'Sessions');
        await expect(getComputedStyle(row).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await expect(document.documentElement.getAttribute('data-color-mode')).toBe('dark');
    },
};
