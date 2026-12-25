import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AiNoteCleanup, Button, ButtonItem, Calendar, DateTag, DropdownMenu, Modal, Popup, PromptInput, SearchField, Spotlight, SpotlightAction, SpotlightProvider, SpotlightTarget } from '@/components';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { inTestRunner, pressAt, pressKey, wheelAt, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { focused } from '@/storybook-docs/lib/focused.js';

import Cascader from './Cascader';
import DatePicker from './DatePicker';
import FilterMenu from './FilterMenu';
import PopupSelect from './PopupSelect';
import Select from './Select';
import TagInput from './TagInput';
import TreeSelect from './TreeSelect';

/**
 * The popup placement rule, held across every field-anchored popup that
 * shares it: `Select` and `TagInput` (the shared `Listbox`), `TreeSelect` and
 * `Cascader`. The `Dropdown` menu has its own placement stories beside it.
 * The short-screen stories at the end also cover `DatePicker`, `DateTag`,
 * `PopupSelect`, `FilterMenu`, `SearchField`, `DropdownMenu`, `Popup`,
 * `Spotlight` and `PromptInput`'s lists, and one story holds that a popup
 * with room draws no scrollbar.
 *
 * - **Offset:** `--popup-offset` between the field and the popup, below
 *   it or, with no room below, above it.
 * - **Alignment:** left edges line up; a popup that would run past the
 *   viewport's right edge right-aligns to the field instead, and none comes
 *   nearer than `--popup-gap-screen` to the screen's edge.
 * - **Width:** at least the field's width, growing with its content up to
 *   320px; a field wider than that keeps its own width. `Cascader`'s columns
 *   are exempt from the 320px cap.
 * - **Height:** never past the room beside what it opens from. With less room
 *   than it needs, it scrolls.
 */
export default {
    title: 'Components/Forms and inputs/Popup placement',
    tags: ['!dev', '!autodocs'],
};

/** The cap on a popup's content-driven width, from the approved rule. */
const POPUP_MAX_WIDTH = 320;

const SHORT = [
    { value: 'a', label: 'Lincoln Middle' },
    { value: 'b', label: 'North High' },
];
const LONG = [
    { value: 'a', label: 'Lincoln Middle after-school tutoring block with the long Thursday Zoom schedule' },
    { value: 'b', label: 'North High' },
];
const TREE = [
    { label: 'Middle schools across the whole Pittsburgh tutoring network', value: 'middle-schools', children: [{ label: 'Lincoln Middle', value: 'lincoln-middle' }] },
    { label: 'High schools', value: 'high-schools' },
];
const SHORT_TREE = [
    { label: 'Middle schools', value: 'middle-schools' },
    { label: 'High schools', value: 'high-schools' },
];
const CASCADE = [
    {
        label: 'Middle schools and their many tutoring blocks',
        value: 'middle-schools',
        children: [{ label: 'Lincoln Middle after-school tutoring block with the long Thursday Zoom schedule', value: 'lincoln-middle' }],
    },
    { label: 'High schools', value: 'high-schools' },
];

/* ---------------------------------------------------------------- probes */

/** The open popup surface for each component. */
const SURFACE = {
    select: '.plus-listbox--floating',
    tagInput: '.plus-listbox--floating',
    treeSelect: '.plus-tree-select-menu',
    cascader: '.plus-cascader-menu',
};

/** Open the story's one field and return its box, the popup's box and the gap token. */
const openPopup = async (canvasElement, kind) => {
    const field = canvasElement.querySelector('.plus-field');
    await userEvent.click(kind === 'tagInput' ? field.querySelector('input') : field);
    const surface = await waitFor(() => {
        const el = document.querySelector(SURFACE[kind]);
        expect(el, 'the popup is open').not.toBeNull();
        expect(el).toBeVisible();
        return el;
    });
    // Let placement settle over a frame before measuring.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return {
        field: field.getBoundingClientRect(),
        popup: surface.getBoundingClientRect(),
        gap: tokenLength(canvasElement, '--popup-offset'),
    };
};

const expectBelow = async ({ field, popup, gap }) => {
    await expect(popup.top - field.bottom, 'the gap below the field').toBeCloseTo(gap, 0);
    await expect(popup.left, 'left edges line up').toBeCloseTo(field.left, 0);
};

