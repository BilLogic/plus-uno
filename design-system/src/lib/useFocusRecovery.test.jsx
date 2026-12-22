import React, { StrictMode, useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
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

    it('works in StrictMode, and lets go when the list itself goes', async () => {
        const view = await lose('Remove A', <StrictMode><List names={['A', 'B']} /></StrictMode>, <StrictMode><List names={['B']} /></StrictMode>);
        expect(button('Remove B')).toHaveFocus();
        await show(view, <StrictMode><p>Gone</p></StrictMode>);
        expect(document.body).toHaveFocus();
    });
});
