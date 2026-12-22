// @vitest-environment jsdom
import React, { useState } from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { askPerson, Button } from '@/components';
import { startAgentBridge } from '@/lib/agentBridge';
import { useAgentReview } from '@/lib/agentReview';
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

const Host = ({ view = 'table', onSave = () => {}, assistant = 'the AI assistant', timeout }) => {
    const [records, setRecords] = useState(BEFORE);
    const save = (id, record) => { onSave(id, record); setRecords((all) => ({ ...all, [id]: record })); };
    const review = useAgentReview({
        fields: ATTENDANCE_REVIEW, subjects: STUDENTS, records, onSave: save, assistant, timeout,
        tableIds: view === 'table' ? STUDENTS.map((s) => s.id) : [],
    });
    return (
        <>
            <AgentReviewStatus review={review} />
            <StudentTable students={STUDENTS} recorded={records} onRecord={save} review={review} />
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
const said = () => screen.getByRole('status', { name: 'Changes to review' });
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
        expect(said()).toHaveTextContent('Kept Absent for Ben Okafor. 3 left.');

        button('Undo Late for Cleo Tran').focus();
        await user.keyboard(' ');
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ana Reyes$/));
        expect(said()).toHaveTextContent('Left Cleo Tran as it was. 2 left.');
        expect(attendance('cleo')).toBe('Present');
    });

    it('Keep Present moves focus to the first change left', async () => {
        const { user } = await open({ view });
        await user.click(button('Keep 2 Present'));
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^Ben Okafor$/));
        expect(said()).toHaveTextContent('Kept 2 Present. 2 left.');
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
        expect(screen.getByText(/Out of date\. You set this to Late\./)).toBeInTheDocument();
        expect(said()).toHaveTextContent('Ben Okafor is out of date, because you changed it. 3 left.');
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
        expect(finished()).toHaveTextContent('3 changes undone. 1 you changed since stays as you set it.');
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
        expect(said()).toHaveTextContent('Nobody answered in time. Nothing was changed.');
    });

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
            await user.click(button('Undo all'));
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
        await user.click(button('Undo all'));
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

describe('another question while the list is open', () => {
    it('opens one Modal, and the list is there after', async () => {
        const { agent, user } = await open({ view: 'list' });
        const done = agent.act({ steps: [{ ref: 'Remove tutor', action: 'press' }] });
        const dialog = await screen.findByRole('alertdialog');
        expect(document.querySelectorAll('.plus-modal-blanket')).toHaveLength(1);
        await user.click(within(dialog).getByRole('button', { name: "Don't allow" }));
        expect((await done).ok).toBe(false);
        expect(button('Keep Absent for Ben Okafor')).toBeInTheDocument();
    });
});