const expectAbove = async ({ field, popup, gap }) => {
    await expect(popup.bottom, 'the popup flipped above').toBeLessThanOrEqual(field.top);
    await expect(field.top - popup.bottom, 'the gap above the field').toBeCloseTo(gap, 0);
};

const expectRightAligned = async ({ field, popup }) => {
    await expect(popup.width, 'the popup is wider than the field').toBeGreaterThan(field.width);
    await expect(popup.right, 'right edges line up').toBeCloseTo(field.right, 0);
    await expect(popup.right, 'at least the screen gap inside the viewport')
        .toBeLessThanOrEqual(document.documentElement.clientWidth - tokenLength(document.body, '--popup-gap-screen'));
};

/* --------------------------------------------------------------- layouts */

/** A field `width` wide near the top-left of the canvas. */
const AtTop = ({ width = 200, children }) => (
    <div style={{ padding: '24px 24px 360px' }}>
        <div style={{ width }}>{children}</div>
    </div>
);

/** A field pinned to the bottom of the viewport, so there is no room below. */
const AtBottom = ({ children }) => (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'flex-end', padding: '360px 24px 0', boxSizing: 'border-box' }}>
        <div style={{ width: 200 }}>{children}</div>
    </div>
);

/**
 * A narrow field near the right edge, so a wide popup cannot fit left-aligned.
 * It sits the screen gap (8) in from the edge, the nearest a popup may come.
 */
const AtRightEdge = ({ children }) => (
    <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '24px 8px 360px' }}>
        <div style={{ width: 120 }}>{children}</div>
    </div>
);

/* --------------------------------------------------------- Select (Listbox) */

export const SelectBelow = () => <AtTop><Select label="Site" options={SHORT} /></AtTop>;
SelectBelow.play = async ({ canvasElement }) => expectBelow(await openPopup(canvasElement, 'select'));

export const SelectFlipsAbove = () => <AtBottom><Select label="Site" options={SHORT} /></AtBottom>;
SelectFlipsAbove.play = async ({ canvasElement }) => expectAbove(await openPopup(canvasElement, 'select'));

export const SelectRightAligns = () => <AtRightEdge><Select label="Site" options={LONG} /></AtRightEdge>;
SelectRightAligns.play = async ({ canvasElement }) => expectRightAligned(await openPopup(canvasElement, 'select'));

export const SelectWidthIsTheFieldsWhenContentIsShort = () => <AtTop width={240}><Select label="Site" options={SHORT} /></AtTop>;
SelectWidthIsTheFieldsWhenContentIsShort.play = async ({ canvasElement }) => {
    const { field, popup } = await openPopup(canvasElement, 'select');
    await expect(popup.width, 'as wide as the field').toBeCloseTo(field.width, 0);
};

export const SelectWidthCapsLongContent = () => <AtTop width={120}><Select label="Site" options={LONG} /></AtTop>;
SelectWidthCapsLongContent.play = async ({ canvasElement }) => {
    const { popup } = await openPopup(canvasElement, 'select');
    await expect(popup.width, 'long content stops at the cap').toBeCloseTo(POPUP_MAX_WIDTH, 0);
};

export const SelectWidthFollowsAWideField = () => <AtTop width={360}><Select label="Site" options={LONG} /></AtTop>;
SelectWidthFollowsAWideField.play = async ({ canvasElement }) => {
    const { field, popup } = await openPopup(canvasElement, 'select');
    await expect(popup.width, 'a field past the cap keeps its width').toBeCloseTo(field.width, 0);
};

/* ------------------------------------------------------- TagInput (Listbox) */

export const TagInputFlipsAbove = () => <AtBottom><TagInput label="Topics" options={SHORT} /></AtBottom>;
TagInputFlipsAbove.play = async ({ canvasElement }) => expectAbove(await openPopup(canvasElement, 'tagInput'));

export const TagInputRightAligns = () => <AtRightEdge><TagInput label="Topics" options={LONG} /></AtRightEdge>;
TagInputRightAligns.play = async ({ canvasElement }) => expectRightAligned(await openPopup(canvasElement, 'tagInput'));

/* ------------------------------------------------------------- TreeSelect */

export const TreeSelectBelow = () => <AtTop><TreeSelect aria-label="School" options={SHORT_TREE} /></AtTop>;
TreeSelectBelow.play = async ({ canvasElement }) => expectBelow(await openPopup(canvasElement, 'treeSelect'));

