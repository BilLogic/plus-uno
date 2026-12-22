import React, { StrictMode, useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { focusSuccessor } from './focusSuccessor';
import { useFocusRecovery } from './useFocusRecovery';

const List = ({ names, leaving = [], disabled = [], noButtonFor = [], options, children }) => {
    const ref = useRef(null);
    useFocusRecovery(ref, { items: 'li:not([inert])', ...options });
    return (
        <div data-testid="box">
            <ul ref={ref} data-testid="list">
                {names.map((name) => (
                    <li key={name} inert={leaving.includes(name) ? true : undefined}>
                        <span>{name}</span>
                        <span>
                            <button type="button">{`Edit ${name}`}</button>
                            {!noButtonFor.includes(name) && <button type="button" disabled={disabled.includes(name)}>{`Remove ${name}`}</button>}
                        </span>
                    </li>
                ))}
            </ul>
            {children}
        </div>
    );
};

const button = (name) => screen.getByText(name);
const show = async (view, element) => { await act(async () => { view.rerender(element); }); };
/** Renders the list, focuses a control, then renders it again without some of its items. */
const lose = async (focused, before, after) => {
    const view = render(before);
    button(focused).focus();
    await show(view, after);
    return view;
};

describe('useFocusRecovery', () => {
    it('moves to the same control in the next item', async () => {
        await lose('Remove B', <List names={['A', 'B', 'C']} />, <List names={['A', 'C']} />);
        expect(button('Remove C')).toHaveFocus();
    });

    it('moves to the previous item at the end', async () => {
        await lose('Remove C', <List names={['A', 'B', 'C']} />, <List names={['A', 'B']} />);
        expect(button('Remove B')).toHaveFocus();
    });

    it('moves to the previous item first when asked to', async () => {
        const options = { toward: 'previous' };
        await lose('Remove B', <List names={['A', 'B', 'C']} options={options} />, <List names={['A', 'C']} options={options} />);
        expect(button('Remove A')).toHaveFocus();
    });

    it('finds the nearest item left when several go at once', async () => {
        await lose('Remove C', <List names={['A', 'B', 'C', 'D', 'E']} />, <List names={['A', 'E']} />);
        expect(button('Remove E')).toHaveFocus();
    });

    it('follows items that arrived or moved since the first render', async () => {
        const view = render(<List names={['A', 'B']} />);
        await show(view, <List names={['C', 'B', 'A']} />);
        button('Remove C').focus();
        await show(view, <List names={['B', 'A']} />);
        expect(button('Remove B')).toHaveFocus();
    });

    it('keeps the place in the list when every item is a new one', async () => {
        await lose('Remove B', <List names={['A', 'B', 'C']} />, <List names={['D', 'E', 'F']} />);
        expect(button('Remove E')).toHaveFocus();
    });

    it('takes the nearest control when the next item lacks the same one, or it is disabled', async () => {
        const view = await lose('Remove A', <List names={['A', 'B', 'C']} noButtonFor={['B']} disabled={['C']} />, <List names={['B', 'C']} noButtonFor={['B']} disabled={['C']} />);
        expect(button('Edit B')).toHaveFocus();
        await show(view, <List names={['C']} disabled={['C']} />);
        expect(button('Edit C')).toHaveFocus();
    });

    it('moves as an item starts to leave, not once it has gone', async () => {
        const view = await lose('Remove B', <List names={['A', 'B', 'C']} />, <List names={['A', 'B', 'C']} leaving={['B']} />);
        expect(button('Remove C')).toHaveFocus();
        await show(view, <List names={['A', 'C']} />);
        expect(button('Remove C')).toHaveFocus();
    });

    it('focuses the container with no item left, and gives back its tabindex after', async () => {
        await lose('Remove A', <List names={['A']} />, <List names={[]} />);
        const list = screen.getByTestId('list');
        expect(list).toHaveFocus();
        act(() => list.blur());
        expect(list).not.toHaveAttribute('tabindex');
    });

    it('focuses what `empty` names', async () => {
        const options = { empty: (list) => list.parentElement.querySelector('input') };
        await lose(
            'Remove A',
            <List names={['A']} options={options}><input aria-label="Add" /></List>,
            <List names={[]} options={options}><input aria-label="Add" /></List>
        );
        expect(screen.getByLabelText('Add')).toHaveFocus();
    });

    it('leaves focus alone when it is elsewhere', async () => {
        const view = render(<List names={['A', 'B']}><input aria-label="Find" /></List>);
        button('Remove A').focus();
        screen.getByLabelText('Find').focus();
        await show(view, <List names={['B']}><input aria-label="Find" /></List>);
        expect(screen.getByLabelText('Find')).toHaveFocus();
    });

    it('moves to the next item when the item was removed from a layer it opened', async () => {
        const layer = <div role="menu"><button type="button">Delete</button></div>;
        const view = render(<List names={['A', 'B']}>{layer}</List>);
        button('Remove A').focus();
        button('Delete').focus();
        await show(view, <List names={['B']} />);
        await waitFor(() => expect(button('Remove B')).toHaveFocus());
    });

    it('does not take focus a person had let go of', async () => {
        const view = render(<List names={['A', 'B']} />);
        button('Remove A').focus();
        await act(async () => { button('Remove A').blur(); });
        await show(view, <List names={['B']} />);
        await act(async () => { await new Promise((done) => { setTimeout(done, 10); }); });
        expect(document.body).toHaveFocus();
    });

    it('does nothing for a key still held down after a removal, until it is let go', async () => {
        const view = render(<List names={['A', 'B', 'C']} />);
        button('Remove A').focus();
        fireEvent.keyDown(button('Remove A'), { key: 'Enter' });
        await show(view, <List names={['B', 'C']} />);
        const next = button('Remove B');
        expect(fireEvent.keyDown(next, { key: 'Enter', repeat: true })).toBe(false);
        expect(fireEvent.keyDown(next, { key: 'ArrowDown', repeat: true })).toBe(true);
        fireEvent.keyDown(next, { key: 'Shift' });
        fireEvent.keyUp(next, { key: 'Shift' });
        expect(fireEvent.keyDown(next, { key: 'Enter', repeat: true }), 'another key does not let it go').toBe(false);
        fireEvent.keyUp(next, { key: 'Enter' });
        expect(fireEvent.keyDown(next, { key: 'Enter', repeat: true })).toBe(true);
    });

    it('leaves a held key alone when the removal moved no focus', async () => {
        const field = <input aria-label="Find" />;
        const view = render(<List names={['A', 'B']}>{field}</List>);
        screen.getByLabelText('Find').focus();
        fireEvent.keyDown(screen.getByLabelText('Find'), { key: 'Backspace' });
        await show(view, <List names={['B']}>{field}</List>);
        expect(fireEvent.keyDown(screen.getByLabelText('Find'), { key: 'Backspace', repeat: true })).toBe(true);
        const inside = button('Edit B');
        inside.focus();
        expect(fireEvent.keyDown(inside, { key: 'Backspace', repeat: true })).toBe(true);
    });

    it('keeps the lent tabindex while the browser window is away', async () => {
        await lose('Remove A', <List names={['A']} />, <List names={[]} />);
        const list = screen.getByTestId('list');
        // The window blurs: the element hears it and stays the active one.
        fireEvent.blur(list);
        expect(list).toHaveAttribute('tabindex', '-1');
        act(() => list.blur());
        expect(list).not.toHaveAttribute('tabindex');
    });

    it('keeps the place in the whole list when the items before it are shown instead', async () => {
        await lose('Remove C', <List names={['C']} options={{ start: 2 }} />, <List names={['A', 'B']} options={{ start: 0 }} />);
        expect(button('Remove B')).toHaveFocus();
    });

    it('takes the item that filled the gap over the one before it', async () => {
        await lose('Remove B', <List names={['A', 'B']} />, <List names={['A', 'C']} />);
        expect(button('Remove C')).toHaveFocus();
    });

    it('passes over an item that is not shown', async () => {
        const shown = Element.prototype.checkVisibility;
        Element.prototype.checkVisibility = function checkVisibility() { return !this.closest('li')?.textContent.includes('B'); };
        try {
            await lose('Remove A', <List names={['A', 'B', 'C']} />, <List names={['B', 'C']} />);
            expect(button('Remove C')).toHaveFocus();
        } finally {
            if (shown) Element.prototype.checkVisibility = shown;
            else delete Element.prototype.checkVisibility;
        }
    });

    it('waits for the layer that removed the item to let go of focus', async () => {
        const layer = <div role="dialog"><button type="button">Confirm</button></div>;
        const view = render(<List names={['A', 'B']}>{layer}</List>);
        button('Remove A').focus();
        button('Confirm').focus();
        await show(view, <List names={['B']}>{layer}</List>);
        await act(async () => { await new Promise((done) => { setTimeout(done, 120); }); });
        expect(button('Confirm')).toHaveFocus();
        await show(view, <List names={['B']} />);
        await waitFor(() => expect(button('Remove B')).toHaveFocus());
    });

    it('tells a closing layer what took the place of its trigger', async () => {
        const view = render(<List names={['A', 'B']} />);
        const trigger = button('Remove A');
        expect(focusSuccessor(trigger)).toBeUndefined();
        await show(view, <List names={['B']} />);
        expect(focusSuccessor(trigger)).toBe(button('Remove B'));
    });

    describe('onto', () => {
        const options = { onto: (item) => item.firstElementChild };

        it.each(['Remove A', 'Edit A'])('lands on the part it names, never on a control: from %s', async (from) => {
            await lose(from, <List names={['A', 'B']} options={options} />, <List names={['B']} options={options} />);
            expect(button('B')).toHaveFocus();
            act(() => button('B').blur());
            expect(button('B')).not.toHaveAttribute('tabindex');
        });
    });

    describe('reused elements', () => {
        const Reused = ({ names }) => {
            const ref = useRef(null);
            useFocusRecovery(ref, { items: 'li', onto: (item) => item.firstElementChild, reused: true });
            // eslint-disable-next-line react/no-array-index-key
            return <ul ref={ref}>{names.map((name, index) => <li key={index}><span>{name}</span><span><button type="button">{`Remove ${name}`}</button></span></li>)}</ul>;
        };

        it('leaves the control that now removes the next item', async () => {
            await lose('Remove B', <Reused names={['A', 'B', 'C']} />, <Reused names={['A', 'C']} />);
            expect(button('C')).toHaveFocus();
        });

        it('tells two items that say the same apart', async () => {
            const view = render(<Reused names={['A', 'A']} />);
            screen.getAllByText('Remove A')[0].focus();
            await show(view, <Reused names={['A']} />);
            expect(button('A')).toHaveFocus();
        });

        it('follows an item that only moved up', async () => {
            await lose('Remove C', <Reused names={['A', 'B', 'C']} />, <Reused names={['B', 'C']} />);
            expect(button('Remove C')).toHaveFocus();
        });
    });

    it('works in StrictMode, and lets go when the list itself goes', async () => {
        const view = await lose('Remove A', <StrictMode><List names={['A', 'B']} /></StrictMode>, <StrictMode><List names={['B']} /></StrictMode>);
        expect(button('Remove B')).toHaveFocus();
        await show(view, <StrictMode><p>Gone</p></StrictMode>);
        expect(document.body).toHaveFocus();
    });
});
