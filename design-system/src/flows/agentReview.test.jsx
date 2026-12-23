// @vitest-environment jsdom
import { readQuestion } from '@/storybook-docs/lib/read-question.js';
import React, { useState } from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { AiChat, askPerson, Button, ButtonItem, Frame, Modal, DropdownMenu, PromptInput, TextField } from '@/components';
import { startAgentBridge } from '@/lib/agentBridge';
import { useAgentReview } from '@/lib/agentReview';
import { heard } from '@/lib/heard';
import { ATTENDANCE_REVIEW } from './toolkit/session/attendanceReview.js';
import StudentTable from './toolkit/session/StudentTable.jsx';
import { attendanceOf, pick } from './toolkit/session/studentRowsTesting.js';
import { AgentReviewStatus, ReviewList } from './shared/agentReview/AgentReview.jsx';

/**
 * A person reviews an agent's changes, in the table and in the list. Both
 * views run the same tests, since both read one plan.
 */
const NAMES = { ana: 'Ana Reyes', ben: 'Ben Okafor', cleo: 'Cleo Tran', dev: 'Dev Patel', eli: 'Eli Novak' };
const STUDENTS = Object.entries(NAMES).map(([id, name]) => ({ id, name, initials: name.split(' ').map((w) => w[0]).join('') }));
const BEFORE = { cleo: { attendance: 'Present', engagement: 'Fully engaged' } };
const CHANGES = [
    { record: 'ana', to: 'Present', why: 'In the call from the start' },
    { record: 'ben', to: 'Absent', why: 'Never joined the Zoom call' },
    { record: 'cleo', to: 'Late', why: 'Joined 12 minutes late' },
    { record: 'dev', to: 'Present', why: 'Joined 1 minute in' },
].map((change) => ({ field: 'attendance', ...change }));

// What the page does with a save, and what changes under a review, from outside it.
let page;
const Host = ({ view = 'table', onSave = () => {}, assistant = 'the AI assistant', timeout, server }) => {
    const [records, setRecords] = useState(BEFORE);
    const [students, setStudents] = useState(STUDENTS);
    const put = (id, record) => setRecords((all) => ({ ...all, [id]: record }));
    page = { put, setStudents };
    const save = (id, record) => { onSave(id, record); return server ? server(id, record, put) : put(id, record); };
    const review = useAgentReview({
        fields: ATTENDANCE_REVIEW, subjects: students, records, onSave: save, assistant, timeout,
        tableIds: view === 'table' ? students.map((s) => s.id) : [],
    });
    return (
        <>
            <AgentReviewStatus review={review} />
            <input aria-label="Note" />
            <Button text="Elsewhere" />
            <DropdownMenu trigger={<Button text="More" />} ><ButtonItem>Print</ButtonItem></DropdownMenu>
            <StudentTable students={students} recorded={records} onRecord={save} review={review} />
            <ReviewList review={review} />
            <Button text="Remove tutor" data-agent-confirm="Removes Ben Carter from PLUS" />
            <output data-testid="records">{JSON.stringify(records)}</output>
        </>
    );
};

const start = (options) => startAgentBridge({ ask: askPerson, isPersonThere: () => true, ...options });
const propose = (agent, changes = CHANGES) => agent.act({ steps: [{ ref: 'Changes to review', action: 'proposeChanges', args: [changes] }] });
const open = async (props) => {
    const onSave = vi.fn();
    const agent = start();
    const user = userEvent.setup();
    const result = render(<Host onSave={onSave} {...props} />);
    let handed;
    await act(async () => { handed = await propose(agent); });
    expect(handed.ok, JSON.stringify(handed)).toBe(true);
    return { agent, user, onSave, ...result };
};
const records = () => JSON.parse(screen.getByTestId('records').textContent);
const attendance = (id) => records()[id]?.attendance ?? null;
const button = (name) => screen.getByRole('button', { name });
const hears = (text) => waitFor(() => expect(heard()).toContain(text));
const rowNames = () => within(screen.getByRole('table', { name: 'Students' })).getAllByRole('row').slice(1).map((row) => Object.values(NAMES).find((n) => row.textContent.includes(n)));
const finished = () => screen.getByRole('group', { name: 'Review finished' });

afterEach(async () => {
    cleanup();
    vi.useRealTimers();
    delete window.agent;
    document.body.innerHTML = '';
});