export const TreeSelectFlipsAbove = () => <AtBottom><TreeSelect aria-label="School" options={SHORT_TREE} /></AtBottom>;
TreeSelectFlipsAbove.play = async ({ canvasElement }) => expectAbove(await openPopup(canvasElement, 'treeSelect'));

export const TreeSelectRightAligns = () => <AtRightEdge><TreeSelect aria-label="School" options={TREE} /></AtRightEdge>;
TreeSelectRightAligns.play = async ({ canvasElement }) => expectRightAligned(await openPopup(canvasElement, 'treeSelect'));

export const TreeSelectWidthIsTheFieldsWhenContentIsShort = () => <AtTop width={240}><TreeSelect aria-label="School" options={SHORT_TREE} /></AtTop>;
TreeSelectWidthIsTheFieldsWhenContentIsShort.play = async ({ canvasElement }) => {
    const { field, popup } = await openPopup(canvasElement, 'treeSelect');
    await expect(popup.width, 'as wide as the field').toBeCloseTo(field.width, 0);
};

export const TreeSelectWidthCapsLongContent = () => <AtTop width={120}><TreeSelect aria-label="School" options={TREE} /></AtTop>;
TreeSelectWidthCapsLongContent.play = async ({ canvasElement }) => {
    const { popup } = await openPopup(canvasElement, 'treeSelect');
    await expect(popup.width, 'long content stops at the cap').toBeCloseTo(POPUP_MAX_WIDTH, 0);
};

export const TreeSelectWidthFollowsAWideField = () => <AtTop width={360}><TreeSelect aria-label="School" options={TREE} /></AtTop>;
TreeSelectWidthFollowsAWideField.play = async ({ canvasElement }) => {
    const { field, popup } = await openPopup(canvasElement, 'treeSelect');
    await expect(popup.width, 'a field past the cap keeps its width').toBeCloseTo(field.width, 0);
};

/* ---------------------------------------------------------------- Cascader */

export const CascaderBelow = () => <AtTop><Cascader aria-label="Tutoring block" options={CASCADE} /></AtTop>;
CascaderBelow.play = async ({ canvasElement }) => expectBelow(await openPopup(canvasElement, 'cascader'));

export const CascaderFlipsAbove = () => <AtBottom><Cascader aria-label="Tutoring block" options={CASCADE} /></AtBottom>;
CascaderFlipsAbove.play = async ({ canvasElement }) => expectAbove(await openPopup(canvasElement, 'cascader'));

export const CascaderRightAligns = () => <AtRightEdge><Cascader aria-label="Tutoring block" options={CASCADE} /></AtRightEdge>;
CascaderRightAligns.play = async ({ canvasElement }) => expectRightAligned(await openPopup(canvasElement, 'cascader'));

/** Columns are exempt from the cap: an opened path grows the popup past 320px. */
export const CascaderColumnsPassTheCap = () => <AtTop width={120}><Cascader aria-label="Tutoring block" options={CASCADE} /></AtTop>;
CascaderColumnsPassTheCap.play = async ({ canvasElement }) => {
    const { field } = await openPopup(canvasElement, 'cascader');
    await userEvent.click(within(canvasElement.ownerDocument.body).getByRole('option', { name: /Middle schools/ }));
    await waitFor(() => expect(canvasElement.ownerDocument.querySelectorAll('.plus-cascader-column').length, 'two columns open').toBe(2));
    const popup = canvasElement.ownerDocument.querySelector('.plus-cascader-menu').getBoundingClientRect();
    await expect(popup.width, 'at least the field').toBeGreaterThanOrEqual(field.width);
    await expect(popup.width, 'columns pass the cap').toBeGreaterThan(POPUP_MAX_WIDTH);
};

/* --------------------------------------------------------- outside press */

/** A press inside the popup keeps it open; a press outside the field and popup closes it. */
const expectOutsidePressCloses = async (canvasElement, kind, inside) => {
    await openPopup(canvasElement, kind);
    await userEvent.click(inside(within(canvasElement.ownerDocument.body)));
    await expect(document.querySelector(SURFACE[kind]), 'a press inside keeps it open').not.toBeNull();
    await userEvent.click(within(canvasElement).getByText('Outside the field'));
    await waitFor(() => expect(document.querySelector(SURFACE[kind]), 'a press outside closes it').toBeNull());
};

