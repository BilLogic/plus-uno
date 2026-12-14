import React, { useState } from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@/components';

import { GET_READY_TIPS } from '../fixtures.js';
import SessionFlow from './SessionFlow.jsx';
import useSessionView from './useSessionView.js';

/**
 * Get ready as a tutor meets it: the tip from their last feedback, then the
 * Join and record checklist. Checking all four steps moves the view on to
 * Work with students after a beat, and the checklist stays as the tutor left
 * it across stages, sessions and Save and exit.
 */
afterEach(() => {
    vi.useRealTimers();
    cleanup();
    document.body.innerHTML = '';
});

const STEPS = [
    "Join the room in Zoom and tell your lead tutor you've joined",
    'Start a local Zoom recording in your first breakout room',
    'Wait for your lead tutor to share your room range in the Zoom chat',
    'Move each student into their own room',
];

const renderFlow = (props = {}) => render(
    <div style={{ blockSize: '100vh' }}>
        <SessionFlow {...props} />
    </div>
);

const nav = () => screen.getByRole('navigation', { name: 'Main' });
const stage = (name) => within(within(nav()).getByRole('list', { name: 'Session stages' }))
    .getByRole('button', { name: new RegExp(`^${name}`) });
const footer = () => screen.getByRole('group', { name: 'Session stages' });
const title = (name) => screen.findByRole('heading', { level: 1, name });
const checklist = () => screen.getByRole('region', { name: 'Join and record' });
const step = (n) => within(checklist()).getByRole('checkbox', { name: STEPS[n] });

/** Fake timers that still let the page's own short waits run, and a tutor who presses at their pace. */
const withClock = () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
};

describe('Get ready: the tip', () => {
    it('opens on the tip from the last feedback, its source and Learn more saying what each holds', async () => {
        renderFlow();
        await title('Get ready');
        const tip = screen.getByText('Next time, try asking Iris to walk you through her work before you move on.');
        expect(tip).toHaveAccessibleDescription('From your Nov 2 to 13 feedback · AI Coach, approved by Sam R. · Seen in 3 sessions, Iris is on your likely list');
        expect(screen.getByRole('button', { name: 'Learn more' }))
            .toHaveAccessibleDescription('Lesson · Asking students to explain their work · 6 min. Clip · How Diego did it · 0:42');
    });

    it('draws a supervisor\'s item with its source and no Learn more', async () => {
        renderFlow({ tip: GET_READY_TIPS.supervisorItem });
        await title('Get ready');
        expect(screen.getByText('Plan one step to name when a student says “I can’t do this.”'))
            .toHaveAccessibleDescription('From your Nov 2 to 13 feedback · Sam R. · Before the session');
        expect(screen.queryByRole('button', { name: 'Learn more' })).toBeNull();
    });

    it('gives a first-session tutor a general tip with Learn more', async () => {
        renderFlow({ tip: GET_READY_TIPS.firstSession });
        await title('Get ready');
        expect(screen.getByText('Ask a student to explain their thinking out loud. It shows you where they are stuck.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Learn more' })).toBeInTheDocument();
    });

    it('hands Learn more to the host', async () => {
        const user = userEvent.setup();
        const onLearnMore = vi.fn();
        renderFlow({ onLearnMore });
        await title('Get ready');
        await user.click(screen.getByRole('button', { name: 'Learn more' }));
        expect(onLearnMore).toHaveBeenCalledWith(GET_READY_TIPS.lastFeedback);
    });
});

