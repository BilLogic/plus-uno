import React, { useState } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { announce } from '@ui-sdk/core';
import { Button, useShowMore } from '@/components';

const NAMES = ['Ava', 'Marcus', 'Sofia', 'Jordan', 'Emily', 'Noah'];

vi.mock('@ui-sdk/core', async (load) => ({ ...(await load()), announce: vi.fn() }));
beforeEach(() => announce.mockClear());
/** Everything handed to the announcer so far. */
const said = () => announce.mock.calls.map(([text]) => text);

/** A list that shows `step` more each press and drops its button once everything shows. */
const Growing = ({ names = NAMES, start = 2, step = 2, row = (name) => name, load = (next) => next(), noun = 'students' }) => {
    const [shown, setShown] = useState(start);
    const { listRef, buttonRef, press } = useShowMore({ shown, total: names.length, noun });
    const left = names.length - shown;
    const count = Math.min(step, left);
    return (
        <>
            <button type="button">Elsewhere</button>
            <ul ref={listRef} aria-label="Students">
                {names.slice(0, shown).map((name) => <li key={name}>{row(name)}</li>)}
            </ul>
            {left > 0 ? (
                <Button ref={buttonRef} text={`Show ${count} more`} onClick={press(() => load(() => setShown(shown + count)))} />
            ) : null}
        </>
    );
};

const Toggling = ({ names = NAMES, row = (name) => name }) => {
    const [all, setAll] = useState(false);
    const shown = all ? names.length : 1;
    const { buttonRef, press } = useShowMore({ shown, total: names.length, noun: 'students' });
    return (
        <>
            <ul>{names.slice(0, shown).map((name) => <li key={name}>{row(name)}</li>)}</ul>
            <Button ref={buttonRef} text={all ? 'Show less' : `Show ${names.length - 1} more`} aria-expanded={all} onClick={press(() => setAll(!all))} />
        </>
    );
};

describe('useShowMore', () => {
    it('says the count once a press, and says it again when the same count comes back', async () => {
        const user = userEvent.setup();
        render(<Toggling />);
        const button = screen.getByRole('button', { name: 'Show 5 more' });
        for (let i = 0; i < 2; i += 1) {
            await user.click(button);
            await user.click(button);
        }
        expect(said()).toEqual([
            'Showing 6 of 6 students',
            'Showing 1 of 6 students',
            'Showing 6 of 6 students',
            'Showing 1 of 6 students',
        ]);
    });

    it('says one item of two with the plural the total takes', async () => {
        const user = userEvent.setup();
        render(<Toggling names={['Ava', 'Marcus']} />);
        await user.click(screen.getByRole('button', { name: 'Show 1 more' }));
        await user.click(screen.getByRole('button', { name: 'Show less' }));
        expect(said()).toEqual(['Showing 2 of 2 students', 'Showing 1 of 2 students']);
    });

    it('says each press once in Strict Mode', async () => {
        const user = userEvent.setup();
        render(<React.StrictMode><Toggling /></React.StrictMode>);
        await user.click(screen.getByRole('button', { name: 'Show 5 more' }));
        expect(said()).toEqual(['Showing 6 of 6 students']);
    });

    it('says nothing on load, or when the list changes without a press', () => {
        const { rerender } = render(<Growing />);
        rerender(<Growing names={NAMES.slice(0, 4)} />);
        expect(said()).toEqual([]);
    });

    it('keeps focus on the button while it stays, then moves it to the first new item, which is no tab stop', async () => {
        const user = userEvent.setup();
        render(<Growing />);
        const button = screen.getByRole('button', { name: 'Show 2 more' });
        button.focus();
        await user.keyboard('{Enter}');
        expect(button).toHaveFocus();
        await user.keyboard('{Enter}');
        const firstNew = screen.getByText('Emily');
        expect(firstNew).toHaveFocus();
        expect(firstNew).toHaveAttribute('tabindex', '-1');
        expect(said()).toEqual(['Showing 4 of 6 students', 'Showing 6 of 6 students']);
        await user.tab();
        expect(firstNew).not.toHaveAttribute('tabindex');
    });

    it('moves focus to the first control of the first new item when it has one', async () => {
        const user = userEvent.setup();
        render(<Growing start={4} row={(name) => <><span>{name}</span><a href="#notes">{`${name}’s notes`}</a></>} />);
        await user.click(screen.getByRole('button', { name: 'Show 2 more' }));
        expect(screen.getByRole('link', { name: 'Emily’s notes' })).toHaveFocus();
        expect(document.querySelector('[tabindex="-1"]')).toBeNull();
    });

    it('waits for items that arrive later, and leaves focus where the person has gone since', async () => {
        const user = userEvent.setup();
        let arrive;
        render(<Growing start={4} load={(next) => { arrive = next; }} />);
        await user.click(screen.getByRole('button', { name: 'Show 2 more' }));
        expect(said()).toEqual([]);
        screen.getByRole('button', { name: 'Elsewhere' }).focus();
        act(() => arrive());
        expect(said()).toEqual(['Showing 6 of 6 students']);
        expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    });

    it('puts focus on the button when Show less takes away the item that had it', async () => {
        const user = userEvent.setup();
        render(<Toggling row={(name) => <a href="#notes">{name}</a>} />);
        const button = screen.getByRole('button', { name: 'Show 5 more' });
        await user.click(button);
        screen.getByRole('link', { name: 'Noah' }).focus();
        // A press from code, as an agent's: focus stays in the list.
        act(() => button.click());
        expect(button).toHaveFocus();
    });

    it('leaves focus alone when it was nowhere before a press from code', () => {
        render(<Toggling />);
        act(() => screen.getByRole('button', { name: 'Show 5 more' }).click());
        expect(said()).toEqual(['Showing 6 of 6 students']);
        expect(document.body).toHaveFocus();
    });

    it('says nothing more when the list changes by itself after a press', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<Toggling />);
        await user.click(screen.getByRole('button', { name: 'Show 5 more' }));
        rerender(<Toggling names={NAMES.slice(0, 5)} />);
        expect(screen.getAllByRole('listitem')).toHaveLength(5);
        expect(said()).toEqual(['Showing 6 of 6 students']);
    });
});