const WithOutside = ({ children }) => (
    <AtTop>
        {children}
        <p>Outside the field</p>
    </AtTop>
);

export const TreeSelectClosesOnAnOutsidePress = () => <WithOutside><TreeSelect aria-label="School" options={TREE} /></WithOutside>;
TreeSelectClosesOnAnOutsidePress.play = async ({ canvasElement }) => expectOutsidePressCloses(
    canvasElement,
    'treeSelect',
    (canvas) => canvas.getByRole('treeitem', { name: /Middle schools/ }).querySelector('.plus-option-row-toggle'),
);

export const CascaderClosesOnAnOutsidePress = () => <WithOutside><Cascader aria-label="Tutoring block" options={CASCADE} /></WithOutside>;
CascaderClosesOnAnOutsidePress.play = async ({ canvasElement }) => expectOutsidePressCloses(
    canvasElement,
    'cascader',
    (canvas) => canvas.getByRole('option', { name: /Middle schools/ }),
);

/* ---------------------------------------------------------- short screens */

/** 1280 by 720 at 200% zoom, 1280 by 900 at 400%, and a phone on its side. */
const ZOOMED = [640, 360];
const ZOOMED_FOUR_TIMES = [320, 225];
const PHONE = [375, 740];
const SMALL_PHONE = [320, 568];
const PHONE_ON_ITS_SIDE = [740, 375];

const MANY = Array.from({ length: 30 }, (_, index) => ({ value: `s${index + 1}`, label: `Student ${index + 1}` }));

const POPUP = '.plus-listbox--floating, .plus-popup, .plus-dropdown-menu, .plus-spotlight, .plus-prompt-skills';
const openPopups = () => [...document.querySelectorAll(POPUP)].filter((el) => el.checkVisibility() && !el.inert);
const settled = () => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });

/** How much of `el`'s height a person can see: its box, cut by everything around it that clips. */
const shownPart = (el) => {
    const box = el.getBoundingClientRect();
    let { top, bottom } = box;
    for (let around = el.parentElement; around; around = around.parentElement) {
        if (getComputedStyle(around).overflowY !== 'visible') {
            const edge = around.getBoundingClientRect();
            top = Math.max(top, edge.top);
            bottom = Math.min(bottom, edge.bottom);
        }
        if (around.matches(':popover-open')) break;
    }
    return { height: box.height, shown: Math.min(bottom, window.innerHeight) - Math.max(top, 0) };
};
const expectInView = async (el, what) => waitFor(() => {
    const { height, shown } = shownPart(el);
    expect(shown, `${what} is in view, all of it`).toBeGreaterThanOrEqual(height - 1);
});

/** Waits for `count` open popups and checks the last to open is on the screen, top to bottom. */
const expectOnScreen = async (count = 1) => {
    await waitFor(() => expect(openPopups(), 'the popup is open').toHaveLength(count));
    const popup = openPopups().at(-1);
    await waitFor(() => {
        const box = popup.getBoundingClientRect();
        expect(box.top, 'its top is on the screen').toBeGreaterThanOrEqual(0);
        expect(box.bottom, 'its bottom is on the screen').toBeLessThanOrEqual(window.innerHeight);
        expect(box.left, 'its left edge is on the screen').toBeGreaterThanOrEqual(0);
        expect(box.right, 'its right edge is on the screen').toBeLessThanOrEqual(window.innerWidth);
    });
    return popup;
};

const pressOn = async (el) => {
    const box = el.getBoundingClientRect();
    await pressAt(box.left + box.width / 2, box.top + box.height / 2);
};
/** Turns the wheel over `over` until `target` is in view, as a person keeps scrolling. */
const wheelTo = async (over, by, target, what) => {
    for (let turn = 0; turn < 10; turn += 1) {
        const { height, shown } = shownPart(target);
        if (shown >= height - 1) break;
        // Measured every turn: a popup that has just opened can still move to its place.
        const box = over.getBoundingClientRect();
        await wheelAt(box.left + box.width / 2, box.top + box.height / 2, 0, by);
        await settled();
    }
    await expectInView(target, what);
};
const highlighted = () => document.getElementById(document.activeElement.getAttribute('aria-activedescendant')) ?? document.activeElement;

