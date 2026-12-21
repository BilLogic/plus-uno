import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { FilterButton } from '../../buttons/FilterButton/FilterButton';
import { expectMenuFade } from '@/storybook-docs/lib/overlay-motion-plays';
import PopupSelect, { POPUP_SELECT_PLACEMENTS, POPUP_SELECT_SPACINGS } from './PopupSelect';
import { LONG_SCHOOL, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '../../_internal/overflowPlays';

const STATUSES = ['Upcoming', 'Completed', 'Canceled'];

const SESSIONS = [
    { name: 'Lincoln Middle with Maya', status: 'Upcoming' },
    { name: 'Roosevelt K-8 with Leo', status: 'Upcoming' },
    { name: 'Reading with Ava', status: 'Completed' },
    { name: 'North High with Sam', status: 'Canceled' },
];

const SITES = [
    'Lincoln Middle', 'Lincoln High', 'Roosevelt K-8', 'Riverside Academy', 'Jefferson Elementary', 'Washington Middle',
    'North High', 'South High', 'Oakwood', 'Eastside',
];

const pad = { padding: 'var(--popup-clip-reach)', minHeight: '448px' /* token gap: 448px */ };
const bar = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--inline-md)' };

/** The open menu, found in the document it portals to. */
// Opened by a person it takes focus; rendered open (`defaultOpen`) it leaves focus alone.
const openMenu = async (canvasElement, { takesFocus = true } = {}) => {
    const doc = canvasElement.ownerDocument;
    await waitFor(() => expect(doc.querySelector('.plus-popup-select')).not.toBeNull());
    const menu = doc.querySelector('.plus-popup-select');
    if (takesFocus) await waitFor(() => expect(menu.contains(doc.activeElement)).toBe(true));
    return menu;
};

const menuClosed = (canvasElement) => waitFor(
    () => expect(canvasElement.ownerDocument.querySelector('.plus-popup-select')).toBeNull(),
);

export default {
    title: 'Components/Forms and inputs/Popup select',
    component: PopupSelect,
    tags: ['!dev', '!autodocs', 'new'],
    parameters: {
        docs: { toc: { title: 'On this page' } },
    },
    argTypes: {
        label: { control: 'text', table: { category: 'Content' } },
        options: { control: 'object', table: { category: 'Content' } },
        searchPlaceholder: { control: 'text', table: { category: 'Content' } },
        placement: { control: 'inline-radio', options: POPUP_SELECT_PLACEMENTS, table: { category: 'Layout' } },
        spacing: { control: 'inline-radio', options: POPUP_SELECT_SPACINGS, table: { category: 'Design' } },
        isSearchable: { control: 'boolean', table: { category: 'Behavior' } },
        trigger: { table: { disable: true } },
        value: { table: { disable: true } },
        onValueChange: { table: { disable: true } },
        onChange: { table: { disable: true } },
        onOpenChange: { table: { disable: true } },
    },
    args: {
        label: 'Status',
        options: STATUSES,
        placement: 'bottom-start',
        spacing: 'default',
        isSearchable: false,
    },
};

/**
 * The view switch under page tabs: the labeled trigger, a short list, and
 * the content under it swapped in place on a pick.
 */
const ViewSwitch = () => {
    const [status, setStatus] = useState('Upcoming');
    const shown = SESSIONS.filter((session) => session.status === status);
    return (
        <div style={pad}>
            <PopupSelect
                label="Status"
                options={STATUSES}
                value={status}
                onValueChange={setStatus}
                placement="bottom-start"
                isSearchable={false}
            />
            <ul id="popup-select-sessions" aria-live="polite">
                {shown.map((session) => <li key={session.name}>{session.name}</li>)}
            </ul>
        </div>
    );
};

