import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Cascader, DatePicker, Select, TreeSelect, Modal } from '@/components';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import { OverlayContainer } from '@/lib/overlay';

function Bounded({ children }) {
    const [container, setContainer] = useState(null);
    return <div ref={setContainer} data-testid="canvas" style={{ position: 'relative' }}>
        <OverlayContainer container={container}>{children}</OverlayContainer>
    </div>;
}

// `hugs`: the popup is as wide as its content, not stretched to the field (a calendar, not a list).
const fields = [
    ['Select', () => <Select label="Field" options={['One', 'Two']} />, { hugs: false }],
    ['DatePicker', () => <DatePicker aria-label="Field" />, { hugs: true }],
    ['DatePicker range', () => <DatePicker range aria-label="Field" />, { hugs: true }],
    ['TreeSelect', () => <TreeSelect label="Field" options={['One', 'Two']} />, { hugs: false }],
    ['Cascader', () => <Cascader label="Field" options={['One', 'Two']} />, { hugs: false }],
];

afterEach(async () => {
    if (document.querySelector('.plus-listbox')) {
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
        await waitFor(() => expect(document.querySelector('.plus-listbox')).toBeNull());
    }
    cleanup();
    vi.restoreAllMocks();
});

describe.each(fields)('%s field popup contract', (_name, field, { hugs }) => {
    it('portals above its Modal and latches a keyboard open', async () => {
        render(<Bounded><Modal open title="Edit" onOpenChange={() => {}}>{field()}</Modal></Bounded>);
        const trigger = await screen.findByRole('combobox', { name: 'Field' });
        fireEvent.keyDown(trigger, { key: 'ArrowDown' });
        const surface = document.querySelector('.plus-listbox');
        expect(surface.parentElement).toBe(trigger.closest('.plus-modal-blanket'));
        expect(surface).toHaveAttribute('data-instant', 'keyboard');
        expect(surface).toHaveAttribute('data-side', 'bottom');
        fireEvent.pointerDown(surface);
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        fireEvent.pointerDown(document.body);
        fireEvent.pointerUp(window);
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    });

    it('retains an inert surface until the exit animation finishes', async () => {
        render(field());
        const trigger = screen.getByRole('combobox', { name: 'Field' });
        fireEvent.click(trigger);
        const surface = document.querySelector('.plus-listbox');
        let finish;
        const finished = new Promise((resolve) => { finish = resolve; });
        surface.getAnimations = () => [{ finished, effect: { getComputedTiming: () => ({ iterations: 1 }) } }];
        fireEvent.pointerDown(document.body);
        fireEvent.pointerUp(window);
        expect(surface).toBeInTheDocument();
        expect(surface).toHaveAttribute('data-ending-style');
        expect(surface).toHaveAttribute('aria-hidden', 'true');
        expect(surface).toHaveAttribute('inert');
        await act(async () => finish());
        expect(surface).not.toBeInTheDocument();
    });

    it('honors reduced motion and leaves pointer opens animated', () => {
        render(<MotionPreferenceContext.Provider value={true}>{field()}</MotionPreferenceContext.Provider>);
        const trigger = screen.getByRole('combobox', { name: 'Field' });
        fireEvent.pointerDown(trigger);
        fireEvent.click(trigger);
        const surface = document.querySelector('.plus-listbox');
        expect(surface).toHaveAttribute('data-reduced', 'true');
        expect(surface).not.toHaveAttribute('data-instant');
    });

    it('cancels pending removal when reopened during an exit', async () => {
        render(field());
        const trigger = screen.getByRole('combobox', { name: 'Field' });
        fireEvent.click(trigger);
        const surface = document.querySelector('.plus-listbox');
        let finish;
        const finished = new Promise((resolve) => { finish = resolve; });
        surface.getAnimations = () => [{ finished, effect: { getComputedTiming: () => ({ iterations: 1 }) } }];
        fireEvent.pointerDown(document.body);
        fireEvent.pointerUp(window);
        fireEvent.click(trigger);
        await act(async () => finish());
        expect(surface).toBeInTheDocument();
        expect(surface).not.toHaveAttribute('data-ending-style');
        expect(surface).not.toHaveAttribute('aria-hidden');
        expect(surface).not.toHaveAttribute('inert');
    });

    it('stays below the field and shifts inside an OverlayContainer', () => {
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
            if (this.dataset.testid === 'canvas') return { top: 200, left: 100, right: 400, bottom: 500, width: 300, height: 300 };
            if (this.classList.contains('plus-listbox')) return { top: 0, left: 0, right: 200, bottom: 500, width: 200, height: 500 };
            return { top: 420, left: 300, right: 500, bottom: 454, width: 200, height: 34 };
        });
        render(<Bounded>{field()}</Bounded>);
        fireEvent.click(screen.getByRole('combobox', { name: 'Field' }));
        const surface = document.querySelector('.plus-listbox');
        expect(surface.parentElement).toBe(screen.getByTestId('canvas'));
        expect(surface).toHaveAttribute('data-side', 'bottom');
        // ui-sdk places it; jsdom has no layout, so the placement itself is not read here.
        // A list is at least its field wide (the anchor's width, set by ui-sdk); a calendar popup hugs its calendar.
        expect(surface.style.getPropertyValue('--anchor-width')).toBe('200px');
        expect(surface.classList.contains('plus-listbox--hug')).toBe(hugs);
    });
});