/** Runs a play on a short screen. Plain Storybook can't resize its own window, so there it only draws the story. */
const onShortScreen = ([width, height], play) => async (context) => {
    if (!inTestRunner()) return;
    await withTestViewport(width, height, async () => {
        await settled();
        await play(context);
    });
};

/** A control in the middle of the screen, with about half of it above and half below. */
const InTheMiddle = ({ children }) => (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', padding: '0 24px', boxSizing: 'border-box' }}>
        <div style={{ width: 240 }}>{children}</div>
    </div>
);

const InAModal = ({ children }) => (
    <Modal open title="Edit session" showBottomButtons={false} width="8-col">{children}</Modal>
);

/** The row the arrow keys reach is on screen, down to the last and back to the first. */
export const SelectFitsAShortScreen = () => <InTheMiddle><Select label="Student" options={MANY} /></InTheMiddle>;
SelectFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas }) => {
    await pressOn(canvas.getByRole('combobox'));
    await expectOnScreen();
    for (let row = 1; row < MANY.length; row += 1) await pressKey('ArrowDown');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Student 30'));
    await expectInView(highlighted(), 'the last row');
    for (let row = 1; row < MANY.length; row += 1) await pressKey('ArrowUp');
    await waitFor(() => expect(highlighted()).toHaveTextContent(/^Student 1$/));
    await expectInView(highlighted(), 'the first row');
});

/** Every row of a long menu opened in a Modal can be reached by wheel, by key and by typing its name. */
export const MenuFitsAShortScreen = () => (
    <InAModal>
        <DropdownMenu trigger={<Button text="Actions" />}>
            {MANY.map(({ value, label }) => <ButtonItem key={value}>{label}</ButtonItem>)}
        </DropdownMenu>
    </InAModal>
);
MenuFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await pressOn(await page.findByRole('button', { name: 'Actions' }));
    const menu = await expectOnScreen();
    const row = (name) => page.getByRole('menuitem', { name });
    await expectInView(row('Student 1'), 'the first row');
    await wheelTo(menu, 1000, row('Student 30'), 'the last row, by wheel');
    await pressKey('Home');
    await expectInView(row('Student 1'), 'the first row, by Home');
    await pressKey('End');
    await expectInView(row('Student 30'), 'the last row, by End');
    for (const key of ['s', 't', 'u', 'd', 'e', 'n', 't', ' ', '1', '5']) await pressKey(key === ' ' ? 'Space' : key);
    await waitFor(() => expect(focused()).toHaveTextContent('Student 15'));
    await expectInView(document.activeElement, 'the row whose name was typed');
});

/** A menu given a height of its own is still no taller than the room. */
export const MenuWithItsOwnHeightFitsAShortScreen = () => (
    <InTheMiddle>
        <DropdownMenu maxHeight="280px" trigger={<Button text="Actions" />}>
            {MANY.map(({ value, label }) => <ButtonItem key={value}>{label}</ButtonItem>)}
        </DropdownMenu>
    </InTheMiddle>
);
MenuWithItsOwnHeightFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas }) => {
    await pressOn(canvas.getByRole('button', { name: 'Actions' }));
    await expectOnScreen();
    await pressKey('End');
    await waitFor(() => expect(focused()).toHaveTextContent('Student 30'));
    await expectInView(document.activeElement, 'the last row');
});

/** On a phone on its side a tag's calendar opens with its month and arrows in view, and scrolls to its last week. */
export const CalendarFitsAShortScreen = () => (
    <InAModal>
        <DateTag aria-label="Due date" menu={<Calendar aria-label="Due date" defaultMonth="2026-10" />}>Due tomorrow</DateTag>
    </InAModal>
);
CalendarFitsAShortScreen.play = onShortScreen(PHONE_ON_ITS_SIDE, async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await pressOn(await page.findByRole('button', { name: /Due date/ }));
    const popup = await expectOnScreen();
    const next = page.getByRole('button', { name: /next month/i });
    await expectInView(next, 'Next month');
    await pressOn(next);
    await waitFor(() => expect(popup).toHaveTextContent('November 2026'));
    await wheelTo(popup, 1000, page.getByRole('gridcell', { name: /November 30/ }), 'the last day');
    await wheelTo(popup, -1000, next, 'Next month, scrolled back');
});