describe.each(['table', 'list'])('reviewing in the %s', (view) => {
    it('nothing is saved until a person keeps it', async () => {
        const { user, onSave } = await open({ view });
        expect(onSave).not.toHaveBeenCalled();
        expect(records()).toEqual(BEFORE);
        await user.click(button('Keep Absent for Ben Okafor'));
        expect(onSave.mock.calls).toEqual([['ben', { attendance: 'Absent', engagement: null }]]);
    });

    it('one button keeps the routine changes only, and there is no Keep all', async () => {
        const { user } = await open({ view });
        expect(screen.queryByRole('button', { name: /keep all/i })).toBeNull();
        await user.click(button('Keep 2 Present'));
        expect([attendance('ana'), attendance('dev')]).toEqual(['Present', 'Present']);
        expect([attendance('ben'), attendance('cleo')]).toEqual([null, 'Present']);
        expect(screen.queryByRole('button', { name: /^Keep \d/ })).toBeNull();
    });

    it('after Keep and after Undo, focus is on the next change\'s name and the number left is said', async () => {
        const { user } = await open({ view });
        button('Keep Absent for Ben Okafor').focus();
        await user.keyboard('{Enter}');
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Cleo Tran$/));
        expect(document.activeElement.matches('button, a, input')).toBe(false);
        await hears('Kept Absent for Ben Okafor. 3 left.');

        button('Undo Late for Cleo Tran').focus();
        await user.keyboard(' ');
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ana Reyes$/));
        await hears('Left Cleo Tran as it was. 2 left.');
        expect(attendance('cleo')).toBe('Present');
    });

    it('Keep Present moves focus to the first change left', async () => {
        const { user } = await open({ view });
        await user.click(button('Keep 2 Present'));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        await hears('Kept 2 Present. 2 left.');
    });

    it('from a change\'s name, Tab reaches its Keep, then its Undo', async () => {
        const { user } = await open({ view });
        await user.click(button('Keep 2 Present'));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        await user.tab();
        if (view === 'table') {
            expect(attendanceOf(screen, 'Ben Okafor')).toHaveFocus();
            await user.tab();
        }
        expect(button('Keep Absent for Ben Okafor')).toHaveFocus();
        await user.tab();
        expect(button('Undo Absent for Ben Okafor')).toHaveFocus();
    });

    it('a person\'s edit during the review stays, and the agent\'s change is out of date', async () => {
        const { user, onSave } = await open({ view });
        await pick(user, screen, attendanceOf(screen, 'Ben Okafor'), 'Late');
        expect(attendance('ben')).toBe('Late');
        expect(screen.queryByRole('button', { name: 'Keep Absent for Ben Okafor' })).toBeNull();
        expect(screen.getByText(/Out of date\. This changed to Late\./)).toBeInTheDocument();
        await hears('Ben Okafor changed since, so that change is out of date. 3 left.');
        await user.click(button('Keep 2 Present'));
        expect(onSave.mock.calls.filter(([id]) => id === 'ben')).toHaveLength(1);
    });

    it('a routine change a person has edited is not kept with the rest', async () => {
        const { user } = await open({ view });
        await pick(user, screen, attendanceOf(screen, 'Ana Reyes'), 'Late');
        await user.click(button('Keep 1 Present'));
        expect([attendance('ana'), attendance('dev')]).toEqual(['Late', 'Present']);
    });

    it('an edit put back to the old value is still a person\'s', async () => {
        const { user } = await open({ view });
        await pick(user, screen, attendanceOf(screen, 'Cleo Tran'), 'Absent');
        await pick(user, screen, attendanceOf(screen, 'Cleo Tran'), 'Present');
        expect(screen.queryByRole('button', { name: 'Keep Late for Cleo Tran' })).toBeNull();
    });

    it('Undo all saves nothing', async () => {
        const { user, onSave } = await open({ view });
        await user.click(button('Undo all'));
        expect(onSave).not.toHaveBeenCalled();
        expect(finished()).toHaveTextContent('Nothing was changed.');
        expect(within(finished()).queryByRole('button', { name: 'Undo' })).toBeNull();
        await waitFor(() => expect(finished()).toHaveFocus());
    });

    it('closing midway keeps what was kept and saves nothing else', async () => {
        const { user, onSave, unmount } = await open({ view });
        await user.click(button('Keep Absent for Ben Okafor'));
        unmount();
        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('one Undo afterward puts back the values from before, except one edited since', async () => {
        const { user } = await open({ view });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Keep Absent for Ben Okafor'));
        await user.click(button('Keep Late for Cleo Tran'));
        expect(finished()).toHaveTextContent('4 changes saved.');
        await waitFor(() => expect(finished()).toHaveFocus());
        await pick(user, screen, attendanceOf(screen, 'Dev Patel'), 'Late');

        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect([attendance('ana'), attendance('ben'), attendance('dev')]).toEqual([null, null, 'Late']);
        expect(records().cleo).toEqual(BEFORE.cleo);
        expect(finished()).toHaveTextContent('3 changes undone. 1 changed since stays as it is.');
        expect(within(finished()).queryByRole('button', { name: 'Undo' })).toBeNull();
        await waitFor(() => expect(finished()).toHaveFocus());
    });

    it('Undo gives back the engagement that Absent had cleared', async () => {
        const { user, agent } = await open({ view });
        await user.click(button('Undo all'));
        await act(async () => { await propose(agent, [CHANGES[1], { ...CHANGES[2], to: 'Absent' }]); });
        await user.click(button('Keep Absent for Cleo Tran'));
        expect(records().cleo).toEqual({ attendance: 'Absent', engagement: null });
        await user.click(button('Undo Absent for Ben Okafor'));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect(records().cleo).toEqual(BEFORE.cleo);
    });

    it('nobody there: the plan is refused and nothing opens', async () => {
        const onSave = vi.fn();
        const agent = start({ isPersonThere: () => false });
        render(<Host view={view} onSave={onSave} />);
        const result = await propose(agent);
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Nobody is there to answer');
        expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('nobody answers in time: the review closes and saves nothing', async () => {
        const { onSave } = await open({ view, timeout: 60 });
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull());
        expect(onSave).not.toHaveBeenCalled();
        await hears('Nobody answered in time. Nothing was changed.');
    });

    it('nobody answers in time: focus stays in a field that has it', async () => {
        const { user } = await open({ view, timeout: 2600 });
        await user.type(screen.getByLabelText('Note'), 'Ask Ben');
        await waitFor(() => expect(finished()).toBeInTheDocument(), { timeout: 8000 });
        await pause(400);
        expect(screen.getByLabelText('Note')).toHaveFocus();
    }, 12000);

    it('names the assistant', async () => {
        await open({ view, assistant: 'Claude' });
        expect(screen.getAllByText(/^4 changes from Claude\.?$/).length).toBeGreaterThan(0);
    });
});

describe('an agent cannot approve its own plan', () => {
    const LABELS = ['Keep Absent for Ben Okafor', 'Undo Absent for Ben Okafor', 'Keep 2 Present', 'Undo all'];

    describe.each(['table', 'list'])('in the %s', (view) => {
        it('it neither reads the buttons nor presses them, by name, through what holds them, or by asking for hidden ones', async () => {
            const { agent, onSave } = await open({ view });
            const seen = JSON.stringify([agent.snapshot(), await agent.query({ text: 'Keep' }), await agent.query({ text: 'Undo' })]);
            LABELS.forEach((label) => expect(seen).not.toContain(label));
            // Pressing in an attendance menu or the marked button asks the person, which is its own test.
            const holders = agent.snapshot().filter((entry) => entry.actions.length && entry.component !== 'menu' && !entry.confirm).map((entry) => entry.ref);
            expect(holders.length).toBeGreaterThan(0);
            for (const label of LABELS) {
                expect((await agent.act({ steps: [{ ref: label, action: 'press' }] })).ok, label).toBe(false);
                for (const ref of holders) await agent.act({ steps: [{ ref, action: 'press', args: [label] }] });
            }
            expect(onSave).not.toHaveBeenCalled();
            expect(records()).toEqual(BEFORE);
            expect(button('Undo all')).toBeInTheDocument();
        }, 20000);

        it('another bridge, whose owner says yes to everything, cannot either', async () => {
            const { onSave } = await open({ view });
            const eager = createAgent({ allow: () => true });
            for (const label of LABELS) expect((await eager.act({ steps: [{ ref: label, action: 'press' }] })).ok).toBe(false);
            expect(onSave).not.toHaveBeenCalled();
        }, 20000);

        it('it cannot press the Undo afterward', async () => {
            const { agent, user } = await open({ view });
            await user.click(button('Keep 2 Present'));
            await user.click(button('Undo the other 2'));
            expect(JSON.stringify(agent.snapshot())).not.toContain('"Undo"');
            expect((await agent.act({ steps: [{ ref: 'Undo', action: 'press' }] })).ok).toBe(false);
            expect(attendance('ana')).toBe('Present');
        });
    });

    it('it cannot keep changes, or replace the plan, through the plan\'s own entry', async () => {
        const { agent, onSave } = await open();
        const entry = agent.snapshot().find((each) => each.component === 'agent-review');
        expect(entry.actions).toEqual(['proposeChanges']);
        expect(entry).toMatchObject({ left: 4, saved: 0, isOpen: true });
        for (const action of ['keep', 'keepRoutine', 'undoAll', 'close']) {
            expect((await agent.act({ steps: [{ ref: entry.ref, action, args: ['ben:attendance'] }] })).ok).toBe(false);
        }
        const again = await propose(agent, [CHANGES[0], CHANGES[3]]);
        expect(again.ok).toBe(false);
        expect(JSON.stringify(again)).toContain('already reviewing');
        expect(onSave).not.toHaveBeenCalled();
    });

    it('without this bridge the plan waits for a person, like any marked action', async () => {
        const agent = createAgent();
        render(<Host />);
        const result = await propose(agent);
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull();
    });
});

describe('one table, two shapes', () => {
    it('changes that need a look come first, and the usual order and columns return after', async () => {
        const { user } = await open();
        expect(rowNames()).toEqual(['Ben Okafor', 'Cleo Tran', 'Ana Reyes', 'Dev Patel', 'Eli Novak']);
        await user.click(button('Keep Absent for Ben Okafor'));
        expect(rowNames()[0], 'a decided row holds its place').toBe('Ben Okafor');
        await user.click(button('Undo the other 3'));
        expect(rowNames()).toEqual(Object.values(NAMES));
        expect(screen.getByRole('columnheader', { name: 'Engagement' })).toBeInTheDocument();
    });

    it('the table and the list are never both the review', async () => {
        await open({ view: 'table' });
        expect(screen.queryByRole('region', { name: 'Changes to review' })).toBeNull();
        expect(screen.getAllByRole('button', { name: 'Undo all' })).toHaveLength(1);
        cleanup();
        delete window.agent;
        await open({ view: 'list' });
        expect(screen.queryByRole('columnheader', { name: 'Why' })).toBeNull();
        expect(screen.getAllByRole('button', { name: 'Undo all' })).toHaveLength(1);
    });

    it('both give the same count, reasons and routine button', async () => {
        const read = () => ['Never joined the Zoom call', 'Joined 12 minutes late', 'Check 2 yourself', '4 changes from the AI assistant', 'Keep 2 Present']
            .map((text) => Boolean(document.body.textContent.includes(text)));
        await open({ view: 'table' });
        const inTable = read();
        cleanup();
        delete window.agent;
        await open({ view: 'list' });
        expect(read().filter((_, i) => i !== 2)).toEqual(inTable.filter((_, i) => i !== 2));
        expect(inTable).toEqual([true, true, true, true, true]);
    });
});

describe.each(['table', 'list'])('a plan that arrives while a person is busy, for the %s', (view) => {
    const arrive = async (busy, changes) => {
        const onSave = vi.fn();
        const agent = start();
        const user = userEvent.setup();
        const result = render(<Host view={view} onSave={onSave} />);
        await busy(user);
        const held = document.activeElement;
        let handed;
        await act(async () => { handed = await propose(agent, changes); });
        expect(handed.ok, JSON.stringify(handed)).toBe(true);
        return { agent, user, onSave, handed, held, ...result };
    };
    const isOpen = () => screen.queryByRole('button', { name: 'Undo all' }) !== null;
    const stays = async () => { await act(() => new Promise((done) => { setTimeout(done, 700); })); expect(isOpen()).toBe(false); };
    const typing = async (user) => { await user.click(screen.getByLabelText('Note')); await user.keyboard('Ben is'); };

    it('waits while they type, tells the agent so, and shows once they leave the field', async () => {
        const { agent, user, handed, held } = await arrive(typing);
        expect(JSON.stringify(handed)).toMatch(/waiting/i);
        await stays();
        expect(held).toHaveFocus();
        expect(heard()).toBe('');
        expect(agent.snapshot().find((each) => each.component === 'agent-review')).toMatchObject({ isOpen: false, isWaiting: true });
        await user.keyboard(' late');
        expect(held).toHaveValue('Ben is late');
        await user.tab();
        await waitFor(() => expect(isOpen()).toBe(true));
        await hears('4 changes from the AI assistant to check. Nothing is saved yet.');
        expect(button('Elsewhere'), 'where they went').toHaveFocus();
    });

    it('a question asked in a composer: the plan shows, and the next letter still lands there', async () => {
        const agent = start();
        const user = userEvent.setup();
        let asked;
        render(<><PromptInput label="Message" onSubmit={() => { asked = Promise.resolve().then(() => propose(agent)); }} /><Host view={view} /></>);
        const box = screen.getByLabelText('Message');
        await user.type(box, 'Mark who joined{Enter}');
        await act(async () => { expect((await asked).ok).toBe(true); });
        await waitFor(() => expect(isOpen()).toBe(true));
        await act(() => new Promise((done) => { setTimeout(done, 400); }));
        expect(box).toHaveFocus();
        await user.keyboard('t');
        expect(box).toHaveValue('t');
    });

    it('a half-written note: the plan shows after a pause, with the note and focus as they were', async () => {
        const { user, held } = await arrive(typing);
        await waitFor(() => expect(isOpen()).toBe(true), { timeout: 4000 });
        await act(() => new Promise((done) => { setTimeout(done, 400); }));
        expect(held).toHaveFocus();
        await user.keyboard(' late');
        expect(held).toHaveValue('Ben is late');
    }, 10000);

    it('never shows while they keep typing', async () => {
        const { user } = await arrive(typing);
        for (let i = 0; i < 7; i += 1) {
            await act(() => new Promise((done) => { setTimeout(done, 500); }));
            await user.keyboard('a');
            expect(isOpen()).toBe(false);
        }
    }, 10000);

    it('waits while a menu is open', async () => {
        const { user } = await arrive((u) => u.click(button('More')));
        await stays();
        expect(screen.getByRole('menuitem', { name: 'Print' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(isOpen()).toBe(true));
    });

    it('waits while an attendance menu is open, and their pick there wins', async () => {
        const { user, onSave } = await arrive((u) => u.click(attendanceOf(screen, 'Ben Okafor')));
        await stays();
        await user.click(screen.getByRole('menuitem', { name: 'Late' }));
        await waitFor(() => expect(isOpen()).toBe(true));
        expect(screen.queryByRole('button', { name: 'Keep Absent for Ben Okafor' })).toBeNull();
        expect(screen.getByText('Out of date. This changed to Late.')).toBeInTheDocument();
        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['over the page', false],
        ['in place, as the student pop-up is', true],
    ])('waits while a Modal is open %s', async (_, inline) => {
        const modal = render(<Modal open inline={inline} onOpenChange={() => {}} title="Settings">Body</Modal>);
        await arrive(() => {});
        await stays();
        modal.unmount();
        await waitFor(() => expect(isOpen()).toBe(true));
    });

    it('checks the plan again before it shows: a change made and put back is still a person\'s, a missing row goes', async () => {
        const { user } = await arrive(typing);
        act(() => page.put('cleo', { attendance: 'Absent', engagement: null }));
        act(() => page.put('cleo', BEFORE.cleo));
        act(() => page.setStudents(STUDENTS.filter(({ id }) => id !== 'ana')));
        await user.tab();
        await waitFor(() => expect(isOpen()).toBe(true));
        await hears('2 changes from the AI assistant to check.');
        expect(screen.queryByRole('button', { name: 'Keep Late for Cleo Tran' })).toBeNull();
        expect(button('Keep 1 Present')).toBeInTheDocument();
    });

    it('does not open when nothing in it applies any more', async () => {
        const { user, onSave } = await arrive(typing, [CHANGES[0], CHANGES[1]]);
        act(() => { page.put('ana', { attendance: 'Late', engagement: null }); page.put('ben', { attendance: 'Late', engagement: null }); });
        await user.tab();
        await hears('The changes from the AI assistant no longer apply. Nothing was saved.');
        expect(isOpen()).toBe(false);
        expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('refuses a second plan while the first waits', async () => {
        const { agent } = await arrive(typing);
        const again = await propose(agent, [CHANGES[0], CHANGES[3]]);
        expect(again.ok).toBe(false);
        expect(JSON.stringify(again)).toContain('already waiting');
    });

    it('leaves focus on a control that stays', async () => {
        await arrive((user) => user.click(button('Elsewhere')));
        expect(isOpen()).toBe(true);
        await act(() => new Promise((done) => { setTimeout(done, 400); }));
        expect(button('Elsewhere')).toHaveFocus();
    });
});

describe('focus as the table changes shape', () => {
    it('a plan waits for as long as a field in that table has focus, even an empty one', async () => {
        const agent = start();
        render(<Host />);
        const field = document.createElement('input');
        screen.getByRole('table', { name: 'Students' }).rows[1].cells[0].append(field);
        act(() => field.focus());
        await act(async () => { await propose(agent); });
        await act(() => new Promise((done) => { setTimeout(done, 2800); }));
        expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull();
        act(() => { field.remove(); });
        await waitFor(() => expect(button('Undo all')).toBeInTheDocument());
    }, 10000);

    it('a waiting plan whose table comes back also waits for a field in it', async () => {
        const agent = start();
        const user = userEvent.setup();
        const { rerender } = render(<Host view="list" />);
        await user.click(button('More'));
        await act(async () => { await propose(agent); });
        rerender(<Host />);
        await user.keyboard('{Escape}');
        const field = document.createElement('input');
        screen.getByRole('table', { name: 'Students' }).rows[1].cells[0].append(field);
        act(() => field.focus());
        await pause(900);
        expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull();
        expect(field).toHaveFocus();
        act(() => { field.remove(); });
        await waitFor(() => expect(button('Undo all')).toBeInTheDocument());
    });

    it('goes to the first name when the control that had it is gone', async () => {
        const agent = start();
        render(<Host />);
        act(() => button('Notes and goals, Dev Patel').focus());
        await act(async () => { await propose(agent); });
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
    });

    it('goes to the result when a person\'s own edit was the last change left', async () => {
        const { user } = await open();
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo Late for Cleo Tran'));
        attendanceOf(screen, 'Ben Okafor').focus();
        await pick(user, screen, attendanceOf(screen, 'Ben Okafor'), 'Late');
        await waitFor(() => expect(document.activeElement).not.toBe(document.body));
        expect(finished()).toBeInTheDocument();
    });

    it('running out of time leaves an open menu alone', async () => {
        const { user } = await open({ timeout: 250 });
        await user.click(attendanceOf(screen, 'Ben Okafor'));
        await act(() => new Promise((done) => { setTimeout(done, 600); }));
        expect(screen.getByRole('menuitem', { name: 'Late' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await hears('Nobody answered in time.');
    });
});

describe.each(['table', 'list'])('what can go wrong during a review in the %s', (view) => {
    it('every change is a row with its reason and its own Keep and Undo', async () => {
        const { user } = await open({ view });
        CHANGES.forEach(({ record, to, why }) => {
            expect(screen.getByText(why)).toBeInTheDocument();
            expect(button(`Keep ${to} for ${NAMES[record]}`)).toBeInTheDocument();
        });
        await user.click(button('Undo Present for Ana Reyes'));
        await user.click(button('Keep 1 Present'));
        expect([attendance('ana'), attendance('dev')]).toEqual([null, 'Present']);
    });

    it('says Undo all only before a decision, then how many others, then nothing for the last', async () => {
        const { user } = await open({ view });
        await user.click(button('Keep Absent for Ben Okafor'));
        expect(screen.queryByRole('button', { name: 'Undo all' })).toBeNull();
        expect(button('Undo the other 3')).toBeInTheDocument();
        await user.click(button('Keep 2 Present'));
        expect(screen.queryByRole('button', { name: /^Undo (all|the other)/ })).toBeNull();
        await user.click(button('Undo Late for Cleo Tran'));
        expect(finished()).toHaveTextContent('3 changes saved. 1 left as it was.');
    });

    it('a plan of only routine changes', async () => {
        const { agent, user } = await open({ view });
        await user.click(button('Undo all'));
        await act(async () => { await propose(agent, [CHANGES[0], CHANGES[3]]); });
        expect(screen.queryByText(/Check .* yourself/)).toBeNull();
        await user.click(button('Keep 2 Present'));
        expect(finished()).toHaveTextContent('2 changes saved.');
    });

    it('a plan with no routine change has no button for them', async () => {
        const { agent, user } = await open({ view });
        await user.click(button('Undo all'));
        await act(async () => { await propose(agent, [CHANGES[1], CHANGES[2]]); });
        expect(screen.queryByRole('button', { name: /^Keep \d/ })).toBeNull();
        expect(screen.queryByText(/^Marked/)).toBeNull();
        expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument();
    });

    it.each([
        ['is refused', () => Promise.reject(new Error('offline'))],
        ['throws', () => { throw new Error('offline'); }],
        ['shows, then rolls back', async (id, record, put) => { put(id, record); await Promise.resolve(); put(id, BEFORE[id]); throw new Error('offline'); }],
    ])('a save that %s puts the change back to decide', async (_, server) => {
        const { user } = await open({ view, server });
        await user.click(button('Keep Absent for Ben Okafor'));
        await hears('Could not save Ben Okafor. 4 left.');
        expect(screen.getByText(/^Could not save\. Try again\./)).toBeInTheDocument();
        expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument();
        expect(attendance('ben')).toBeNull();
    });

    it('a failed save after the last decision opens the review again, and trying again works', async () => {
        let isDown = true;
        const server = (id, record, put) => (isDown && id === 'ben' ? Promise.reject(new Error('offline')) : put(id, record));
        const { user } = await open({ view, server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Keep Late for Cleo Tran'));
        await user.click(button('Keep Absent for Ben Okafor'));
        await hears('Could not save Ben Okafor. 1 left.');
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        isDown = false;
        await user.click(button('Keep Absent for Ben Okafor'));
        expect(finished()).toHaveTextContent('4 changes saved.');
    });

    it('a save that comes back different counts as changed since, and Undo leaves it', async () => {
        const server = (id, record, put) => put(id, id === 'dev' ? { attendance: 'Late', engagement: null } : record);
        const { user } = await open({ view, server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        expect(finished()).toHaveTextContent('1 change saved. 2 left as they were. 1 changed since.');
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect([attendance('ana'), attendance('dev')]).toEqual([null, 'Late']);
        expect(finished()).toHaveTextContent('1 change undone. 1 changed since stays as it is.');
    });

    it('Undo works while a save is still on its way, and says so when it fails', async () => {
        let isDown = false;
        const server = (id, record, put) => (isDown ? Promise.reject(new Error('offline')) : put(id, record));
        const { user } = await open({ view, server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        isDown = true;
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        await hears('Could not undo Ana Reyes, Dev Patel.');
        isDown = false;
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect([attendance('ana'), attendance('dev')]).toEqual([null, null]);
    });

    /** A server that answers when told to. `saved` is what it holds, in the order the answers came. */
    const slowServer = () => {
        const calls = [];
        const saved = {};
        const server = (id, record, put) => new Promise((done, reject) => {
            calls.push({
                id, record,
                land: () => { saved[id] = record; put(id, record); done(); },
                settle: done,
                fail: () => reject(new Error('offline')),
            });
        });
        return { server, calls, saved };
    };

    it('an Undo pressed while its save is on its way goes after it, so the old value is what stays', async () => {
        const { server, calls, saved } = slowServer();
        const { user, unmount } = await open({ view, server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect(finished()).toHaveTextContent('Undoing 2 changes…');
        expect(calls.map(({ id }) => id)).toEqual(['ana', 'dev']);
        await act(async () => { calls[0].land(); });
        expect(calls.slice(2).map(({ id, record }) => [id, record])).toEqual([['ana', { attendance: null, engagement: null }]]);
        // Even once the page is gone: the person pressed it.
        unmount();
        await act(async () => { calls[1].land(); });
        await act(async () => { calls.slice(2).forEach(({ land }) => land()); });
        expect([saved.ana.attendance, saved.dev.attendance]).toEqual([null, null]);
    });

    it('the result says a change is undone only once the page shows it, and each step is said once', async () => {
        const { server, calls } = slowServer();
        const { user } = await open({ view, server });
        const said = [];
        const listen = new MutationObserver(() => { const text = heard(); if (/undo/i.test(text) && said.at(-1) !== text) said.push(text); });
        listen.observe(document.body, { subtree: true, childList: true, characterData: true });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await act(async () => { calls[0].land(); });
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect(finished()).toHaveTextContent('Undoing 2 changes…');
        await hears('Undoing 2 changes…');
        await act(async () => { calls[2].land(); });
        expect(attendance('ana')).toBeNull();
        expect(finished()).toHaveTextContent('1 change undone. 1 is waiting.');
        await hears('1 change undone. 1 is waiting.');
        await act(async () => { calls[1].land(); });
        expect(finished(), 'its save has only just landed').toHaveTextContent('1 is waiting.');
        await act(async () => { calls[3].land(); });
        expect(finished()).toHaveTextContent('2 changes undone.');
        await hears('2 changes undone.');
        await pause(400);
        listen.disconnect();
        expect(said).toEqual(['Undoing 2 changes…', '1 change undone. 1 is waiting.', '2 changes undone.']);
    });

    it('an Undo that shows at once is said once, as done', async () => {
        const { user } = await open({ view });
        const said = [];
        const listen = new MutationObserver(() => { if (/undo/i.test(heard()) && said.at(-1) !== heard()) said.push(heard()); });
        listen.observe(document.body, { subtree: true, childList: true, characterData: true });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect(finished()).toHaveTextContent('2 changes undone.');
        await hears('2 changes undone.');
        await pause(400);
        listen.disconnect();
        expect(said).toEqual(['2 changes undone.']);
    });

    it('an Undo that can no longer be sent says why', async () => {
        const { server, calls } = slowServer();
        const { user } = await open({ view, server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        act(() => page.setStudents((all) => all.filter((s) => s.id !== 'ana')));
        await act(async () => { calls[0].land(); calls[1].land(); });
        await act(async () => { calls[2].fail(); });
        expect(finished()).toHaveTextContent('1 change saved.');
        expect(finished()).toHaveTextContent('1 no longer on this page.');
        await hears('Could not undo Dev Patel.');
    });

    it('a save that fails after its Undo is not reported, and there is nothing left to undo', async () => {
        const { server, calls } = slowServer();
        const { user } = await open({ view, server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        await act(async () => { calls.forEach(({ fail }) => fail()); });
        await pause(300);
        expect(screen.queryByText(/Could not/)).toBeNull();
        expect(heard()).not.toContain('Could not');
        expect(calls).toHaveLength(2);
        expect(finished()).toHaveTextContent('2 changes undone.');
    });

    it('an edit made before a waiting Undo goes is kept', async () => {
        const { server, calls } = slowServer();
        const { user } = await open({ view, server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        act(() => page.put('ana', { attendance: 'Late' }));
        await act(async () => { calls[0].settle(); calls[1].land(); });
        expect(calls.slice(2).map(({ id }) => id)).toEqual(['dev']);
        expect(attendance('ana')).toBe('Late');
    });

    it('a student who leaves the page mid-review takes the change along, and focus is not lost', async () => {
        const { user, onSave } = await open({ view });
        await user.click(button('Keep 2 Present'));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        act(() => page.setStudents(STUDENTS.filter(({ id }) => id !== 'ben' && id !== 'dev')));
        await hears('Ben Okafor is no longer on this page. 1 left.');
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Cleo Tran$/));
        await user.click(button('Undo Late for Cleo Tran'));
        expect(finished()).toHaveTextContent('2 changes saved. 1 left as it was. 1 no longer on this page.');
        onSave.mockClear();
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect(onSave.mock.calls.map(([id]) => id)).toEqual(['ana']);
        expect(finished()).toHaveTextContent('1 change undone. 2 no longer on this page.');
    });

    it('a hidden tab saves nothing and keeps the review and focus as they were', async () => {
        const { user, onSave } = await open({ view });
        await user.click(button('Undo Absent for Ben Okafor'));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Cleo Tran$/));
        const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        act(() => { document.dispatchEvent(new Event('visibilitychange')); });
        await act(() => new Promise((done) => { setTimeout(done, 400); }));
        visibility.mockRestore();
        act(() => { document.dispatchEvent(new Event('visibilitychange')); });
        expect(onSave).not.toHaveBeenCalled();
        expect(document.activeElement).toHaveTextContent(/^Cleo Tran$/);
        await user.click(button('Keep Late for Cleo Tran'));
        expect(attendance('cleo')).toBe('Late');
    });
});

it('a review whose table leaves the screen carries on in the list', async () => {
    const agent = start();
    const user = userEvent.setup();
    const { rerender } = render(<Host view="table" />);
    await act(async () => { await propose(agent); });
    await user.click(button('Keep Absent for Ben Okafor'));
    rerender(<Host view="list" />);
    expect(screen.getByText('Check these yourself')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Keep Late for Cleo Tran' })).toHaveLength(1);
});

describe('another question while the list is open', () => {
    it('opens one Modal, and the list is there after', async () => {
        const { agent, user } = await open({ view: 'list' });
        const done = agent.act({ steps: [{ ref: 'Remove tutor', action: 'press' }] });
        const dialog = await screen.findByRole('alertdialog');
        expect(document.querySelectorAll('.plus-modal-blanket')).toHaveLength(1);
        await readQuestion();
        await user.click(within(dialog).getByRole('button', { name: "Don't allow" }));
        expect((await done).ok).toBe(false);
        expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument();
    });
});

/** Every live region on the page that is saying this, and is not behind something. */
const sayers = (text) => [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')]
    .filter((el) => el.textContent.includes(text) && !el.closest('[inert]'));
const pause = (ms) => act(() => new Promise((done) => { setTimeout(done, ms); }));

/** The same page in a Frame, as an app draws it: the list in the Panel, where a chat may have been. */
const Framed = ({ chat, ...options }) => {
    const [records, setRecords] = useState(BEFORE);
    const [isChatOpen, setIsChatOpen] = useState(true);
    const save = options.server ?? ((id, record) => setRecords((all) => ({ ...all, [id]: record })));
    const review = useAgentReview({ fields: ATTENDANCE_REVIEW, subjects: STUDENTS, records, onSave: save, ...options });
    const isList = review.view === 'list';
    return (
        <Frame
            sidebar={<div>Nav</div>}
            panel={isList || !chat ? <ReviewList review={review} /> : <TextField label="Message" />}
            panelKind="ai"
            panelLabel="Side panel"
            panelOpen={isList || (Boolean(chat) && isChatOpen)}
            onPanelOpenChange={(isOpen) => { if (isList) review.close(); else setIsChatOpen(isOpen); }}
            panelStorageKey={null}
            panelTakesFocus={review.takesFocus}
        >
            <AgentReviewStatus review={review} />
            <Button text="Elsewhere" />
            {options.tableIds?.length > 0 && <StudentTable students={STUDENTS} recorded={records} onRecord={save} review={review} />}
            <output data-testid="records">{JSON.stringify(records)}</output>
        </Frame>
    );
};
const usualWidth = window.innerWidth;
const setWidth = (width) => { window.innerWidth = width; window.dispatchEvent(new Event('resize')); };
const openFramed = async (width, props) => {
    setWidth(width);
    const agent = start();
    const user = userEvent.setup();
    render(<Framed {...props} />);
    let handed;
    await act(async () => { handed = await propose(agent); });
    expect(handed.ok, JSON.stringify(handed)).toBe(true);
    return { agent, user };
};
const isReviewOpen = () => screen.queryByRole('button', { name: 'Keep Late for Cleo Tran' }) !== null;

describe('the list in a Frame', () => {
    afterEach(() => setWidth(usualWidth));
    const frameStep = async (agent, action, value) => {
        const { ref } = agent.snapshot().find((each) => each.component === 'frame');
        let result;
        await act(async () => { result = await agent.act({ steps: [{ ref, action, args: [value] }] }); });
        return result;
    };

    it.each([[1440, 'setPanelOpen', false], [390, 'setPanelOpen', false], [390, 'setSidebarOpen', true]])('at %i, an agent cannot close it with %s(%s), and is told why', async (width, action, value) => {
        const { agent, user } = await openFramed(width);
        const refused = await frameStep(agent, action, value);
        expect(refused.ok).toBe(false);
        expect(JSON.stringify(refused)).toMatch(/person is reviewing/i);
        expect(isReviewOpen()).toBe(true);

        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        const again = await frameStep(agent, action, value);
        expect(again.ok).toBe(false);
        expect(JSON.stringify(again)).toMatch(/can still undo/i);
        expect(within(finished()).getByRole('button', { name: 'Undo' })).toBeInTheDocument();

        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect((await frameStep(agent, action, value)).ok).toBe(true);
    });

    /** Runs every action an agent can see, with each value it might try, and says which one removed what a person needs. */
    const tryEverything = async (agent, isThere) => {
        const tried = [];
        for (const { ref, component, label, actions = [] } of agent.snapshot()) {
            // A page's own buttons act as the page wrote them.
            if (label === 'Elsewhere') continue;
            for (const action of actions) {
                for (const args of [[false], [true], [], ['Close'], ['Undo'], [null], [false]]) {
                    let result;
                    await act(async () => { result = await agent.act({ steps: [{ ref, action, args }] }); });
                    await act(async () => {});
                    tried.push(`${component}.${action}`);
                    expect(isThere(), `${component} "${label}" ${action}(${JSON.stringify(args)}) removed it: ${JSON.stringify(result)}`).toBe(true);
                }
            }
        }
        return tried;
    };

    it.each([1440, 390])('at %i, nothing an agent can do removes the review, or its result and Undo', async (width) => {
        const { agent, user } = await openFramed(width);
        expect(await tryEverything(agent, isReviewOpen)).toContain('dialog.setOpen');
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        const hasUndo = () => within(screen.queryByRole('group', { name: 'Review finished' }) ?? document.createElement('div')).queryByRole('button', { name: 'Undo' }) !== null;
        expect(hasUndo()).toBe(true);
        expect(await tryEverything(agent, hasUndo)).toContain('dialog.setOpen');
    }, 40000);

    it.each([1440, 390])('at %i, an agent that closes the Panel through its dialog is told why it may not', async (width) => {
        const { agent } = await openFramed(width);
        const { ref } = agent.snapshot().find((each) => each.component === 'dialog' && each.label === 'Side panel');
        let result;
        await act(async () => { result = await agent.act({ steps: [{ ref, action: 'setOpen', args: [false] }] }); });
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toMatch(/person is reviewing/i);
    });

    it('a person closes it as before', async () => {
        const { user } = await openFramed(390);
        await user.click(button('Close'));
        await waitFor(() => expect(isReviewOpen()).toBe(false));
    });

    it.each([1440, 390])('at %i, each decision is said once, where a screen reader can hear it', async (width) => {
        const { user } = await openFramed(width);
        await user.click(button('Keep Absent for Ben Okafor'));
        await waitFor(() => expect(sayers('Kept Absent for Ben Okafor. 3 left.')).toHaveLength(1));
    });

    it('at 700, a floating chat the agent was asked from gives way to the list, and comes back after', async () => {
        const { user } = await openFramed(700, { chat: true });
        await waitFor(() => expect(isReviewOpen()).toBe(true));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        await user.click(button('Close'));
        expect(await screen.findByLabelText('Message')).toBeInTheDocument();
        await waitFor(() => expect(screen.getByLabelText('Message').closest('.plus-frame__panel')).toContainElement(document.activeElement));
    });

    it('at 700, a half-written message in that chat holds the list back, even with focus elsewhere', async () => {
        setWidth(700);
        const agent = start();
        const user = userEvent.setup();
        render(<Framed chat />);
        await user.type(screen.getByLabelText('Message'), 'And');
        act(() => document.activeElement.blur());
        await act(async () => { expect((await propose(agent)).ok).toBe(true); });
        await pause(2800);
        expect(isReviewOpen()).toBe(false);
        expect(screen.getByLabelText('Message')).toHaveValue('And');
        await user.clear(screen.getByLabelText('Message'));
        await waitFor(() => expect(isReviewOpen()).toBe(true));
    }, 10000);
});

describe('what the page does by itself waits for the person too', () => {
    const oneLeft = async (props) => {
        const result = await open({ view: 'table', ...props });
        await result.user.click(button('Keep 2 Present'));
        return result;
    };

    it('a save that fails late does not reopen the review under an open menu', async () => {
        let fail;
        const server = (id, record, put) => { put(id, record); return id === 'ben' ? new Promise((_, reject) => { fail = () => { put(id, { attendance: null }); reject(new Error('offline')); }; }) : undefined; };
        const { user } = await oneLeft({ server });
        await user.click(button('Keep Late for Cleo Tran'));
        await user.click(button('Keep Absent for Ben Okafor'));
        await user.click(attendanceOf(screen, 'Dev Patel'));
        await act(async () => { fail(); });
        await pause(700);
        expect(screen.getByRole('menuitem', { name: 'Late' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Keep Absent for Ben Okafor' })).toBeNull();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument());
        await waitFor(() => expect(heard()).toContain('Could not save Ben Okafor. 1 left.'));
    });

    /** Two saves on their way, and one of them fails while the person types, so it is not shown yet. */
    const failUnseen = async () => {
        const fails = {};
        const result = await oneLeft({ server: (id) => new Promise((_, reject) => { fails[id] = reject; }) });
        await result.user.click(button('Keep Late for Cleo Tran'));
        await result.user.type(screen.getByLabelText('Note'), 'Ana');
        await act(async () => { fails.ana(new Error('offline')); });
        expect(screen.queryByRole('button', { name: 'Keep Present for Ana Reyes' })).toBeNull();
        return { ...result, fails };
    };

    it('undoing the rest leaves out a change that came back unseen, and says it failed', async () => {
        const { user } = await failUnseen();
        await user.click(button('Undo Absent for Ben Okafor'));
        await waitFor(() => expect(button('Keep Present for Ana Reyes')).toBeInTheDocument());
        await hears('Could not save Ana Reyes. Left Ben Okafor as it was. 1 left.');
    });

    it('the one Undo covers a save that failed unseen, so it neither comes back nor is reported', async () => {
        const fails = {};
        const { user } = await oneLeft({ server: (id) => new Promise((_, reject) => { fails[id] = reject; }) });
        await user.click(button('Undo the other 2'));
        await user.type(screen.getByLabelText('Note'), 'Ana');
        await act(async () => { fails.ana(new Error('offline')); });
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        await pause(300);
        expect(finished()).toHaveTextContent('1 change undone. 1 is waiting.');
        expect(heard()).not.toContain('Could not');
    });

    it('a value set and put back while its save is on its way is a person\'s, so a failure does not offer it again', async () => {
        const fails = {};
        const { user } = await oneLeft({ server: (id) => new Promise((_, reject) => { fails[id] = reject; }) });
        await user.click(button('Keep Late for Cleo Tran'));
        act(() => page.put('cleo', { ...BEFORE.cleo, attendance: 'Absent' }));
        act(() => page.put('cleo', BEFORE.cleo));
        await act(async () => { fails.cleo(new Error('offline')); });
        await pause(300);
        expect(screen.queryByRole('button', { name: 'Keep Late for Cleo Tran' })).toBeNull();
        expect(attendance('cleo')).toBe('Present');
    });

    it('a failure that came while they typed shows when they close the result, not after it is gone', async () => {
        const fails = {};
        const { user } = await oneLeft({ server: (id) => new Promise((_, reject) => { fails[id] = reject; }) });
        await user.click(button('Undo Late for Cleo Tran'));
        await user.click(button('Undo Absent for Ben Okafor'));
        await user.type(screen.getByLabelText('Note'), 'Ana');
        await act(async () => { fails.ana(new Error('offline')); });
        await user.click(button('Dismiss message'));
        await waitFor(() => expect(button('Keep Present for Ana Reyes')).toBeInTheDocument());
        await hears('Could not save Ana Reyes. 1 left.');
    });

    it('a record changed from outside does not end the review under an open menu', async () => {
        const { user } = await oneLeft();
        await user.click(button('Undo Late for Cleo Tran'));
        await user.click(attendanceOf(screen, 'Dev Patel'));
        act(() => page.put('ben', { attendance: 'Late', engagement: null }));
        await pause(700);
        expect(screen.getByRole('menuitem', { name: 'Absent' })).toBeInTheDocument();
        expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(finished()).toHaveTextContent('1 changed since.'));
    });

    it('a Keep pressed on a change that has gone out of date meanwhile saves nothing and does not say it did', async () => {
        const { user, onSave } = await open({ view: 'table' });
        await user.type(screen.getByLabelText('Note'), 'Ben');
        act(() => page.put('ben', { attendance: 'Late', engagement: null }));
        await user.click(button('Keep Absent for Ben Okafor'));
        expect(onSave).not.toHaveBeenCalled();
        await waitFor(() => expect(heard()).toBe('Ben Okafor changed since, so that change is out of date. 3 left.'));
    });

    it('its table leaving does not open the list over a note, and the list then takes focus from nobody', async () => {
        const agent = start();
        const user = userEvent.setup();
        setWidth(1440);
        const Moving = ({ tableIds }) => <Framed tableIds={tableIds} />;
        const { rerender } = render(<><input aria-label="Note" /><Moving tableIds={Object.keys(NAMES)} /></>);
        await act(async () => { await propose(agent); });
        await user.type(screen.getByLabelText('Note'), 'Ben is');
        rerender(<><input aria-label="Note" /><Moving tableIds={[]} /></>);
        await pause(700);
        expect(isReviewOpen()).toBe(false);
        await waitFor(() => expect(isReviewOpen()).toBe(true), { timeout: 4000 });
        await pause(400);
        expect(screen.getByLabelText('Note')).toHaveFocus();
        setWidth(usualWidth);
    }, 10000);
});

describe.each(['table', 'list'])('a finished review in the %s', (view) => {
    const keepSome = async (props) => {
        const result = await open({ view, ...props });
        await result.user.click(button('Keep 2 Present'));
        await result.user.click(button('Undo the other 2'));
        return result;
    };
    const NEXT = [CHANGES[1], CHANGES[2]];
    const closeIt = (user) => user.click(button(view === 'table' ? 'Dismiss message' : 'Close'));

    it('holds off a new plan while its Undo is there, says why, and takes one once it is closed', async () => {
        const { agent, user } = await keepSome();
        const refused = await propose(agent, NEXT);
        expect(refused.ok).toBe(false);
        expect(JSON.stringify(refused)).toMatch(/can still undo/i);
        expect(JSON.stringify(refused)).toContain('5 minutes');
        expect(within(finished()).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
        await closeIt(user);
        await waitFor(() => expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull());
        await waitFor(() => expect(document.activeElement).not.toBe(document.body));
        await act(async () => { expect((await propose(agent, NEXT)).ok).toBe(true); });
        await waitFor(() => expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument());
    });

    it('closes by itself after the same wait, but not under an open menu', async () => {
        const { agent, user } = await keepSome({ timeout: 400 });
        await user.click(button('More'));
        await pause(900);
        expect(finished()).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull());
        expect(attendance('ana')).toBe('Present');
        await act(async () => { expect((await propose(agent, NEXT)).ok).toBe(true); });
    });

    /** The words on the Flags in view. A screen reader's copy of them stays on the page after a Flag goes. */
    const flags = () => [...document.querySelectorAll('.plus-flag')].map((each) => each.textContent).join(' ');
    const flagSays = (words) => waitFor(() => expect(flags()).toContain(words), { timeout: 3000 });

    it('a save with no answer after 30 seconds is said to be unsure, until it answers', async () => {
        // 30 seconds pass in one, and every other wait keeps its length.
        const wait = window.setTimeout;
        const timer = vi.spyOn(window, 'setTimeout').mockImplementation((run, ms, ...args) => wait(run, ms === 30000 ? 1000 : ms, ...args));
        onTestFinished(() => timer.mockRestore());
        const answers = [];
        const { agent, user } = await open({ view, server: () => new Promise((done) => { answers.push(done); }) });
        await user.click(button('Keep Absent for Ben Okafor'));
        expect(screen.queryByText(/may not have saved/)).toBeNull();
        await flagSays('Changes for Ben Okafor may not have saved');
        expect(flags()).toContain('Finish this review, then reload the page.');
        await user.click(button('Undo the other 3'));
        expect(flags(), 'its Undo is still on offer').toContain('Finish this review');
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        expect(flags()).toContain('Keep this page open. Your Undo is waiting.');
        const refused = await propose(agent, NEXT);
        expect(JSON.stringify(refused)).toMatch(/has not finished for Ben Okafor/);
        // The Undo that waited is a save of its own. With its 30 seconds back, the Flag can't return for it here.
        timer.mockRestore();
        await act(async () => { answers[0](); });
        await waitFor(() => expect(answers).toHaveLength(2));
        await waitFor(() => expect(flags()).not.toMatch(/may not have saved/));
    });

    /** A server whose saves land only when told, and whose 30 seconds pass only when `hang` is called. */
    const hangingServer = () => {
        const wait = window.setTimeout;
        const limits = [];
        const timer = vi.spyOn(window, 'setTimeout').mockImplementation((run, ms, ...args) => {
            if (ms === 30000) limits.push(run);
            return wait(ms === 30000 ? () => {} : run, ms, ...args);
        });
        const hang = () => act(async () => { limits.splice(0).forEach((run) => run()); });
        const calls = [];
        const server = (id, record, put) => new Promise((done, reject) => {
            calls.push({ id, land: () => { put(id, record); done(); }, fail: () => reject(new Error('offline')) });
        });
        onTestFinished(() => timer.mockRestore());
        return { server, calls, hang, restore: () => timer.mockRestore() };
    };
    const unsureOf = (names) => flagSays(`Changes for ${names} may not have saved`);
    const HELD = 'Keep this page open. Your Undo is waiting.';

    it('an Undo that starts to wait brings its Flag back after Got it', async () => {
        const { server, hang, restore } = hangingServer();
        const { user } = await keepSome({ server });
        await hang();
        await unsureOf('Ana Reyes, Dev Patel');
        await user.click(button('Got it'));
        await waitFor(() => expect(flags()).not.toMatch(/may not have saved/));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        await unsureOf('Ana Reyes, Dev Patel');
        expect(flags()).toContain(HELD);
        restore();
    });

    it.each([
        ['edited', () => { page.put('ana', { attendance: 'Late' }); page.put('dev', { attendance: 'Late' }); }],
        ['gone from the page', () => page.setStudents((all) => all.filter(({ id }) => id !== 'ana' && id !== 'dev'))],
    ])('no Undo is said to wait once its student is %s, open or closed', async (_, change) => {
        for (const isClosed of [false, true]) {
            const { server, hang, restore } = hangingServer();
            const { user, unmount } = await keepSome({ server });
            await hang();
            await unsureOf('Ana Reyes, Dev Patel');
            await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
            expect(flags()).toContain(HELD);
            if (isClosed) await closeIt(user);
            await act(async () => change());
            await waitFor(() => expect(flags()).not.toContain(HELD));
            if (!isClosed) expect(finished()).not.toHaveTextContent('Undoing');
            restore();
            unmount();
            delete window.agent;
        }
    });

    it('an Undo that lands after another failed is announced', async () => {
        const { server, calls, restore } = hangingServer();
        const { user } = await keepSome({ server });
        await act(async () => { calls.splice(0).forEach(({ land }) => land()); });
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        await act(async () => { calls[0].fail(); });
        await hears('Could not undo Ana Reyes.');
        await act(async () => { calls[1].land(); });
        await waitFor(() => expect(finished()).toHaveTextContent('1 undone.'));
        await waitFor(() => expect(heard()).toBe(finished().textContent.replace('Undo', '').replace(/\u200b/g, '').trim()));
        restore();
    });

    // Finding each button is slow with every CPU busy. The waits inside keep their length.
    const LONG = 20000;

    it('a waiting plan says which students it left out, to the person and to the agent', async () => {
        const { server, hang, restore } = hangingServer();
        const { agent, user } = await keepSome({ server });
        await closeIt(user);
        await waitFor(() => expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull());
        const again = (record) => ({ record, field: 'attendance', to: 'Late', why: 'Joined late' });
        await act(async () => { expect((await propose(agent, [again('ana'), again('ben'), again('eli')])).ok).toBe(true); });
        await hang();
        await waitFor(() => expect(button('Keep Late for Ben Okafor')).toBeInTheDocument(), { timeout: 3000 });
        const leftOut = 'New changes for Ana Reyes were left out.';
        await hears('2 changes from the AI assistant to check. Nothing is saved yet.');
        await waitFor(() => expect(heard('assertive')).toContain(leftOut));
        // The Flag reads it out, so the plan doesn't.
        expect([...document.querySelectorAll('[aria-live]')].filter((el) => el.textContent.includes(leftOut))).toHaveLength(1);
        expect(flags()).toContain('New changes for Ana Reyes were left out. Finish this review, then reload the page.');
        expect(agent.snapshot().find((each) => each.component === 'agent-review').leftOut).toEqual(['Ana Reyes']);
        restore();
    }, LONG);

    it('a waiting plan whose every student has a save that hangs says so, not that it no longer applies', async () => {
        const { server, hang, restore } = hangingServer();
        const { agent, user } = await keepSome({ server });
        await closeIt(user);
        await waitFor(() => expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull());
        await act(async () => { expect((await propose(agent, ['ana', 'dev'].map((record) => ({ record, field: 'attendance', to: 'Late', why: 'Joined late' })))).ok).toBe(true); });
        await hang();
        await waitFor(() => expect(heard('assertive')).toContain('New changes for Ana Reyes, Dev Patel were left out.'), { timeout: 3000 });
        expect(heard()).not.toMatch(/left out|no longer apply/);
        expect(flags()).toContain('New changes for Ana Reyes, Dev Patel were left out. Reload the page to see what’s saved.');
        restore();
    }, LONG);

    it('a save that hangs once the review is closed says to reload, and one that failed keeps its own Flag', async () => {
        const wait = window.setTimeout;
        const timer = vi.spyOn(window, 'setTimeout').mockImplementation((run, ms, ...args) => wait(run, ms === 30000 ? 1000 : ms, ...args));
        onTestFinished(() => timer.mockRestore());
        const fails = {};
        const { user } = await keepSome({ server: (id) => new Promise((_, reject) => { fails[id] = reject; }) });
        await closeIt(user);
        await act(async () => { fails.dev(new Error('offline')); });
        await flagSays('Changes for Ana Reyes may not have saved');
        expect(flags()).toContain('Reload the page to see what’s saved.');
        expect(document.querySelector('.plus-flag--error')).toHaveTextContent('Could not save Dev Patel');
        expect(document.querySelector('.plus-flag--warning')).toHaveTextContent(/may not have saved/);
        timer.mockRestore();
    });

    it('a save that fails once it is closed is still shown, and an agent cannot clear that', async () => {
        const fails = [];
        const { agent, user } = await keepSome({ server: () => new Promise((_, reject) => { fails.push(reject); }) });
        await closeIt(user);
        await waitFor(() => expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull());
        await act(async () => { fails.forEach((fail) => fail(new Error('offline'))); });
        expect(await screen.findByText('Could not save Ana Reyes, Dev Patel')).toBeInTheDocument();
        expect(JSON.stringify(agent.snapshot())).not.toContain('Could not save');
        await user.click(button('Got it'));
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Got it' })).toBeNull());
    });
});

/** Sets how wide the screen is around a table that needs 720, and tells whoever watches its size. */
const screenOf = () => {
    let width = 1024;
    const watchers = new Set();
    vi.stubGlobal('ResizeObserver', class {
        constructor(tell) { this.tell = tell; }
        observe(node) { if (node === document.documentElement) watchers.add(this.tell); }
        unobserve() {}
        disconnect() { watchers.delete(this.tell); }
    });
    onTestFinished(() => vi.unstubAllGlobals());
    const rect = Element.prototype.getBoundingClientRect;
    const measured = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure() {
        return this.getAttribute('aria-label') === 'Students' ? { ...rect.call(this), left: 0, right: 720, width: 720 } : rect.call(this);
    });
    const page = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(() => width);
    onTestFinished(() => { measured.mockRestore(); page.mockRestore(); });
    return { turn: (to) => act(async () => { width = to; watchers.forEach((tell) => tell([])); }), openAt: (to) => { width = to; } };
};

describe('a review in a table that may not fit the screen', () => {
    const isInTable = () => within(screen.getByRole('table', { name: 'Students' })).queryAllByRole('button', { name: /^Keep / }).length > 0;
    const views = () => [isInTable(), button('Close').closest('.plus-agent-review-panel') !== null];
    const begin = async () => {
        const user = userEvent.setup();
        const agent = start();
        render(<Framed tableIds={Object.keys(NAMES)} />);
        await act(() => propose(agent));
        await waitFor(() => expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument());
        return { user, agent };
    };

    it('opens in the list when the table is cut off, and in the table when it fits', async () => {
        const { openAt } = screenOf();
        openAt(390);
        await begin();
        expect(views()).toEqual([false, true]);
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        cleanup();
        openAt(1024);
        await begin();
        expect(isInTable()).toBe(true);
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    });

    it('turned in the middle, it goes to the list with every decision, and stays there when turned back', async () => {
        const { turn } = screenOf();
        const { user } = await begin();
        await user.click(button('Keep Absent for Ben Okafor'));
        await user.click(button('Undo Late for Cleo Tran'));
        await turn(390);
        await waitFor(() => expect(views()).toEqual([false, true]));
        await hears('Moved to a list. 2 left.');
        expect(screen.queryByRole('button', { name: /^(Keep|Undo) .* for (Ben Okafor|Cleo Tran)$/ })).toBeNull();
        await turn(1024);
        await pause(700);
        expect(views()).toEqual([false, true]);
        await user.click(button('Keep 2 Present'));
        await waitFor(() => expect(finished()).toHaveTextContent('3 changes saved. 1 left as it was.'));
    });

    it('turned while the person is in a field the list would cover, it moves once they leave it', async () => {
        const { turn } = screenOf();
        const { user } = await begin();
        const note = document.body.appendChild(document.createElement('input'));
        await user.type(note, 'Late bus');
        await turn(390);
        expect(isInTable()).toBe(true);
        await pause(2500);
        expect(isInTable()).toBe(true);
        expect(document.activeElement).toBe(note);
        await act(async () => note.blur());
        await waitFor(() => expect(views()).toEqual([false, true]));
    }, 10000);

    /** Something around the table that slides, for as long as `isOver` says no. */
    const slideAround = () => {
        const slide = { playState: 'running', effect: { getComputedTiming: () => ({ endTime: 400 }) } };
        Element.prototype.getAnimations = function animations() { return this.matches('.plus-frame__content, .plus-frame__surface') && slide.playState ? [slide] : []; };
        onTestFinished(() => { delete Element.prototype.getAnimations; });
        return { end: () => { slide.playState = 'finished'; } };
    };

    it('stays in the table when it is cut off only while something slides out of its way', async () => {
        const { turn } = screenOf();
        await begin();
        const slide = slideAround();
        await turn(500);
        await pause(700);
        expect(isInTable()).toBe(true);
        slide.end();
        await turn(768);
        await pause(700);
        expect(isInTable()).toBe(true);
    });

    it('stays in the table while something on its way out still takes its place, though it has stopped moving', async () => {
        const { turn } = screenOf();
        await begin();
        const leaving = document.querySelector('.plus-frame__content').parentElement.appendChild(document.createElement('div'));
        leaving.setAttribute('data-leaving', 'true');
        onTestFinished(() => leaving.remove());
        await turn(500);
        await pause(700);
        expect(isInTable()).toBe(true);
        leaving.remove();
        await turn(768);
        await pause(700);
        expect(isInTable()).toBe(true);
    });

    it('goes to the list once what slides has stopped and the table is still cut off, with no other sign', async () => {
        const { turn } = screenOf();
        await begin();
        const slide = slideAround();
        await turn(390);
        await pause(700);
        expect(isInTable()).toBe(true);
        slide.end();
        await waitFor(() => expect(views()).toEqual([false, true]));
    });

    it('waits while the window is dragged narrower, but not for good', async () => {
        const { turn } = screenOf();
        await begin();
        for (let i = 0; i < 12; i += 1) { await turn(600 - i); await pause(50); }
        expect(isInTable()).toBe(true);
        let turns = 0;
        for (; turns < 80 && isInTable(); turns += 1) { await turn(588 - turns); await pause(50); }
        expect(views()).toEqual([false, true]);
        expect(turns).toBeLessThan(80);
    }, 20000);

    it('goes to the list though what slides never says it is over', async () => {
        const { turn } = screenOf();
        await begin();
        slideAround();
        await turn(390);
        await waitFor(() => expect(views()).toEqual([false, true]), { timeout: 4000 });
    }, 10000);

    it('opens a new plan though what slides never says it is over', async () => {
        const { turn } = screenOf();
        const agent = start();
        render(<Framed tableIds={Object.keys(NAMES)} />);
        slideAround();
        await turn(390);
        await act(() => propose(agent));
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
        await waitFor(() => expect(views()).toEqual([false, true]), { timeout: 5000 });
    }, 10000);

    it('says a save that failed again with the move, so the move does not talk over it', async () => {
        const { turn } = screenOf();
        const user = userEvent.setup();
        const agent = start();
        render(<Framed tableIds={Object.keys(NAMES)} server={() => Promise.reject(new Error('offline'))} />);
        await act(() => propose(agent));
        await user.click(await screen.findByRole('button', { name: 'Keep Absent for Ben Okafor' }));
        await hears('Could not save Ben Okafor');
        await turn(390);
        await waitFor(() => expect(heard()).toMatch(/^Could not save Ben Okafor.* Moved to a list\. 4 left\.$/));
    });

    it('a finished review stays where it is, with its Undo', async () => {
        const { turn } = screenOf();
        const { user } = await begin();
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await turn(390);
        await pause(500);
        expect(finished()).toHaveTextContent('2 changes saved. 2 left as they were.');
        expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(finished()).toHaveTextContent('2 changes undone.'));
    });

    it('is purple only while changes wait for a decision', async () => {
        screenOf().openAt(390);
        const { user } = await begin();
        expect(document.querySelector('.plus-agent-review-panel--open')).not.toBeNull();
        await user.click(button('Undo all'));
        await waitFor(() => expect(finished()).toBeInTheDocument());
        expect(document.querySelector('.plus-agent-review-panel')).not.toHaveClass('plus-agent-review-panel--open');
    });
});

/** The chat's button to a review, with how many changes are left to decide. */
const REVIEW = /^Review \d+ changes?$/;

/** A page whose own AI chat is open full screen, over everything a review draws in. */
const Chatted = ({ view, chatMode = 'fullscreen', server, onSave = () => {}, ...options }) => {
    const [records, setRecords] = useState(BEFORE);
    const [students, setStudents] = useState(STUDENTS);
    const put = (id, record) => setRecords((all) => ({ ...all, [id]: record }));
    page = { put, setStudents };
    const save = (id, record) => { onSave(id, record); return server ? server(id, record, put) : put(id, record); };
    const review = useAgentReview({
        fields: ATTENDANCE_REVIEW, subjects: students, records, onSave: save, assistant: 'the AI assistant',
        tableIds: view === 'table' ? students.map((s) => s.id) : [], ...options,
    });
    const list = review.view === 'list' && {
        panel: <ReviewList review={review} />,
        panelLabel: 'Changes to review',
        panelOpen: true,
        onPanelOpenChange: (isOpen) => { if (!isOpen) review.close(); },
        panelTakesFocus: review.takesFocus,
    };
    return (
        <AiChat sidebar={<div>Nav</div>} defaultMode={chatMode} defaultOpen storageKey={null} panelStorageKey={null} respond={async () => 'Done'} pageNotice={review.notice} {...list}>
            <AgentReviewStatus review={review} />
            <input aria-label="Page note" />
            <StudentTable students={students} recorded={records} onRecord={save} review={review} />
        </AiChat>
    );
};

describe.each([['table', 1440], ['list', 1440], ['table', 390], ['list', 390]])('asked from the full-screen chat, for a review in the %s at %i', (view, width) => {
    afterEach(() => { setWidth(usualWidth); vi.restoreAllMocks(); });
    const chat = () => screen.queryByRole('dialog', { name: 'AI chat' });
    const prompt = () => within(chat()).getByRole('textbox', { name: 'Message to AI chat' });
    const isDrawn = () => document.querySelector('.plus-agent-review-name') !== null;
    const go = () => screen.queryByRole('button', { name: REVIEW });
    const says = (text) => waitFor(() => expect(within(chat()).getByText(text)).toBeInTheDocument());
    const ask = async (props) => {
        setWidth(width);
        // jsdom lays nothing out, so ui-sdk would find no element visible enough to focus.
        vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(() => [{}]);
        // Clear chat asks first, and here the person says no.
        const agent = start({ ask: async () => false });
        const user = userEvent.setup();
        render(<Chatted view={view} {...props} />);
        await waitFor(() => expect(prompt()).toHaveFocus());
        await user.type(prompt(), 'Mark attendance{Enter}');
        await within(chat()).findByText('Done', { selector: '[role="log"] *' });
        await user.type(prompt(), 'Also');
        let handed;
        await act(async () => { handed = await propose(agent); });
        expect(handed.ok, JSON.stringify(handed)).toBe(true);
        return { agent, user };
    };

    it('the plan waits, the chat says so once, and focus stays in the prompt', async () => {
        const said = [];
        const watch = new MutationObserver(() => { if (heard() && said.at(-1) !== heard()) said.push(heard()); });
        watch.observe(document.body, { subtree: true, childList: true, characterData: true });
        await ask();
        await says('Review 4 changes');
        await pause(2800);
        expect(screen.queryByRole('button', { name: 'Dismiss message' }), 'it stays until there is nothing to check').toBeNull();
        watch.disconnect();
        expect(isDrawn()).toBe(false);
        expect(prompt()).toHaveFocus();
        expect(prompt()).toHaveValue('Also');
        expect(said.filter((text) => text.includes('to check'))).toEqual(['4 changes to check on the page.']);
        expect(heard('assertive')).toBe('');
    });

    it('goes to the review on a press, and the chat comes back with its conversation and the unsent message', async () => {
        const { user } = await ask();
        await user.click(go());
        await waitFor(() => expect(isDrawn()).toBe(true));
        expect(chat()).toBeNull();
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        await user.click(button('Undo all'));
        await user.click(button(view === 'table' ? 'Dismiss message' : 'Close'));
        await user.click(await screen.findByRole('button', { name: 'AI chat' }));
        await waitFor(() => expect(chat()).not.toBeNull());
        expect(prompt()).toHaveValue('Also');
        expect(within(chat()).getByRole('log')).toHaveTextContent('Mark attendance');
        expect(go()).toBeNull();
    });

    it('the button stays under the newest message as the person keeps chatting', async () => {
        const { user } = await ask();
        await says('Review 4 changes');
        await user.type(prompt(), ' check who left{Enter}');
        const log = within(chat()).getByRole('log');
        await waitFor(() => expect(within(log).getAllByText('Done')).toHaveLength(2));
        const isAfter = (node) => Boolean(node.compareDocumentPosition(go()) & Node.DOCUMENT_POSITION_FOLLOWING);
        expect(within(log).getAllByText(/^(Done|Mark attendance|Also check who left)$/).every(isAfter)).toBe(true);
    });

    it('a save that fails behind the chat is offered again there', async () => {
        const fails = [];
        const server = () => new Promise((_, reject) => { fails.push(() => reject(new Error('offline'))); });
        const { user } = await ask({ server });
        await user.click(go());
        await user.click(await screen.findByRole('button', { name: 'Keep 2 Present' }));
        await user.click(button('Undo the other 2'));
        await user.click(await screen.findByRole('button', { name: 'AI chat' }));
        await waitFor(() => expect(chat()).not.toBeNull());
        expect(go()).toBeNull();
        await act(async () => { fails.forEach((fail) => fail()); });
        // On a phone the list covers the page, and going to the chat closed it: a Flag says it instead.
        if (view === 'list' && width === 390) {
            await waitFor(() => expect(document.querySelector('.plus-flag--error')).toHaveTextContent('Could not save Ana Reyes, Dev Patel'));
            expect(go()).toBeNull();
            return;
        }
        await says('Review 2 changes');
        await user.click(go());
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ana Reyes$/));
        expect(screen.getAllByText(/^Could not save. Try again/)).toHaveLength(2);
    });

    const reviewState = (agent) => agent.snapshot().find((each) => each.component === 'agent-review');
    const ALL_STALE = { ana: 'Late', ben: 'Present', cleo: 'Absent', dev: 'Late' };

    it('a waiting plan goes once nothing in it can be decided, and the agent can hand over the next one', async () => {
        const { agent } = await ask();
        await says('Review 4 changes');
        expect(reviewState(agent)).toMatchObject({ isWaiting: true, noLongerApplies: false });
        act(() => Object.entries(ALL_STALE).forEach(([id, value]) => page.put(id, { attendance: value })));
        await waitFor(() => expect(go()).toBeNull());
        await hears('The changes from the AI assistant no longer apply. Nothing was saved.');
        expect(reviewState(agent)).toMatchObject({ isWaiting: false, noLongerApplies: true });
        expect(chat()).not.toBeNull();
        let handed;
        await act(async () => { handed = await propose(agent, [{ ...CHANGES[1], to: 'Absent' }, { ...CHANGES[2], to: 'Late' }]); });
        expect(handed.ok, JSON.stringify(handed)).toBe(true);
        await says('Review 2 changes');
        expect(reviewState(agent)).toMatchObject({ isWaiting: true, noLongerApplies: false });
    }, 20000);

    it('a waiting plan behind a save that hangs is kept, says why, and comes back when that save fails', async () => {
        const wait = window.setTimeout;
        const limits = [];
        vi.spyOn(window, 'setTimeout').mockImplementation((run, ms, ...args) => {
            if (ms === 30000) limits.push(run);
            return wait(ms === 30000 ? () => {} : run, ms, ...args);
        });
        const fails = {};
        const { agent, user } = await ask({ server: (id) => new Promise((_, reject) => { fails[id] = () => reject(new Error('offline')); }) });
        await user.click(go());
        await user.click(await screen.findByRole('button', { name: 'Keep 2 Present' }));
        await user.click(button('Undo the other 2'));
        await user.click(await screen.findByRole('button', { name: view === 'table' ? 'Dismiss message' : 'Close' }));
        await waitFor(() => expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull());
        await user.click(await screen.findByRole('button', { name: 'AI chat' }));
        await waitFor(() => expect(chat()).not.toBeNull());
        const again = ['ana', 'dev'].map((record) => ({ record, field: 'attendance', to: 'Late', why: 'Joined late' }));
        await act(async () => { expect((await propose(agent, again)).ok).toBe(true); });
        await act(async () => { limits.forEach((run) => run()); });
        await waitFor(() => expect(go()).toBeNull());
        const refused = await propose(agent, [CHANGES[1], CHANGES[2]]);
        expect(refused.ok).toBe(false);
        expect(JSON.stringify(refused)).toContain('an earlier save for Ana Reyes, Dev Patel has not finished');
        expect(reviewState(agent)).toMatchObject({ isWaiting: true, noLongerApplies: false });

        await act(async () => { fails.ana(); });
        await waitFor(() => expect(document.querySelector('.plus-flag--error')).toHaveTextContent('Could not save Ana Reyes'));
        await says('Review 1 change');
        await act(async () => { fails.dev(); });
        await user.click(go());
        await waitFor(() => expect(button('Keep Late for Ana Reyes')).toBeInTheDocument());
    }, 20000);

    it('counts what is left as the page changes, and goes when nothing is', async () => {
        await ask();
        await says('Review 4 changes');
        act(() => page.put('ana', { attendance: 'Late' }));
        await says('Review 3 changes');
        act(() => page.setStudents((all) => all.filter(({ id }) => id !== 'dev' && id !== 'cleo')));
        await says('Review 1 change');
        go().focus();
        act(() => page.put('ben', { attendance: 'Late' }));
        await waitFor(() => expect(go()).toBeNull());
        await waitFor(() => expect(prompt()).toHaveFocus());
    });

    it('an agent can neither press it nor move the chat to get past it', async () => {
        const { agent } = await ask();
        await says('Review 4 changes');
        expect(JSON.stringify(agent.snapshot())).not.toMatch(/Review \d/);
        const tried = [];
        expect(agent.snapshot().map(({ label }) => label)).not.toEqual(expect.arrayContaining(['Close chat']));
        // The table under the chat is not reached in a browser, and moves no chat.
        const isTable = ({ component, label }) => component === 'DynamicTable' || Object.values(NAMES).some((name) => label?.includes(name));
        for (const { ref, component, label, actions = [] } of agent.snapshot().filter((each) => !isTable(each))) {
            for (const action of actions) {
                for (const args of [[false], [true], ['popup'], ['panel'], ['Review 4 changes']]) {
                    await act(async () => { await agent.act({ steps: [{ ref, action, args }] }); });
                    tried.push(`${component}.${action}`);
                    expect(chat(), `${component} "${label}" ${action}(${JSON.stringify(args)}) moved the chat`).not.toBeNull();
                    expect(isDrawn()).toBe(false);
                }
            }
        }
        expect(tried).toEqual(expect.arrayContaining(['dialog.setOpen', 'ai-chat.setMode']));
        const { ref } = agent.snapshot().find((each) => each.component === 'ai-chat');
        let refused;
        await act(async () => { refused = await agent.act({ steps: [{ ref, action: 'setMode', args: ['panel'] }] }); });
        expect(JSON.stringify(refused)).toMatch(/waits for the person\. Leave the chat as it is/);
    }, 40000);

    it('a finished review runs out behind the chat, so the agent can hand over the next one', async () => {
        const { agent, user } = await ask({ timeout: 900 });
        await user.click(go());
        await user.click(await screen.findByRole('button', { name: 'Keep 2 Present' }));
        await user.click(button('Undo the other 2'));
        await user.click(await screen.findByRole('button', { name: 'AI chat' }));
        await waitFor(() => expect(chat()).not.toBeNull());
        await pause(2000);
        let handed;
        await act(async () => { handed = await propose(agent, [CHANGES[1], CHANGES[2]]); });
        expect(handed.ok, JSON.stringify(handed)).toBe(true);
        await says('Review 2 changes');
    }, 12000);

    it('an Undo that fails behind the chat is told in a Flag when its review runs out there', async () => {
        const fails = [];
        const server = (id, record, put) => {
            if (record.attendance !== null) { put(id, record); return undefined; }
            return new Promise((_, reject) => { fails.push(() => reject(new Error('offline'))); });
        };
        const { user } = await ask({ timeout: 900, server });
        await user.click(go());
        await user.click(await screen.findByRole('button', { name: 'Keep 2 Present' }));
        await user.click(button('Undo the other 2'));
        await user.click(within(finished()).getByRole('button', { name: 'Undo' }));
        await user.click(await screen.findByRole('button', { name: 'AI chat' }));
        await waitFor(() => expect(chat()).not.toBeNull());
        await act(async () => { fails.forEach((fail) => fail()); });
        await waitFor(() => expect(document.querySelector('.plus-flag--error')).toHaveTextContent('Could not undo Ana Reyes, Dev Patel'), { timeout: 4000 });
    }, 12000);
});

it('a Modal in place covers the page too, so a review under it does not run out', async () => {
    const agent = start();
    const at = (isOpen) => (
        <>
            <Host timeout={2000} />
            <div><Modal inline open={isOpen} title="Page settings">Settings</Modal></div>
        </>
    );
    const { rerender } = render(at(false));
    await act(async () => { await propose(agent); });
    await waitFor(() => expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument());
    rerender(at(true));
    await pause(3000);
    rerender(at(false));
    await pause(600);
    expect(screen.queryByRole('button', { name: 'Keep Absent for Ben Okafor' })).not.toBeNull();
    await waitFor(() => expect(finished()).toBeInTheDocument(), { timeout: 6000 });
}, 15000);

describe('a review asked from the chat popup, then covered with the full-screen chat', () => {
    afterEach(() => { setWidth(usualWidth); vi.restoreAllMocks(); });

    it('waits and says so in the popup too, and does not run out of time while it is covered', async () => {
        setWidth(1440);
        const agent = start();
        const user = userEvent.setup();
        render(<Chatted view="table" chatMode="popup" timeout={1500} />);
        await act(async () => { await propose(agent); });
        expect(await screen.findByText('Review 4 changes')).toBeInTheDocument();
        await user.click(button(REVIEW));
        await waitFor(() => expect(button('Undo all')).toBeInTheDocument());
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        await user.click(button('AI chat'));
        await user.click(await screen.findByRole('button', { name: 'Full screen' }));
        await waitFor(() => expect(screen.getByRole('button', { name: REVIEW })).toBeInTheDocument());
        // The page changes underneath, and the count follows it.
        act(() => page.put('ana', { attendance: 'Late' }));
        await waitFor(() => expect(screen.getByText('Review 3 changes')).toBeInTheDocument());
        await pause(2200);
        await user.click(button(REVIEW));
        await pause(900);
        expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/);
        expect(button('Undo all')).toBeInTheDocument();
        await waitFor(() => expect(finished()).toBeInTheDocument(), { timeout: 4000 });
    }, 12000);

    /** A review open on the page, with the chat closed. */
    const openReview = async (props) => {
        setWidth(1440);
        vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(() => [{}]);
        const agent = start({ ask: async () => false });
        const user = userEvent.setup();
        render(<Chatted view="table" chatMode="popup" {...props} />);
        await act(async () => { await propose(agent); });
        await user.click(await screen.findByRole('button', { name: REVIEW }));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        return { agent, user };
    };
    const popup = () => document.querySelector('.plus-ai-chat--popup');
    const isDrawn = () => screen.queryByRole('button', { name: 'Undo all' }) !== null;

    it('Review changes leads to the review however long the popup was over it', async () => {
        const { user } = await openReview({ timeout: 1500 });
        await user.click(button('AI chat'));
        await waitFor(() => expect(popup()).not.toBeNull());
        await pause(2200);
        await user.click(button(REVIEW));
        await pause(1000);
        expect(isDrawn()).toBe(true);
        expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/);
    }, 12000);

    it.each(['popup', 'panel', 'fullscreen'])('an agent can neither close the chat to get past the review nor open it over one, in %s mode', async (chatMode) => {
        const { agent, user } = await openReview({ chatMode: chatMode === 'panel' ? 'popup' : chatMode });
        if (chatMode === 'panel') {
            await user.click(button('AI chat'));
            await user.click(await screen.findByRole('button', { name: 'Move to Panel' }));
            await user.click(await screen.findByRole('button', { name: 'Close chat' }));
        }
        const isChatOpen = () => document.querySelector('.plus-ai-chat') !== null;
        const isTable = ({ component, label }) => component === 'DynamicTable' || Object.values(NAMES).some((name) => label?.includes(name));
        const tryAll = async (isOpen) => {
            for (const { ref, component, label, actions = [] } of agent.snapshot().filter((each) => !isTable(each))) {
                for (const action of actions) {
                    for (const args of [[!isOpen], [], [isOpen], ['popup'], ['fullscreen']]) {
                        await act(async () => { await agent.act({ steps: [{ ref, action, args }] }); });
                        expect(isChatOpen(), `${component} "${label}" ${action}(${JSON.stringify(args)}) ${isOpen ? 'closed' : 'opened'} the chat`).toBe(isOpen);
                    }
                }
            }
        };
        expect(isChatOpen()).toBe(false);
        await tryAll(false);
        expect(isDrawn()).toBe(true);
        await user.click(button('AI chat'));
        await waitFor(() => expect(isChatOpen()).toBe(true));
        await tryAll(true);
    }, 30000);

    it.each([
        ['a field on the page', async (user) => { await user.click(screen.getByLabelText('Page note')); return screen.getByLabelText('Page note'); }],
        ['the chat, opened again', async (user) => {
            await user.click(button('AI chat'));
            const box = await screen.findByRole('textbox', { name: 'Message to AI chat' });
            await user.click(box);
            return box;
        }],
    ])('after Review changes, focus stays where the person goes next: %s', async (_, goElsewhere) => {
        const { user } = await openReview();
        await user.click(button('AI chat'));
        await user.click(await screen.findByRole('button', { name: REVIEW }));
        const field = await goElsewhere(user);
        await user.type(field, 'Ask Ben');
        await pause(3200);
        expect(field).toHaveFocus();
        expect(field).toHaveValue('Ask Ben');
        // Nor later, once it is empty or the chat has closed.
        await user.clear(field);
        await pause(1000);
        expect(field).toHaveFocus();
    }, 14000);

    it('a review does not take focus from a person when a press on Review changes came long before it could show', async () => {
        const { server, calls } = (() => {
            const list = [];
            return { calls: list, server: (id, record, put) => new Promise((done) => { list.push(() => { put(id, record); done(); }); }) };
        })();
        const { agent, user } = await openReview({ server });
        await user.click(button('Keep 2 Present'));
        await user.click(button('Undo the other 2'));
        await user.click(button('Dismiss message'));
        await waitFor(() => expect(screen.queryByRole('group', { name: 'Review finished' })).toBeNull());
        await act(async () => { await propose(agent, [CHANGES[1], CHANGES[2]]); });
        await user.click(button('AI chat'));
        await user.click(await screen.findByRole('button', { name: REVIEW }));
        const note = screen.getByLabelText('Page note');
        await user.click(note);
        await act(async () => { calls.forEach((land) => land()); });
        await waitFor(() => expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument());
        await pause(600);
        expect(note).toHaveFocus();
    }, 12000);
});