describe('a popup that is a list', () => {
    it('is not a dialog without a name', () => {
        render(<TreeSelect label="Topic" options={[{ value: 'a', label: 'A' }]} />);
        fireEvent.click(screen.getByRole('combobox', { name: 'Topic' }));
        const surface = document.querySelector('.plus-listbox');
        expect(surface).not.toHaveAttribute('role');
        expect(surface).not.toHaveAttribute('aria-labelledby');
    });
});

/**
 * Popups with controls of their own, so focus goes into them and has to come back. Tab out past
 * the last control needs real layout: `TabGoesThroughThePopup` in the keyboard stories covers it.
 */
const TREE = [{ value: 'a', label: 'A', children: [{ value: 'a1', label: 'A1' }] }, { value: 'b', label: 'B' }];
const focusFields = [
    ['DatePicker', () => <DatePicker aria-label="Field" />],
    ['DatePicker range with presets', () => <DatePicker presets aria-label="Field" />],
    ['TreeSelect', () => <TreeSelect label="Field" options={TREE} />],
    ['Cascader', () => <Cascader label="Field" options={TREE} />],
];

describe.each(focusFields)('%s popup focus', (_name, field) => {
    const setup = async () => {
        const user = userEvent.setup();
        render(<><button type="button">Before</button>{field()}<button type="button">After</button><p>Page</p></>);
        const trigger = screen.getByRole('combobox', { name: 'Field' });
        await user.click(trigger);
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
        const inside = () => Boolean(document.activeElement.closest('.plus-listbox'));
        /** Puts focus in the popup by Tab from the field, wherever opening left it. */
        const enter = async () => {
            act(() => trigger.focus());
            await user.tab();
            expect(inside()).toBe(true);
        };
        return { user, trigger, inside, enter };
    };

    it('takes Tab from the field into the open popup', async () => {
        const { trigger, enter } = await setup();
        await enter();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });

    it('takes Shift+Tab from the first control back to the field, then closes as focus leaves', async () => {
        const { user, trigger, enter } = await setup();
        await enter();
        await user.tab({ shift: true });
        expect(trigger).toHaveFocus();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await user.tab({ shift: true });
        expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    });

    it('gives focus back to the field on Escape and on a press on the empty page', async () => {
        const { user, trigger, enter } = await setup();
        await enter();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveFocus());
        expect(trigger).toHaveAttribute('aria-expanded', 'false');

        await user.click(trigger);
        await enter();
        await user.click(screen.getByText('Page'));
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('closes only itself on an Escape pressed inside it, in a Modal', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(<Modal open title="Edit" onOpenChange={onClose}>{field()}</Modal>);
        const trigger = await screen.findByRole('combobox', { name: 'Field' });
        await user.click(trigger);
        act(() => trigger.focus());
        await user.tab();
        expect(document.activeElement.closest('.plus-listbox')).not.toBeNull();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveFocus());
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(onClose).not.toHaveBeenCalled();
    });

    it('leaves focus on another control that was pressed', async () => {
        const { user, trigger, enter } = await setup();
        await enter();
        await user.click(screen.getByRole('button', { name: 'After' }));
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
        expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });
});

