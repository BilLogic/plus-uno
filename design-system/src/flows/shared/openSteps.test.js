import { describe, expect, it } from 'vitest';

import { openStepIds } from './openSteps.js';

const STEPS = ['a', 'b', 'c', 'd', 'e'];
const open = (done, current) => [...openStepIds(STEPS, done, current)].join('');

describe('the steps of a task that are open', () => {
    it('opens only the first step of a task not started', () => {
        expect(open([], 'a')).toBe('a');
    });

    it('opens the steps done and the first one not done', () => {
        expect(open(['a', 'b'], 'c')).toBe('abc');
    });

    it('keeps every done step open from an earlier one', () => {
        expect(open(['a', 'b', 'c'], 'a')).toBe('abcd');
    });

    it('keeps a done step open past one that is not, and still closes the rest', () => {
        expect(open(['a', 'd'], 'a')).toBe('abd');
    });

    it('never closes the step the person is on, or the ones before it', () => {
        expect(open(['a'], 'd')).toBe('abcd');
    });

    it('opens every step once all are done', () => {
        expect(open(STEPS, 'b')).toBe('abcde');
    });
});
