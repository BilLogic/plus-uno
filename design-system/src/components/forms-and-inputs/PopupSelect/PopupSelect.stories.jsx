import React, { useRef, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button, InlineEdit, Modal, PanelContainer, PanelOverlay, Popup } from '@/components';
import { expectWholeRing, ringBox } from '@/storybook-docs/lib/focus-ring.js';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { FilterButton } from '../../buttons/FilterButton/FilterButton';
import { expectMenuFade } from '@/storybook-docs/lib/overlay-motion-plays';
import { pressKey } from '@/storybook-docs/lib/test-viewport.js';
import PopupSelect, { POPUP_SELECT_PLACEMENTS, POPUP_SELECT_SPACINGS } from './PopupSelect';
import { LONG_SCHOOL, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '../../_internal/overflowPlays';
import { groupArgTypes } from '@/lib/propGroups.js';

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
    argTypes: groupArgTypes(PopupSelect, {
        label: { control: 'text', table: { category: 'Content' } },
        options: { control: 'object', table: { category: 'Content' } },
        searchPlaceholder: { control: 'text', table: { category: 'Content' } },
        placement: { control: 'inline-radio', options: POPUP_SELECT_PLACEMENTS, table: { category: 'Layout' } },
        spacing: { control: 'inline-radio', options: POPUP_SELECT_SPACINGS, table: { category: 'Design' } },
        isSearchable: { control: 'boolean', table: { category: 'Behavior' } },
        trigger: { table: { disable: true } },
        value: { table: { disable: true } },
        onValueChange: { table: { disable: true } },
        onOpenChange: { table: { disable: true } },
    }),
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
        canvas.getByRole('button', { name: 'Status: Upcoming' }).focus({ focusVisible: true });
        await userEvent.keyboard('{Enter}');
        const menu = await openMenu(canvasElement);
        const list = within(menu).getByRole('listbox', { name: 'Status' });
        await expectWholeRing(canvasElement, list, 'the list', { radius: 8 });
        const ring = ringBox(list);
        const popup = menu.getBoundingClientRect();
        await expect(ring.left, 'the ring stays inside the popup').toBeGreaterThanOrEqual(popup.left);
        await expect(ring.bottom, 'the ring stays inside the popup').toBeLessThanOrEqual(popup.bottom);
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

/* ---------------------------------------------------------- opens anywhere */

const Site = ({ value, onValueChange }) => {
    const [own, setOwn] = useState('Oakwood');
    return <PopupSelect label="Site" options={SITES} value={value ?? own} onValueChange={onValueChange ?? setOwn} />;
};

const InAPopup = () => (
    <Popup trigger={<Button text="Session details" />} label="Session details" placement="bottom-start">
        <Site />
    </Popup>
);

/**
 * Opens the list from inside `host`, then closes it in each way a person can. The list opens over what
 * holds it, one close closes one thing, and focus is on the trigger the moment the list starts to go.
 */
const opensOver = async (host, { byEscape = true } = {}) => {
    const { ownerDocument: doc } = host;
    const isOpen = () => expect(host.isConnected && !host.closest('[inert]') && host.checkVisibility(), 'what holds it stays open').toBe(true);
    const open = async (name) => {
        const trigger = within(host).getByRole('button', { name });
        await userEvent.click(trigger);
        await waitFor(() => expect(within(doc.body).getByRole('combobox', { name: 'Search site' })).toHaveFocus());
        isOpen();
        return trigger;
    };
    const closed = async (trigger) => {
        await expect(trigger, 'focus is back before the list has faded').toHaveFocus();
        await waitFor(() => expect(doc.querySelector('.plus-popup-select')).toBeNull());
        isOpen();
        await expect(trigger).toHaveFocus();
    };

    // By keyboard: search, and take the first match.
    let trigger = await open('Site: Oakwood');
    await userEvent.keyboard('east{Enter}');
    await expect(trigger).toHaveAccessibleName('Site: Eastside');
    await closed(trigger);

    // By pointer: a row.
    trigger = await open('Site: Eastside');
    await userEvent.click(within(doc.body).getByRole('option', { name: 'Lincoln High' }));
    await expect(trigger).toHaveAccessibleName('Site: Lincoln High');
    await closed(trigger);

    // Escape closes the list alone.
    if (!byEscape) return;
    trigger = await open('Site: Lincoln High');
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveAccessibleName('Site: Lincoln High');
    await closed(trigger);
};

/** With search, the list opens over a Popup that holds it, and closing it leaves the Popup open. */
export const InsideAPopup = {
    render: () => <div style={pad}><InAPopup /></div>,
    play: async ({ canvasElement }) => {
        const opener = within(canvasElement).getByRole('button', { name: 'Session details' });
        await userEvent.click(opener);
        const host = await within(canvasElement.ownerDocument.body).findByRole('dialog', { name: 'Session details' });
        await opensOver(host);
        // The next Escape is the Popup's.
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(host.isConnected).toBe(false));
        await expect(opener).toHaveFocus();
    },
};

