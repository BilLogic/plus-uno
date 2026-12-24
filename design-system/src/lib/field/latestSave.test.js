import { describe, expect, it, vi } from 'vitest';
import { createLatestSave, SAVE_FAILED } from './index';

const setup = () => {
    const replies = [];
    const send = vi.fn(() => new Promise((resolve, reject) => { replies.push({ resolve, reject }); }));
    const done = vi.fn();
    const settle = () => new Promise((resolve) => { setTimeout(resolve); });
    const tracker = createLatestSave({ done });
    return {
        send,
        done,
        tracker,
        save: (value, reason) => tracker.save(value, { send, reason }),
        reply: (index, message) => { replies[index].resolve(message); return settle(); },
        fail: (index, error) => { replies[index].reject(error); return settle(); },
    };
};

describe('createLatestSave', () => {
    it('calls send immediately and reports to done when finished', async () => {
        const { tracker, save, send, done, reply } = setup();
        save('a', 'enter');
        expect(send.mock.calls).toEqual([['a']]);
        expect(tracker.current).toEqual({ value: 'a', reason: 'enter' });
        await reply(0);
        expect(done.mock.calls).toEqual([[{ value: 'a', reason: 'enter', error: null }]]);
        expect(tracker.current).toBeNull();
    });

    it.each([
        ['its own words', new Error('Offline'), 'Offline'],
        ['words for an error without any', undefined, SAVE_FAILED],
    ])('gives a failed save %s', async (_, error, message) => {
        const { save, done, fail } = setup();
        save('a');
        await fail(0, error);
        expect(done).toHaveBeenCalledWith(expect.objectContaining({ value: 'a', error: message }));
    });

    it('calls send immediately for newer saves and lets only the newest decide status', async () => {
        const { tracker, save, send, done, reply, fail } = setup();
        save('a', 'enter');
        save('ab', 'blur');
        expect(send.mock.calls).toEqual([['a'], ['ab']]);
        expect(tracker.current).toEqual({ value: 'ab', reason: 'blur' });

        // Older save fails while newer save is still in flight — ignored.
        await fail(0, new Error('Stale failure'));
        expect(done).not.toHaveBeenCalled();
        expect(tracker.current).toEqual({ value: 'ab', reason: 'blur' });

        // Newest save resolves — decides status.
        await reply(1);
        expect(done.mock.calls).toEqual([[{ value: 'ab', reason: 'blur', error: null }]]);
        expect(tracker.current).toBeNull();
    });

    it('ignores an older save that fails after the newest save already succeeded', async () => {
        const { tracker, save, done, reply, fail } = setup();
        save('a');
        save('ab');

        await reply(1);
        expect(done.mock.calls).toEqual([[{ value: 'ab', reason: undefined, error: null }]]);
        expect(tracker.current).toBeNull();

        await fail(0, new Error('Late failure'));
        expect(done).toHaveBeenCalledTimes(1);
        expect(tracker.current).toBeNull();
    });

    it('calls distinct or same handlers immediately with no cross-record blocking', async () => {
        const replies = [];
        const send = vi.fn(() => new Promise((resolve) => { replies.push(resolve); }));
        const done = vi.fn();
        const tracker = createLatestSave({ done });

        tracker.save('Draft', { send });
        tracker.save('Absent', { send });
        tracker.save('Absent', { send });
        tracker.save('Closed', { send });

        expect(send.mock.calls).toEqual([['Draft'], ['Absent'], ['Absent'], ['Closed']]);
        replies.forEach((resolve) => resolve());
        await new Promise((resolve) => { setTimeout(resolve); });
        expect(done.mock.calls).toEqual([[{ value: 'Closed', reason: undefined, error: null }]]);
    });
});