/** The day the arrow keys reach is always in view. */
export const DatePickerFitsAShortScreen = () => <InTheMiddle><DatePicker aria-label="Date" defaultValue="2026-10-01" /></InTheMiddle>;
DatePickerFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas }) => {
    await pressOn(canvas.getByRole('combobox', { name: 'Date' }));
    await expectOnScreen();
    for (let stop = 0; stop < 4 && document.activeElement.getAttribute('role') !== 'gridcell'; stop += 1) await pressKey('Tab');
    await expect(document.activeElement).toHaveAttribute('role', 'gridcell');
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']) {
        await pressKey(key);
        await settled();
        await expectInView(document.activeElement, `the day ${key} reached`);
    }
});

/** The search box stays put while the list under it scrolls. */
export const PopupSelectFitsAShortScreen = () => <InTheMiddle><PopupSelect label="Student" options={MANY} /></InTheMiddle>;
PopupSelectFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas }) => {
    await pressOn(canvas.getByRole('button', { name: /Student/ }));
    await expectOnScreen();
    for (let row = 0; row < MANY.length; row += 1) await pressKey('ArrowDown');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Student 30'));
    await expectInView(highlighted(), 'the last row');
    await expectInView(document.activeElement, 'the search box');
});

/** Clear and Apply stay in view while the categories scroll. */
export const FilterMenuFitsAShortScreen = () => (
    <InTheMiddle>
        <FilterMenu label="Filters" value={{}} categories={[{ id: 'student', label: 'Student', options: MANY }]} />
    </InTheMiddle>
);
FilterMenuFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas, canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await pressOn(canvas.getByRole('button', { name: /Filters/ }));
    await expectOnScreen();
    await expectInView(page.getByRole('button', { name: 'Apply' }), 'Apply');
    await wheelTo(page.getByRole('checkbox', { name: 'Student 1' }), 1000, page.getByRole('checkbox', { name: 'Student 30' }), 'the last filter');
    await expectInView(page.getByRole('button', { name: 'Apply' }), 'Apply, after the filters scrolled');
});

/** Several categories side by side stay inside a narrow screen, and Apply can be reached. */
export const FilterMenuFitsANarrowScreen = () => (
    <InTheMiddle>
        <FilterMenu
            label="Filters"
            value={{}}
            categories={['Subject', 'Grade level', 'School building'].map((label) => ({ id: label, label, options: ['first', 'second', 'third'].map((which) => `${label} ${which}`) }))}
        />
    </InTheMiddle>
);
FilterMenuFitsANarrowScreen.play = async (context) => {
    for (const size of [ZOOMED_FOUR_TIMES, SMALL_PHONE, PHONE]) {
        await onShortScreen(size, async ({ canvas, canvasElement }) => {
            await pressOn(canvas.getByRole('button', { name: /Filters/ }));
            const menu = await expectOnScreen();
            const apply = within(canvasElement.ownerDocument.body).getByRole('button', { name: 'Apply' });
            const expectApply = async (how) => {
                await expectInView(apply, `Apply, by ${how}`);
                await expect(apply.getBoundingClientRect().right, 'Apply is not cut off at the side').toBeLessThanOrEqual(menu.getBoundingClientRect().right);
            };
            await wheelTo(menu, 1000, apply, 'Apply');
            await expectApply('wheel');
            await wheelTo(menu, -1000, within(menu).getAllByRole('checkbox')[0], 'the first filter');
            for (let stop = 0; stop < 15 && document.activeElement !== apply; stop += 1) await pressKey('Tab');
            await expect(apply).toHaveFocus();
            await expectApply('Tab');
            await pressKey('Escape');
            await waitFor(() => expect(openPopups()).toHaveLength(0));
        })(context);
    }
};

/** A cascader's columns scroll sideways when they are wider than the screen. */
export const CascaderFitsANarrowScreen = () => (
    <InTheMiddle><Cascader aria-label="Room" options={CASCADE} defaultValue={['middle-schools', 'lincoln-middle']} /></InTheMiddle>
);
CascaderFitsANarrowScreen.play = onShortScreen(ZOOMED_FOUR_TIMES, async ({ canvas }) => {
    await pressOn(canvas.getByRole('combobox'));
    const menu = await expectOnScreen();
    const box = menu.getBoundingClientRect();
    const last = [...menu.querySelectorAll('.plus-cascader-column')].at(-1);
    for (let turn = 0; turn < 10 && last.getBoundingClientRect().right > box.right + 1; turn += 1) {
        await wheelAt(box.left + box.width / 2, box.top + box.height / 2, 400, 0);
        await settled();
    }
    await expect(last.getBoundingClientRect().right, 'the end of the last column is reached by wheel').toBeLessThanOrEqual(box.right + 1);
});

