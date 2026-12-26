import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ToDoSectionSupervisor from './ToDoSectionSupervisor.jsx';

const row = (id) => screen.queryByTestId(`supervisor-todo-row-${id}`);
const panel = () => within(screen.getByRole('complementary', { name: 'Decide a call-off' }));

describe('ToDoSectionSupervisor', () => {
    it('asks one word per row, each named by a full sentence of its own, and keeps no answer on the list', () => {
        render(<ToDoSectionSupervisor />);

        const decides = screen.getAllByRole('button', { name: /^Decide / });
        expect(decides.map((b) => b.getAttribute('aria-label'))).toEqual([
            'Decide Amelia Blue’s call-off, Thu 2:10 PM, Garfield',
            'Decide Nina Becker’s call-off, Thu 3:30 PM, Lincoln',
            'Decide Ben Carter’s missed session, Thu, Nov 5',
            'Decide Diego Alvarez’s weekly change, Fri 1:40 PM, Carver',
        ]);
        expect(screen.queryByRole('button', { name: /^(Excuse|Unexcused|Approve|Decline)/ })).toBeNull();
    });

    it('asks whether a missed session counts against the tutor, and takes the row off once saved', async () => {
        const user = userEvent.setup();
        const onDecideMissed = vi.fn();
        render(<ToDoSectionSupervisor onDecideMissed={onDecideMissed} />);

        await user.click(screen.getByRole('button', { name: /^Decide Ben Carter/ }));
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(screen.getByText('Choose Excused or Unexcused')).toBeInTheDocument();
        expect(onDecideMissed).not.toHaveBeenCalled();

        await user.click(screen.getByRole('radio', { name: /^Unexcused/ }));
        await user.click(screen.getByRole('button', { name: 'Save' }));
        expect(row('missed-ben-carter')).toBeNull();
        // Like a call-off, it is reported once Undo is gone.
        expect(screen.getByText('Unexcused Ben Carter')).toBeInTheDocument();
        expect(onDecideMissed).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'Undo' }));
        expect(row('missed-ben-carter')).toBeInTheDocument();
        expect(onDecideMissed).not.toHaveBeenCalled();
    });

    it('reports a missed-session decision when the list is left before Undo is used', async () => {
        const user = userEvent.setup();
        const onDecideMissed = vi.fn();
        const { unmount } = render(<ToDoSectionSupervisor onDecideMissed={onDecideMissed} />);

        await user.click(screen.getByRole('button', { name: /^Decide Ben Carter/ }));
        await user.click(screen.getByRole('radio', { name: /^Excused/ }));
        await user.click(screen.getByRole('button', { name: 'Save' }));
        unmount();
        expect(onDecideMissed).toHaveBeenCalledWith(expect.objectContaining({ id: 'ben-carter-nov-5' }), 'excused');
    });

    it('decides a call-off in the Panel, takes the row off with Undo, and brings it back', async () => {
        const user = userEvent.setup();
        const onUndo = vi.fn();
        const onAction = vi.fn();
        render(<ToDoSectionSupervisor onUndo={onUndo} onAction={onAction} />);

        await user.click(screen.getByRole('button', { name: /^Decide Nina Becker/ }));
        await user.click(panel().getByRole('radio', { name: 'Excused' }));
        await user.click(panel().getByRole('button', { name: 'Save and next' }));

        expect(row('calloff-nina-becker')).toBeNull();
        expect(panel().getByRole('heading', { name: 'Diego Alvarez · weekly change' })).toBeInTheDocument();
        expect(screen.getByText('Excused Nina Becker')).toBeInTheDocument();
        expect(onAction).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'Undo' }));
        expect(onUndo).toHaveBeenCalledWith(expect.objectContaining({ id: 'nina-becker' }));
        expect(row('calloff-nina-becker')).toBeInTheDocument();
    });

    it('opens the Panel from the row too', async () => {
        const user = userEvent.setup();
        render(<ToDoSectionSupervisor />);
        await user.click(screen.getByRole('link', { name: 'Amelia Blue called off' }));
        expect(panel().getByRole('heading', { name: 'Amelia Blue · call-off' })).toBeInTheDocument();
    });

    it('sends the reminder from the word, and only opens the tutors from the row', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn();
        render(<ToDoSectionSupervisor onAction={onAction} />);

        await user.click(screen.getByRole('link', { name: '3 tutors owe reflections' }));
        expect(onAction).toHaveBeenLastCalledWith('see-missing', expect.anything());

        await user.click(screen.getByRole('button', { name: 'Remind 3 tutors on Slack about reflections' }));
        expect(onAction).toHaveBeenLastCalledWith('remind-slack', expect.anything());
        expect(onAction).toHaveBeenCalledTimes(2);
    });

    it('says who leads on the row once the Panel has made a lead', async () => {
        const user = userEvent.setup();
        const onMakeLead = vi.fn();
        render(<ToDoSectionSupervisor onMakeLead={onMakeLead} />);
        expect(row('calloff-amelia-blue')).toHaveTextContent('Garfield · no lead yet');

        await user.click(screen.getByRole('button', { name: /^Decide Amelia Blue/ }));
        await user.click(panel().getByRole('button', { name: 'Make Kofi lead' }));
        await user.click(panel().getByRole('button', { name: 'Close' }));

        expect(onMakeLead).toHaveBeenCalledTimes(1);
        expect(row('calloff-amelia-blue')).toHaveTextContent('Garfield · Kofi leads');
        expect(row('calloff-amelia-blue')).not.toHaveTextContent('no lead yet');
    });

    it('says when there is nothing to do', () => {
        render(<ToDoSectionSupervisor items={[]} />);
        expect(screen.getByRole('heading', { name: 'Nothing to do' })).toBeInTheDocument();
    });
});
