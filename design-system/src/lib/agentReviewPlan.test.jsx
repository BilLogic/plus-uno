// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { readPlan } from './agentReviewPlan';

const FIELDS = {
    attendance: { options: ['Present', 'Late', 'Absent'], isRoutine: ({ from, to }) => from === null && to === 'Present' },
    goal: { options: ['Checked'] },
};
const SUBJECTS = [{ id: 'ana', name: 'Ana Reyes' }, { id: 'ben', name: 'Ben Okafor' }, { id: 'cleo', name: 'Cleo Tran' }];
const HOST = { fields: FIELDS, subjects: SUBJECTS, records: { cleo: { attendance: 'Late' } }, tableIds: ['ana', 'ben', 'cleo'] };
const change = (record, to, more) => ({ record, field: 'attendance', to, why: 'In the call', ...more });
const read = (changes, host) => readPlan(changes, { ...HOST, ...host });

describe('the plan an agent hands over', () => {
    it('takes the name and the old value from the page, never from the agent', () => {
        const { changes } = read([change('ana', 'Present', { name: 'Someone else', from: 'Absent' }), change('ben', 'Present')]);
        expect(changes[0]).toMatchObject({ name: 'Ana Reyes', from: null, to: 'Present', why: 'In the call' });
    });

    it('PLUS decides what is routine: an agent cannot say so', () => {
        const { changes } = read([
            change('ana', 'Present'),
            change('ben', 'Absent', { needsLook: false, isRoutine: true, routine: true }),
            change('cleo', 'Present', { needsLook: false, isRoutine: true }),
        ]);
        expect(changes.filter((c) => !c.needsLook).map((c) => c.record)).toEqual(['ana']);
    });

    it('a field with no routine rule always needs a look', () => {
        const { changes } = read([change('ana', 'Checked', { field: 'goal' }), change('ben', 'Present')]);
        expect(changes.find((c) => c.field === 'goal').needsLook).toBe(true);
    });

    it('puts the changes that need a look first, each group in the table\'s order', () => {
        const { changes } = read([change('cleo', 'Present'), change('ana', 'Present'), change('ben', 'Absent')]);
        expect(changes.map((c) => c.record)).toEqual(['ben', 'cleo', 'ana']);
    });

    it.each([
        ['every change is a row in the table on screen', ['ana', 'ben', 'cleo'], 'table'],
        ['one change is in another table', ['ana'], 'list'],
        ['no table is on screen', undefined, 'list'],
    ])('chooses the view: %s', (_, tableIds, view) => {
        expect(read([change('ana', 'Present'), change('ben', 'Present')], { tableIds }).view).toBe(view);
    });

    it.each([
        ['one change alone', [change('ana', 'Present')], /asks the person/],
        ['an action that is not a value a review may hold', [change('ana', 'Present'), { record: 'ben', field: 'removeStudent', to: true, why: 'Left' }], /asked alone/],
        ['a record that is not on the page', [change('ana', 'Present'), change('zoe', 'Present')], /no record "zoe"/],
        ['a value the field does not have', [change('ana', 'Present'), change('ben', 'Asleep')], /Present, Late, Absent/],
        ['no reason', [change('ana', 'Present'), change('ben', 'Present', { why: ' ' })], /why/],
        ['two changes to one value', [change('ana', 'Present'), change('ana', 'Late')], /two changes for Ana Reyes.*one each/],
        ['two fields of one record', [change('ana', 'Present'), change('ana', 'Checked', { field: 'goal' })], /two changes for Ana Reyes.*next review/],
        ['a value it already has', [change('ana', 'Present'), change('cleo', 'Late')], /already Late/],
        ['nothing', undefined, /list of changes/],
    ])('refuses %s', (_, changes, message) => {
        expect(() => read(changes)).toThrow(message);
    });
});