export const Overview = {
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.popupSelect } } },
    render: () => <ViewSwitch />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const trigger = canvas.getByRole('button', { name: 'Status: Upcoming' });
        await expect(trigger.querySelector('.fa-angle-down')).not.toBeNull();
        await expect(canvas.getAllByRole('listitem')).toHaveLength(2);

        await userEvent.click(trigger);
        const menu = await openMenu(canvasElement);
        const list = within(menu).getByRole('listbox', { name: 'Status' });
        const upcoming = within(list).getByRole('option', { name: 'Upcoming' });
        await expect(upcoming).toHaveAttribute('aria-selected', 'true');
        await expect(upcoming.querySelector('.plus-option-row-check--radio.is-checked')).not.toBeNull();
        await expect(upcoming.querySelector('.plus-option-row-selected-mark')).toBeNull();

        await userEvent.click(within(list).getByRole('option', { name: 'Completed' }));
        await menuClosed(canvasElement);
        const picked = canvas.getByRole('button', { name: 'Status: Completed' });
        await expect(canvas.getAllByRole('listitem')).toHaveLength(1);
        await expect(canvas.getByText('Reading with Ava')).toBeInTheDocument();
        await waitFor(() => expect(picked).toHaveFocus());
    },
};

/** It opens and closes with a plain fade on appearance.fast: no clip, scale or travel. */
export const OpensWithAFade = {
    render: () => <ViewSwitch />,
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Status: Upcoming' }));
        const menu = await openMenu(canvasElement);
        await expectMenuFade(menu, 'enter');
        await userEvent.keyboard('{Escape}');
        await expectMenuFade(menu, 'exit');
        await menuClosed(canvasElement);
    },
};