describe('Get ready: Join and record', () => {
    it('lists the four steps in order, the second and third with their second line, none checked', async () => {
        renderFlow();
        await title('Get ready');
        const boxes = within(checklist()).getAllByRole('checkbox');
        expect(boxes.map((b) => b.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false', 'false']);
        STEPS.forEach((_, n) => expect(boxes[n]).toBe(step(n)));
        expect(step(1)).toHaveAccessibleDescription('Choose Record on this computer. Zoom saves the file when you leave so you can upload it in Reflect.');
        expect(step(2)).toHaveAccessibleDescription('Checks itself when your lead finishes assignments.');
        expect(step(0)).not.toHaveAccessibleDescription();
        expect(step(3)).not.toHaveAccessibleDescription();
    });

    it('lets the tutor check a step by its box or its words, and not the step that checks itself', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Get ready');
        await user.click(step(0));
        expect(step(0)).toBeChecked();
        await user.click(screen.getByText(STEPS[1]));
        expect(step(1)).toBeChecked();
        await user.click(step(0));
        expect(step(0)).not.toBeChecked();

        expect(step(2)).toHaveAttribute('aria-readonly', 'true');
        await user.click(step(2));
        expect(step(2)).not.toBeChecked();
    });

    it('comes with the room range step checked once the lead has finished assignments', async () => {
        renderFlow({ initialChecked: ['room-range'] });
        await title('Get ready');
        expect(step(2)).toBeChecked();
        expect(step(2)).toHaveAttribute('aria-readonly', 'true');
    });

    it('keeps the checklist across stages and sessions', async () => {
        const user = userEvent.setup();
        renderFlow();
        await title('Get ready');
        await user.click(step(0));
        await user.click(within(footer()).getByRole('button', { name: 'Next: Work with students' }));
        await title('Work with students');
        await user.click(within(footer()).getByRole('button', { name: 'Back: Get ready' }));
        await title('Get ready');
        expect(step(0)).toBeChecked();

        await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
        await user.click(await screen.findByRole('menuitem', { name: 'Westview K-8 · Mr. Okafor · today 2:15' }));
        await title('Get ready');
        expect(step(0)).not.toBeChecked();

        await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
        await user.click(await screen.findByRole('menuitem', { name: 'Lincoln Middle · Ms. Whitaker · today 3:30' }));
        await title('Get ready');
        expect(step(0)).toBeChecked();
    });

    it('keeps the checklist through Save and exit when the host holds the sessions', async () => {
        const user = userEvent.setup();
        const Host = () => {
            const view = useSessionView();
            const [open, setOpen] = useState(true);
            return open
                ? <SessionFlow view={view} onLeave={() => setOpen(false)} />
                : <Button text="Open session" onClick={() => setOpen(true)} />;
        };
        render(<div style={{ blockSize: '100vh' }}><Host /></div>);
        await title('Get ready');
        await user.click(step(3));
        await user.click(within(footer()).getByRole('link', { name: 'Save and exit' }));
        await user.click(screen.getByRole('button', { name: 'Open session' }));
        await title('Get ready');
        expect(step(3)).toBeChecked();
    });
});

// Last in the file: a fake clock leaves the menus' timers behind it, so nothing after these opens a menu.
describe('Get ready: moving on by itself', () => {
    it('moves on to Work with students a beat after the last step, focus on its title and Get ready done', async () => {
        const user = withClock();
        renderFlow({ initialChecked: ['room-range'] });
        await title('Get ready');
        await user.click(step(0));
        await user.click(step(1));
        await user.click(step(3));
        expect(screen.getByRole('heading', { level: 1, name: 'Get ready' }), 'not before the beat').toBeInTheDocument();

        await act(async () => { vi.advanceTimersByTime(520); });
        const work = await title('Work with students');
        await waitFor(() => expect(work).toHaveFocus());
        expect(stage('Work with students')).toHaveAttribute('aria-current', 'page');
        expect(stage('Get ready')).toHaveTextContent('Done');
    });

    it('stays put when the tutor unchecks a step within the beat', async () => {
        const user = withClock();
        renderFlow({ initialChecked: ['room-range'] });
        await title('Get ready');
        await user.click(step(0));
        await user.click(step(1));
        await user.click(step(3));
        await user.click(step(3));
        await act(async () => { vi.advanceTimersByTime(2000); });
        expect(screen.getByRole('heading', { level: 1, name: 'Get ready' })).toBeInTheDocument();
        expect(stage('Get ready')).not.toHaveTextContent('Done');
    });

    it('does not move on while the room range step is still waiting on the lead', async () => {
        const user = withClock();
        renderFlow();
        await title('Get ready');
        await user.click(step(0));
        await user.click(step(1));
        await user.click(step(3));
        await act(async () => { vi.advanceTimersByTime(2000); });
        expect(screen.getByRole('heading', { level: 1, name: 'Get ready' })).toBeInTheDocument();
    });
});