describe('popup focus when an agent acts', () => {
    const ControlledTree = () => {
        const [value, setValue] = useState(null);
        return <TreeSelect label="Field" options={TREE} value={value} onValueChange={setValue} />;
    };

    const setup = (field) => {
        const agent = createAgent();
        render(<>{field}<button type="button">Other</button><input aria-label="Name" /></>);
        const entry = (component) => agent.snapshot().find((item) => item.component === component);
        const run = async (component, action, ...args) => {
            let result;
            // Not in act(), which would hold back the render the agent waits to see.
            agent.act({ steps: [{ ref: entry(component).ref, action, args }] }).then((done) => { result = done; });
            // An act on a closed field opens it first, which takes longer than waitFor's one second.
            await waitFor(() => expect(result).toBeDefined(), { timeout: 5000 });
            expect(result.error).toBeUndefined();
        };
        const trigger = screen.getByRole('combobox', { name: 'Field' });
        const inside = () => Boolean(document.activeElement.closest('.plus-listbox'));
        const enter = async () => {
            const user = userEvent.setup();
            await user.click(trigger);
            act(() => trigger.focus());
            await user.tab();
            expect(inside()).toBe(true);
        };
        const closedOnField = async () => {
            await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
            await waitFor(() => expect(trigger).toHaveFocus());
        };
        const other = screen.getByRole('button', { name: 'Other' });
        return { entry, run, trigger, inside, enter, closedOnField, other };
    };

    it.each([
        ['Cascader', 'cascader', () => <Cascader label="Field" options={TREE} />],
        ['TreeSelect', 'tree-select', () => <ControlledTree />],
        ['DatePicker', 'popover', () => <DatePicker aria-label="Field" />],
    ])('%s: closing it with focus inside gives focus back to the field', async (_name, component, field) => {
        const { run, enter, closedOnField } = setup(field());
        await enter();
        await run(component, 'setOpen', false);
        await closedOnField();
    });

    it.each([
        ['Cascader', 'cascader', () => <Cascader label="Field" options={TREE} />, ['b']],
        ['DatePicker', 'date-picker', () => <DatePicker aria-label="Field" />, '2026-10-15'],
    ])('%s: picking with focus inside closes it and gives focus back to the field', async (_name, component, field, value) => {
        const { run, enter, closedOnField } = setup(field());
        await enter();
        await run(component, 'setValue', value);
        await closedOnField();
    });

    it('TreeSelect: picking with focus inside leaves the tree open and focus in it', async () => {
        const { run, trigger, inside, enter } = setup(<ControlledTree />);
        await enter();
        await run('tree-select', 'setValue', 'b');
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(inside()).toBe(true);
    });

    it.each([
        ['Cascader', 'cascader', () => <Cascader label="Field" options={TREE} />, ['b']],
        ['TreeSelect', 'tree-select', () => <ControlledTree />, 'b'],
    ])('%s: picking, opening and closing leave focus on the control the person is using', async (_name, component, field, value) => {
        const { run, other } = setup(field());
        act(() => other.focus());
        await run(component, 'setValue', value);
        expect(other).toHaveFocus();
        await run(component, 'setOpen', true);
        expect(other).toHaveFocus();
        await run(component, 'setOpen', false);
        expect(other).toHaveFocus();
    });

    it.each([
        ['Cascader', 'setOpen', 'cascader', () => <Cascader label="Field" options={TREE} />, true],
        ['Cascader', 'setValue', 'cascader', () => <Cascader label="Field" options={TREE} />, ['b']],
        ['TreeSelect', 'setOpen', 'tree-select', () => <ControlledTree />, true],
        ['TreeSelect', 'setValue', 'tree-select', () => <ControlledTree />, 'b'],
    ])('%s: a person typing elsewhere keeps their text and caret on %s', async (_name, action, component, field, value) => {
        const { run } = setup(field());
        const name = screen.getByRole('textbox', { name: 'Name' });
        const user = userEvent.setup();
        await user.type(name, 'Maria Lo{ArrowLeft}{ArrowLeft}');
        await run(component, action, value);
        expect(name).toHaveFocus();
        expect([name.selectionStart, name.selectionEnd]).toEqual([6, 6]);
        await user.keyboard('De ');
        expect(name).toHaveValue('Maria De Lo');
    });

    it.each([
        ['Cascader', 'cascader', () => <Cascader label="Field" options={TREE} />],
        ['TreeSelect', 'tree-select', () => <ControlledTree />],
    ])('%s: focus on the box around the field, as in a Modal, still goes into the popup', async (_name, component, field) => {
        const { run } = setup(<div tabIndex={-1} data-testid="box">{field()}</div>);
        screen.getByTestId('box').focus();
        await run(component, 'setOpen', true);
        await waitFor(() => expect(document.querySelector('.plus-listbox')).toContainElement(document.activeElement));
    });

    it('DatePicker: the calendar closes as the person moves to another control, so an agent has nothing left to pick or close', async () => {
        const { entry, trigger, enter, other } = setup(<DatePicker aria-label="Field" />);
        await enter();
        expect(entry('popover')).toBeDefined();
        act(() => other.focus());
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
        await waitFor(() => expect(entry('popover')).toBeUndefined());
        expect(other).toHaveFocus();
    });
});