/** The suggestion the arrow keys reach is on screen. */
export const SearchFieldFitsAShortScreen = () => (
    <InTheMiddle><SearchField placeholder="Search students" suggestions={MANY.map(({ label }) => label)} /></InTheMiddle>
);
SearchFieldFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas }) => {
    await pressOn(canvas.getByRole('combobox'));
    await pressKey('s');
    const panel = await expectOnScreen();
    const rows = within(panel).getAllByRole('option');
    await wheelTo(panel, 1000, rows.at(-1), 'the last suggestion, by wheel');
    await pressKey('ArrowUp');
    await waitFor(() => expect(highlighted()).toHaveAttribute('role', 'option'));
    await expectInView(highlighted(), 'the suggestion ArrowUp reached');
});

// A false alarm: axe excuses a list its field drives only when that field is a combobox, and HTML gives a
// text area no role but its own. The text area does name the list (`aria-controls`) and the highlighted
// row (`aria-activedescendant`), so the keys reach every row, as the stories below press.
const LIST_KEPT_FROM_FOCUS = { a11y: { config: { rules: [{ id: 'scrollable-region-focusable', enabled: false }] } } };

const expectPromptListFits = (typed) => onShortScreen(ZOOMED, async ({ canvas }) => {
    await pressOn(canvas.getByRole('textbox'));
    await pressKey(typed);
    const list = await expectOnScreen();
    const rows = within(list).getAllByRole('option');
    await wheelTo(list, 1000, rows.at(-1), 'the last row, by wheel');
    for (let row = 1; row < rows.length; row += 1) await pressKey('ArrowUp');
    await expectInView(list.querySelector('[role="option"][aria-selected="true"]'), 'the row the arrows reached');
});

/** The skills list over the composer fits, and every row can be reached. */
export const PromptSkillsFitAShortScreen = () => (
    <InTheMiddle><PromptInput label="Message" skills={MANY.slice(0, 12)} onSubmit={() => {}} /></InTheMiddle>
);
PromptSkillsFitAShortScreen.parameters = LIST_KEPT_FROM_FOCUS;
PromptSkillsFitAShortScreen.play = expectPromptListFits('/');

/** The mentions list fits the same way. */
export const PromptMentionsFitAShortScreen = () => (
    <InTheMiddle><PromptInput label="Message" mentions={MANY.slice(0, 12)} onSubmit={() => {}} /></InTheMiddle>
);
PromptMentionsFitAShortScreen.parameters = LIST_KEPT_FROM_FOCUS;
PromptMentionsFitAShortScreen.play = expectPromptListFits('@');

/** With the pointer on a row, the wheel scrolls a tag's option menu: its list fits it, so the menu itself has to scroll. */
export const TagInputOptionMenuFitsAShortScreen = () => (
    <InTheMiddle><TagInput label="Topics" options={SHORT} onRename={() => {}} onDelete={() => {}} onColorChange={() => {}} /></InTheMiddle>
);
TagInputOptionMenuFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas, canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await pressOn(canvas.getByRole('combobox'));
    await userEvent.hover(await page.findByRole('option', { name: 'North High' }));
    await userEvent.click(await page.findByRole('button', { name: 'Options for North High' }));
    await expectOnScreen(2);
    const menu = within(await page.findByRole('listbox', { name: 'Options for North High' }));
    await wheelTo(menu.getByRole('option', { name: 'Delete' }), 1000, menu.getByRole('option', { name: 'Brown' }), 'the last color');
});