/** The same in a Popup inside a Modal: three layers, and one close at a time. */
export const InsideAPopupInAModal = {
    render: () => {
        const Demo = () => {
            const [isOpen, setIsOpen] = useState(false);
            return (
                <>
                    <Button text="Edit session" onClick={() => setIsOpen(true)} />
                    <Modal title="Edit session" open={isOpen} onOpenChange={setIsOpen} primaryButton={{ text: 'Save', onClick: () => setIsOpen(false) }}>
                        <InAPopup />
                    </Modal>
                </>
            );
        };
        return <Demo />;
    },
    play: async ({ canvasElement }) => {
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Edit session' }));
        const modal = await body.findByRole('dialog', { name: 'Edit session' });
        await userEvent.click(within(modal).getByRole('button', { name: 'Session details' }));
        const host = await body.findByRole('dialog', { name: 'Session details' });
        await opensOver(host);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(host.isConnected).toBe(false));
        await expect(modal).toBeVisible();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(modal.isConnected).toBe(false));
    },
};

/** The same in a Panel over the page. */
export const InsideAPanel = {
    render: () => {
        const Demo = () => {
            const [isOpen, setIsOpen] = useState(false);
            const opener = useRef(null);
            return (
                <div style={{ ...pad, position: 'relative' }}>
                    <Button ref={opener} text="Open filters" onClick={() => setIsOpen(true)} />
                    <PanelOverlay open={isOpen} onOpenChange={setIsOpen} placement="end" label="Filters" triggerRef={opener}>
                        <PanelContainer><div style={{ padding: 'var(--pad-x-lg)' }}><Site /></div></PanelContainer>
                    </PanelOverlay>
                </div>
            );
        };
        return <Demo />;
    },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Open filters' }));
        const host = await within(canvasElement.ownerDocument.body).findByRole('complementary', { name: 'Filters' });
        await waitFor(() => expect(host).toBeVisible());
        await opensOver(host);
    },
};

/** The same in an inline edit: the edit goes on while the list is open, and is saved once, on Confirm. */
export const InsideAnInlineEdit = {
    args: { onConfirm: fn() },
    render: ({ onConfirm }) => {
        const Demo = () => {
            const [site, setSite] = useState('Oakwood');
            return (
                <div style={pad}>
                    <InlineEdit
                        label="Where"
                        defaultValue={site}
                        readView={() => site}
                        onConfirm={(next) => { onConfirm(next); setSite(next); }}
                        editView={({ value, onChange }) => <Site value={value} onValueChange={onChange} />}
                    />
                    <Button text="Next field" />
                </div>
            );
        };
        return <Demo />;
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Where Oakwood' }));
        await expect(canvas.getByRole('button', { name: 'Site: Oakwood' }), 'the edit starts on its control').toHaveFocus();
        // What Escape does there is the inline edit's own test.
        await opensOver(canvasElement.querySelector('.plus-inline-edit'), { byEscape: false });
        await expect(args.onConfirm).not.toHaveBeenCalled();
        await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));
        const read = await canvas.findByRole('button', { name: 'Where Lincoln High' });
        await expect(args.onConfirm.mock.calls).toEqual([['Lincoln High']]);

        // Leaving from the open list is leaving the edit, which saves it.
        const searching = () => waitFor(() => expect(within(canvasElement.ownerDocument.body).getByRole('combobox', { name: 'Search site' })).toHaveFocus());
        await userEvent.click(read);
        await userEvent.click(canvas.getByRole('button', { name: 'Site: Lincoln High' }));
        await searching();
        await userEvent.keyboard('oak{Enter}');
        await userEvent.click(canvas.getByRole('button', { name: 'Site: Oakwood' }));
        await searching();
        await userEvent.click(canvas.getByRole('button', { name: 'Next field' }));
        await canvas.findByRole('button', { name: 'Where Oakwood' });
        await expect(args.onConfirm.mock.calls).toEqual([['Lincoln High'], ['Oakwood']]);
        await expect(canvas.getByRole('button', { name: 'Next field' })).toHaveFocus();
    },
};

/** Tab from the open list goes on from the trigger, and Shift+Tab goes back from it: one press each. */
export const TabGoesOn = {
    render: () => (
        <div style={{ ...pad, display: 'flex', gap: 'var(--inline-md)', alignItems: 'flex-start' }}>
            <Button text="Before" />
            <Site />
            <Button text="After" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const search = () => expect(within(canvasElement.ownerDocument.body).getByRole('combobox', { name: 'Search site' })).toHaveFocus();
        const trigger = canvas.getByRole('button', { name: 'Site: Oakwood' });
        // A real key: only the browser moves focus from where the close left it.
        const tab = async (key) => { if (!await pressKey(key)) await userEvent.tab({ shift: key !== 'Tab' }); };

        await userEvent.click(trigger);
        await waitFor(search);
        await tab('Tab');
        await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus();
        await menuClosed(canvasElement);
        await expect(canvas.getByRole('button', { name: 'After' })).toHaveFocus();

        await userEvent.click(trigger);
        await waitFor(search);
        await tab('Shift+Tab');
        await expect(canvas.getByRole('button', { name: 'Before' })).toHaveFocus();
        await menuClosed(canvasElement);
    },
};