/** Arrow keys walk the list, Enter picks and closes, Escape closes and keeps the value. */
export const Keyboard = {
    render: () => <ViewSwitch />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        canvas.getByRole('button', { name: 'Status: Upcoming' }).focus();
        await userEvent.keyboard('{Enter}');
        await openMenu(canvasElement);
        await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
        await menuClosed(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Status: Canceled' })).toBeInTheDocument();

        await userEvent.keyboard('{Enter}');
        await openMenu(canvasElement);
        await userEvent.keyboard('{ArrowUp}{Escape}');
        await menuClosed(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Status: Canceled' })).toHaveFocus();
    },
};

/**
 * A filter in a Section header, with a trigger of its own. A trigger at
 * the start of the bar opens `bottom-start`; one at the end opens `bottom-end`.
 */
export const Placement = {
    render: () => {
        const Bar = () => {
            const [site, setSite] = useState(null);
            const [sort, setSort] = useState('Newest');
            return (
                <div style={pad}>
                    <div style={bar}>
                        <PopupSelect
                            label="Site"
                            options={SITES}
                            value={site}
                            onValueChange={setSite}
                            placement="bottom-start"
                            defaultOpen
                            id="popup-select-start"
                            trigger={<FilterButton text="Site" trailingMetric={site ? 1 : undefined} />}
                        />
                        <PopupSelect
                            label="Sort"
                            options={['Newest', 'Oldest', 'Name']}
                            value={sort}
                            onValueChange={setSort}
                            placement="bottom-end"
                            isSearchable={false}
                        />
                    </div>
                </div>
            );
        };
        return <Bar />;
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const start = canvas.getByRole('button', { name: 'Site' });
        const menu = await openMenu(canvasElement, { takesFocus: false });
        await expect(menu.contains(menu.ownerDocument.activeElement), 'open on load leaves focus alone').toBe(false);
        const startBox = start.getBoundingClientRect();
        const menuBox = menu.getBoundingClientRect();
        await expect(menuBox.left, 'start edge meets the trigger').toBeCloseTo(startBox.left, 0);
        await expect(menuBox.top - startBox.bottom, 'offset 4').toBeCloseTo(tokenLength(canvasElement, '--popup-offset'), 0);
        await expect(menuBox.width, 'at least the trigger').toBeGreaterThanOrEqual(startBox.width);
        await expect(menuBox.width, 'never under 160').toBeGreaterThanOrEqual(tokenLength(canvasElement, '--popup-min-width'));
        await userEvent.keyboard('{Escape}');
        await menuClosed(canvasElement);

        const end = canvas.getByRole('button', { name: 'Sort: Newest' });
        await userEvent.click(end);
        const endMenu = await openMenu(canvasElement);
        await expect(endMenu.getBoundingClientRect().right, 'end edge meets the trigger')
            .toBeCloseTo(end.getBoundingClientRect().right, 0);
        await userEvent.keyboard('{Escape}');
        await menuClosed(canvasElement);
    },
};

/** A long list keeps its search: typing filters the rows, and Enter picks the first match. */
export const Searchable = {
    render: () => {
        const Demo = () => {
            const [site, setSite] = useState(null);
            return (
                <div style={{ ...pad, minHeight: '768px' /* token gap: 768px */ }}>
                    <PopupSelect
                        label="Site"
                        options={SITES}
                        value={site}
                        onValueChange={setSite}
                    />
                </div>
            );
        };
        return <Demo />;
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const { defaultView: view } = canvasElement.ownerDocument;
        const scrolled = view.scrollY;
        await userEvent.click(canvas.getByRole('button', { name: 'Site' }));
        const menu = await openMenu(canvasElement);
        const search = within(menu).getByRole('combobox', { name: 'Search site' });
        await expect(search).toHaveFocus();
        // Opening never moves the page.
        await expect(view.scrollY).toBe(scrolled);
        await userEvent.type(search, 'lin');
        await waitFor(() => expect(within(menu).getAllByRole('option')).toHaveLength(2));
        await userEvent.keyboard('{Enter}');
        await menuClosed(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Site: Lincoln Middle' })).toBeInTheDocument();
    },
};

/** Compact draws a 24 trigger and 32 rows, for a dense bar. */
export const Spacing = {
    parameters: {
        redline: {
            gallery: true,
            accept: [
                {
                    rule: 'center-line',
                    selector: '#storybook-root > div',
                    label: 'Status: Upcoming | Status: Upcoming',
                    reason: 'The story lines up two control heights at the top to compare them.',
                },
            ],
        },
    },
    render: () => (
        <div style={{ ...pad, display: 'flex', gap: 'var(--inline-md)', alignItems: 'flex-start' }}>
            <PopupSelect label="Status" options={STATUSES} defaultValue="Upcoming" isSearchable={false} placement="bottom-start" />
            <PopupSelect label="Status" options={STATUSES} defaultValue="Upcoming" isSearchable={false} placement="bottom-start" spacing="compact" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [regular, compact] = within(canvasElement).getAllByRole('button', { name: 'Status: Upcoming' });
        await expect(regular.getBoundingClientRect().height).toBe(tokenLength(canvasElement, '--control-md'));
        await expect(compact.getBoundingClientRect().height).toBe(tokenLength(canvasElement, '--control-sm'));
    },
};

export const Interactive = {
    render: (args) => {
        const Demo = () => {
            const [picked, setPicked] = useState(args.options?.[0]);
            return (
                <div style={pad}>
                    <PopupSelect {...args} value={picked} onValueChange={setPicked} />
                </div>
            );
        };
        return <Demo />;
    },
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.popupSelect } } },
};

/** Truncate: a chosen value longer than the trigger ends in an ellipsis, and the full text opens in a Tooltip while the trigger is focused. */
export const Overflow = {
    render: () => (
        // Padded so the trigger is not at the screen's corner, where the play's pointer goes when it leaves.
        <div style={{ width: '220px' /* demo frame */, padding: 'var(--pad-x-lg)' }}>
            <PopupSelect label="School" options={[LONG_SCHOOL, 'Lincoln Middle']} defaultValue={LONG_SCHOOL} isSearchable={false} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const trigger = within(canvasElement).getByRole('button');
        const clipped = await expectNoSilentClip(canvasElement);
        await expect(clipped.length, 'the long value is clipped, so the rule is exercised').toBeGreaterThan(0);
        await expectInsideWell(trigger, canvasElement.firstElementChild);
        await expect(trigger).toHaveTextContent(LONG_SCHOOL);
        await expectFullTextReachable(canvasElement, trigger, LONG_SCHOOL);
    },
};