/** On a very short screen the wheel over a row scrolls the list, then the popup around it. */
export const PopupSelectScrollsWithItsList = () => <InTheMiddle><PopupSelect label="Student" options={MANY} /></InTheMiddle>;
PopupSelectScrollsWithItsList.play = onShortScreen([320, 180], async ({ canvas, canvasElement }) => {
    await pressOn(canvas.getByRole('button', { name: /Student/ }));
    const popup = await expectOnScreen();
    const list = within(canvasElement.ownerDocument.body).getByRole('listbox');
    await expect(popup.scrollHeight, 'the popup is taller than its room').toBeGreaterThan(popup.clientHeight);
    const wheelOverARow = async (by, target, what) => {
        for (let turn = 0; turn < 8; turn += 1) {
            const { height, shown } = shownPart(target);
            if (shown >= height - 1) break;
            const { left, top } = list.getBoundingClientRect();
            await expect(list.contains(document.elementFromPoint(left + 40, top + 8)), 'the pointer is on the list').toBe(true);
            await wheelAt(left + 40, top + 8, 0, by);
            // A turn soon after the last one belongs to the same scroll, which never moves on to the popup.
            await new Promise((resolve) => { setTimeout(resolve, 400); });
        }
        await expectInView(target, what);
    };
    await wheelOverARow(1500, within(list).getByRole('option', { name: 'Student 30' }), 'the last row');
    await wheelOverARow(-1500, document.activeElement.closest('.plus-field'), 'the search box');
    await wheelOverARow(1500, within(list).getByRole('option', { name: 'Student 30' }), 'the last row again');
});

/** A popup with room never needs a scrollbar: the old words of a suggested change wrap inside it. */
export const PopupWithRoomDrawsNoScrollbar = () => (
    <div style={{ padding: '120px 24px' }}>
        <AiNoteCleanup label="Session note" status="review" segments={[{ id: 'more', from: 'Needs a lot more practice with 2-step.', to: 'Needs more with 2-step equations.' }]} />
    </div>
);
PopupWithRoomDrawsNoScrollbar.play = async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /2-step equations/ }));
    await waitFor(() => expect(openPopups()).toHaveLength(1));
    const [popup] = openPopups();
    await expect(popup.scrollWidth, 'nothing is wider than the popup').toBe(popup.clientWidth);
    await expect(popup.scrollHeight, 'nothing is taller than the popup').toBe(popup.clientHeight);
};

/** A list opened from inside a scrolling popup is not cut off by it. */
export const PopupInsideAPopupFitsAShortScreen = () => (
    <InTheMiddle>
        <Popup trigger={<Button text="Details" />} title="Details" placement="bottom-start">
            <Select label="Student" options={MANY} />
            <Select label="Tutor" options={MANY} />
        </Popup>
    </InTheMiddle>
);
PopupInsideAPopupFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvas, canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await pressOn(canvas.getByRole('button', { name: 'Details' }));
    await expectOnScreen();
    await pressOn(await page.findByRole('combobox', { name: 'Student' }));
    const list = await expectOnScreen(2);
    const box = list.getBoundingClientRect();
    await expect(list.contains(document.elementFromPoint(box.left + box.width / 2, box.top + 12)), 'the top of the inner list is on top').toBe(true);
    await expect(list.contains(document.elementFromPoint(box.left + box.width / 2, box.bottom - 12)), 'and so is its bottom').toBe(true);
});

/** A Spotlight's buttons can be scrolled to. */
export const SpotlightFitsAShortScreen = () => (
    <SpotlightProvider>
        <InTheMiddle><SpotlightTarget><Button text="Create" /></SpotlightTarget></InTheMiddle>
        <Spotlight
            headline="Create a new board"
            media={<svg viewBox="0 0 295 135" aria-hidden="true" />}
            primaryAction={<SpotlightAction appearance="primary">Next</SpotlightAction>}
        >
            Start a new board from here.
        </Spotlight>
    </SpotlightProvider>
);
SpotlightFitsAShortScreen.play = onShortScreen(ZOOMED, async ({ canvasElement }) => {
    const spotlight = await expectOnScreen();
    await wheelTo(spotlight, 1000, within(canvasElement.ownerDocument.body).getByRole('button', { name: 'Next' }), 'Next');
});

/** With room to spare a list keeps its own height, 320. */
export const ListKeepsItsHeightWithRoom = () => <AtTop><Select label="Student" options={MANY} /></AtTop>;
ListKeepsItsHeightWithRoom.play = async ({ canvasElement }) => {
    const { popup } = await openPopup(canvasElement, 'select');
    await expect(popup.height).toBe(tokenLength(canvasElement, '--dropdown-menu-max-height'));
};
