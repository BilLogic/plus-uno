import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ApprovalsTable from './admin/sessions/ApprovalsTable.jsx';
import { CALL_OFFS } from './admin/sessions/fixtures.js';
import CallOffModal from './toolkit/sessions/CallOffModal.jsx';
import StudentTable from './toolkit/session/StudentTable.jsx';
import SessionsTable from './toolkit/sessions/SessionsTable.jsx';
import { SESSIONS_PAGE } from './toolkit/fixtures.js';
import ReflectionFlow from './toolkit/reflection/ReflectionFlow.jsx';
import TutorsPage from './admin/tutors/TutorsPage.jsx';
import TutorRecordPage from './admin/tutors/TutorRecordPage.jsx';
import { BEN_CARTER_RECORD, MY_TUTORS } from './admin/tutors/fixtures.js';

const SESSION = {
    id: 'lincoln', date: 'Mon, Nov 23', day: '2026-11-23', start: '13:45', time: '1:45 to 2:45', school: 'Lincoln Middle', period: 'Ms. Whitaker, period 8',
};

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** An agent, with nobody there to answer, presses the button with this text. */
const press = (text) => {
    const agent = createAgent();
    const named = agent.snapshot().find((entry) => entry.label === text);
    return agent.act({ steps: [{ ref: named?.ref ?? text, action: 'press' }] });
};

/** What a refusal says, with the mark's two lines as two sentences. */
const sentenceIn = (result) => JSON.stringify(result).replace(/\\+n/g, '. ');

const expectRefused = async (text, onRun) => {
    const result = await press(text);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain('Needs a person');
    expect(onRun).not.toHaveBeenCalled();
};

describe('An agent acting on someone else is refused', () => {
    it('Remove tutor, in its Modal; a person still can', async () => {
        const onConfirmRemove = vi.fn();
        render(<TutorRecordPage tutor={BEN_CARTER_RECORD} removeStatus="confirming" onConfirmRemove={onConfirmRemove} />);
        await expectRefused('Remove tutor', onConfirmRemove);
        fireEvent.click(screen.getByRole('button', { name: 'Remove tutor' }));
        expect(onConfirmRemove).toHaveBeenCalledTimes(1);
    });

    it.each([['calloff', 'Call off session'], ['swap', 'Ask for a swap']])('%s, in the call-off Modal; a person still can', async (mode, text) => {
        const onSend = vi.fn();
        render(<CallOffModal show session={SESSION} mode={mode} defaultReason="illness" onSend={onSend} />);
        await expectRefused(text, onSend);
        fireEvent.click(screen.getByRole('button', { name: text }));
        expect(onSend).toHaveBeenCalledTimes(1);
    });

    it('a call-off decision, in the Panel on Sessions', async () => {
        const onDecide = vi.fn();
        const request = CALL_OFFS.find((one) => one.type !== 'weekly');
        render(<ApprovalsTable callOffs={[request]} defaultScope="all" defaultSelectedId={request.id} onDecide={onDecide} />);
        fireEvent.click(screen.getByRole('radio', { name: 'Excused' }));
        await expectRefused('Save', onDecide);
        fireEvent.click(screen.getByRole('radio', { name: 'Unexcused' }));
        await expectRefused('Save', onDecide);
    });

    it('ending the Undo countdown early, which makes an excused call-off final', async () => {
        const onDecide = vi.fn();
        const request = CALL_OFFS.find((one) => one.type !== 'weekly');
        render(<ApprovalsTable callOffs={[request]} defaultScope="all" defaultSelectedId={request.id} onDecide={onDecide} />);
        fireEvent.click(screen.getByRole('radio', { name: 'Excused' }));
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        await screen.findByRole('button', { name: 'Dismiss flag' });
        const agent = createAgent();
        const flag = agent.snapshot().find((entry) => entry.component === 'flag');
        const result = await agent.act({ steps: [{ ref: flag.ref, action: 'dismiss' }] });
        expect(JSON.stringify(result)).toContain('Needs a person');
        expect(onDecide).not.toHaveBeenCalled();
        await expectRefused('Dismiss flag', onDecide);
        fireEvent.click(screen.getByRole('button', { name: 'Dismiss flag' }));
        expect(onDecide).toHaveBeenCalledWith(request, 'excused');
    });

    it.each([[2, 'Gives 2 weekly seats to fill-ins'], [1, 'Gives 1 weekly seat to fill-ins'], [0, 'Leaves no weekly seats to fill']])('Remove tutor counts the seats on their schedule: %i', async (count, effect) => {
        const tutor = { ...BEN_CARTER_RECORD, schedule: BEN_CARTER_RECORD.schedule.slice(0, count) };
        render(<TutorRecordPage tutor={tutor} removeStatus="confirming" />);
        expect(sentenceIn(await press('Remove tutor'))).toContain(`Removes Ben Carter from PLUS. ${effect}`);
    });

    it('a reminder to a tutor', async () => {
        const onRemind = vi.fn();
        render(<TutorsPage tutors={MY_TUTORS.filter((tutor) => tutor.name === 'Dev Kapoor')} onRemind={onRemind} />);
        await expectRefused('Remind Dev Kapoor', onRemind);
    });

    it('taking a fill-in', async () => {
        const onTakeSession = vi.fn();
        const row = SESSIONS_PAGE.open.open.find((one) => one.kind === 'fill-in');
        render(<SessionsTable {...SESSIONS_PAGE.open} view="open" onTakeSession={onTakeSession} />);
        await expectRefused(`Take session, ${row.school}, ${row.date}`, onTakeSession);
    });
});