const STUDENTS = Array.from({ length: 1000 }, (_, i) => ({
    value: `student-${i + 1}`,
    label: `Student ${i + 1}`,
    description: i % 3 === 0 ? 'Joined this week' : undefined,
}));

/** The row the list points a screen reader at, once it is drawn. */
const activeRow = (list) => list.ownerDocument.getElementById(list.getAttribute('aria-activedescendant'));

/** Row `number` is highlighted, drawn, in view and announced with its place in the whole list. */
const expectActive = async (list, number) => {
    await waitFor(() => expect(activeRow(list)).toHaveAttribute('data-value', `student-${number}`));
    const row = activeRow(list);
    await expect(row).toHaveAttribute('aria-posinset', String(number));
    await expect(row).toHaveAttribute('aria-setsize', String(STUDENTS.length));
    await waitFor(() => {
        const view = list.getBoundingClientRect();
        const box = row.getBoundingClientRect();
        expect(box.top, 'the row starts in view').toBeGreaterThanOrEqual(view.top - 1);
        expect(box.bottom, 'the row ends in view').toBeLessThanOrEqual(view.bottom + 1);
    });
};

/** The rows on screen meet edge to edge, whatever their heights. */
const expectNoGaps = (list) => waitFor(() => {
    const view = list.getBoundingClientRect();
    const boxes = within(list).getAllByRole('option').map((row) => row.getBoundingClientRect())
        .filter((box) => box.bottom > view.top && box.top < view.bottom);
    expect(boxes[0].top, 'rows reach the top').toBeLessThanOrEqual(view.top + 1);
    expect(boxes.at(-1).bottom, 'rows reach the bottom').toBeGreaterThanOrEqual(view.bottom - 1);
    boxes.slice(1).forEach((box, i) => expect(box.top).toBeCloseTo(boxes[i].bottom, 0));
});

/** 1,000 options: only the rows in view are drawn, and the list opens at the current value. */
export const LongList = {
    render: () => (
        <div style={pad}>
            <PopupSelect label="Student" options={STUDENTS} defaultValue="student-701" isSearchable={false} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Student: Student 701' }));
        const menu = await openMenu(canvasElement);
        const list = within(menu).getByRole('listbox', { name: 'Student' });
        await expect(within(list).getAllByRole('option').length, 'only the rows near the view').toBeLessThan(50);
        await expectActive(list, 701);
        await expectNoGaps(list);

        const scroller = list.querySelector('.plus-listbox-options');
        /** Scrolled out of view, the highlighted row is still there to be read. */
        const expectActiveKept = async (number) => {
            scroller.scrollTop = 0;
            await waitFor(() => expect(list.querySelector('[data-value="student-1"]')).not.toBeNull());
            await expect(activeRow(list)).toHaveAttribute('data-value', `student-${number}`);
            await expectNoGaps(list);
        };
        await expectActiveKept(701);

        await userEvent.keyboard('{Home}');
        await expectActive(list, 1);
        // A page is 10 rows, further than the rows drawn past the edge.
        await userEvent.keyboard('{PageDown}{PageDown}{PageDown}');
        await expectActive(list, 31);
        await expectNoGaps(list);
        await userEvent.keyboard('{PageUp}');
        await expectActive(list, 21);
        await userEvent.keyboard('{End}');
        await expectActive(list, 1000);
        await userEvent.keyboard('Student 742');
        await expectActive(list, 742);

        await expectActiveKept(742);
        // The arrows go on from it.
        await userEvent.keyboard('{ArrowDown}');
        await expectActive(list, 743);
        await userEvent.keyboard('{Enter}');
        await menuClosed(canvasElement);
        await expect(within(canvasElement).getByRole('button', { name: 'Student: Student 743' })).toHaveFocus();
    },
};

const NEW_STUDENTS = Array.from({ length: 30 }, (_, i) => ({ value: `new-${i + 1}`, label: `New student ${i + 1}` }));

/** Options that arrive above the highlighted row while it is scrolled out of view: it is still the one announced. */
export const LongListGrows = {
    render: () => {
        const Demo = () => {
            const [students, setStudents] = useState(STUDENTS);
            return (
                <div style={pad} ref={(node) => { if (node) node.addStudents = () => setStudents([...NEW_STUDENTS, ...STUDENTS]); }}>
                    <PopupSelect label="Student" options={students} isSearchable={false} />
                </div>
            );
        };
        return <Demo />;
    },
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Student' }));
        const menu = await openMenu(canvasElement);
        const list = within(menu).getByRole('listbox', { name: 'Student' });
        await userEvent.keyboard('{Home}{PageDown}');
        await expectActive(list, 11);
        list.querySelector('.plus-listbox-options').scrollTop = 9000;
        await waitFor(() => expect(list.querySelector('[data-value="student-1"]')).toBeNull());
        canvasElement.querySelector('div').addStudents?.();
        await waitFor(() => expect(within(list).getAllByRole('option')[0]).toHaveAttribute('aria-setsize', '1030'));
        await expect(activeRow(list)).toHaveAttribute('data-value', 'student-11');
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() => expect(activeRow(list)).toHaveAttribute('data-value', 'student-12'));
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