describe('A student\'s row in a session', () => {
    const maya = { id: 'maya', name: 'Maya Torres' };
    const choose = async (menu, value, props) => {
        const agent = createAgent();
        render(<StudentTable students={[maya]} {...props} />);
        const { ref } = agent.snapshot().find((entry) => entry.label?.startsWith(menu));
        return agent.act({ steps: [{ ref, action: 'press', args: [value] }] });
    };

    it('changing attendance is refused; a person still can', async () => {
        const onRecord = vi.fn();
        const result = await choose('Attendance for Maya Torres', 'Absent', { onRecord });
        expect(result.ok).toBe(false);
        expect(JSON.stringify(result)).toContain('Marks Maya Torres Absent');
        expect(onRecord).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: /^Attendance for Maya Torres/ }));
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Absent' }));
        expect(onRecord).toHaveBeenCalledWith('maya', { attendance: 'Absent', engagement: null });
    });

    it.each([
        ['Absent', {}, 'Marks Maya Torres Absent. Adds it to this session’s record'],
        ['Absent', { attendance: 'Present' }, 'Marks Maya Torres Absent. Replaces “Present”'],
        ['Absent', { attendance: 'Present', engagement: 'Engaged' }, 'Marks Maya Torres Absent. Clears “Engaged” from engagement'],
    ])('%s says what it changes in what is recorded: %j', async (value, row, sentence) => {
        const result = await choose('Attendance for Maya Torres', value, { onRecord: vi.fn(), recorded: { maya: row } });
        expect(sentenceIn(result)).toContain(sentence);
    });

    it('changing engagement is free', async () => {
        const onRecord = vi.fn();
        const result = await choose('Engagement for Maya Torres', 'Not engaged', { onRecord, recorded: { maya: { attendance: 'Present' } } });
        expect(result.ok, JSON.stringify(result)).toBe(true);
        expect(onRecord).toHaveBeenCalledWith('maya', { attendance: 'Present', engagement: 'Not engaged' });
    });
});

describe('An agent acting on the person\'s own work is free', () => {
    it('saves a draft and leaves', async () => {
        const onLeave = vi.fn();
        render(<ReflectionFlow onLeave={onLeave} />);
        expect(screen.getByRole('button', { name: 'Save and exit' }).closest('[data-agent-confirm]')).toBeNull();
        const result = await press('Save and exit');
        expect(result.ok, JSON.stringify(result)).toBe(true);
        expect(onLeave).toHaveBeenCalledTimes(1);
    });

    it('clears a filter', async () => {
        render(<ApprovalsTable callOffs={CALL_OFFS} defaultScope="all" defaultSearch="nobody by this name" />);
        const result = await press('Reset filters');
        expect(result.ok, JSON.stringify(result)).toBe(true);
        expect(screen.queryByRole('button', { name: 'Reset filters' })).not.toBeInTheDocument();
    });
});
